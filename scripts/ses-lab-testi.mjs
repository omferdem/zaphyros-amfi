#!/usr/bin/env node
// Ses laboratuvarı testi: her yeni ses çevrimdışı çizilir (sessiz değil, patlamıyor, efektler kısa), eski ve yeni düğmeler
// hatasız çalar. Sunucuya veri yazmaz. Kullanım: node scripts/ses-lab-testi.mjs [--etiket v0.82.0]
import { chromium } from '@playwright/test'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.82.0'), 'ses-lab')
mkdirSync(CIKTI, { recursive: true })
const BASE = 'http://localhost:4197/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4197', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
let tarayici
let olcumler = []
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  tarayici = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  const hatalar = []
  const s = await (await tarayici.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
  s.on('pageerror', (e) => hatalar.push(e.message))
  s.on('console', (m) => m.type() === 'error' && hatalar.push(m.text()))
  await s.goto(`${BASE}#/ses-lab`)
  await s.getByRole('heading', { name: 'Ses laboratuvarı' }).waitFor({ timeout: 15000 })
  const satirlar = s.locator('[data-ses]')
  const n = await satirlar.count()
  denetle('15 efekt ve 10 müzik tarzı listelenir', n === 25, String(n))
  for (let i = 0; i < 15; i++) {
    await satirlar.nth(i).getByRole('button', { name: /Eski/ }).first().click()
    await satirlar.nth(i).getByRole('button', { name: /Yeni/ }).first().click()
    await bekle(150)
  }
  for (let i = 15; i < n; i++) {
    await satirlar.nth(i).getByRole('button', { name: '▶ Eski' }).click()
    await bekle(700)
    await satirlar.nth(i).getByRole('button', { name: '▶ Yeni' }).click()
    await bekle(700)
  }
  await s.getByRole('button', { name: /son 5 saniyeyi dene/ }).click()
  await bekle(7500)
  await satirlar.nth(n - 1).getByRole('button', { name: '⏹ Yeni' }).click()
  await s.getByRole('button', { name: 'Sonuç vurgusu: çoğu bildi' }).click()
  await satirlar.nth(0).getByLabel('Yeni olsun').check()
  await satirlar.nth(1).getByLabel('Eski kalsın').check()
  const metin = await s.getByLabel('Seçimlerin metni').inputValue()
  denetle('seçimler metne yazılır', /Doğru cevap: yeni/.test(metin) && /Yanlış cevap: eski/.test(metin) && /Geri sayım: seçmedim/.test(metin))
  await s.reload()
  await s.getByRole('heading', { name: 'Ses laboratuvarı' }).waitFor()
  denetle('seçim yenileyince durur', await satirlar.nth(0).getByLabel('Yeni olsun').isChecked())
  await s.getByRole('button', { name: /Sesleri ölç/ }).click()
  await s.locator('[data-olcum="stinger:yanlis"]').waitFor({ timeout: 120000 })
  olcumler = await s.locator('[data-olcum]').evaluateAll((l) => l.map((e) => ({ ad: e.dataset.olcum, doruk: Number(e.dataset.doruk), sure: Number(e.dataset.sure) })))
  const efekt = olcumler.filter((o) => !o.ad.includes(':'))
  const muzik = olcumler.filter((o) => o.ad.startsWith('muzik:'))
  const listele = (l) => l.map((o) => `${o.ad} ${o.doruk}/${o.sure}`).join(', ')
  denetle('hiçbir ses sessiz değil', olcumler.every((o) => o.doruk > 0.01), listele(olcumler.filter((o) => o.doruk <= 0.01)))
  denetle('hiçbir ses patlamıyor (doruk 1 altında)', olcumler.every((o) => o.doruk < 1), listele(olcumler.filter((o) => o.doruk >= 1)))
  denetle('her efekt en çok 3 saniye', efekt.length === 15 && efekt.every((o) => o.sure <= 3), listele(efekt.filter((o) => o.sure > 3)))
  const ort = (l) => l.reduce((a, o) => a + o.doruk, 0) / l.length
  denetle('müzik efektlerden kısık', ort(muzik) < ort(efekt) * 0.75, `müzik ort. ${ort(muzik).toFixed(3)}, efekt ort. ${ort(efekt).toFixed(3)}`)
  await s.screenshot({ path: join(CIKTI, '1-genis.png') })
  await s.setViewportSize({ width: 360, height: 740 })
  await bekle(500)
  denetle('telefonda yatay taşma yok', await s.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await s.screenshot({ path: join(CIKTI, '2-telefon.png') })
  denetle('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '))
} finally {
  await tarayici?.close()
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify({ sonuclar, olcumler }, null, 2))
  console.log(olcumler.map((o) => `${o.ad}\t${o.doruk}\t${o.sure}`).join('\n'))
  try {
    execSync(`taskkill /F /T /PID ${sunucu.pid}`, { stdio: 'ignore' })
  } catch {
    sunucu.kill()
  }
}
process.exit(sonuclar.some((s) => !s.gecti) ? 1 : 0)
