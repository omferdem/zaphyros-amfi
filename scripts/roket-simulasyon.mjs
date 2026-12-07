#!/usr/bin/env node
// Roket pisti simülasyonu: sınıf doğruluğu x zorluk x 20 soru x 40 öğrenci x 500 koşu. roketHesapla (src/lib/roket.ts) kullanılır.
// Kullanım: node scripts/roket-simulasyon.mjs [--yaz denetim/v0.98/roket-simulasyon.md] [--oran kolay=1.1,orta=1.4,zor=1.8]
// Model: öğrencinin yeteneği sınıf doğruluğu etrafında normal dağılır (sd 0,15); doğru bilenin %30'u hızlı cevaplar (süre/3);
// turbo: mükemmel %12, iyi %20, hafif %25, tutmadı %33, süre doldu (bonus yok) %10. Gerçek sınıf verisi değil, kaba bir model.
import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'

const dizin = join(tmpdir(), 'roket-sim')
mkdirSync(dizin, { recursive: true })
const girdi = join(dizin, 'girdi.ts')
const kok = process.cwd().split(String.fromCharCode(92)).join('/')
writeFileSync(girdi, `export * from '${kok}/src/lib/roket'
export { ZORLUK } from '${kok}/src/lib/zorluk'
`)
const cikti = join(dizin, 'roket.mjs')
execSync(`npx esbuild "${girdi}" --bundle --format=esm --outfile="${cikti}" --log-level=error`, { stdio: 'inherit' })
const R = await import(pathToFileURL(cikti).href)
const Z = R.ZORLUK

const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const oranlar = { ...Z.roketOrani }
for (const p of String(arg('oran', '')).split(',').filter(Boolean)) {
  const [k, v] = p.split('=')
  oranlar[k] = Number(v)
}
Z.roketOrani.kolay = oranlar.kolay
Z.roketOrani.orta = oranlar.orta
Z.roketOrani.zor = oranlar.zor

let tohum = 12345
const rnd = () => ((tohum = (tohum * 1664525 + 1013904223) % 4294967296) / 4294967296)
const norm = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
const SORU = 20
const OGRENCI = 40
const KOSU = 500
const sorular = Array.from({ length: SORU }, (_, i) => ({ adim: `s${i}`, sira: i + 1, acildi: true }))

function turbo() {
  const x = rnd()
  if (x < 0.12) return { b: null, g: 100, o: false }
  if (x < 0.32) return { b: null, g: 75, o: false }
  if (x < 0.57) return { b: null, g: 50, o: false }
  if (x < 0.9) return { b: null, g: 15, o: false }
  return { b: null, g: 0, o: true }
}
function kos(dogruluk, zorluk) {
  const oyuncular = Array.from({ length: OGRENCI }, (_, k) => {
    const yet = Math.min(0.97, Math.max(0.05, dogruluk + 0.15 * norm()))
    const sonuc = []
    const hizli = []
    const atis = []
    for (let i = 0; i < SORU; i++) {
      const dogru = rnd() < yet
      sonuc.push(dogru ? 1 : 0)
      hizli.push(dogru && rnd() < 0.3 ? 1 : 0)
      atis.push(dogru ? turbo() : null)
    }
    return { ad: `O${k}`, sonuc, hizli, atis }
  })
  // Her soru sayısında ilk 3 bitirme: soru n açıkken durum
  let ilk3 = null
  let ilk = null
  for (let n = 1; n <= SORU; n++) {
    const acik = sorular.map((s, i) => ({ ...s, acildi: i < n }))
    const d = R.roketHesapla(acik, oyuncular.map((o) => ({ ad: o.ad, sonuc: o.sonuc.map((v, i) => (i < n ? v : null)), hizli: o.hizli, atis: o.atis })), zorluk, 'ilk3')
    if (ilk === null && d.bitirenler >= 1) ilk = n
    if (ilk3 === null && d.bitirenler >= 3) ilk3 = n
    if (ilk3 !== null) break
  }
  return { ilk, ilk3 }
}
const satirlar = []
const ozet = {}
for (const dogruluk of [0.35, 0.5, 0.65]) {
  for (const zorluk of ['kolay', 'orta', 'zor']) {
    const ilk3 = []
    const ilk = []
    let bitirmeyen = 0
    for (let k = 0; k < KOSU; k++) {
      const r = kos(dogruluk, zorluk)
      if (r.ilk3 === null || r.ilk3 === SORU) bitirmeyen++
      if (r.ilk3 !== null) ilk3.push(r.ilk3)
      if (r.ilk !== null) ilk.push(r.ilk)
    }
    const ort = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-')
    const med = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : '-')
    const onceden = KOSU - bitirmeyen
    const yuzde = ((onceden / KOSU) * 100).toFixed(0)
    ozet[`${Math.round(dogruluk * 100)}-${zorluk}`] = Number(yuzde)
    satirlar.push(`| %${Math.round(dogruluk * 100)} | ${zorluk} | ${R.roketHedefi(SORU, zorluk)} | ${med(ilk)} | ${med(ilk3)} (ort ${ort(ilk3)}) | %${yuzde} |`)
  }
}
const metin = `# Roket pisti simülasyonu (v0.98)\n\n${KOSU} koşu, ${OGRENCI} öğrenci, ${SORU} soru. Oran: kolay ${oranlar.kolay}, orta ${oranlar.orta}, zor ${oranlar.zor} itki/soru. Final sprint: son 3 soru x1,5.\n\n| Sınıf doğruluğu | Zorluk | Pist (itki) | İlk bitiş (soru, medyan) | İlk 3 bitiş (soru) | İlk 3 son sorudan önce bitirdi |\n|---|---|---|---|---|---|\n${satirlar.join('\n')}\n\nModel varsayımları: yetenek ~ N(doğruluk, 0,15); doğru bilenin %30'u hızlı; turbo mükemmel %12, iyi %20, hafif %25, tutmadı %33, süre doldu %10. Gerçek sınıf verisi değildir.\n`
console.log(metin)
const yaz = arg('yaz', '')
if (yaz) {
  mkdirSync(dirname(yaz), { recursive: true })
  writeFileSync(yaz, metin)
}
console.log('OZET', JSON.stringify(ozet))
