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

/** Rota tohumunun üst sınırı (7 x 7 x 16 x 16 x 2 yönün 2'ye bölünmüş birleşimi): sunucu 0 ile bu değer arasında seçer */
export const NISAN_TOHUMU = 12544

/**
 * Gezinen nişanın t (ms) anındaki konumu (0-1). Telefon çizer ve vuruşu bu fonksiyonla belirler.
 * Her atışın kendi rotası vardır: sunucu beceri_baslat'ta bir tohum seçer ve ozel.ejderha_nisani (0080) ile aynı formülü kullanır.
 * Tohum yatay ve dikey salınım hızlarını, başlangıç evrelerini ve yatay yönü değiştirir; böylece iki atış aynı yolu izlemez.
 * Nişan süre ilerledikçe hızlanır (yaklaşık 1,4 kat başlar, 12. saniyede 2 kat).
 */
export function ejderhaNisani(ms: number, tohum = 0, hiz = 100): { x: number; y: number } {
  // Hız ayarı (0082): sunucu ms yerine ms * hiz / 100 ile hesaplar (yavaş 70, normal 100, hızlı 130)
  ms = Math.floor((ms * hiz) / 100)
  const s = Math.abs(Math.trunc(tohum)) % NISAN_TOHUMU
  const fx = 420 + (s % 7) * 35
  const fy = 600 + (Math.floor(s / 7) % 7) * 50
  const px = (Math.floor(s / 49) % 16) * 0.4
  const py = (Math.floor(s / 784) % 16) * 0.4
  const fx2 = 260 + (s % 5) * 25
  const fy2 = 340 + (Math.floor(s / 5) % 5) * 25
  const yon = s % 2 === 0 ? 1 : -1
  const u = ms * (1.4 + ms / 20000)
  return {
    x: 0.5 + yon * (0.42 * Math.sin(u / fx + px) * Math.cos(u / 1800) + 0.06 * Math.sin(u / fx2)),
    y: 0.5 + 0.38 * Math.sin(u / fy + py) + 0.07 * Math.sin(u / fy2),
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

/**
 * Turbo ibresinin t (ms) anındaki konumu (0-100): gidip gelir, yeşil bölge ortadadır (0081 ozel.turbo_konumu ile aynı, tam sayı hesabı).
 * Her atışın turu farklıdır (tohumdan 1000-1400 ms) ve ibre süre ilerledikçe hızlanır (w = ms + ms^2 / 24000), böylece ritim ezberlenmez.
 */
export function turboKonumu(ms: number, tohum = 0, hiz = 100): number {
  ms = Math.floor((ms * hiz) / 100)
  const tur = 1000 + (Math.abs(Math.trunc(tohum)) % 5) * 100
  const yarim = tur / 2
  const w = ms + Math.floor((ms * ms) / 24000)
  const k = w % tur
  return Math.floor(((k < yarim ? k : tur - k) * 100 + yarim / 2) / yarim)
}

/** Konumdan atış gücü (0-100): ortadaki dar yeşil bölge (merkezden +-7) 100. */
export function turboGucu(konum: number): number {
  const u = Math.abs(Math.max(0, Math.min(100, konum)) - 50)
  if (u <= 7) return 100
  if (u <= 16) return 75
  if (u <= 28) return 50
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
