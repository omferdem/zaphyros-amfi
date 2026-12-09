#!/usr/bin/env node
// Perde sahnelerinin kare hızı ölçümü: oyun provasını (sahte öğrenciler) üretim derlemesinde açar, her oyunda 10 sn kare sayar.
// Veritabanına hiç dokunmaz (supabase.co istekleri engellenir), giriş gerektirmez.
// Kullanım: node scripts/fps-testi.mjs [--kok <kaynak klasörü>] [--oyun roket,zombi] [--n 60,100] [--cpu 1] [--sn 10] [--json cikti.json]
// Penceresiz ama ekran kartıyla çizer (yeni headless + D3D11): arkada kalan pencere kare hızını saniyede 1'e düşürüp ölçümü bozuyordu.
import { chromium } from '@playwright/test'
import { build, preview } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const KOK = resolve(arg('kok', '.'))
const OYUNLAR = arg('oyun', 'orman,zombi,roket,ejderha,arena,kule,kale,halat,merdiven,hoca,okculuk,dart,nisan,kavga').split(',')
const SAYILAR = arg('n', '60,100').split(',').map(Number)
const CPU = Number(arg('cpu', '1'))
const SN = Number(arg('sn', '10'))
const PORT = 4300 + Math.floor(Math.random() * 400)

const sayfaAdi = 'fps-gecici.html'
const girisAdi = 'fps-gecici.tsx'
const cikti = join(KOK, 'dist-fps')
writeFileSync(join(KOK, sayfaAdi), `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="./${girisAdi}"></script></body></html>`)
writeFileSync(
  join(KOK, girisAdi),
  `import { createRoot } from 'react-dom/client'
import './src/index.css'
import { ayarlariYukle } from './src/lib/ayarlar'
ayarlariYukle().then(async () => {
  const { default: OyunProvasi } = await import('./src/bilesenler/OyunProvasi')
  const oyun = new URLSearchParams(location.search).get('oyun') as never
  createRoot(document.getElementById('root')!).render(<OyunProvasi kapat={() => {}} baslangic={oyun} />)
})
`,
)

const ayar = { root: KOK, base: './', configFile: false, logLevel: 'error', plugins: [react(), tailwindcss()] }
let sunucu
let tarayici
const sonuclar = []
try {
  await build({ ...ayar, build: { outDir: cikti, emptyOutDir: true, rollupOptions: { input: join(KOK, sayfaAdi) } } })
  sunucu = await preview({ ...ayar, build: { outDir: cikti }, preview: { port: PORT, strictPort: true } })
  tarayici = await chromium.launch({
    channel: 'chromium',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
  })
  for (const oyun of OYUNLAR) {
    for (const n of SAYILAR) {
      const baglam = await tarayici.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
      const sayfa = await baglam.newPage()
      const hatalar = []
      sayfa.on('pageerror', (e) => hatalar.push(e.message))
      await sayfa.route(/supabase\.co/, (r) => r.abort())
      await sayfa.goto(`http://localhost:${PORT}/${sayfaAdi}?oyun=${oyun}`)
      const ac = sayfa.getByTitle('Prova denetimlerini aç')
      const sayilar = sayfa.getByLabel('Sahte öğrenci sayısı')
      await ac.or(sayilar).first().waitFor({ timeout: 20000 })
      if (await ac.isVisible()) await ac.click({ force: true })
      await sayilar.getByRole('button', { name: String(n), exact: true }).click({ force: true })
      await sayfa.getByRole('button', { name: '▾ Çubuğu gizle' }).click({ force: true })
      // Prova lobiyle açılır: Başlat ve 5 saniyelik geri sayım ölçümden önce biter
      await sayfa.getByRole('button', { name: '▶ Başlat' }).click({ force: true, timeout: 3000 }).catch(() => {})
      await sayfa.waitForTimeout(6000)
      if (CPU > 1) {
        const cdp = await baglam.newCDPSession(sayfa)
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
      }
      await sayfa.waitForTimeout(2500)
      const o = await sayfa.evaluate(
        (ms) =>
          new Promise((bitti) => {
            const araliklar = []
            let son = performance.now()
            const bas = son
            const kare = (t) => {
              araliklar.push(t - son)
              son = t
              if (t - bas < ms) requestAnimationFrame(kare)
              else {
                const sirali = [...araliklar].sort((a, b) => a - b)
                bitti({
                  fps: Math.round((araliklar.length / (t - bas)) * 10000) / 10,
                  p95: Math.round(sirali[Math.floor(sirali.length * 0.95)]),
                  enUzun: Math.round(sirali[sirali.length - 1]),
                  oge: document.querySelectorAll('*').length,
                })
              }
            }
            requestAnimationFrame(kare)
          }),
        SN * 1000,
      )
      const satir = { oyun, n, ...o, hata: hatalar[0] ?? null }
      sonuclar.push(satir)
      console.log(`${oyun.padEnd(9)} n=${String(n).padStart(3)}  ${String(o.fps).padStart(5)} fps  p95 ${o.p95} ms  en uzun ${o.enUzun} ms  öğe ${o.oge}${satir.hata ? '  HATA ' + satir.hata : ''}`)
      await baglam.close()
    }
  }
} finally {
  await tarayici?.close()
  await sunucu?.close()
  rmSync(join(KOK, sayfaAdi), { force: true })
  rmSync(join(KOK, girisAdi), { force: true })
  rmSync(cikti, { recursive: true, force: true })
}
const json = arg('json', '')
if (json) {
  mkdirSync(dirname(resolve(json)), { recursive: true })
  writeFileSync(resolve(json), JSON.stringify({ cpu: CPU, sn: SN, sonuclar }, null, 1))
}
