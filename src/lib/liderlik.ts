// Lider değişimi: perdede "Zeynep oyunda öne geçti" bandı. Saf kural; ekranın gösterdiği oyunun kendi puanıyla çalışır.
import type { Yorum } from './yorum'

export interface LiderAdayi {
  ad: string
  deger: number
}

/**
 * `onceki` bilinen son lider. Yalnız tek başına öne geçen biri duyurulur: eşitlikte ya da henüz puan yokken lider değişmiş sayılmaz.
 * İlk lider duyurulmaz (değişim yoktur).
 */
export function liderDegisimi(onceki: string | null, liste: LiderAdayi[]): { lider: string | null; yorum: Yorum | null } {
  let ilk: LiderAdayi | null = null
  let esit = false
  for (const o of liste) {
    if (!ilk || o.deger > ilk.deger) {
      ilk = o
      esit = false
    } else if (o.deger === ilk.deger) esit = true
  }
  if (!ilk || ilk.deger <= 0 || esit) return { lider: onceki, yorum: null }
  if (onceki === null || onceki === ilk.ad) return { lider: ilk.ad, yorum: null }
  return { lider: ilk.ad, yorum: { anahtar: `lider-${ilk.ad}`, metin: `🚀 ${ilk.ad} oyunda öne geçti`, oncelikli: true } }
}
