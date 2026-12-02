#!/usr/bin/env node
// Menü okunurluk testi (v0.88): bembeyaz bir slaytın üstünde ⋯ menüsü ve ders sayacı paneli açılır; arka plan opak mı
// (computed alpha >= 0.97) ve menüdeki her metnin kontrastı en az 7:1 mi? Veri yazmaz; yalnız test hocasıyla giriş yapar.
// Kullanım: node scripts/menu-testi.mjs [--etiket v0.88.0]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.88.0'), 'menu')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4205/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
const DERS = 'TEST-BOT Menu'
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

/** Sayfada çalışır: verilen kutunun arka plan alfası ve içindeki metinlerin kontrastı */
function olc(secici) {
  const kutu = document.querySelector(secici)
  if (!kutu) return null
  // Tarayıcı modern renk biçimlerini (oklch, color-mix) döndürebilir: bir tuvale çizip RGBA okunur
  const tuval = document.createElement('canvas')
  tuval.width = tuval.height = 1
  const cx = tuval.getContext('2d', { willReadFrequently: true })
  const ayir = (c) => {
    cx.clearRect(0, 0, 1, 1)
    cx.fillStyle = '#000'
    cx.fillStyle = c
    cx.fillRect(0, 0, 1, 1)
    const d = cx.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2], d[3] / 255]
  }
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const oran = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
  const bg = ayir(getComputedStyle(kutu).backgroundColor)
  const filtre = getComputedStyle(kutu).backdropFilter
  const sonuc = { alfa: bg[3], blur: filtre && filtre !== 'none', enDusuk: 99, kotu: [] }
  const yaprak = [...kutu.querySelectorAll('*')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
  for (const e of yaprak) {
    const r = e.getBoundingClientRect()
    if (!r.width || !r.height) continue
    const cs = getComputedStyle(e)
    // Arka plan: elemanın kendi opak zemini yoksa menü zemini
    let zemin = bg
    for (let x = e; x && x !== kutu.parentElement; x = x.parentElement) {
      const c = ayir(getComputedStyle(x).backgroundColor)
      if (c[3] >= 0.97) {
        zemin = c
        break
      }
    }
    const yazi = ayir(cs.color)
    const o = oran(yazi, zemin)
    if (o < sonuc.enDusuk) sonuc.enDusuk = Math.round(o * 100) / 100
    if (o < 7) sonuc.kotu.push(`${e.textContent.trim().slice(0, 30)} ${o.toFixed(1)}`)
  }
  return sonuc
}

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4205', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
  const { data: ders } = await hoca.from('courses').insert({ ad: DERS, donem: 'TEST-MENU' }).select('id').single()
  const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Menü', yoklama_acik: false }).select('id').single()
  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const b = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
  await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
  const s = await b.newPage()
  const hatalar = []
  s.on('pageerror', (e) => hatalar.push(e.message))
  await s.goto(`${BASE}#/sahne/${o.id}`)
  await s.waitForTimeout(3500)
  // Bembeyaz bir slayt gibi: sayfanın üstündeki her şeyin altına tam ekran beyaz bir katman
  await s.evaluate(() => {
    const d = document.createElement('div')
    d.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:30'
    document.body.appendChild(d)
  })
  await s.locator('summary[title^="Yoklama, kod"]').click()
  await s.waitForTimeout(400)
  const m = await s.evaluate(olc, 'details[open] > div')
  denetle('⋯ menüsü arka planı opak', !!m && m.alfa >= 0.97 && !m.blur, JSON.stringify(m && { alfa: m.alfa, blur: m.blur }))
  denetle('⋯ menüsündeki metinlerin kontrastı en az 7:1', !!m && m.kotu.length === 0, `en düşük ${m?.enDusuk}; ${m?.kotu.slice(0, 4).join(' | ')}`)
  await s.screenshot({ path: join(CIKTI, '1-menu-beyaz-uzerinde.png') })
  await s.keyboard.press('Escape')
  await s.locator('summary[title^="Yoklama, kod"]').click().catch(() => {})
  // Ders sayacı paneli (araç çubuğundaki süre düğmesi)
  const sayac = s.getByRole('button', { name: /^\s*(⏱|\d+:\d+)/ }).first()
  if (await sayac.count()) {
    await sayac.click({ timeout: 3000 }).catch(() => {})
    await s.waitForTimeout(400)
    const p = await s.evaluate(olc, '.menu-paneli.absolute.w-72')
    if (p) {
      denetle('ders sayacı paneli opak ve okunur', p.alfa >= 0.97 && !p.blur && p.kotu.length === 0, JSON.stringify({ alfa: p.alfa, enDusuk: p.enDusuk, kotu: p.kotu.slice(0, 3) }))
      await s.screenshot({ path: join(CIKTI, '2-sayac-beyaz-uzerinde.png') })
    } else denetle('ders sayacı paneli açıldı', false, 'panel bulunamadı')
  } else denetle('ders sayacı düğmesi bulundu', false)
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
