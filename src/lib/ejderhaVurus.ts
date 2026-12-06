// Ejderha savaşı ve Roket yarışı beceri aşaması: saf kurallar (ekran ve veritabanı bilmez).
// Ejderha: doğru bilen öğrenci telefonunda gezinen nişanı durdurup ejderhanın bir bölgesine ok atar; bölge hasarı belirler.
// Roket: doğru bilen öğrenci turbo ibresini yeşil bölgede durdurup ek itki kazanır.

/** Süre dolmadan atış yapılabilen en uzun süre (ms); sunucu da aynı sınırı kullanır (0073). */
import { EJDERHA_COKGENLERI } from './ejderhaBolgeleri'
export { EJDERHA_COKGENLERI }

export const VURUS_SURESI_MS = 12_000

/** Veritabanından gelen bir atış kaydı: b bölge (ejderha), g güç 0-100, o otomatik (süre doldu) */
export interface VurusKaydi {
  b?: string | null
  /** Sunucunun hesapladığı isabet noktası (0-1, ejderha görseli); eski kayıtlarda yok */
  x?: number | null
  y?: number | null
  g: number
  o: boolean
}

// ----------------------------------------------------------------------------------------------- Ejderha

export type EjderhaBolgesi = 'goz' | 'kalp' | 'kafa' | 'govde' | 'kanat' | 'kuyruk' | 'iska'

export interface BolgeBilgisi {
  ad: string
  carpan: number
  etiket: string
  renk: string
}

/** Öncelik sırasıyla (göz > kalp > kafa > kanat > kuyruk > gövde); çokgenler ejderhaBolgeleri.ts içindedir. */
export const EJDERHA_BOLGELERI: { anahtar: Exclude<EjderhaBolgesi, 'iska'>; bilgi: BolgeBilgisi }[] = [
  { anahtar: 'goz', bilgi: { ad: 'Göz', carpan: 3, etiket: '👁️ GÖZ! ×3', renk: '#fde047' } },
  { anahtar: 'kalp', bilgi: { ad: 'Kalp', carpan: 2.5, etiket: '💎 KALP! ×2,5', renk: '#67e8f9' } },
  { anahtar: 'kafa', bilgi: { ad: 'Kafa', carpan: 2, etiket: '🎯 KAFA! ×2', renk: '#fb923c' } },
  { anahtar: 'kanat', bilgi: { ad: 'Kanat', carpan: 1, etiket: 'Kanat ×1', renk: '#c4b5fd' } },
  { anahtar: 'kuyruk', bilgi: { ad: 'Kuyruk', carpan: 0.75, etiket: 'Kuyruk ×0,75', renk: '#94a3b8' } },
  { anahtar: 'govde', bilgi: { ad: 'Gövde', carpan: 1.25, etiket: 'Gövde ×1,25', renk: '#f472b6' } },
]

export const ISKA_CARPANI = 0.2
/** Süre dolunca otomatik atılan okun çarpanı üst sınırı (gücü kırılır) */
export const OTOMATIK_CARPAN = 0.8

/** Çokgen içinde nokta (ışın atma); veritabanındaki ozel.nokta_poligonda ile aynı algoritma. */
export function noktaCokgende(x: number, y: number, poly: readonly (readonly [number, number])[]): boolean {
  let icinde = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) icinde = !icinde
  }
  return icinde
}

/** Ejderha görselinde (0-1) bir nokta hangi bölgeye denk gelir. Sunucu aynı sonucu ozel.ejderha_bolge ile hesaplar. */
export function ejderhaBolgesi(x: number, y: number): EjderhaBolgesi {
  for (const b of EJDERHA_BOLGELERI) if (noktaCokgende(x, y, EJDERHA_COKGENLERI[b.anahtar])) return b.anahtar
  return 'iska'
}

/** Gezinen nişanın t (ms) anındaki konumu (0-1). Telefon çizer ve vuruşu bu fonksiyonla belirler. */
export function ejderhaNisani(ms: number): { x: number; y: number } {
  // Süre ilerledikçe hızlanır; iki küçük ek salınım yolu ezberlenmez kılar (0078 ozel.ejderha_nisani ile aynı formül)
  const u = ms * (1 + ms / 30000)
  return {
    x: 0.5 + 0.42 * Math.sin(u / 500) * Math.cos(u / 1800) + 0.06 * Math.sin(u / 290),
    y: 0.5 + 0.38 * Math.sin(u / 700 + 1.1) + 0.07 * Math.sin(u / 380),
  }
}

export function bolgeBilgisi(b: string | null | undefined): BolgeBilgisi {
  const k = EJDERHA_BOLGELERI.find((x) => x.anahtar === b)
  return k ? k.bilgi : { ad: 'Iska', carpan: ISKA_CARPANI, etiket: '💨 ISKA ×0,2', renk: '#fca5a5' }
}

/** Bir atışın hasar çarpanı. Kayıt yoksa (atış aşamasından önceki ya da atış yapmayan oyuncu) 1: oyun dengesi değişmez. */
export function ejderhaCarpani(k: VurusKaydi | null | undefined): number {
  if (!k) return 1
  const c = bolgeBilgisi(k.b).carpan
  return k.o ? Math.min(c, OTOMATIK_CARPAN) : c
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
