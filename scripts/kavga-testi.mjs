#!/usr/bin/env node
// "Mahalle Kapışması" uçtan uca testi: 3 takım, 12 bot ve ekrandan oynayan bir telefon. Hamle ekranı, hedef seçimi,
// otomatik hamle, teselli, perdedeki canların kurallarla uyumu ve final denetlenir.
// Kullanım: node scripts/kavga-testi.mjs [--takim 3] [--etiket v0.78] [--adres https://zapedu.app/]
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
const TAKIM = Number(arg('takim', '3'))
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.78'), `kavga-${TAKIM}`)
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const ADRES = arg('adres', null)
const BASE = ADRES ?? 'http://localhost:4195/'
const ADET = 5
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Kavga%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-KAVGA')
}

const sonuclar = []
function denetle(ad, gecti, ayrinti = '') {
  sonuclar.push({ ad, gecti, ayrinti })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, ayrinti)
}

async function main() {
  let sunucu
  if (!ADRES) {
    execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
    sunucu = spawn('npx', ['vite', 'preview', '--port', '4195', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(BASE)).ok) break
      } catch {
        /* bekle */
      }
      await bekle(500)
    }
  }
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  let bot
  try {
    const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Kavga', donem: 'TEST-KAVGA' }).select('id, subject_id').single()
    await hoca.from('questions').insert(
      Array.from({ length: ADET }, (_, i) => ({ subject_id: ders.subject_id, soru: `Kapışma sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['Birinci', 'İkinci', 'Üçüncü'], sure_sn: 60, ek: { paket: 'Kavga' }, olusturuldu: new Date(Date.now() + i).toISOString() })),
    )
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Kapışma', yoklama_acik: false }).select('id').single()
    const hatalar = []
    const pb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
    await pb.addInitScript(
      ([k, v]) => {
        localStorage.setItem(k, v)
        localStorage.setItem('amfi_oto_ileri', '0')
        localStorage.setItem('amfi_oto_gec', '0')
      },
      [anahtar, JSON.stringify(giris.session)],
    )
    const perde = await pb.newPage()
    perde.on('pageerror', (e) => hatalar.push(`perde: ${e.message}`))
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(3500)
    const { data: kAnahtar } = await hoca.rpc('kumanda_anahtari', { p_session: o.id })
    const { data: istek } = await anon.rpc('kumanda_istek', { p_session: o.id, p_anahtar: kAnahtar, p_istek: { tur: 'kahoot', paket: 'Kavga', mod: 'kavga', adet: ADET, sure: TAKIM } })
    denetle('kumanda kapışmayı isteyebilir', istek?.durum === 'tamam', JSON.stringify(istek))
    await perde.waitForTimeout(4000)
    await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Kavga', mod: 'kavga', adet: ADET, zorluk: 'orta', sure: TAKIM, lobi: true, t: Date.now() } }).eq('id', o.id)
    await perde.waitForTimeout(6000)

    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '12', '--takim', String(TAKIM), '--basari', '0.75', '--gecikme', '1-3'], { cwd: KOK, stdio: ['ignore', 'pipe', 'pipe'] })
    let botKaydi = ''
    bot.stdout.on('data', (d) => (botKaydi += d))
    const cihaz = 'kavga-telefon-01'
    await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: cihaz, p_ad: 'Telefoncu' })
    await anon.rpc('takim_sec', { p_session: o.id, p_cihaz: cihaz, p_takim: 1 })
    const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await tb.addInitScript(
      ([s, c]) => {
        localStorage.setItem('amfi_cihaz', c)
        localStorage.setItem(`amfi_takma_${s}`, 'Telefoncu')
        localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: 'TEST-BOT Kavga' }))
      },
      [o.id, cihaz],
    )
    const tel = await tb.newPage()
    tel.on('pageerror', (e) => hatalar.push(`telefon: ${e.message}`))
    await tel.goto(`${BASE}#/katil?s=${o.id}`)
    await perde.waitForTimeout(7000)
    const { data: t0 } = await hoca.from('oyun_turlari').select('mod, teselli').eq('session_id', o.id).order('baslangic', { ascending: false }).limit(1).single()
    denetle('lobide tur kapışma, teselli kapalı', t0?.mod === 'kavga' && t0?.teselli === false, JSON.stringify(t0))
    await perde.screenshot({ path: join(CIKTI, '0-lobi.png') })
    await perde.getByRole('button', { name: /Başlat/ }).click()
    await perde.waitForTimeout(6500)
    await perde.screenshot({ path: join(CIKTI, '0-baslangic.png') })
    denetle(`perdede ${TAKIM} dövüşçü ve tam can`, (await perde.locator('[data-dovuscu][data-can="100"]').locator('visible=true').count()) === TAKIM)

    let canlar = []
    for (let q = 1; q <= ADET; q++) {
      const yanlis = q === 3
      const sik = tel.getByRole('radio', { name: new RegExp(yanlis ? 'Birinci' : 'Doğru') })
      await sik.waitFor({ timeout: 15000 })
      await sik.click()
      await perde.waitForTimeout(4500)
      await perde.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 3000 }).catch(() => {})
      const ekran = tel.locator('[data-denetim="kavga"]')
      const geldi = await ekran.waitFor({ timeout: 6000 }).then(() => true, () => false)
      denetle(`soru ${q}: hamle ekranı ${yanlis ? 'açılmaz (hak yok)' : 'açılır'}`, geldi === !yanlis)
      if (geldi) {
        await tel.screenshot({ path: join(CIKTI, `${q}-telefon-secim.png`) })
        if (q === 1) {
          await tel.setViewportSize({ width: 360, height: 600 })
          await tel.waitForTimeout(300)
          await tel.screenshot({ path: join(CIKTI, `${q}-telefon-secim-kucuk.png`) })
          const sigar = await tel.evaluate(() => [...document.querySelectorAll('[data-denetim="kavga"] button')].every((b) => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().bottom <= innerHeight + 1))
          denetle('küçük telefonda bütün düğmeler ekranda', sigar)
          await tel.setViewportSize({ width: 390, height: 844 })
        }
        if (q === 4) {
          // Hiç dokunulmaz: otomatik hamle
        } else {
          if (TAKIM === 3) await ekran.getByRole('group', { name: 'Hedef takım' }).getByRole('button').nth(q === 2 ? 1 : 0).tap({ timeout: 1500 }).catch(() => {})
          const kalkis = ekran.getByRole('button', { name: /Ayağa kaldır/ })
          if (await kalkis.count()) await kalkis.tap()
          else await ekran.getByRole('button', { name: q === 1 ? /^Salto/ : q === 2 ? /^Uçan tekme/ : /^Yumruk/ }).tap()
        }
        const sonuc = tel.locator('[data-denetim="kavga-sonuc"]')
        const var_ = await sonuc.waitFor({ timeout: 12000 }).then(() => true, () => false)
        denetle(`soru ${q}: telefonda hamle özeti`, var_, var_ ? (await sonuc.innerText()).replace(/\s+/g, ' ') : '')
      }
      await tel.screenshot({ path: join(CIKTI, `${q}-telefon-sonuc.png`), fullPage: true })
      await perde.waitForTimeout(1800)
      await perde.screenshot({ path: join(CIKTI, `${q}-perde-dovus.png`) })
      await perde.waitForTimeout(5000)
      // Son sorunun canları final açılmadan okunur
      if (q === ADET) canlar = await perde.locator('[data-dovuscu]').locator('visible=true').evaluateAll((l) => l.map((e) => [Number(e.getAttribute('data-dovuscu')), Number(e.getAttribute('data-can'))]))
      await perde.waitForTimeout(1500)
      await perde.screenshot({ path: join(CIKTI, `${q}-perde.png`) })
      if (q === 2) {
        await perde.setViewportSize({ width: 1280, height: 720 })
        await perde.waitForTimeout(800)
        await perde.screenshot({ path: join(CIKTI, `${q}-perde-720.png`) })
        await perde.setViewportSize({ width: 1920, height: 1080 })
      }
      if (q < ADET) {
        await perde.getByRole('button', { name: /Sonraki soru/ }).first().click({ timeout: 3000 }).catch(() => {})
        await perde.waitForTimeout(2500)
      }
    }
    await perde.waitForTimeout(9000)
    await perde.screenshot({ path: join(CIKTI, 'final.png') })
    const finalMetni = (await perde.locator('body').innerText()).replace(/\s+/g, ' ')
    const eb = [...canlar].sort((a, b) => b[1] - a[1])[0]
    const ad = { 1: 'Kırmızı', 2: 'Mavi', 3: 'Yeşil' }
    denetle('finalde kazanan takım ve kalan can', /Kazanan takım/.test(finalMetni) && /kalan can/.test(finalMetni), `canlar ${JSON.stringify(canlar)}`)
    denetle('kazanan en çok canı kalan takım', canlar.filter((c) => c[1] === eb?.[1]).some((c) => new RegExp(`Kazanan takım: \\S+ ${ad[c[0]]}`).test(finalMetni)), finalMetni.match(/Kazanan takım:.{0,40}/)?.[0] ?? '')
    denetle('oyunda can gerçekten azaldı', canlar.some((c) => c[1] < 100))

    const { data: h } = await hoca.from('kavga_hamleleri').select('cihaz_id, takim, hamle, hedef, otomatik, teselli, atildi').eq('session_id', o.id)
    const atilan = (h ?? []).filter((x) => x.atildi)
    denetle(`${atilan.length} hamle yazıldı, hiçbiri kendi takımına değil`, atilan.length > 15 && atilan.every((x) => x.hedef !== x.takim && x.hedef <= TAKIM))
    denetle('süre dolunca otomatik hamle', atilan.some((x) => x.cihaz_id === cihaz && x.otomatik))
    denetle('teselli kapalıyken teselli hamlesi yok', !atilan.some((x) => x.teselli))
    denetle('telefonun seçtiği salto yazıldı', atilan.some((x) => x.cihaz_id === cihaz && x.hamle === 'salto'))
    denetle('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '))
    writeFileSync(join(CIKTI, 'bot.log'), botKaydi)
  } finally {
    bot?.kill()
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    await tarayici.close()
    await temizle().catch(() => {})
    if (sunucu) {
      try {
        execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
      } catch {
        /* kapandı */
      }
    }
  }
  process.exit(sonuclar.every((s) => s.gecti) ? 0 : 1)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
