#!/usr/bin/env node
// Sınıf filmi denetimi: uydurma veriyle film üretir, dört ekran boyunda her sahnede taşma, tuşlar ve hareketsiz kip bakılır.
// Veritabanı kullanmaz. Kullanım: node scripts/film-testi.mjs [--etiket v0.136.0]
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const i = process.argv.indexOf('--etiket')
const CIKTI = join(process.cwd(), 'denetim', i > 0 ? process.argv[i + 1] : 'film', 'film')
mkdirSync(CIKTI, { recursive: true })
let kalan = 0
const denetle = (ad, gecti, not = '') => {
  if (!gecti) kalan++
  if (!gecti || !ad.startsWith('  ')) console.log(gecti ? 'GEÇTİ' : 'KALDI', ad.trim(), not)
}

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { filmVerisi, filmSahneleri } = await vite.ssrLoadModule('/src/lib/sinifFilmi.ts')
const { filmHtml } = await vite.ssrLoadModule('/src/lib/filmHtml.ts')

const UZUN = 'Aşağıdakilerden hangisi, kötülük probleminin mantıksal biçimine karşı Alvin Plantinga tarafından geliştirilen özgür irade savunmasının temel iddiasını, ahlaki kötülük ile doğal kötülük ayrımını da dikkate alarak en doğru biçimde ifade eder?'
const SIK = 'Her şeye gücü yeten bir varlığın bile, özgür varlıkları yalnız iyiyi seçecek şekilde belirlemesi mantıksal olarak mümkün olmayabilir'
const BAS = Date.parse('2026-12-15T10:00:00Z')
const g = { oturumlar: [], cevaplar: [], katilimlar: [], sikildim: [], sorular: [] }
for (let s = 0; s < 20; s++) g.sorular.push(s === 1 ? { id: `q${s}`, soru: UZUN, dogru: SIK, yanlislar: [SIK + ' (I)', SIK + ' (II)', SIK + ' (III)'] } : { id: `q${s}`, soru: `Ontolojik delili ilk kez sistemli biçimde ortaya koyan düşünür kimdir (${s + 1})?`, dogru: 'Anselmus', yanlislar: ['Aquinas', 'Hume', 'Kant'] })
;['A', 'B', 'C', '1. Öğretim D', 'İkinci Öğretim E', 'F', 'G'].forEach((sube, n) => {
  g.oturumlar.push({ id: sube, sube, basladi: new Date(BAS).toISOString() })
  for (let k = 0; k < 25; k++) for (let s = 0; s < 20 - (n % 3) * 4; s++) g.cevaplar.push({ session_id: sube, question_id: `q${s}`, cihaz_id: `${sube}${k}`, dogru: k === 0 && n === 0 ? true : (k * 7 + s * 5 + n) % 24 < 3 + s * 1.2 + n * 0.4, sure_ms: 1240 + k * 90 + s * 11 })
  for (let b = 0; b < 9; b++) g.sikildim.push({ session_id: sube, zaman: new Date(BAS + (12 + ((b * b * 3 + n * 5) % 85)) * 60_000).toISOString() })
})
const veri = filmVerisi(g)
const film = { ders: 'Din Felsefesi I', donem: '6. hafta', tarih: '15 Aralık 2026 - 16 Aralık 2026', veri, sahneler: filmSahneleri(veri) }
const dosya = join(CIKTI, 'ornek-film.html')
writeFileSync(dosya, filmHtml(film))
await vite.close()

const tarayici = await chromium.launch()
const adres = pathToFileURL(dosya).href
async function boy(w, h, sakin) {
  const b = await tarayici.newContext({ viewport: { width: w, height: h }, reducedMotion: sakin ? 'reduce' : 'no-preference', offline: true })
  const s = await b.newPage()
  const hatalar = []
  s.on('pageerror', (e) => hatalar.push(e.message))
  await s.goto(adres)
  await s.waitForTimeout(sakin ? 100 : 3800)
  const ad = `${w}x${h}${sakin ? '-sakin' : ''}`
  const n = await s.locator('.sahne').count()
  let enKucuk = 1
  for (let k = 0; k < n; k++) {
    for (const asama of (await s.locator('.sahne.acik[data-rovans]').count()) ? ['', '-cevap'] : ['']) {
      if (asama) await s.keyboard.press('PageDown')
      const o = await s.evaluate(() => {
        const e = document.querySelector('.sahne.acik')
        const r = e.classList.contains('jenerik')
        const c = e.getBoundingClientRect()
        const disari = r ? [] : [...e.querySelectorAll('*')].filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.left < c.left - 1 || q.right > c.right + 1 || q.top < c.top - 1 || q.bottom > c.bottom + 1) }).map((x) => x.tagName + '.' + x.className)
        return { tur: e.dataset.tur, disari, o: +getComputedStyle(e).getPropertyValue('--o') || 1, punto: Math.min(...[...e.querySelectorAll('p,li,span,b')].filter((x) => x.offsetWidth && x.textContent.trim()).map((x) => parseFloat(getComputedStyle(x).fontSize))), sayfa: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight, hareket: document.getAnimations().length }
      })
      if (o.tur === 'sikildim') {
        const binen = await s.evaluate(() => { const l = [...document.querySelectorAll('.eksen span')].map((x) => x.getBoundingClientRect()); return l.filter((q, i) => i && q.left < l[i - 1].right + 2).length })
        denetle(`  ${ad}: eksen sayıları üst üste binmiyor`, binen === 0, String(binen))
      }
      enKucuk = Math.min(enKucuk, o.o)
      denetle(`  ${ad} ${k + 1} ${o.tur}${asama}: taşma yok`, !o.disari.length && !o.sayfa, o.disari.slice(0, 4).join(' '))
      denetle(`  ${ad} ${k + 1} ${o.tur}${asama}: okunur punto`, o.punto >= (w > 1100 ? 14 : 10), `${o.punto.toFixed(1)}px`)
      if (sakin) denetle(`  ${ad} ${o.tur}: hareket yok`, o.hareket === 0, String(o.hareket))
      if (!sakin) await s.waitForTimeout(o.tur === 'jenerik' ? 9000 : o.tur.startsWith('rovans') ? 60 : 2900)
      await s.screenshot({ path: join(CIKTI, `${ad}-${String(k + 1).padStart(2, '0')}-${o.tur}${asama}.png`) })
      if (asama && k % 2) await s.keyboard.press('b')
    }
    await s.keyboard.press('PageDown')
  }
  denetle(`${ad}: ${n} sahne, en küçük ölçek ${enKucuk}`, !hatalar.length, hatalar.join(' '))
  if (w === 1366 && sakin) {
    const yer = () => s.locator('.yer').textContent()
    const once = await yer()
    await s.keyboard.press('PageUp')
    const geri = await yer()
    await s.keyboard.press('ArrowLeft')
    denetle('PageUp ve ok geri gider', geri !== once && (await yer()) !== geri, `${once} > ${geri} > ${await yer()}`)
    await s.keyboard.press(' ')
    denetle('Boşluk duraklatır', (await s.locator('[data-is=dur]').textContent()) === 'Sürdür')
    await s.keyboard.press('f')
    await s.waitForTimeout(300)
    denetle('F tam ekran açar', await s.evaluate(() => !!document.fullscreenElement))
    for (let x = 0; x < 20; x++) await s.keyboard.press('ArrowRight')
    denetle('Rövanş sonucu jenerikte yazar', /sorunun \d tanesini/.test((await s.locator('#rovans-sonuc').textContent()) ?? ''), (await s.locator('#rovans-sonuc').textContent()) ?? '')
  }
  await b.close()
}
await Promise.all([boy(1366, 768, false), boy(1920, 1080, true), boy(1366, 768, true), boy(390, 844, true), boy(1024, 600, true)])
await tarayici.close()
console.log(kalan ? `${kalan} denetim kaldı` : 'Hepsi geçti')
process.exit(kalan ? 1 : 0)
