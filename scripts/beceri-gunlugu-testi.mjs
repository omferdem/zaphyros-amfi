#!/usr/bin/env node
// Faz 0 uçtan uca testi (0064): bir etkinlikte üç beceri oyunu botlar ve bir gerçek telefon ekranıyla oynanır; günlük
// kaydı, bitişte telefon anketi ve hoca "Beceri denemesi özeti" sayfası veritabanıyla karşılaştırılır.
//
// Kullanım: node scripts/beceri-gunlugu-testi.mjs [--adres https://.../] [--etiket v0.78]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const ADRES = arg('adres', '')
const BASE = ADRES || 'http://localhost:4183/'
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.78'), ADRES ? 'faz0-canli' : 'faz0')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuc = []
const kontrol = (tamam, ad, not = '') => {
  sonuc.push({ tamam: !!tamam, ad, not })
  console.log(tamam ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'Etkinlik: TEST-BOT Faz0%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

let sunucu
if (!ADRES) {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  sunucu = spawn('npx', ['vite', 'preview', '--port', '4183', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
}
let tarayici
let bot
try {
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders, error: e1 } = await hoca.from('courses').insert({ ad: 'Etkinlik: TEST-BOT Faz0', kod: '__etkinlik_testfaz0', donem: '__etkinlik' }).select('id, subject_id').single()
  if (e1) throw e1
  await hoca.from('questions').insert(Array.from({ length: 2 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Deneme sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'Faz0' } })))
  const { data: akis } = await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Faz0 Akışı', sira: 0 }).select('id').single()
  const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: 'TEST-BOT Faz0 Denemesi' }).select('id').single()

  tarayici = await chromium.launch()
  const pb = await tarayici.newContext({ viewport: { width: 1280, height: 900 } })
  await pb.addInitScript(
    ([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('amfi_oto_ileri', '0')
      localStorage.setItem('amfi_oto_gec', '0')
    },
    [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)],
  )
  const perde = await pb.newPage()
  const hatalar = []
  perde.on('pageerror', (e) => hatalar.push(e.message))
  await perde.goto(`${BASE}#/sahne/${o.id}`)
  await perde.waitForTimeout(3000)
  const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Test) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36' })
  const tel = await tb.newPage()
  tel.on('pageerror', (e) => hatalar.push(e.message))
  const { data: kod } = await hoca.rpc('ders_kodu', { p_session: o.id })
  await tel.goto(`${BASE}#/katil?kod=${String(typeof kod === 'string' ? kod : kod?.kod).replace(/\D/g, '')}`)
  await tel.getByPlaceholder('2-16 harf').fill('Deneyen')
  await tel.getByRole('button', { name: 'Katıl' }).click()
  await tel.waitForTimeout(2000)
  const cihaz = await tel.evaluate(() => localStorage.getItem('amfi_cihaz'))

  bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '6', '--takim', '2', '--basari', '1', '--gecikme', '1-2'], { cwd: KOK, stdio: 'ignore' })
  const istek = (i) => hoca.from('sessions').update({ kumanda_istek: { ...i, t: Date.now() } }).eq('id', o.id)
  for (const [mod, alan] of [['okculuk', 'hedef-nisan'], ['nisan', 'nisan'], ['kavga', 'kavga']]) {
    await istek({ tur: 'kahoot', lobi: false, paket: 'Faz0', mod, adet: 1, zorluk: 'orta', sure: 0 })
    await perde.waitForTimeout(4000)
    // Telefon takım ister (kapışma): sunucu en az kişili takıma yerleştirir
    if (mod === 'kavga') await hoca.rpc('takim_ayarla', { p_session: o.id, p_anahtar: null, p_sayi: 2 })
    await tel.getByRole('radio', { name: /Doğru/ }).click({ timeout: 15000 })
    await tel.waitForTimeout(5000)
    await perde.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 4000 }).catch(() => {})
    const ekran = tel.locator(`[data-denetim="${alan}"]`)
    const acildi = await ekran.waitFor({ timeout: 10000 }).then(() => true, () => false)
    kontrol(acildi, `${mod}: telefonda beceri ekranı açılır`)
    if (acildi) {
      await tel.waitForTimeout(1200)
      await tel.screenshot({ path: join(CIKTI, `${mod}-telefon.png`) })
      if (mod === 'okculuk') await tel.getByRole('button', { name: 'AT!' }).tap()
      else if (mod === 'nisan') {
        const k = await tel.locator('[data-denetim="durbun"]').boundingBox()
        await tel.mouse.move(k.x + k.width / 2, k.y + k.height / 2)
        await tel.mouse.down()
        await tel.waitForTimeout(700)
        await tel.mouse.up()
      }
      // Kapışmada telefon hiçbir şeye dokunmaz: otomatik hamle sayılmalıdır
    }
    await perde.waitForTimeout(13000)
    await istek({ tur: 'derse_don' })
    await perde.waitForTimeout(2500)
  }
  bot.kill()
  await hoca.from('sessions').update({ bitti: new Date().toISOString() }).eq('id', o.id)
  await tel.waitForTimeout(5000)
  const anket = tel.locator('[data-denetim="beceri-anketi"]')
  const anketVar = await anket.waitFor({ timeout: 8000 }).then(() => true, () => false)
  kontrol(anketVar, 'etkinlik bitince telefonda anket')
  if (anketVar) {
    await anket.scrollIntoViewIfNeeded()
    await tel.screenshot({ path: join(CIKTI, 'anket.png') })
    const gruplar = anket.getByRole('radiogroup')
    for (const [i, n] of [4, 2, 1].entries()) await gruplar.nth(i).getByRole('radio', { name: String(n) }).click()
    await anket.getByRole('button', { name: 'Gönder' }).click()
    kontrol(await tel.getByText('Teşekkürler.').waitFor({ timeout: 6000 }).then(() => true, () => false), 'anket gönderilir')
  }

  const { data: ozet, error: e2 } = await hoca.rpc('beceri_ozeti')
  if (e2) throw e2
  const b = ozet.oturumlar.find((x) => x.id === o.id)
  kontrol(b?.oyunlar?.map((x) => x.oyun).join(',') === 'hedef,kavga,nisan', 'özette üç oyun', JSON.stringify(b?.oyunlar))
  const say = async (tablo) => (await hoca.from(tablo).select('cihaz_id', { count: 'exact', head: true }).eq('session_id', o.id)).count
  const hak = { hedef: await say('hedef_atislari'), kavga: await say('kavga_hamleleri') }
  kontrol(b?.oyunlar.find((x) => x.oyun === 'hedef')?.hak === hak.hedef && b?.oyunlar.find((x) => x.oyun === 'kavga')?.hak === hak.kavga, 'hak sayıları oyun tablolarıyla aynı', JSON.stringify(hak))
  kontrol((b?.oyunlar.find((x) => x.oyun === 'kavga')?.otomatik ?? 0) >= 1, 'dokunmayan telefonun hamlesi otomatik sayılır')
  const android = b?.cihazlar?.filter((c) => c.tarayici === 'android').reduce((a, c) => a + c.hak, 0) ?? 0
  const bilinmeyen = b?.cihazlar?.filter((c) => c.tarayici === 'bilinmiyor').reduce((a, c) => a + c.hak, 0) ?? 0
  kontrol(android > 0 && bilinmeyen === 0, 'her hak için cihaz kaydı geldi', JSON.stringify(b?.cihazlar))
  kontrol(b?.anket?.sayi === 1 && Number(b.anket.sure) === 2 && cihaz, 'anket özete yansır', JSON.stringify(b?.anket))

  await perde.goto(`${BASE}#/panel/beceri-ozeti`)
  await perde.waitForTimeout(4000)
  await perde.screenshot({ path: join(CIKTI, 'hoca-ozet.png'), fullPage: true })
  const bolum = perde.locator('[data-denetim="beceri-oturumu"]', { hasText: 'TEST-BOT Faz0 Denemesi' })
  const metin = (await bolum.innerText().catch(() => '')).replace(/\s+/g, ' ')
  kontrol(/Hedefi Vur/.test(metin) && /Keskin Nişancı/.test(metin) && /Mahalle Kapışması/.test(metin) && /Anket \(1 kişi/.test(metin), 'hoca özet sayfası', metin.slice(0, 160))
  kontrol(/8 saniyenin artırılması/.test(metin), 'süre eşiği uyarısı görünür (ortalama 2)')
  const [indirme] = await Promise.all([perde.waitForEvent('download', { timeout: 6000 }), perde.getByRole('button', { name: /Dosya olarak indir/ }).click()])
  const dosya = join(CIKTI, 'beceri-ozeti.csv')
  await indirme.saveAs(dosya)
  const csv = readFileSync(dosya, 'utf8')
  kontrol(indirme.suggestedFilename().endsWith('.csv') && csv.charCodeAt(0) === 0xfeff && /TEST-BOT Faz0 Denemesi/.test(csv) && /Hedefi Vur;\d/.test(csv) && !csv.includes(cihaz), 'özet dosya olarak iner, cihaz kimliği içermez', indirme.suggestedFilename())
  kontrol(hatalar.length === 0, 'sayfa hatası yok', hatalar.join(' | '))
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuc, null, 2))
  const kaldi = sonuc.filter((r) => !r.tamam).length
  console.log(`\n${sonuc.length} kontrol, ${kaldi} kaldı`)
  process.exitCode = kaldi ? 1 : 0
} finally {
  bot?.kill()
  await tarayici?.close()
  await temizle().catch(() => {})
  if (sunucu) {
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
}
process.exit(process.exitCode ?? 0)
