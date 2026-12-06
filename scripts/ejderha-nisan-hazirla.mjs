#!/usr/bin/env node
// Ejderha nişan görselleri (v0.94): gorsel-ham/ejderha-nisan.png, -kor.png, -yaralandi.png (1600x1200, beyaz zemin) AYNI kırpma
// kutusuyla şeffaf .webp yapılır (üçü birebir aynı ölçüde), bölge çokgenleri (scripts/ejderha-bolgeler.json, ham piksel) kırpma
// kutusuna göre 0-1'e çevrilip src/lib/ejderhaBolgeleri.ts içine yazılır ve kontrol görüntüsü üretilir.
// Kullanım: node scripts/ejderha-nisan-hazirla.mjs [--etiket v0.94] [--yaz]   (--yaz olmadan yalnız kontrol görüntüsü)
import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const ETIKET = arg('etiket', 'v0.94')
const YAZ = process.argv.includes('--yaz')
const DOSYALAR = ['ejderha-nisan', 'ejderha-nisan-kor', 'ejderha-nisan-yaralandi']
const W = 1600
const H = 1200

/** Köşelerden beyaz zemin taşırılır (taşkın dolgu); kenar yumuşatılır */
async function sekilsiz(ad) {
  const { data } = await sharp(join(KOK, 'gorsel-ham', `${ad}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const rgba = Buffer.from(data)
  const beyaz = (i) => rgba[i] >= 236 && rgba[i + 1] >= 236 && rgba[i + 2] >= 236
  const gor = new Uint8Array(W * H)
  const yigin = []
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) yigin.push(y * W + x)
  while (yigin.length) {
    const p = yigin.pop()
    if (gor[p] || !beyaz(p * 4)) continue
    gor[p] = 1
    const x = p % W
    const y = (p - x) / W
    if (x > 0) yigin.push(p - 1)
    if (x < W - 1) yigin.push(p + 1)
    if (y > 0) yigin.push(p - W)
    if (y < H - 1) yigin.push(p + W)
  }
  let x0 = W, y0 = H, x1 = 0, y1 = 0
  for (let p = 0; p < W * H; p++) {
    if (gor[p]) {
      rgba[p * 4 + 3] = 0
    } else {
      const x = p % W
      const y = (p - x) / W
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return { rgba, kutu: { x0, y0, x1, y1 } }
}

const isler = []
for (const ad of DOSYALAR) isler.push({ ad, ...(await sekilsiz(ad)) })
const PAD = 6
const kutu = {
  x0: Math.max(0, Math.min(...isler.map((j) => j.kutu.x0)) - PAD),
  y0: Math.max(0, Math.min(...isler.map((j) => j.kutu.y0)) - PAD),
  x1: Math.min(W - 1, Math.max(...isler.map((j) => j.kutu.x1)) + PAD),
  y1: Math.min(H - 1, Math.max(...isler.map((j) => j.kutu.y1)) + PAD),
}
const kw = kutu.x1 - kutu.x0 + 1
const kh = kutu.y1 - kutu.y0 + 1
console.log('ortak kırpma kutusu', kutu, `${kw}x${kh}`, isler.map((j) => `${j.ad}: ${JSON.stringify(j.kutu)}`).join(' | '))

const json = JSON.parse(readFileSync(join(KOK, 'scripts', 'ejderha-bolgeler.json'), 'utf8'))
mkdirSync(join(KOK, 'denetim', ETIKET), { recursive: true })

// Kontrol görüntüsü: ilk görselin üstüne her bölge ayrı renkte, öncelik sırasıyla (üstteki önce görünür)
const SIRA = ['goz', 'kalp', 'kafa', 'kanat', 'kuyruk', 'govde']
const katman = [...SIRA].reverse().map((b) => {
  const pts = json.bolgeler[b].map(([x, y]) => `${x},${y}`).join(' ')
  return `<polygon points="${pts}" fill="${json.renkler[b]}" fill-opacity="0.38" stroke="${json.renkler[b]}" stroke-width="4"/>`
}).join('')
const etiket = SIRA.map((b) => {
  const p = json.bolgeler[b]
  const cx = p.reduce((t, q) => t + q[0], 0) / p.length
  const cy = p.reduce((t, q) => t + q[1], 0) / p.length
  return `<text x="${cx}" y="${cy}" font-size="40" font-family="sans-serif" font-weight="bold" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${b.toUpperCase()}</text>`
}).join('')
const taban = await sharp(join(KOK, 'gorsel-ham', 'ejderha-nisan.png')).toBuffer()
const birlesik = await sharp(taban)
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${katman}${etiket}<rect x="${kutu.x0}" y="${kutu.y0}" width="${kw}" height="${kh}" fill="none" stroke="#000" stroke-dasharray="14 10" stroke-width="3"/></svg>`) }])
  .png()
  .toBuffer()
await sharp(birlesik).resize({ width: 1280 }).png().toFile(join(KOK, 'denetim', ETIKET, 'ejderha-bolgeler.png'))
console.log('kontrol görüntüsü: denetim/' + ETIKET + '/ejderha-bolgeler.png')

if (YAZ) {
  for (const j of isler) {
    await sharp(j.rgba, { raw: { width: W, height: H, channels: 4 } })
      .extract({ left: kutu.x0, top: kutu.y0, width: kw, height: kh })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(join(KOK, 'public', 'gorseller', `${j.ad}.webp`))
  }
  const norm = (p) => p.map(([x, y]) => [Math.round(((x - kutu.x0) / kw) * 10000) / 10000, Math.round(((y - kutu.y0) / kh) * 10000) / 10000])
  const cikti = Object.fromEntries(SIRA.map((b) => [b, norm(json.bolgeler[b])]))
  writeFileSync(
    join(KOK, 'src', 'lib', 'ejderhaBolgeleri.ts'),
    `// OTOMATİK ÜRETİLDİ: scripts/ejderha-nisan-hazirla.mjs (scripts/ejderha-bolgeler.json + ortak kırpma kutusu). Elle düzenleme.\n// Görsel: public/gorseller/ejderha-nisan*.webp (${kw}x${kh} px, üç varyant aynı ölçüde). Koordinatlar görselin 0-1 aralığındadır.\nexport const EJDERHA_GORSEL_EN = ${kw}\nexport const EJDERHA_GORSEL_BOY = ${kh}\n/** Öncelik sırasıyla: göz > kalp > kafa > kanat > kuyruk > gövde (boyun gövdeye dahildir) */\nexport const EJDERHA_COKGENLERI: Record<'goz' | 'kalp' | 'kafa' | 'kanat' | 'kuyruk' | 'govde', [number, number][]> = ${JSON.stringify(cikti)}\n`,
  )
  console.log('yazıldı: public/gorseller/ejderha-nisan*.webp ve src/lib/ejderhaBolgeleri.ts')
}
