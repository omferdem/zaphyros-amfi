#!/usr/bin/env node
// C1: akışlı ders yoklama ekranında açılır; karekod hoca derse geçene kadar durur. İki düğme ve kaldığı adım.
// Hafiftir (bot yok). Kullanım: node scripts/yoklama-gecis-testi.mjs [--etiket v0.80]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const i = process.argv.indexOf('--etiket')
const CIKTI = join(KOK, 'denetim', i > -1 ? process.argv[i + 1] : 'v0.80', 'yoklama-gecis')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4182/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
const denetle = (ad, gecti, ayrinti = '') => {
  sonuclar.push({ ad, gecti, ayrinti })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, ayrinti)
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Gecis%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-GECIS')
}
const oturumOku = async (id) => (await hoca.from('sessions').select('aktif_adim, yoklama_acik').eq('id', id).single()).data

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4182', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
let tarayici
try {
  await bekle(5000)
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Gecis', donem: 'TEST-GECIS' }).select('id, subject_id').single()
  await hoca.from('students').insert({ course_id: ders.id, ogrenci_no: '901', ad_soyad: 'Deneme Öğrenci' })
  const { data: akis } = await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Geçiş akışı', sira: 0 }).select('id').single()
  const adimlar = []
  for (let n = 0; n < 3; n++) adimlar.push((await hoca.from('lesson_steps').insert({ lesson_id: akis.id, sira: n, tur: 'fikir', ayar: { soru: `Geçiş adımı ${n + 1}`, mod: 'acik' } }).select('id').single()).data.id)
  tarayici = await chromium.launch()
  const b = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
  await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)])
  const s = await b.newPage()
  const hatalar = []
  s.on('pageerror', (e) => hatalar.push(e.message))
  async function baslat() {
    await s.goto(`${BASE}#/panel/ders/${ders.id}`)
    // İkinci çağrıda ilk ders hâlâ açık olabilir: o zaman "yeni ders başlat" açılır
    await s.locator('[data-denetim="sube-baslat"]').waitFor({ timeout: 15000 })
    const yeniDers = s.getByRole('button', { name: 'Bunu kapatıp yeni ders başlat' })
    if (await yeniDers.count()) await yeniDers.click()
    await s.locator('[data-denetim="baslat-secim"] select').first().selectOption(akis.id)
    await s.getByRole('button', { name: /▶ (Derse başla|Yeni ders)/ }).click()
    await s.waitForURL(/sahne\//, { timeout: 15000 })
    return s.url().match(/sahne\/([0-9a-f-]{36})/)[1]
  }

  const bir = await baslat()
  await s.getByAltText('Yoklama QR kodu').waitFor({ timeout: 15000 })
  await bekle(20000)
  const o1 = await oturumOku(bir)
  denetle('20 saniye sonra karekod ekranı duruyor, yoklama açık', (await s.getByAltText('Yoklama QR kodu').isVisible()) && o1.aktif_adim === null && o1.yoklama_acik, JSON.stringify(o1))
  await s.screenshot({ path: join(CIKTI, '1-yoklama.png') })
  await s.getByRole('button', { name: 'Yoklamayı bitir ve derse geç' }).click()
  await bekle(3000)
  const o2 = await oturumOku(bir)
  denetle('birincil düğme yoklamayı kapatır ve ilk adıma geçer', o2.aktif_adim === adimlar[0] && o2.yoklama_acik === false, JSON.stringify(o2))
  // Derste ikinci adımda kalınsın
  await hoca.from('sessions').update({ aktif_adim: adimlar[1] }).eq('id', bir)

  const iki = await baslat()
  await s.getByRole('button', { name: 'Yoklama açık kalsın, derse geç' }).click({ timeout: 15000 })
  await bekle(3000)
  const o3 = await oturumOku(iki)
  denetle('ikincil düğme yoklamayı açık bırakır ve kalınan adıma gider', o3.aktif_adim === adimlar[1] && o3.yoklama_acik === true, JSON.stringify(o3))

  const uc = await baslat()
  await s.getByAltText('Yoklama QR kodu').waitFor({ timeout: 15000 })
  await bekle(1500)
  await s.keyboard.press('ArrowRight')
  await bekle(3000)
  const o4 = await oturumOku(uc)
  denetle('ok tuşu da kalınan adıma götürür, yoklama açık kalır', o4.aktif_adim === adimlar[1] && o4.yoklama_acik === true, JSON.stringify(o4))

  // Telefon kumandası (aynı tarayıcı: saklanan hedef adım)
  const dort = await baslat()
  const { data: anahtar } = await hoca.rpc('kumanda_anahtari', { p_session: dort })
  const k = await b.newPage()
  await k.setViewportSize({ width: 390, height: 844 })
  await k.goto(`${BASE}#/kumanda?s=${dort}&k=${anahtar}`)
  await k.getByRole('button', { name: 'Yoklamayı bitir ve derse geç' }).click({ timeout: 20000 })
  await bekle(3000)
  const o5 = await oturumOku(dort)
  denetle('kumandadan bitir ve geç: yoklama kapanır, kalınan adım açılır', o5.aktif_adim === adimlar[1] && o5.yoklama_acik === false, JSON.stringify(o5))
  await k.screenshot({ path: join(CIKTI, '2-kumanda.png') })
  denetle('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '))
} catch (e) {
  denetle('test tamamlandı', false, e.message.slice(0, 200))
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
process.exit(sonuclar.every((x) => x.gecti) ? 0 : 1)
