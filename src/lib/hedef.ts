// "Hedefi Vur" oyununun nişan hesabı. Formüller veritabanındaki ozel.hedef_konumu ve ozel.hedef_halkasi (0055) ile
// birebir aynıdır: telefonda görülen nokta, sunucunun puanladığı noktadır.

export type HedefBicimi = 'okculuk' | 'dart'

export const HEDEF_SURESI_MS = 8000

/** İki aşamalı beceri oyunları: sonuçtan sonra telefonda atış ya da hamle yapılır */
export function beceriOyunuMu(mod: string | null | undefined): boolean {
  return mod === 'okculuk' || mod === 'dart' || mod === 'nisan' || mod === 'kavga' || mod === 'kale' || mod === 'ejderha' || mod === 'roket'
}

export function hedefBicimiMi(mod: string | null | undefined): mod is HedefBicimi {
  return mod === 'okculuk' || mod === 'dart'
}

/** Rüzgârın nişanı kaydırdığı miktar (hedefin yarıçapı 1). Dartta rüzgâr yoktur. */
export function ruzgar(bicim: HedefBicimi, tohum: number): { x: number; y: number } {
  if (bicim === 'dart') return { x: 0, y: 0 }
  return { x: ((tohum % 61) - 30) / 100, y: ((tohum % 37) - 18) / 200 }
}

/** Nişan noktasının t (ms) anındaki yeri */
export function hedefKonumu(bicim: HedefBicimi, tohum: number, ms: number): { x: number; y: number } {
  const dart = bicim === 'dart'
  const r = ruzgar(bicim, tohum)
  return {
    x: 0.85 * Math.sin((2 * Math.PI * ms) / (dart ? 1350 : 2300) + (2 * Math.PI * (tohum % 997)) / 997) + r.x,
    y: 0.7 * Math.sin((2 * Math.PI * ms) / (dart ? 1000 : 1700) + (2 * Math.PI * (tohum % 991)) / 991) + r.y,
  }
}

/** Merkeze uzaklıktan halka: 0 ıska, 1..10, 11 altın nokta */
export function hedefHalkasi(x: number, y: number): number {
  const r = Math.sqrt(x * x + y * y)
  if (r > 1) return 0
  if (r <= 0.035) return 11
  return Math.max(1, 10 - Math.floor(r * 10))
}

/** Atış puanı (zorluk, süre ve teselli çarpanları sunucuda uygulanır). Okçuluk halka x 10; dart halkanın karesi: kenar 1, tam isabet 100, altın nokta 121. SQL: ozel.hedef_isle (0086) */
export function hedefPuani(bicim: HedefBicimi, halka: number): number {
  return bicim === 'dart' ? halka * halka : halka * 10
}

export function halkaAdi(halka: number): string {
  if (halka === 11) return 'Altın nokta!'
  if (halka === 10) return 'Tam isabet!'
  if (halka === 0) return 'Iska'
  return `${halka} puanlık halka`
}

export interface HedefAtisi {
  ad: string
  takim: number | null
  halka: number
  puan: number
  x: number
  y: number
  otomatik: boolean
  adim: string
}

export interface HedefDurumu {
  bicim: HedefBicimi
  bekleyen: number
  /** En eskiden en yeniye, son 40 atış */
  atislar: HedefAtisi[]
  oyuncular: { ad: string; takim: number | null; puan: number; atis: number; onluk: number }[]
  takimlar: { takim: number; puan: number; atis: number }[]
}
