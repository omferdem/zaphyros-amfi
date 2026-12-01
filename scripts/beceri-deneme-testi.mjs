#!/usr/bin/env node
// Beceri denemesi kartı testi (v0.86): Oyunlar etkinlik sayfasında kart görünür, paket seçilince "Üç oyunu hazırla" üç etkinlik
// kurar (Hedefi Vur, Keskin Nişancı, Mahalle Kapışması), ikinci basış yinelemez, etkinlikler listede ▶ Başlat ile durur.
// Test hocasıyla geçici veri kurar ve siler. Kullanım: node scripts/beceri-deneme-testi.mjs [--etiket v0.86.0]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.86.0'), 'beceri-deneme')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4202/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
const PAKET = 'TEST-BOT Deneme Paketi'

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('kod', '__etkinlik_oyun')
  for (const d of data ?? []) {
    await hoca.from('etkinlikler').delete().eq('course_id', d.id)
    await hoca.from('questions').delete().eq('subject_id', d.subject_id)
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4202', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
let tarayici
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  // Etkinlik alanı ilk açılışta kurulur: önce sayfa açılır, sonra paket eklenir
  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const b = await tarayici.newContext({ viewport: { width: 1280, height: 900 } })
  await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
  const s = await b.newPage()
  const hatalar = []
  s.on('pageerror', (e) => hatalar.push(e.message))
  await s.goto(`${BASE}#/panel/etkinlik/oyun`)
  await s.locator('[data-denetim="beceri-denemesi"]').waitFor({ timeout: 20000 })
  // Etkinlik alanı sayfa yüklenirken kurulur; gecikirse bir süre beklenir
  let alan = null
  for (let i = 0; i < 20 && !alan; i++) {
    alan = (await hoca.from('courses').select('id, subject_id').eq('kod', '__etkinlik_oyun').limit(1)).data?.[0] ?? null
    if (!alan) await bekle(500)
  }
  if (!alan) throw new Error(`etkinlik alanı kurulmadı; sayfa: ${(await s.locator('body').innerText()).slice(0, 300)}`)
  denetle('kart Oyunlar sayfasında görünür', true)
  denetle('paket yokken düğme kapalı ve uyarı var', (await s.getByRole('button', { name: 'Üç oyunu hazırla' }).isDisabled()) && (await s.getByText(/soruluk bir paket yükle/).count()) === 1)

  await hoca.from('questions').insert(Array.from({ length: 8 }, (_, i) => ({ subject_id: alan.subject_id, soru: `Deneme sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 30, ek: { paket: PAKET }, olusturuldu: new Date(Date.now() + i).toISOString() })))
  await s.getByRole('button', { name: /Paketleri yenile/ }).click()
  await s.getByLabel('Deneme için soru paketi').selectOption(PAKET)
  await s.getByRole('button', { name: 'Üç oyunu hazırla' }).click()
  await s.getByText(/3 etkinlik eklendi/).waitFor({ timeout: 10000 })
  const { data: satirlar } = await hoca.from('etkinlikler').select('ad, paket, mod, adet').eq('course_id', alan.id).order('sira')
  denetle('üç etkinlik kuruldu (okçuluk, nişancı, kapışma), seçilen paketle', satirlar?.length === 3 && satirlar.map((x) => x.mod).join() === 'okculuk,nisan,kavga' && satirlar.every((x) => x.paket === PAKET && x.adet === 8), JSON.stringify(satirlar))
  denetle('listede üç ▶ Başlat düğmesi', (await s.getByRole('button', { name: /Başlat/ }).count()) === 3)
  await s.screenshot({ path: join(CIKTI, '1-kart.png'), fullPage: false })
  await s.getByRole('button', { name: 'Üç oyunu hazırla' }).click()
  await s.getByText(/zaten var/).waitFor({ timeout: 10000 })
  const { count } = await hoca.from('etkinlikler').select('id', { count: 'exact', head: true }).eq('course_id', alan.id)
  denetle('ikinci basış etkinlikleri yinelemez', count === 3, String(count))
  await s.setViewportSize({ width: 390, height: 844 })
  await bekle(500)
  denetle('telefonda yatay taşma yok', await s.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await s.locator('[data-denetim="beceri-denemesi"]').screenshot({ path: join(CIKTI, '2-kart-telefon.png') })
  denetle('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '))
} finally {
  await tarayici?.close()
  await temizle().catch(() => {})
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
  try {
    execSync(`taskkill /F /T /PID ${sunucu.pid}`, { stdio: 'ignore' })
  } catch {
    sunucu.kill()
  }
}
process.exit(sonuclar.some((x) => !x.gecti) ? 1 : 0)
