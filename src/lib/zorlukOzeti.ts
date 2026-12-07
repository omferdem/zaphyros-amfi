// Etkinlik satırındaki zorluk önizlemesi: hoca başlatmadan önce oyunun pist uzunluğunu ve beklentisini görür.
// Sayılar scripts/roket-simulasyon.mjs (sınıf doğruluğu %50, 20 soruda ilk bitiş medyanı) ve ejderha nişan dağılımından gelir; kabaca bir model.
import type { OyunAnahtari } from './oyun'
import { roketHedefi } from './roket'
import { HIZLAR, onerilenHiz, type Hiz, type Zorluk } from './zorluk'

/** %50 doğrulukta 20 soruda ilk bitiren roketin soru numarası (simülasyon medyanı) */
const ROKET_ILK_BITIS_20: Record<Zorluk, number> = { kolay: 9, orta: 12, zor: 14 }

export function roketIlkBitis(soru: number, zorluk: Zorluk): number {
  return Math.min(soru, Math.max(3, Math.round((ROKET_ILK_BITIS_20[zorluk] * soru) / 20)))
}

/** Hız seçilmediyse zorluğa göre önerilen hızın adı */
export function hizAdi(hiz: Hiz | string | null | undefined, zorluk: Zorluk): string {
  const h = (hiz as Hiz | null) ?? onerilenHiz(zorluk)
  return HIZLAR.find((x) => x.anahtar === h)?.ad ?? 'Normal'
}

/** Oyuna göre tek satırlık beklenti; özeti olmayan oyunlar için null */
export function zorlukOzeti(oyun: OyunAnahtari | string, zorluk: Zorluk, soru: number): string | null {
  if (oyun === 'roket') return `Pist: ${roketHedefi(soru, zorluk)} itki · tahmini ilk bitiş: soru ${roketIlkBitis(soru, zorluk)}`
  if (oyun === 'ejderha') return 'Nişan ıskası yaklaşık %29, kafa %7, göz ve kalp %1 civarı'
  return null
}

/** "Roket, Orta, Normal hız, 20 soru, Pist 20" biçiminde başlatma öncesi özet */
export function baslatmaOzeti(oyunAdi: string, oyun: OyunAnahtari | string, zorluk: Zorluk, hiz: string | null | undefined, soru: number): string {
  const z = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor' }[zorluk]
  const parcalar = [oyunAdi, z]
  if (oyun === 'roket' || oyun === 'ejderha') parcalar.push(`${hizAdi(hiz, zorluk)} hız`)
  parcalar.push(`${soru} soru`)
  if (oyun === 'roket') parcalar.push(`Pist ${roketHedefi(soru, zorluk)}`)
  return parcalar.join(', ')
}
