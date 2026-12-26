// Kare bulmaca (saf fonksiyonlar, testli): soru bankasındaki tek kelimelik cevaplardan ızgara kurar. Kelimeler sırayla sorulur;
// her kelime gizli akışta bir "fikir" adımıdır. Yeni tablo ve RPC yoktur.
import { KAHOOT_ISARETI, adaGoreHafta, bulmacaPaketiMi } from './gecis'
import { paketAdi } from './paket'
import type { Soru } from './tipler'

export interface Kelime {
  /** Izgaraya yazılan hâli: büyük harf, şapkasız, boşluksuz */
  kelime: string
  ipucu: string
}
export interface Yer extends Kelime {
  /** Kutudaki numara (aynı kutudan başlayan iki kelime aynı numarayı paylaşır) */
  no: number
  yatay: boolean
  x: number
  y: number
}
export interface Izgara {
  en: number
  boy: number
  /** Sorulma sırasıyla: her kelime kendinden öncekilerden en az biriyle kesişir */
  kelimeler: Yer[]
}

export const EN_AZ_KELIME = 4
export const EN_COK_KELIME = 100
export const KELIME_SAYILARI = [6, 8, 10, 12]
export const KELIME_SURELERI = [20, 30, 45, 60]
const EN_KISA = 3
const EN_UZUN = 13
/** Adım metni veritabanında 300 harfle sınırlıdır; kalanı başlık ve desen kullanır */
const IPUCU_SINIRI = 210
/** 12 kelimeye kadar projeksiyonda en okunaklı ızgara; fazlasında oran korunarak büyür */
const EN_GENIS = 17
const EN_YUKSEK = 11

export function izgaraSiniri(kac: number): { en: number; boy: number } {
  if (kac <= 12) return { en: EN_GENIS, boy: EN_YUKSEK }
  const olcek = Math.sqrt(kac / 12)
  return { en: Math.ceil(EN_GENIS * olcek), boy: Math.ceil(EN_YUKSEK * olcek) }
}

const SAPKALI: Record<string, string> = { Â: 'A', Î: 'İ', Û: 'U', Ô: 'O' }
/** Izgaraya yazılacak hâl. İçinde harften başka bir şey (boşluk, rakam, tire) varsa null: tek kelime değildir. */
export function kelimeYap(metin: string): string | null {
  const m = metin.trim().replace(/[.!?]$/, '').toLocaleUpperCase('tr').replace(/[ÂÎÛÔ]/g, (h) => SAPKALI[h])
  return /^\p{Lu}+$/u.test(m) && m.length >= EN_KISA && m.length <= EN_UZUN ? m : null
}

const DUZ: Record<string, string> = { İ: 'I', Ş: 'S', Ğ: 'G', Ü: 'U', Ö: 'O', Ç: 'C' }
/** Karşılaştırma hâli: Türkçe klavyesi olmayan telefon da "SEPTISIZM" yazıp bilebilsin */
export const sadelestir = (metin: string): string =>
  metin
    .toLocaleUpperCase('tr')
    .replace(/[ÂÎÛÔ]/g, (h) => SAPKALI[h])
    .replace(/[İŞĞÜÖÇ]/g, (h) => DUZ[h])
    .replace(/[^\p{Lu}]/gu, '')

/** Haftanın sorularından bulmacaya uyanlar; bulmaca için yazılmış paket öne gelir, aynı kelime bir kez alınır. */
export function haftaninKelimeleri(sorular: Soru[], hafta: number | null): Kelime[] {
  const benim = sorular.filter((s) => hafta === null || adaGoreHafta(paketAdi(s)) === hafta)
  const sirali = [...benim].sort((a, b) => Number(bulmacaPaketiMi(paketAdi(b))) - Number(bulmacaPaketiMi(paketAdi(a))))
  return ayikla(sirali.map((s) => ({ kelime: s.dogru, ipucu: s.soru })))
}

/** Hocanın yazdığı satırlar: "kelime: ipucu" */
export const satirlardanKelimeler = (metin: string): Kelime[] =>
  ayikla(
    metin.split('\n').flatMap((s) => {
      const i = s.search(/[:=]/)
      return i > 0 ? [{ kelime: s.slice(0, i), ipucu: s.slice(i + 1) }] : []
    }),
  )

export function ayikla(adaylar: Kelime[]): Kelime[] {
  const gorulen = new Set<string>()
  const sonuc: Kelime[] = []
  for (const a of adaylar) {
    const kelime = kelimeYap(a.kelime)
    const ipucu = a.ipucu.replace(/\s+/g, ' ').trim()
    if (!kelime || !ipucu || ipucu.length > IPUCU_SINIRI || gorulen.has(kelime)) continue
    // Cevabı içinde geçen ipucu bulmacada soru olmaz; sözcük sözcük bakılır ("hak ile" içinde AKIL aranmaz)
    if (ipucu.split(/[^\p{L}\p{M}]+/u).some((s) => sadelestir(s).startsWith(sadelestir(kelime)))) continue
    gorulen.add(kelime)
    sonuc.push({ kelime, ipucu })
  }
  return sonuc
}

type Konulan = Omit<Yer, 'no'>
const hucreAnahtari = (x: number, y: number) => `${x},${y}`

/** Kelime buraya konabilir mi? Kesişme sayısı; konamıyorsa -1. Yan yana gelip anlamsız kelime oluşturan yerler elenir. */
function uyum(harfler: Map<string, string>, k: string, x: number, y: number, yatay: boolean): number {
  const [dx, dy] = yatay ? [1, 0] : [0, 1]
  if (harfler.has(hucreAnahtari(x - dx, y - dy)) || harfler.has(hucreAnahtari(x + dx * k.length, y + dy * k.length))) return -1
  let kesisme = 0
  for (let i = 0; i < k.length; i++) {
    const [hx, hy] = [x + dx * i, y + dy * i]
    const h = harfler.get(hucreAnahtari(hx, hy))
    if (h === undefined) {
      if (harfler.has(hucreAnahtari(hx + dy, hy + dx)) || harfler.has(hucreAnahtari(hx - dy, hy - dx))) return -1
    } else if (h === k[i]) kesisme++
    else return -1
  }
  return kesisme
}

function dene(kelimeler: Kelime[], kac: number, rastgele: () => number): Konulan[] {
  const { en: enSinir, boy: boySinir } = izgaraSiniri(kac)
  const harfler = new Map<string, string>()
  const konulan: Konulan[] = []
  let [x0, y0, x1, y1] = [0, 0, -1, -1]
  const koy = (k: Kelime, x: number, y: number, yatay: boolean) => {
    ;[...k.kelime].forEach((h, i) => harfler.set(hucreAnahtari(x + (yatay ? i : 0), y + (yatay ? 0 : i)), h))
    konulan.push({ ...k, x, y, yatay })
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x + (yatay ? k.kelime.length - 1 : 0))
    y1 = Math.max(y1, y + (yatay ? 0 : k.kelime.length - 1))
  }
  const kalan = [...kelimeler]
  koy(kalan.shift()!, 0, 0, true)
  // Yerleşmeyen kelime, sonradan konanlarla kesişebilir: hiçbiri yerleşmeyene dek yeniden bakılır
  for (let ilerledi = true; ilerledi && konulan.length < kac; ) {
    ilerledi = false
    for (let s = 0; s < kalan.length && konulan.length < kac; s++) {
      const k = kalan[s]
      let enIyi: { x: number; y: number; yatay: boolean; puan: number } | null = null
      for (const [anahtar, harf] of harfler) {
        const [hx, hy] = anahtar.split(',').map(Number)
        for (let i = 0; i < k.kelime.length; i++) {
          if (k.kelime[i] !== harf) continue
          for (const yatay of [true, false]) {
            const [x, y] = yatay ? [hx - i, hy] : [hx, hy - i]
            const en = Math.max(x1, x + (yatay ? k.kelime.length - 1 : 0)) - Math.min(x0, x) + 1
            const boy = Math.max(y1, y + (yatay ? 0 : k.kelime.length - 1)) - Math.min(y0, y) + 1
            if (en > enSinir || boy > boySinir) continue
            const kesisme = uyum(harfler, k.kelime, x, y, yatay)
            if (kesisme < 1) continue
            const puan = kesisme * 20 - (en * boy) / 8 + rastgele()
            if (!enIyi || puan > enIyi.puan) enIyi = { x, y, yatay, puan }
          }
        }
      }
      if (!enIyi) continue
      koy(k, enIyi.x, enIyi.y, enIyi.yatay)
      kalan.splice(s--, 1)
      ilerledi = true
    }
  }
  return konulan.map((k) => ({ ...k, x: k.x - x0, y: k.y - y0 }))
}

/** En çok `kac` kelimelik ızgara; birbirine bağlanan en az EN_AZ_KELIME kelime yoksa null */
export function izgaraKur(kelimeler: Kelime[], kac: number, rastgele: () => number = Math.random): Izgara | null {
  if (kelimeler.length < EN_AZ_KELIME) return null
  const hedefKac = Math.min(Math.max(EN_AZ_KELIME, Math.round(kac)), EN_COK_KELIME, kelimeler.length)
  let secilen: Konulan[] = []
  let alan = Infinity
  const deneme = hedefKac > 20 ? 30 : 60
  for (let d = 0; d < deneme; d++) {
    const karisik = kelimeler
      .map((k) => ({ k, r: rastgele() }))
      .sort((a, b) => a.r - b.r)
      .map((x) => x.k)
    const t = dene(karisik, hedefKac, rastgele)
    const a = Math.max(...t.map((k) => k.x + (k.yatay ? k.kelime.length : 1))) * Math.max(...t.map((k) => k.y + (k.yatay ? 1 : k.kelime.length)))
    if (t.length > secilen.length || (t.length === secilen.length && a < alan)) {
      secilen = t
      alan = a
    }
    if (hedefKac > 12 && secilen.length >= hedefKac && d >= 14) break
  }
  if (secilen.length < EN_AZ_KELIME) return null
  // Numaralar soldan sağa, yukarıdan aşağıya
  const baslar = [...new Set(secilen.map((k) => k.y * 1000 + k.x))].sort((a, b) => a - b)
  const yerler = secilen.map((k) => ({ ...k, no: baslar.indexOf(k.y * 1000 + k.x) + 1 }))
  return {
    en: Math.max(...yerler.map((k) => k.x + (k.yatay ? k.kelime.length : 1))),
    boy: Math.max(...yerler.map((k) => k.y + (k.yatay ? 1 : k.kelime.length))),
    kelimeler: yerler,
  }
}

export const hucreleri = (k: Pick<Yer, 'x' | 'y' | 'yatay' | 'kelime'>): { x: number; y: number; harf: string }[] =>
  [...k.kelime].map((harf, i) => ({ x: k.x + (k.yatay ? i : 0), y: k.y + (k.yatay ? 0 : i), harf }))

/** Sırası gelince önceki kelimelerden görünen harfler; bilinmeyen kutu "·" */
export function desen(izgara: Izgara, sira: number): string {
  const acik = new Set(izgara.kelimeler.slice(0, sira).flatMap((k) => hucreleri(k).map((h) => hucreAnahtari(h.x, h.y))))
  return hucreleri(izgara.kelimeler[sira])
    .map((h) => (acik.has(hucreAnahtari(h.x, h.y)) ? h.harf : '·'))
    .join('')
}

/** Telefon doğruyu hemen söyleyebilsin diye cevabın özeti metne konur; cevabın kendisi telefona gitmez. */
export function ozetle(metin: string): string {
  let h = 0x811c9dc5
  for (const c of `zapedu:${sadelestir(metin)}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193)
  return (h >>> 0).toString(36)
}

const BASLIK = '🧩 Kare bulmaca'
export interface BulmacaAdimi {
  no: number
  yatay: boolean
  desen: string
  ipucu: string
  ozet: string
}
export const adimMetni = (izgara: Izgara, sira: number): string => {
  const k = izgara.kelimeler[sira]
  return `${BASLIK}\n${k.no} ${k.yatay ? 'soldan sağa' : 'yukarıdan aşağı'}, ${k.kelime.length} harf\n${desen(izgara, sira)}\n${k.ipucu}\n#${ozetle(k.kelime)}`
}
export function bulmacaOku(adim: { tur: string; soru?: string | null } | null | undefined): BulmacaAdimi | null {
  if (adim?.tur !== 'fikir' || !adim.soru?.startsWith(`${BASLIK}\n`)) return null
  const m = /^[^\n]+\n(\d+) (soldan|yukarıdan)[^\n]*\n([^\n]+)\n([\s\S]+)\n#(\w+)$/.exec(adim.soru)
  return m && { no: Number(m[1]), yatay: m[2] === 'soldan', desen: m[3], ipucu: m[4], ozet: m[5] }
}

export interface KelimeSonucu {
  yazan: number
  bilen: number
}
/** Bir kelimeye kaç telefon yazdı, kaçı bildi (telefon birden çok deneyebilir) */
export function kelimeSonucu(kelime: string, katkilar: { kisi: string; metin: string }[]): KelimeSonucu {
  const dogru = sadelestir(kelime)
  return {
    yazan: new Set(katkilar.map((k) => k.kisi)).size,
    bilen: new Set(katkilar.filter((k) => sadelestir(k.metin) === dogru).map((k) => k.kisi)).size,
  }
}
/** Dersteki telefonların yarısı bilince kelime açılır; telefon sayısı bilinmiyorsa yazanlara bakılır */
export const hedef = (cevrimici: number, yazan: number) => Math.max(1, Math.ceil(Math.max(cevrimici, yazan) / 2))
/** Kelimeyi sınıf mı buldu? Yazanların en az yarısı bildiyse */
export const sinifBuldu = (s: KelimeSonucu | undefined) => !!s && s.bilen > 0 && s.bilen * 2 >= s.yazan

const ONEK = `${KAHOOT_ISARETI} Durak Bulmaca `
// Ad "⚡ Durak " ile başlar: ders bulmaca açıkken biterse veritabanı (0098) kalınan adıma kendisi döner
export const bulmacaAkisOneki = (oturumId: string) => `${ONEK}${oturumId} `
export const bulmacaAkisAdi = (oturumId: string, simdi: number) => `${bulmacaAkisOneki(oturumId)}${simdi}`
export const bulmacaAkisiMi = (ad: string | null | undefined): boolean => !!ad && ad.startsWith(ONEK)
/** Kumandanın istek RPC'si yalnız bildiği türleri geçirir; bulmaca bu paket adıyla istenir */
export const BULMACA_ISTEGI = `${KAHOOT_ISARETI} kare bulmaca`

/** Veritabanındaki bulmaca_sonucu (0101) satırı: dersteki bir öğrenci ve yazdığı kelimeler (yazma sırasıyla) */
export interface BulmacaKisisi {
  ad: string
  tam: string | null
  no: string | null
  cevaplar: { a: string; m: string; z: string }[]
}
export interface KarneSatiri {
  ad: string
  tam: string | null
  no: string | null
  bilinen: number
  deneme: number
  /** Kelime sırasıyla: bildiyse kaçıncı denemede, bilemediyse 0, yazmadıysa null */
  hucreler: (number | null)[]
}
export interface KelimeKarnesi {
  id: string
  kelime: string
  yazan: number
  bilen: number
  /** Bilenler, bilme sırasıyla */
  bilenler: string[]
  /** En çok yazılan yanlışlar */
  yanlislar: { metin: string; n: number }[]
}
/** Kim ne kadar çözdü: öğrenciler başarı sırasıyla (eşitlikte az deneyen önde), kelimeler bulmaca sırasıyla */
export function bulmacaKarnesi(kelimeler: { id: string; kelime: string }[], kisiler: BulmacaKisisi[]): { kisiler: KarneSatiri[]; kelimeler: KelimeKarnesi[]; katilan: number } {
  const satirlar = kisiler.map((k): KarneSatiri => {
    const hucreler = kelimeler.map((w) => {
      const benim = k.cevaplar.filter((c) => c.a === w.id)
      return benim.length === 0 ? null : benim.findIndex((c) => sadelestir(c.m) === sadelestir(w.kelime)) + 1
    })
    const idler = new Set(kelimeler.map((w) => w.id))
    return { ad: k.ad, tam: k.tam, no: k.no, hucreler, bilinen: hucreler.filter((h) => !!h).length, deneme: k.cevaplar.filter((c) => idler.has(c.a)).length }
  })
  satirlar.sort((a, b) => b.bilinen - a.bilinen || Number(b.deneme > 0) - Number(a.deneme > 0) || a.deneme - b.deneme || (a.tam ?? a.ad).localeCompare(b.tam ?? b.ad, 'tr'))
  const kelimeSatirlari = kelimeler.map((w): KelimeKarnesi => {
    const dogru = sadelestir(w.kelime)
    const bilen: { ad: string; z: string }[] = []
    const yanlis = new Map<string, { metin: string; n: number }>()
    let yazan = 0
    for (const k of kisiler) {
      const benim = k.cevaplar.filter((c) => c.a === w.id)
      if (benim.length > 0) yazan++
      const d = benim.find((c) => sadelestir(c.m) === dogru)
      if (d) bilen.push({ ad: k.ad, z: d.z })
      for (const c of benim) {
        const s = sadelestir(c.m)
        if (s === dogru || !s) continue
        const y = yanlis.get(s) ?? { metin: c.m.toLocaleUpperCase('tr'), n: 0 }
        yanlis.set(s, { ...y, n: y.n + 1 })
      }
    }
    bilen.sort((a, b) => a.z.localeCompare(b.z))
    return { id: w.id, kelime: w.kelime, yazan, bilen: bilen.length, bilenler: bilen.map((b) => b.ad), yanlislar: [...yanlis.values()].sort((a, b) => b.n - a.n).slice(0, 3) }
  })
  return { kisiler: satirlar, kelimeler: kelimeSatirlari, katilan: satirlar.filter((s) => s.deneme > 0).length }
}

const csvHucre = (s: string | number) => {
  // Hücre formül gibi başlamasın (Excel)
  const m = String(s).replace(/^([=+\-@])/, "'$1")
  return /[";\n]/.test(m) ? `"${m.replaceAll('"', '""')}"` : m
}
/** Karne tablosu: öğrenci başına satır, kelime başına sütun (Doğru / Yanlış / boş) */
export function karneCsv(karne: ReturnType<typeof bulmacaKarnesi>): string {
  const baslik = ['No', 'Ad Soyad', 'Bildiği', 'Deneme', ...karne.kelimeler.map((k) => k.kelime)]
  const satirlar = karne.kisiler.map((k) => [k.no ?? '', k.tam ?? k.ad, k.bilinen, k.deneme, ...k.hucreler.map((h) => (h === null ? '' : h > 0 ? 'Doğru' : 'Yanlış'))])
  return [baslik, ...satirlar].map((s) => s.map(csvHucre).join(';')).join('\n')
}
