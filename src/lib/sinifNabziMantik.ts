// Sınıf nabzının saf kuralları (birim testli, ağ/veritabanı bağımlılığı yok).

import type { SinifOlayi } from './sinif'
import type { KarisikSlayt } from './sahneNotuMantik'

export type SoruKipi = 'zarf' | 'pano'

export interface PanodakiSoru {
  id: string
  ad: string
  metin: string
  oy: number
}

export interface PanoYayini {
  acik: boolean
  sorular: PanodakiSoru[]
  /** Aktif slaytta "anlamadım" diyen kişi sayısı (kumandanın da görmesi için) */
  karisti?: { adimId: string; sayi: number; uyari: boolean } | null
}

export const SINIF_NABIZ_KANALI = (oturum: string) => `sinif_nabiz:${oturum}`
export const PANO_OLAYI = 'amfi-soru-panosu'

/** Katılanların %20'si (en az 3 kişi) aynı slaytta "anlamadım" derse uyarı eşiği aşılır. */
export const KARISTI_ORANI = 0.2

export function karistiEsigi(katilan: number): number {
  return Math.max(3, Math.ceil(KARISTI_ORANI * Math.max(0, katilan)))
}

export function karistiUyarisiMi(sayi: number, katilan: number): boolean {
  return sayi >= karistiEsigi(katilan)
}

/** Soruları açık panoda oy sayısına göre (eşitlikte geliş sırasına göre) sıralar. */
export function sorulariSirala(sorular: SinifOlayi[], oylar: Record<string, Set<string> | number>): (SinifOlayi & { oy: number })[] {
  return sorular
    .map((s, idx) => {
      const ham = oylar[s.id]
      const oy = typeof ham === 'number' ? ham : ham ? ham.size : 0
      return { s, oy, idx }
    })
    .sort((a, b) => b.oy - a.oy || a.idx - b.idx)
    .map((x) => ({ ...x.s, oy: x.oy }))
}

/** En çok takılınan slaytları (en çok 8 kayıt, kısa etiketli) sahne_notu'na sığacak biçimde özetler. */
export function karisikSlaytOzeti(harita: Map<string, { etiket: string; kisiler: Set<string> }>): KarisikSlayt[] {
  return [...harita.values()]
    .filter((k) => k.kisiler.size > 0)
    .map((k) => ({ e: k.etiket.trim().slice(0, 60), n: k.kisiler.size }))
    .sort((a, b) => b.n - a.n || a.e.localeCompare(b.e, 'tr'))
    .slice(0, 8)
}
