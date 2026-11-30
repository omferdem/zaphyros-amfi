#!/usr/bin/env node
// Etkinlik ekleri ve oyun başlangıcı testi: takma ad simgeleri, "Geri al" (5 sn), kural bandı, final özet kartı
// ve skor görselinin indirilmesi.
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const CIKTI = join(KOK, 'denetim', 'v0.76', 'ek')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4190/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
const denetle = (ad, gecti, not = '') => {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'Etkinlik: TEST-BOT Ek%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}
async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4190', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
    const { data: ders } = await hoca.from('courses').insert({ ad: 'Etkinlik: TEST-BOT Ek', kod: '__etkinlik_oyun', donem: '__etkinlik' }).select('id, subject_id').single()
    await hoca.from('questions').insert(Array.from({ length: 5 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Ek sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Ek' } })))
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Ek denemesi' }).select('id').single()
    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    const hb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true })
    await hb.addInitScript(([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('amfi_oto_ileri', '0')
      localStorage.setItem('amfi_oto_gec', '0')
    }, [anahtar, JSON.stringify(giris.session)])
    const P = await hb.newPage()
    const hatalar = []
    P.on('pageerror', (e) => hatalar.push(e.message))
    await P.goto(`${BASE}#/sahne/${o.id}`)
    await P.waitForTimeout(3500)
    const komut = (ek) => hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Ek', adet: 5, zorluk: 'orta', sure: 0, t: Date.now(), ...ek } }).eq('id', o.id)

    // Geri al: lobisiz başlatılan oyun 5 sn içinde silinir
    await komut({ mod: 'merdiven' })
    const bant = P.locator('[data-denetim="geri-al"]')
    const geldi = await bant.waitFor({ timeout: 10000 }).then(() => true, () => false)
    const kural = geldi ? await bant.locator('[data-denetim="kural"]').innerText().catch(() => '') : ''
    await P.screenshot({ path: join(CIKTI, 'geri-al.png') })
    denetle('geri al düğmesi ve tek cümlelik kural görünür', geldi && kural.length > 10, kural)
    await bant.getByRole('button', { name: /Geri al/ }).click({ timeout: 4000 }).catch(() => {})
    await P.waitForTimeout(3000)
    const { data: turlar } = await hoca.from('oyun_turlari').select('id').eq('session_id', o.id)
    const { data: s1 } = await hoca.from('sessions').select('aktif_tur, aktif_adim').eq('id', o.id).single()
    denetle('geri alınca tur silinir ve oturum boşa döner', turlar.length === 0 && !s1.aktif_tur && !s1.aktif_adim, JSON.stringify({ tur: turlar.length, ...s1 }))

    // Lobi: takma adların yanında simge
    await komut({ mod: '', lobi: true })
    await P.waitForTimeout(5000)
    const botlar = [['ek-bot-000001', 'Kaşif'], ['ek-bot-000002', 'Gezgin'], ['ek-bot-000003', 'Bilge']]
    for (const [c, ad] of botlar) await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: c, p_ad: ad })
    await P.waitForTimeout(8000)
    await P.screenshot({ path: join(CIKTI, 'lobi-simgeler.png') })
    const simge = await P.locator('li:visible', { hasText: 'Kaşif' }).first().innerText().catch(() => '')
    denetle('lobide takma adın yanında simge var', /\p{Extended_Pictographic}/u.test(simge), simge)
    await P.getByRole('button', { name: /▶ Başlat/ }).click()
    for (let q = 1; q <= 2; q++) {
      await P.waitForTimeout(6000)
      for (const [i, [c]] of botlar.entries()) await anon.rpc('cevap_ver', { p_session: o.id, p_cihaz: c, p_secim: i })
      await P.waitForTimeout(1500)
      await P.getByRole('button', { name: 'Cevabı göster' }).click({ timeout: 3000 }).catch(() => {})
      await P.waitForTimeout(2500)
      if (q === 1) await P.getByRole('button', { name: /Sonraki soru/ }).first().click({ timeout: 3000 })
    }
    await P.locator('button[title^="Oyunu bitir"]').first().click({ timeout: 3000 })
    const ozet = P.locator('[data-denetim="ozet"]')
    const dugme = P.getByRole('button', { name: /Skor tablosunu görsel/ })
    const hazir = await dugme.waitFor({ timeout: 25000 }).then(() => true, () => false)
    await P.waitForTimeout(2000)
    await P.screenshot({ path: join(CIKTI, 'final.png') })
    denetle('finalde oyun özeti kartı görünür', (await ozet.count()) > 0, (await ozet.innerText().catch(() => '')).replace(/\s+/g, ' '))
    if (hazir) {
      const [indirme] = await Promise.all([P.waitForEvent('download', { timeout: 10000 }).catch(() => null), dugme.click()])
      if (indirme) await indirme.saveAs(join(CIKTI, 'skor-karti.png'))
      denetle('skor görseli indirilir', !!indirme, indirme?.suggestedFilename() ?? '')
    } else denetle('skor görseli indirilir', false, 'düğme görünmedi')
    denetle('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | ').slice(0, 300))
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
