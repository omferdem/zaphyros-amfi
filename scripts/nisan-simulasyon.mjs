#!/usr/bin/env node
// Keskin Nişancı insan modeli simülasyonu (v0.89.1): zorluk tablosunu (src/lib/nisan.ts NISAN_ZORLUK) gerçek öğrenci davranışına
// yakın bir modelle dener ve isabet oranını yazar. Veritabanına dokunmaz.
// Model: karar süresi lognormal (gerçek veri: ortanca 3,8 sn, p90 5,8 sn), hedef seçimi puana göre ağırlıklı, nişan hatası
// N(0, sigma) (varsayılan 2,5 birim), tepki gecikmesi 250 ms (hedefin hareketinin %30'u kadar önden nişan alınmaz), nefes tutma
// 700 ms, sallantı fazı rastgele. Kullanım: node scripts/nisan-simulasyon.mjs [--atis 10000] [--sigma 2.5]
import { execSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? Number(process.argv[i + 1]) : v
}
const ATIS = arg('atis', 10000)
const SIGMA = arg('sigma', 2.5)
const dizin = join(tmpdir(), 'nisan-sim')
mkdirSync(dizin, { recursive: true })
const cikti = join(dizin, 'nisan.mjs')
execSync(`npx esbuild src/lib/nisan.ts --bundle --format=esm --outfile="${cikti}" --log-level=error`, { stdio: 'inherit' })
const { NISAN_ZORLUK, nisanHedefleri, nisanIsabeti, nisanSallantisi } = await import(pathToFileURL(cikti).href)

let tohumKaynak = 12345
const rnd = () => {
  tohumKaynak = (tohumKaynak * 1664525 + 1013904223) >>> 0
  return tohumKaynak / 4294967296
}
const normal = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd())

for (const z of Object.keys(NISAN_ZORLUK)) {
  const t = NISAN_ZORLUK[z]
  let isabet = 0
  let oto = 0
  let toplamMs = 0
  let puan = 0
  for (let i = 0; i < ATIS; i++) {
    const tohum = 1 + Math.floor(rnd() * 999998)
    // Karar süresi: lognormal; süreye sığmazsa otomatik atış (puanı yarım, sallantı rastgele noktada)
    const karar = 3800 * Math.exp(0.33 * normal())
    const otomatik = karar > t.sure - 200
    const ms = otomatik ? t.sure : Math.round(karar)
    const hedefler = nisanHedefleri(tohum, ms, z)
    let x
    let y
    if (otomatik) {
      x = rnd() * 160
      y = rnd() * 90
    } else {
      // Puana göre ağırlıklı hedef; 250 ms gecikme: hareketin %30'u kadar geride
      const agirlik = hedefler.map((h) => h.puan)
      let u = rnd() * agirlik.reduce((a, b) => a + b, 0)
      let h = hedefler[0]
      for (let k = 0; k < hedefler.length; k++) {
        u -= agirlik[k]
        if (u <= 0) {
          h = hedefler[k]
          break
        }
      }
      const yon = h.no % 2 === 1 ? -1 : 1
      const hiz = h.hiz
      const gecikme = 0.3 * hiz * 0.25
      const s = nisanSallantisi(ms + Math.floor(rnd() * 3000), 700, z)
      x = h.x - yon * gecikme + normal() * SIGMA + s.x
      y = h.y + normal() * SIGMA + s.y
    }
    const v = nisanIsabeti(tohum, ms, x, y, [], z)
    if (v) {
      isabet++
      puan += v.puan * (otomatik ? 0.5 : 1)
    }
    if (otomatik) oto++
    toplamMs += ms
  }
  console.log(`${z.padEnd(5)} sure ${t.sure / 1000} sn: isabet %${((100 * isabet) / ATIS).toFixed(1)}, otomatik %${((100 * oto) / ATIS).toFixed(1)}, ort. süre ${(toplamMs / ATIS / 1000).toFixed(2)} sn, ort. puan ${(puan / ATIS).toFixed(1)}`)
}
