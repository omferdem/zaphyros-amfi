// Ejderha savaşı ve Roket yarışı beceri aşaması: saf kurallar (ekran ve veritabanı bilmez).
// Ejderha: doğru bilen öğrenci telefonunda gezinen nişanı durdurup ejderhanın bir bölgesine ok atar; bölge hasarı belirler.
// Roket: doğru bilen öğrenci turbo ibresini yeşil bölgede durdurup ek itki kazanır.

/** Süre dolmadan atış yapılabilen en uzun süre (ms); sunucu da aynı sınırı kullanır (0073). */
export const VURUS_SURESI_MS = 12_000

/** Veritabanından gelen bir atış kaydı: b bölge (ejderha), g güç 0-100, o otomatik (süre doldu) */
export interface VurusKaydi {
  b?: string | null
  g: number
  o: boolean
}

// ----------------------------------------------------------------------------------------------- Ejderha

export type EjderhaBolgesi = 'goz' | 'kalp' | 'kafa' | 'govde' | 'kanat' | 'kuyruk' | 'iska'

interface Elips {
  x: number
  y: number
  rx: number
  ry: number
}

export interface BolgeBilgisi {
  ad: string
  carpan: number
  etiket: string
  renk: string
  /** ejderha.webp üzerinde (0-1 aralığında, kare görsel) bölgeyi kaplayan elipsler */
  elipsler: Elips[]
}

/** Öncelik sırasıyla: küçük ve değerli bölgeler önce denenir. */
export const EJDERHA_BOLGELERI: { anahtar: Exclude<EjderhaBolgesi, 'iska'>; bilgi: BolgeBilgisi }[] = [
  { anahtar: 'goz', bilgi: { ad: 'Göz', carpan: 3, etiket: '👁️ GÖZ! ×3', renk: '#fde047', elipsler: [{ x: 0.2, y: 0.345, rx: 0.045, ry: 0.04 }] } },
  { anahtar: 'kalp', bilgi: { ad: 'Kalp', carpan: 2.5, etiket: '💎 KALP! ×2,5', renk: '#67e8f9', elipsler: [{ x: 0.31, y: 0.62, rx: 0.07, ry: 0.07 }] } },
  { anahtar: 'kafa', bilgi: { ad: 'Kafa', carpan: 2, etiket: '🎯 KAFA! ×2', renk: '#fb923c', elipsler: [{ x: 0.23, y: 0.4, rx: 0.14, ry: 0.13 }] } },
  { anahtar: 'kanat', bilgi: { ad: 'Kanat', carpan: 1, etiket: 'Kanat ×1', renk: '#c4b5fd', elipsler: [{ x: 0.69, y: 0.33, rx: 0.25, ry: 0.27 }, { x: 0.35, y: 0.22, rx: 0.15, ry: 0.16 }] } },
  { anahtar: 'kuyruk', bilgi: { ad: 'Kuyruk', carpan: 0.75, etiket: 'Kuyruk ×0,75', renk: '#94a3b8', elipsler: [{ x: 0.83, y: 0.68, rx: 0.14, ry: 0.2 }] } },
  { anahtar: 'govde', bilgi: { ad: 'Gövde', carpan: 1.25, etiket: 'Gövde ×1,25', renk: '#f472b6', elipsler: [{ x: 0.48, y: 0.7, rx: 0.3, ry: 0.22 }, { x: 0.3, y: 0.55, rx: 0.14, ry: 0.15 }] } },
]

export const ISKA_CARPANI = 0.4
/** Süre dolunca otomatik atılan okun çarpanı üst sınırı (gücü kırılır) */
export const OTOMATIK_CARPAN = 0.8

/** Nişan tolerans payı: parmak ucu kadar bir yarıçap */
const TOLERANS = 0.018

function icinde(e: Elips, x: number, y: number): boolean {
  const dx = (x - e.x) / (e.rx + TOLERANS)
  const dy = (y - e.y) / (e.ry + TOLERANS)
  return dx * dx + dy * dy <= 1
}

/** Ejderha görselinde (0-1, kare) bir nokta hangi bölgeye denk gelir. */
export function ejderhaBolgesi(x: number, y: number): EjderhaBolgesi {
  for (const b of EJDERHA_BOLGELERI) if (b.bilgi.elipsler.some((e) => icinde(e, x, y))) return b.anahtar
  return 'iska'
}

/** Gezinen nişanın t (ms) anındaki konumu (0-1). Telefon çizer ve vuruşu bu fonksiyonla belirler. */
export function ejderhaNisani(ms: number): { x: number; y: number } {
  return {
    x: 0.5 + 0.4 * Math.sin(ms / 640) * Math.cos(ms / 2300),
    y: 0.5 + 0.38 * Math.sin(ms / 870 + 1.1),
  }
}

export function bolgeBilgisi(b: string | null | undefined): BolgeBilgisi {
  const k = EJDERHA_BOLGELERI.find((x) => x.anahtar === b)
  return k ? k.bilgi : { ad: 'Iska', carpan: ISKA_CARPANI, etiket: '💨 ISKA ×0,4', renk: '#fca5a5', elipsler: [] }
}

/** Bir atışın hasar çarpanı. Kayıt yoksa (atış aşamasından önceki ya da atış yapmayan oyuncu) 1: oyun dengesi değişmez. */
export function ejderhaCarpani(k: VurusKaydi | null | undefined): number {
  if (!k) return 1
  const c = bolgeBilgisi(k.b).carpan
  return k.o ? Math.min(c, OTOMATIK_CARPAN) : c
}

/** Atışın ejderha üzerindeki yaklaşık hedef noktası (0-1): perde okun nereye saplanacağını buradan çizer. */
export function bolgeNoktasi(b: string | null | undefined, tohum: number): { x: number; y: number } {
  const k = EJDERHA_BOLGELERI.find((x) => x.anahtar === b)
  const e = k?.bilgi.elipsler[0] ?? { x: 0.5, y: 0.7, rx: 0.3, ry: 0.2 }
  const a = tohum * 2.399 // altın açı: aynı bölgedeki oklar üst üste binmesin
  const r = 0.55 * (0.4 + 0.6 * ((tohum * 0.618) % 1))
  return { x: e.x + Math.cos(a) * e.rx * r, y: e.y + Math.sin(a) * e.ry * r }
}

// ----------------------------------------------------------------------------------------------- Roket

/** Turbo ibresinin t (ms) anındaki konumu (0-100): sabit hızla gidip gelir, yeşil bölge ortadadır. */
export function turboKonumu(ms: number): number {
  const d = (ms % 1500) / 1500
  return Math.round((d < 0.5 ? d * 2 : (1 - d) * 2) * 100)
}

/** Konumdan atış gücü (0-100): ortadaki dar yeşil bölge 100. */
export function turboGucu(konum: number): number {
  const u = Math.abs(Math.max(0, Math.min(100, konum)) - 50)
  if (u <= 8) return 100
  if (u <= 18) return 75
  if (u <= 30) return 50
  return 15
}

export interface TurboDerecesi {
  etiket: string
  bonus: number
  mukemmel: boolean
}

/** Turbo gücünden ek itki: mükemmel +0,75, iyi +0,5, orta +0,25. Süre dolunca otomatik atış bonus vermez. */
export function turboDerecesi(guc: number, otomatik = false): TurboDerecesi {
  if (otomatik) return { etiket: '⏱️ Süre doldu', bonus: 0, mukemmel: false }
  if (guc >= 100) return { etiket: '🔥 MÜKEMMEL TURBO!', bonus: 0.75, mukemmel: true }
  if (guc >= 75) return { etiket: '⚡ İYİ TURBO', bonus: 0.5, mukemmel: false }
  if (guc >= 50) return { etiket: '💨 HAFİF TURBO', bonus: 0.25, mukemmel: false }
  return { etiket: '❌ TURBO TUTMADI', bonus: 0, mukemmel: false }
}
