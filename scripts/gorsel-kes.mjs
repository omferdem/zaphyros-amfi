#!/usr/bin/env node
// Gemini görsellerini keser ve uygulamanın kullandığı adlara çevirir.
//   gorsel-ham/ogrenci-N-tablo.png  (2x2: koşu, halat, düşüş, sevinç) -> ogrenci-N-kos|cek|dus|sevin.webp
//   gorsel-ham/kahraman-N-tablo.png (3 sütun: vur, düş, sevin)        -> kahraman-N-vur|dus|sevin.webp
//   gorsel-ham/ejderha-tablo.png    (2 sütun: kükre, ateş)            -> ejderha-kukre|ates.webp
//   gorsel-ham/hoca-tablo.png       (2x2: normal, mutlu, zıplar, üzgün) -> hoca-normal|mutlu|ziplar|uzgun.webp
//   gorsel-ham/arka-*.png                                             -> arka-*.webp (1920x1080; arka-kule-gok 1080x1920)
//   diğer tekil nesneler (dag-*, kule-*)                              -> arka planı şeffaf, kırpılmış .webp
// Her çalıştırmada klasör baştan taranır. Çıktı: public/gorseller. Kontrol sayfası: denetim/<etiket>/gorsel-kontrol.html
//
//
// v0.77 seti (UI_TABLOLARI, UI_TEKILLER): düz beyaz zeminli arayüz ve oyun tabloları. Tablo bütün olarak temizlenir,
// her parça ağırlık merkezinin düştüğü hücreye verilir (ızgarayı taşan kol, konfeti, yıldız kesilmez).
//
// Kullanım: node scripts/gorsel-kes.mjs [--etiket v0.67] [--ham gorsel-ham] [--yalniz "^(ui-|kavga)"]
// --yalniz verilirse yalnız adı desene uyan ham dosyalar işlenir; var olan çıktılara dokunulmaz.

import sharp from 'sharp'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (ad, v) => {
  const i = process.argv.indexOf(`--${ad}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const ETIKET = arg('etiket', 'v0.67')
const HAM = join(KOK, arg('ham', 'gorsel-ham'))
const CIKTI = join(KOK, 'public', 'gorseller')
const KONTROL = join(KOK, 'denetim', ETIKET)
mkdirSync(CIKTI, { recursive: true })
mkdirSync(KONTROL, { recursive: true })

const TABLOLAR = [
  { desen: /^ogrenci-(\d+)-tablo\.png$/, sutun: 2, satir: 2, adlar: (n) => [`ogrenci-${n}-kos`, `ogrenci-${n}-cek`, `ogrenci-${n}-dus`, `ogrenci-${n}-sevin`] },
  { desen: /^kahraman-(\d+)-tablo\.png$/, sutun: 3, satir: 1, adlar: (n) => [`kahraman-${n}-vur`, `kahraman-${n}-dus`, `kahraman-${n}-sevin`] },
  { desen: /^(ejderha)-tablo\.png$/, sutun: 2, satir: 1, adlar: () => ['ejderha-kukre', 'ejderha-ates'] },
  { desen: /^(hoca)-tablo\.png$/, sutun: 2, satir: 2, adlar: () => ['hoca-normal', 'hoca-mutlu', 'hoca-ziplar', 'hoca-uzgun'] },
  { desen: /^(hoca-kel|hoca-kadin-kapali|hoca-kadin-acik)-tablo\.png$/, sutun: 2, satir: 2, adlar: (n) => [`${n}-normal`, `${n}-mutlu`, `${n}-ziplar`, `${n}-uzgun`] },
]

let esik = 232
const acikBeyaz = (r, g, b) => r > esik && g > esik && b > esik
/** Zemin gölgesi olan tek nesneler için daha düşük beyaz eşiği (açık gri gölge de silinir) */
const ESIKLER = { 'kale-asker': 196 }
/** Arka planı beyaz olmayan, ayrılamayan görseller üretilmez; uygulama yedek poza düşer */
const ATLA = new Set(['ogrenci-8-tirman'])
const koyu = (r, g, b) => r < 60 && g < 60 && b < 60

/** RGBA ham tamponu; kenarlardaki ince koyu ayırıcı şeritleri kırpar. */
async function oku(girdi) {
  const { data, info } = await sharp(girdi).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}

function kirpKoyuKenar({ data, w, h }) {
  const oran = (kes) => {
    let k = 0
    let n = 0
    for (const [x, y] of kes) {
      const i = (y * w + x) * 4
      if (koyu(data[i], data[i + 1], data[i + 2])) k++
      n++
    }
    return k / n
  }
  let ust = 0
  let alt = h - 1
  let sol = 0
  let sag = w - 1
  const satir = (y) => Array.from({ length: w }, (_, x) => [x, y])
  const sutun = (x) => Array.from({ length: h }, (_, y) => [x, y])
  while (ust < h / 4 && oran(satir(ust)) > 0.5) ust++
  while (alt > (h * 3) / 4 && oran(satir(alt)) > 0.5) alt--
  while (sol < w / 4 && oran(sutun(sol)) > 0.5) sol++
  while (sag > (w * 3) / 4 && oran(sutun(sag)) > 0.5) sag--
  // ince çizginin anti-alias kenarı için 2 px pay
  ust = Math.min(h - 1, ust > 0 ? ust + 2 : ust)
  sol = Math.min(w - 1, sol > 0 ? sol + 2 : sol)
  alt = Math.max(0, alt < h - 1 ? alt - 2 : alt)
  sag = Math.max(0, sag < w - 1 ? sag - 2 : sag)
  const yw = sag - sol + 1
  const yh = alt - ust + 1
  const yeni = Buffer.alloc(yw * yh * 4)
  for (let y = 0; y < yh; y++) data.copy(yeni, y * yw * 4, ((ust + y) * w + sol) * 4, ((ust + y) * w + sol + yw) * 4)
  return { data: yeni, w: yw, h: yh }
}

/** Kenardan başlayarak bağlantılı beyaz alanı şeffaf yapar (karakterin içindeki beyaz kalır), kenarı 1 px yumuşatır. */
function beyaziSil({ data, w, h }) {
  const ziyaret = new Uint8Array(w * h)
  const yigin = []
  const dene = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const p = y * w + x
    if (ziyaret[p]) return
    const i = p * 4
    if (!acikBeyaz(data[i], data[i + 1], data[i + 2]) && !koyu(data[i], data[i + 1], data[i + 2]) && data[i + 3] > 0) return
    if (koyu(data[i], data[i + 1], data[i + 2]) && !(x < 3 || y < 3 || x >= w - 3 || y >= h - 3)) return
    ziyaret[p] = 1
    yigin.push(p)
  }
  for (let x = 0; x < w; x++) {
    dene(x, 0)
    dene(x, h - 1)
  }
  for (let y = 0; y < h; y++) {
    dene(0, y)
    dene(w - 1, y)
  }
  while (yigin.length) {
    const p = yigin.pop()
    const x = p % w
    const y = (p - x) / w
    dene(x + 1, y)
    dene(x - 1, y)
    dene(x, y + 1)
    dene(x, y - 1)
  }
  for (let p = 0; p < w * h; p++) if (ziyaret[p]) data[p * 4 + 3] = 0
  // 1 px yumuşatma: şeffafla komşu olan opak pikseller yarı saydam olur
  const kopya = Buffer.from(data)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x
      if (kopya[p * 4 + 3] === 0) continue
      if (kopya[(p - 1) * 4 + 3] === 0 || kopya[(p + 1) * 4 + 3] === 0 || kopya[(p - w) * 4 + 3] === 0 || kopya[(p + w) * 4 + 3] === 0) data[p * 4 + 3] = 140
    }
  }
  return { data, w, h }
}

/** Karakterden kopuk küçük artıkları (komşu hücreden taşan parçalar) siler: en büyük bileşenin %4'ünden küçük olanlar atılır. */
function artikTemizle({ data, w, h }) {
  const etiket = new Int32Array(w * h)
  const alanlar = [0]
  let sayac = 0
  for (let p0 = 0; p0 < w * h; p0++) {
    if (etiket[p0] || data[p0 * 4 + 3] <= 40) continue
    sayac++
    let alan = 0
    const yigin = [p0]
    etiket[p0] = sayac
    while (yigin.length) {
      const p = yigin.pop()
      alan++
      const x = p % w
      const y = (p - x) / w
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
        const q = ny * w + nx
        if (!etiket[q] && data[q * 4 + 3] > 40) {
          etiket[q] = sayac
          yigin.push(q)
        }
      }
    }
    alanlar.push(alan)
  }
  const en = Math.max(...alanlar)
  for (let p = 0; p < w * h; p++) if (etiket[p] && alanlar[etiket[p]] < en * 0.04) data[p * 4 + 3] = 0
  return { data, w, h }
}

function sinirKutusu({ data, w, h }) {
  let x0 = w
  let y0 = h
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 }
}

async function yaz(rgba, ad, { kare = true } = {}) {
  const kutu = sinirKutusu(artikTemizle(rgba))
  if (!kutu) throw new Error(`${ad}: boş görsel`)
  const kesit = sharp(rgba.data, { raw: { width: rgba.w, height: rgba.h, channels: 4 } }).extract({ left: kutu.x0, top: kutu.y0, width: kutu.x1 - kutu.x0 + 1, height: kutu.y1 - kutu.y0 + 1 })
  if (kare) {
    // 512x512: ayaklar aynı taban çizgisinde (y=496), yatayda ortalı
    const ic = await kesit.resize({ width: 480, height: 480, fit: 'inside' }).png().toBuffer()
    const m = await sharp(ic).metadata()
    await sharp({ create: { width: 512, height: 512, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: ic, left: Math.round((512 - m.width) / 2), top: 496 - m.height }])
      .webp({ quality: 85, alphaQuality: 90 })
      .toFile(join(CIKTI, `${ad}.webp`))
  } else {
    await kesit.resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85, alphaQuality: 90 }).toFile(join(CIKTI, `${ad}.webp`))
  }
}

const uretilen = []
const uyari = []
const YALNIZ = arg('yalniz', '')
const dosyalar = readdirSync(HAM).filter((f) => f.toLowerCase().endsWith('.png') && (!YALNIZ || new RegExp(YALNIZ).test(f)))

const sira = (on, ...son) => son.map((x) => `${on}-${x}`)
const KAVGA_POZLARI = ['bekle', 'yumruk', 'tekme', 'salto', 'yere', 'zafer']
/** tuval: kare çıktının kenarı; ortak: bütün parçalar aynı ölçekle küçülür (poz setleri) ve alta hizalanır; delik: orta beyazı da sil */
const UI_TABLOLARI = [
  { desen: /^kavga-(\d)-tablo\.png$/, sutun: 3, satir: 2, tuval: 480, ortak: true, adlar: (n) => sira(`kavga-${n}`, ...KAVGA_POZLARI) },
  { desen: /^ui-maskot-tablo\.png$/, sutun: 3, satir: 2, tuval: 320, ortak: true, adlar: () => sira('ui-maskot', 'bekliyor', 'el', 'dusunuyor', 'kutluyor', 'uzgun', 'goz') },
  { desen: /^ui-tepki-tablo\.png$/, sutun: 3, satir: 2, tuval: 128, adlar: () => sira('ui-tepki', 'begen', 'guluyor', 'saskin', 'dusunuyor', 'alkis', 'kalp') },
  { desen: /^ui-dugme-tablo\.png$/, sutun: 3, satir: 1, tuval: 160, adlar: () => sira('ui-dugme', 'parmak', 'soru', 'sikildim') },
  { desen: /^ui-enerji-tablo\.png$/, sutun: 4, satir: 1, tuval: 128, adlar: () => sira('ui-enerji', 'pil', 'kalp', 'yildiz', 'bos') },
  { desen: /^ui-kupa-madalya-tablo\.png$/, sutun: 4, satir: 1, tuval: 256, adlar: () => ['ui-kupa', 'ui-madalya-altin', 'ui-madalya-gumus', 'ui-madalya-bronz'] },
  { desen: /^ui-takim-tablo\.png$/, sutun: 5, satir: 2, tuval: 192, adlar: () => sira('ui-takim', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10) },
  { desen: /^ui-bos-tablo\.png$/, sutun: 3, satir: 1, tuval: 320, adlar: () => sira('ui-bos', 'akis', 'liste', 'baglanti') },
  { desen: /^ui-kapak-1-tablo\.png$/, sutun: 4, satir: 2, tuval: 320, adlar: () => sira('ui-kapak', 'takim', 'halat', 'hoca', 'sonkalan', 'roket', 'zombi', 'merdiven', 'ejderha') },
  { desen: /^ui-kapak-2-tablo\.png$/, sutun: 4, satir: 2, tuval: 320, adlar: () => sira('ui-kapak', 'kule', 'kale', 'orman', 'okculuk', 'dart', 'nisan', 'kavga', 'zirve') },
  { desen: /^ui-rozet-tablo\.png$/, sutun: 4, satir: 2, tuval: 192, adlar: () => sira('ui-rozet', 'ilk-dogru', 'seri', 'hizli', 'lider', 'donus', 'sessiz', 'soru', 'yoklama') },
  { desen: /^ui-avatar-tablo\.png$/, sutun: 4, satir: 4, tuval: 128, adlar: () => sira('ui-avatar', 'aslan', 'kartal', 'yunus', 'kaplan', 'panda', 'tilki', 'baykus', 'kurt', 'penguen', 'ahtapot', 'kelebek', 'kaplumbaga', 'ay', 'gunes', 'yildirim', 'yaprak') },
  { desen: /^ui-cerceve-tablo\.png$/, sutun: 4, satir: 1, tuval: 256, delik: true, adlar: () => sira('ui-cerceve', 'bronz', 'gumus', 'altin', 'elmas') },
]
/** Tek görseller ve en uzun kenar (kırpılmış, kare olmayan) */
const UI_TEKILLER = {
  'ui-zapoot': 256, 'ui-oyunlar': 256, 'ui-quiz': 256, 'ui-podyum': 384, 'ui-yoklama': 384, 'ui-bitti-ders': 384, 'ui-bitti-etkinlik': 384,
  'ok-yay': 384, 'kavga-yildiz': 256, 'nisan-balon-kirmizi': 256, 'nisan-balon-mavi': 256, 'nisan-balon-yesil': 256, 'nisan-balon-altin': 256,
  'nisan-ufo-drone': 256, 'nisan-teneke': 256, 'nisan-patlama': 320,
}
/** Arka planlar: şeffaflaştırılmaz, WebP 78 */
const UI_ARKALAR = ['arka-sokak', 'ui-arka-lobi', 'ui-arka-panel']

/** Parçanın içinde kapalı kalan zemin boşlukları (kol arası, bacak arası, halkanın ortası): ham görseldeki başlangıç noktaları */
const UI_DELIKLER = {
  'ok-yay': [[442, 118]],
  'kavga-yildiz': [[688, 274], [811, 261], [504, 265], [210, 506], [468, 784]],
  'ui-maskot-tablo': [[652, 303], [225, 305], [1069, 305], [573, 661], [646, 726], [1083, 726]],
  'ui-bos-tablo': [[95, 443], [1098, 423], [1235, 429]],
}
function delikleriAc(g, noktalar = []) {
  for (const [x0, y0] of noktalar) {
    const yigin = [y0 * g.w + x0]
    while (yigin.length) {
      const p = yigin.pop()
      const i = p * 4
      if (g.data[i + 3] === 0 || !(g.data[i] > 238 && g.data[i + 1] > 238 && g.data[i + 2] > 238)) continue
      g.data[i + 3] = 0
      const x = p % g.w
      if (x > 0) yigin.push(p - 1)
      if (x < g.w - 1) yigin.push(p + 1)
      if (p >= g.w) yigin.push(p - g.w)
      if (p < g.w * (g.h - 1)) yigin.push(p + g.w)
    }
  }
  return g
}

/** Bağlı parçaları etiketler (alfa > 40) */
function parcalar({ data, w, h }) {
  const etiket = new Int32Array(w * h)
  const liste = []
  for (let p0 = 0; p0 < w * h; p0++) {
    if (etiket[p0] || data[p0 * 4 + 3] <= 40) continue
    const no = liste.length + 1
    const b = { no, alan: 0, tx: 0, ty: 0 }
    const yigin = [p0]
    etiket[p0] = no
    while (yigin.length) {
      const p = yigin.pop()
      const x = p % w
      const y = (p - x) / w
      b.alan++
      b.tx += x
      b.ty += y
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          const q = ny * w + nx
          if (!etiket[q] && data[q * 4 + 3] > 40) {
            etiket[q] = no
            yigin.push(q)
          }
        }
      }
    }
    liste.push(b)
  }
  return { etiket, liste }
}

/** Görselin ortasındaki kapalı beyaz alanı (çerçeve deliği) şeffaf yapar */
function delikAc({ data, w, h }) {
  const gorulen = new Uint8Array(w * h)
  const yigin = [Math.floor(h / 2) * w + Math.floor(w / 2)]
  while (yigin.length) {
    const p = yigin.pop()
    if (gorulen[p]) continue
    const i = p * 4
    if (data[i + 3] > 0 && !(data[i] > 225 && data[i + 1] > 225 && data[i + 2] > 225)) continue
    gorulen[p] = 1
    data[i + 3] = 0
    const x = p % w
    if (x > 0) yigin.push(p - 1)
    if (x < w - 1) yigin.push(p + 1)
    if (p >= w) yigin.push(p - w)
    if (p < w * (h - 1)) yigin.push(p + w)
  }
}

const kesitAl = ({ data, w, h }, k) =>
  sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left: k.x0, top: k.y0, width: k.x1 - k.x0 + 1, height: k.y1 - k.y0 + 1 })

async function uiTablo(f, t, n) {
  const g = delikleriAc(beyaziSil(await oku(join(HAM, f))), UI_DELIKLER[f.replace(/\.png$/i, '')])
  const { etiket, liste } = parcalar(g)
  const hucreler = Array.from({ length: t.sutun * t.satir }, () => new Set())
  for (const b of liste) {
    if (b.alan < 12) continue
    const c = Math.min(t.sutun - 1, Math.floor((b.tx / b.alan / g.w) * t.sutun))
    const r = Math.min(t.satir - 1, Math.floor((b.ty / b.alan / g.h) * t.satir))
    hucreler[r * t.sutun + c].add(b.no)
  }
  const parca = []
  for (const [i, kume] of hucreler.entries()) {
    if (!kume.size) throw new Error(`${f}: ${i + 1}. hücre boş`)
    const data = Buffer.from(g.data)
    for (let p = 0; p < g.w * g.h; p++) if (!etiket[p] || !kume.has(etiket[p])) data[p * 4 + 3] = 0
    const k = sinirKutusu({ data, w: g.w, h: g.h })
    const en = k.x1 - k.x0 + 1
    const boy = k.y1 - k.y0 + 1
    const kes = await oku(await kesitAl({ data, w: g.w, h: g.h }, k).png().toBuffer())
    if (t.delik) delikAc(kes)
    parca.push({ kes, en, boy })
  }
  const enBuyuk = Math.max(...parca.map((x) => Math.max(x.en, x.boy)))
  const adlar = t.adlar(n)
  for (const [i, x] of parca.entries()) {
    const ic = Math.round(t.tuval * 0.94)
    const olcek = ic / (t.ortak ? enBuyuk : Math.max(x.en, x.boy))
    const buf = await sharp(x.kes.data, { raw: { width: x.en, height: x.boy, channels: 4 } })
      .resize({ width: Math.max(1, Math.round(x.en * olcek)), height: Math.max(1, Math.round(x.boy * olcek)) })
      .png()
      .toBuffer()
    const m = await sharp(buf).metadata()
    const pay = Math.round((t.tuval - ic) / 2)
    await sharp({ create: { width: t.tuval, height: t.tuval, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: buf, left: Math.round((t.tuval - m.width) / 2), top: t.ortak ? t.tuval - pay - m.height : Math.round((t.tuval - m.height) / 2) }])
      .webp({ quality: 82, alphaQuality: 90 })
      .toFile(join(CIKTI, `${adlar[i]}.webp`))
    uretilen.push(adlar[i])
  }
}

for (const f of dosyalar) {
  const ui = UI_TABLOLARI.map((t) => ({ t, m: f.match(t.desen) })).find((x) => x.m)
  if (ui) {
    await uiTablo(f, ui.t, ui.m[1])
    continue
  }
  const kisa = f.replace(/\.png$/i, '')
  if (UI_ARKALAR.includes(kisa)) {
    await sharp(join(HAM, f)).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 78 }).toFile(join(CIKTI, `${kisa}.webp`))
    uretilen.push(kisa)
    continue
  }
  if (UI_TEKILLER[kisa]) {
    const g = delikleriAc(beyaziSil(await oku(join(HAM, f))), UI_DELIKLER[kisa])
    await kesitAl(g, sinirKutusu(g)).resize({ width: UI_TEKILLER[kisa], height: UI_TEKILLER[kisa], fit: 'inside' }).webp({ quality: 82, alphaQuality: 90 }).toFile(join(CIKTI, `${kisa}.webp`))
    uretilen.push(kisa)
    continue
  }
  const tablo = TABLOLAR.map((t) => ({ t, m: f.match(t.desen) })).find((x) => x.m)
  if (tablo) {
    const { t, m } = tablo
    const adlar = t.adlar(m[1])
    const tam = await oku(join(HAM, f))
    const hw = Math.floor(tam.w / t.sutun)
    const hh = Math.floor(tam.h / t.satir)
    for (let r = 0; r < t.satir; r++) {
      for (let c = 0; c < t.sutun; c++) {
        const ad = adlar[r * t.sutun + c]
        const hucre = await oku(await sharp(join(HAM, f)).extract({ left: c * hw, top: r * hh, width: hw, height: hh }).png().toBuffer())
        try {
          await yaz(beyaziSil(kirpKoyuKenar(hucre)), ad)
          uretilen.push(ad)
        } catch (e) {
          uyari.push(e.message)
        }
      }
    }
    continue
  }
  const ad = f.replace(/\.png$/i, '')
  if (ATLA.has(ad)) {
    uyari.push(`${ad}: atlandı (arka plan ayrılamıyor), yedek poz kullanılır`)
    continue
  }
  if (ad.startsWith('arka-')) {
    const dikey = ad === 'arka-kule-gok'
    await sharp(join(HAM, f)).resize(dikey ? 1080 : 1920, dikey ? 1920 : 1080, { fit: 'cover' }).webp({ quality: 82 }).toFile(join(CIKTI, `${ad}.webp`))
    uretilen.push(ad)
    continue
  }
  try {
    esik = ESIKLER[ad] ?? 232
    await yaz(beyaziSil(await oku(join(HAM, f))), ad, { kare: false })
    esik = 232
    uretilen.push(ad)
  } catch (e) {
    uyari.push(e.message)
  }
}

// Kontrol sayfası: her görsel koyu ve açık zeminde
const kart = (ad) => `<figure><div class="z k"><img src="../../public/gorseller/${ad}.webp"></div><div class="z a"><img src="../../public/gorseller/${ad}.webp"></div><figcaption>${ad}</figcaption></figure>`
writeFileSync(
  join(KONTROL, 'gorsel-kontrol.html'),
  `<!doctype html><meta charset="utf-8"><title>Görsel kontrol</title><style>body{margin:0;background:#222;font:12px sans-serif;color:#ddd}main{display:grid;grid-template-columns:repeat(auto-fill,300px);gap:10px;padding:10px}figure{margin:0}.z{height:150px;display:inline-block;width:148px;text-align:center}.k{background:#0b1030}.a{background:#f4f4f4}img{max-width:100%;max-height:150px}</style><main>${uretilen.map(kart).join('')}</main>`,
)
console.log(`${uretilen.length} görsel üretildi`)
if (uyari.length) console.log('Uyarılar:\n' + uyari.join('\n'))
