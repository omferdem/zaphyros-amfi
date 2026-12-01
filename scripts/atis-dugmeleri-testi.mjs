#!/usr/bin/env node
// Kumandanın atış tuşları: soru açılmadan 15 saniyelik ısınma turu telefonda açılır; sonuç perdedeyken "durdur" tuşu
// telefondaki atış ekranını kapatır. Kullanım: node scripts/atis-dugmeleri-testi.mjs [--etiket v0.79.0]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.79.0'), 'atis-dugmeleri')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4194/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
const denetle = (ad, gecti, ayrinti = '') => {
  sonuclar.push({ ad, gecti, ayrinti })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, ayrinti)
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Tuş%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-TUS')
}

async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4194', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  let tarayici
  try {
    const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    for (const mod of ['dart', 'kavga']) {
      const { data: ders } = await hoca.from('courses').insert({ ad: `TEST-BOT Tuş ${mod}`, donem: 'TEST-TUS' }).select('id, subject_id').single()
      await hoca.from('questions').insert(Array.from({ length: 4 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Tuş sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['Birinci', 'İkinci', 'Üçüncü'], sure_sn: 90, ek: { paket: 'Tus' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
      const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: mod, yoklama_acik: false }).select('id').single()
      const hatalar = []
      const pb = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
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
      await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Tus', mod, adet: 4, zorluk: 'orta', sure: mod === 'kavga' ? 2 : 0, lobi: true, t: Date.now() } }).eq('id', o.id)
      await perde.waitForTimeout(5000)
      const cihaz = `tus-telefon-${mod}`
      await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: cihaz, p_ad: 'Telefoncu' })
      if (mod === 'kavga') await anon.rpc('takim_sec', { p_session: o.id, p_cihaz: cihaz, p_takim: 1 })
      const tb = await tarayici.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true })
      await tb.addInitScript(
        ([s, c]) => {
          localStorage.setItem('amfi_cihaz', c)
          localStorage.setItem(`amfi_takma_${s}`, 'Telefoncu')
          localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: 'TEST-BOT' }))
        },
        [o.id, cihaz],
      )
      const tel = await tb.newPage()
      tel.on('pageerror', (e) => hatalar.push(`telefon: ${e.message}`))
      await tel.goto(`${BASE}#/katil?s=${o.id}`)
      const { data: kAnahtar } = await hoca.rpc('kumanda_anahtari', { p_session: o.id })
      const kb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      const k = await kb.newPage()
      k.on('pageerror', (e) => hatalar.push(`kumanda: ${e.message}`))
      await k.goto(`${BASE}#/kumanda?s=${o.id}&k=${kAnahtar}`)

      const isinmaTusu = k.getByRole('button', { name: /15 sn ısınma turu/ })
      const tusVar = await isinmaTusu.waitFor({ timeout: 20000 }).then(() => true, () => false)
      denetle(`${mod}: soru açılmadan kumandada ısınma tuşu`, tusVar)
      await tel.waitForTimeout(3000)
      if (tusVar) await isinmaTusu.click()
      const kart = tel.locator('[data-denetim="isinma"]')
      denetle(`${mod}: telefonda ısınma turu açılır`, await kart.waitFor({ timeout: 8000 }).then(() => true, () => false))
      await tel.screenshot({ path: join(CIKTI, `${mod}-isinma.png`) })
      await tel.getByRole('button', { name: 'Dene' }).click().catch(() => {})
      await tel.waitForTimeout(600)
      await tel.screenshot({ path: join(CIKTI, `${mod}-deneme.png`) })
      await tel.waitForTimeout(15500)
      denetle(`${mod}: ısınma turu 15 saniyede kendiliğinden kapanır`, (await kart.count()) === 0)
      const { count: denemeKaydi } = await hoca.from(mod === 'kavga' ? 'kavga_hamleleri' : 'hedef_atislari').select('cihaz_id', { count: 'exact', head: true }).eq('session_id', o.id)
      denetle(`${mod}: deneme sunucuya hiçbir atış yazmaz`, denemeKaydi === 0, String(denemeKaydi))

      await perde.getByRole('button', { name: /Başlat/ }).click()
      const sik = tel.getByRole('radio', { name: /Doğru/ })
      await sik.waitFor({ timeout: 20000 })
      const gec = tel.locator('[data-denetim="isinma"] button', { hasText: 'Geç' })
      if (await gec.count()) await gec.click()
      denetle(`${mod}: "Geç" ısınma kartını kapatır`, (await tel.locator('[data-denetim="isinma"]').count()) === 0)
      await tel.screenshot({ path: join(CIKTI, `${mod}-soru-360.png`) })
      await sik.click()
      await tel.waitForTimeout(1500)
      await perde.getByRole('button', { name: 'Cevabı göster' }).click()
      const katman = tel.locator(`[data-denetim="${mod === 'kavga' ? 'kavga' : 'hedef-nisan'}"]`)
      denetle(`${mod}: atış ekranı kendiliğinden açılır`, await katman.waitFor({ timeout: 8000 }).then(() => true, () => false))
      await tel.screenshot({ path: join(CIKTI, `${mod}-katman-360.png`) })
      const durdur = k.getByRole('button', { name: /(Atışları|Hamleleri) durdur/ })
      const durdurVar = await durdur.waitFor({ timeout: 5000 }).then(() => true, () => false)
      if (durdurVar) await durdur.click()
      const durdu = await tel.locator('[data-denetim="atis-durdu"]').waitFor({ timeout: 4000 }).then(() => true, () => false)
      denetle(`${mod}: kumandadan durdurunca telefondaki ekran kapanır`, durdurVar && durdu && (await katman.count()) === 0)
      await tel.screenshot({ path: join(CIKTI, `${mod}-durdu.png`) })
      await k.screenshot({ path: join(CIKTI, `${mod}-kumanda.png`), fullPage: true })
      await perde.getByRole('button', { name: /Sonraki soru/ }).click()
      await sik.waitFor({ timeout: 15000 })
      await sik.click()
      await tel.waitForTimeout(1500)
      await perde.getByRole('button', { name: 'Cevabı göster' }).click()
      denetle(`${mod}: sonraki soruda durdurma kalkar`, await katman.waitFor({ timeout: 8000 }).then(() => true, () => false))
      denetle(`${mod}: sayfa hatası yok`, hatalar.length === 0, hatalar.join(' | '))
      await Promise.all([pb.close(), tb.close(), kb.close()])
    }
  } finally {
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    await tarayici?.close()
    await temizle().catch(() => {})
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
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
