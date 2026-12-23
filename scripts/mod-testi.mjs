#!/usr/bin/env node
// İki mod kabul testi (v0.73). Test hocasıyla geçici veri kurar ve siler.
// Ders: dönen karekod, kodla yoklama (yedek) açık/kapalı, yoklama turu, kumanda ve liste.
// Etkinlik: 30 takma ad, yoklama satırı yok, sabit karekod, yenileyince aynı kişi, sözcük taraması.
// Kullanım: node scripts/mod-testi.mjs [--etiket v0.73.1]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.73.1'), ADRES ? 'mod-canli' : 'mod')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = ADRES || 'http://localhost:4191/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function temizle() {
  for (const desen of ['TEST-BOT Mod%', 'Etkinlik: TEST-BOT Mod%']) {
    const { data } = await hoca.from('courses').select('id, subject_id').like('ad', desen)
    for (const d of data ?? []) {
      await hoca.from('courses').delete().eq('id', d.id)
      await hoca.from('subjects').delete().eq('id', d.subject_id)
    }
    // Dersi silinmiş ama içeriği kalmış artıklar (yarıda kesilen koşu)
    await hoca.from('subjects').delete().like('ad', desen)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-MOD')
}

async function main() {
  let sunucu
  if (!ADRES) {
    if (!process.argv.includes('--hazir')) execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
    sunucu = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
  try {
    const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Mod Dersi', donem: 'TEST-MOD' }).select('id').single()
    await hoca.from('students').insert([
      { course_id: ders.id, ogrenci_no: '731', ad_soyad: 'Elif Kara' },
      { course_id: ders.id, ogrenci_no: '732', ad_soyad: 'Can Demir' },
    ])
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Mod', yoklama_acik: false }).select('id').single()
    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    const hatalar = []
    const sayfaAc = async (w, h, girisli = false) => {
      const b = await tarayici.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 })
      if (girisli) await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
      const s = await b.newPage()
      s.on('pageerror', (e) => hatalar.push(e.message))
      return s
    }
    const kayitlar = async () => (await hoca.from('attendance').select('yontem, students(ogrenci_no)').eq('session_id', o.id)).data ?? []

    const perde = await sayfaAc(1920, 1080, true)
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(4000)
    const kodMetni = await perde.locator('body').innerText()
    const kod = (kodMetni.match(/Ders kodu\s*(\d{3}\s?\d{3})/) ?? [])[1]?.replace(/\s/g, '') ?? (await hoca.rpc('ders_kodu', { p_session: o.id })).data?.kod
    denetle('ders: mod rozeti "DERS"', /DERS/.test(await perde.locator('[data-denetim="mod"]').textContent()))
    await perde.screenshot({ path: join(CIKTI, '1-ders-perde.png') })

    // Yedek kapalıyken kod yoklama yazmaz
    const t1 = await sayfaAc(390, 844)
    await t1.goto(`${BASE}#/katil?kod=${kod}`)
    const kutu = t1.getByPlaceholder('Öğrenci numarası')
    await kutu.waitFor({ timeout: 10000 })
    await kutu.fill('731')
    await t1.getByRole('button', { name: 'Katıl', exact: true }).click()
    await t1.getByText('olarak girdin').waitFor({ timeout: 8000 })
    await t1.waitForTimeout(1500)
    await t1.screenshot({ path: join(CIKTI, '2-telefon-yedek-kapali.png') })
    denetle('ders: yedek kapalıyken kodla giren yoklamaya yazılmaz; ad "Elif K."', (await kayitlar()).length === 0 && /Elif K\./.test(await t1.locator('body').innerText()))
    denetle('ders: telefonda "Yoklama şu an kapalı" açıklaması', (await t1.getByText('Yoklama şu an kapalı').count()) > 0)

    // Hoca yedek modu açar
    await perde.locator('summary[title^="Yoklama, kod"]').click()
    await perde.getByRole('button', { name: '2 dk', exact: true }).click()
    await perde.waitForTimeout(2500)
    await perde.screenshot({ path: join(CIKTI, '3-perde-yedek-acik.png') })
    denetle('ders: perdede geri sayım ve kapatma düğmesi', (await perde.locator('button[title^="Kodla yoklama açık"]').count()) === 1)
    await perde.keyboard.press('Escape')
    await perde.locator('summary[title^="Yoklama, kod"]').click()
    const karti = t1.getByRole('heading', { name: 'Hocan kodla yoklama alıyor' })
    await karti.waitFor({ timeout: 9000 })
    await t1.screenshot({ path: join(CIKTI, '4-telefon-yedek-acik.png') })
    await t1.getByRole('button', { name: 'Katıl', exact: true }).click()
    await t1.waitForTimeout(2500)
    let k = await kayitlar()
    denetle('ders: içerideki öğrenci yedek modda "kod" olarak yazılır', k.length === 1 && k[0].yontem === 'kod', JSON.stringify(k))
    const t2 = await sayfaAc(390, 844)
    await t2.goto(`${BASE}#/katil?kod=${kod}`)
    await t2.locator('#ogrenci-no').waitFor({ timeout: 10000 })
    await t2.locator('#ogrenci-no').fill('732')
    await t2.getByRole('button', { name: /Yoklamamı ver/ }).click()
    await t2.waitForTimeout(2500)
    k = await kayitlar()
    denetle('ders: yeni gelen öğrenci kodla yazılır', k.length === 2 && k.every((x) => x.yontem === 'kod'))
    await perde.locator('button[title^="Kodla yoklama açık"]').click()
    await perde.waitForTimeout(2000)
    denetle('ders: yedek mod kapanır', (await perde.locator('button[title^="Kodla yoklama açık"]').count()) === 0)

    // Karekod penceresi: tur sayacı ve dönen karekod; kumandadan
    const { data: kAnahtar } = await hoca.rpc('kumanda_anahtari', { p_session: o.id })
    const kumanda = await sayfaAc(390, 844)
    await kumanda.goto(`${BASE}#/kumanda?s=${o.id}&k=${kAnahtar}`)
    const bolum = kumanda.locator('[data-denetim="kumanda-yoklama"]')
    await bolum.waitFor({ timeout: 10000 })
    await bolum.getByRole('button', { name: 'Yoklamayı aç' }).click()
    await kumanda.waitForTimeout(6000)
    const qr = perde.locator('img[alt="Yoklama QR kodu"]').locator('visible=true').first()
    const ilk = await qr.getAttribute('src')
    await perde.waitForTimeout(8000)
    const sonra = await qr.getAttribute('src')
    denetle('ders: yoklama karekodu 8 saniye içinde değişir', !!ilk && !!sonra && ilk !== sonra)
    await perde.screenshot({ path: join(CIKTI, '5-perde-karekod.png') })
    await bolum.getByRole('button', { name: 'Yoklamayı kapat' }).click()
    await kumanda.waitForTimeout(5000)
    await bolum.getByRole('button', { name: 'Yoklamayı yeniden aç' }).click()
    await kumanda.waitForTimeout(5000)
    await kumanda.screenshot({ path: join(CIKTI, '6-kumanda.png'), fullPage: true })
    denetle('ders: kumandada "2. tur" görünür', /2\. tur/.test(await bolum.innerText()), (await bolum.innerText()).replace(/\s+/g, ' ').slice(0, 80))
    // Aynı öğrenci karekodla da okutur: tek satır, kaynak karekod
    const { data: tk } = await hoca.rpc('qr_token', { p_session: o.id })
    const cihaz1 = await t1.evaluate(() => localStorage.getItem('amfi_cihaz'))
    const { data: bilet } = await anon.rpc('katilim_bileti', { p_session: o.id, p_token: tk.token, p_cihaz: cihaz1 })
    await anon.rpc('check_in', { p_session: o.id, p_bilet: bilet.bilet, p_cihaz: cihaz1, p_ogrenci_no: '731' })
    k = await kayitlar()
    denetle('ders: ikinci okutma tek satırda birleşir ve karekod önceliklidir', k.length === 2 && k.find((x) => x.students.ogrenci_no === '731')?.yontem === 'qr', JSON.stringify(k.map((x) => x.yontem)))
    await perde.goto(`${BASE}#/panel/oturum/${o.id}`)
    await perde.waitForTimeout(3500)
    await perde.screenshot({ path: join(CIKTI, '7-yoklama-listesi.png') })
    denetle('ders: listede "kodla" rozeti ve sayısı', /Kodla yazılan: 1/.test(await perde.locator('body').innerText()))

    // Etkinlik
    const { data: ed } = await hoca.from('courses').insert({ ad: 'Etkinlik: TEST-BOT Mod', kod: '__etkinlik_zapoot', donem: '__etkinlik' }).select('id, subject_id').single()
    const { data: e } = await hoca.from('sessions').insert({ course_id: ed.id, baslik: 'Mod etkinliği' }).select('id, tur, yoklama_acik').single()
    denetle('etkinlik: oturum türü etkinlik, yoklama kapalı doğar', e.tur === 'etkinlik' && e.yoklama_acik === false)
    const ep = await sayfaAc(1920, 1080, true)
    await ep.goto(`${BASE}#/sahne/${e.id}`)
    await ep.waitForTimeout(4000)
    const qrE = ep.locator('img[alt="Giriş karekodu"]').locator('visible=true').first()
    const q0 = await qrE.getAttribute('src')
    for (let i = 0; i < 30; i++) await anon.rpc('takma_ad_al', { p_session: e.id, p_cihaz: `mod-etk-cihaz-${String(i).padStart(3, '0')}`, p_ad: i < 2 ? 'Kaplan' : `Oyuncu ${i}` })
    await ep.waitForTimeout(60000)
    const q1 = await qrE.getAttribute('src')
    denetle('etkinlik: karekod 60 saniye boyunca değişmez', !!q0 && q0 === q1)
    const metin = await ep.locator('body').innerText()
    await ep.screenshot({ path: join(CIKTI, '8-etkinlik-perde.png') })
    denetle('etkinlik: 30 katılımcı görünür, aynı ada sayı eklenir', /Kaplan2/.test(metin) && (await ep.locator('[data-denetim="katilan-sayisi"]').locator('visible=true').first().innerText()).trim() === '30')
    const { count } = await hoca.from('attendance').select('student_id', { count: 'exact', head: true }).eq('session_id', e.id)
    denetle('etkinlik: yoklama tablosunda satır yok', count === 0)
    await ep.locator('summary[title^="Yoklama, kod"]').click()
    const menu = await ep.locator('body').innerText()
    denetle('etkinlik: perde ve menüde "yoklama" ya da "Ders kodu" sözü yok', !/yoklama|ders kodu/i.test(menu), (menu.match(/.{0,20}(yoklama|ders kodu).{0,20}/i) ?? [''])[0])
    const t3 = await sayfaAc(390, 844)
    const ekod = (await hoca.rpc('ders_kodu', { p_session: e.id })).data?.kod
    await t3.goto(`${BASE}#/katil?kod=${ekod}`)
    await t3.getByPlaceholder('2-16 harf').waitFor({ timeout: 10000 })
    await t3.getByPlaceholder('2-16 harf').fill('Yenilenen')
    await t3.getByRole('button', { name: 'Katıl', exact: true }).click()
    await t3.waitForTimeout(2000)
    await t3.reload()
    await t3.waitForTimeout(5000)
    await t3.screenshot({ path: join(CIKTI, '9-etkinlik-telefon-yenileme.png') })
    denetle('etkinlik: sayfa yenilenince aynı takma adla dönülür', (await t3.getByText('olarak girdin').count()) === 1 && (await t3.getByText('Yenilenen').count()) > 0 && (await t3.getByPlaceholder('2-16 harf').count()) === 0)
    const ke = await sayfaAc(390, 844)
    const { data: eAnahtar } = await hoca.rpc('kumanda_anahtari', { p_session: e.id })
    await ke.goto(`${BASE}#/kumanda?s=${e.id}&k=${eAnahtar}`)
    await ke.waitForTimeout(5000)
    await ke.screenshot({ path: join(CIKTI, '10-etkinlik-kumanda.png'), fullPage: true })
    denetle('etkinlik: kumandada yoklama yok, rozet "ETKİNLİK"', (await ke.locator('[data-denetim="kumanda-yoklama"]').count()) === 0 && /ETKİNLİK/.test(await ke.locator('body').innerText()) && !/yoklama/i.test(await ke.locator('body').innerText()))
    denetle('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '))
  } finally {
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    await tarayici?.close()
    await temizle().catch(() => {})
    try {
      execSync(`taskkill /pid ${sunucu?.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
  process.exit(sonuclar.every((s) => s.gecti) ? 0 : 1)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
