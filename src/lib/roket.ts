// Roket Yarışı: her öğrenci bir roket; doğru cevap roketi ileri iter, ilk varan podyuma çıkar.
// Saf kurallar (ekran ve veritabanı bilmez); zombi_goster (0023) sonuçlarından hesaplanır.
import type { ZombiOyuncusu, ZombiSorusu } from './zombi'
import { ZORLUK, type Zorluk } from './zorluk'
import { turboDerecesi, type TurboDerecesi } from './ejderhaVurus'

/** Bitiş kuralı (oyun başlatılırken hoca seçer): podyum kuralı sağlanınca perde "Podyum tamam" der, hoca bitirir ya da devam eder. */
export type RoketKurali = 'ilk3' | 'herkes' | 'sorular'
export const ROKET_KURALLARI: { anahtar: RoketKurali; ad: string; aciklama: string }[] = [
  { anahtar: 'ilk3', ad: 'İlk 3 bitirince', aciklama: 'Üç roket bitişe varınca podyum hazır olur' },
  { anahtar: 'herkes', ad: 'Herkes bitirince', aciklama: 'Bütün roketler bitişe varınca podyum hazır olur' },
  { anahtar: 'sorular', ad: 'Tüm sorular bitince', aciklama: 'Oyun soruların sonuna kadar sürer' },
]
const kuralAnahtari = (oturum: string) => `amfi_roket_kurali_${oturum}`
export function roketKuraliOku(oturum: string): RoketKurali {
  try {
    const v = localStorage.getItem(kuralAnahtari(oturum))
    return v === 'herkes' || v === 'sorular' ? v : 'ilk3'
  } catch {
    return 'ilk3'
  }
}
export function roketKuraliYaz(oturum: string, k: RoketKurali): void {
  try {
    if (k === 'ilk3') localStorage.removeItem(kuralAnahtari(oturum))
    else localStorage.setItem(kuralAnahtari(oturum), k)
  } catch {
    /* saklanamazsa ilk3 kalır */
  }
}

export interface RoketOyuncusu {
  ad: string
  /** Doğru cevap sayısı + turbo ek itkisi (bitiş çizgisinde durur) */
  ilerleme: number
  /** Bitiş çizgisine ulaştığı soru sırası (1'den); ulaşmadıysa null */
  bitirdi: number | null
  /** Son oynanan sorudaki sonucu (1 doğru, 0 yanlış, -1 cevapsız); animasyonlar için */
  son: 1 | 0 | -1 | null
  /** Motor arızası: önceki soruda yanlış yaptı, bu soruda ilerleyemez (duman çıkarır) */
  ariza: boolean
  /** Son sorudaki turbo atışının derecesi (atış yoksa null) */
  turbo: TurboDerecesi | null
}

export interface RoketDurumu {
  /** Bitiş çizgisi: gereken doğru cevap sayısı */
  hedef: number
  toplamSoru: number
  oynanan: number
  oyuncular: RoketOyuncusu[]
  /** Sıralı podyum (önce bitirenler, sonra ilerlemeye göre) */
  siralama: RoketOyuncusu[]
  bitirenler: number
  bitti: boolean
  /** Bitiş kuralı sağlandı (oyun sorular bitmeden podyuma hazır); oyunu kendiliğinden bitirmez */
  podyumTamam: boolean
  kural: RoketKurali
}

export function roketHedefi(toplamSoru: number, zorluk: Zorluk = 'orta'): number {
  return Math.max(3, Math.round(toplamSoru * ZORLUK.roketOrani[zorluk]))
}

export function roketHesapla(sorular: ZombiSorusu[], oyuncular: ZombiOyuncusu[], zorluk: Zorluk = 'orta', kural: RoketKurali = 'ilk3'): RoketDurumu | null {
  const toplamSoru = sorular.length
  if (toplamSoru === 0) return null
  const hedef = roketHedefi(toplamSoru, zorluk)
  const acik = sorular.map((s, i) => (s.acildi ? i : -1)).filter((i) => i >= 0)
  const liste: RoketOyuncusu[] = oyuncular.map((o) => {
    let ilerleme = 0
    let bitirdi: number | null = null
    let ariza = false
    let turbo: TurboDerecesi | null = null
    acik.forEach((idx, k) => {
      if (bitirdi !== null) return
      turbo = null
      if (o.sonuc[idx] === 1) {
        // Motor arızası: yanlıştan sonraki ilk soruda doğru bile ilerletmez, ama geri de gitmez
        if (ariza) ariza = false
        else {
          ilerleme++
          // Hızlı doğru +1 ek itki (soru başına en çok 1)
          if (o.hizli?.[idx] === 1) ilerleme++
          // Beceri: turbo ibresini yeşil bölgede durduran ek itki kazanır (atış yoksa 0)
          const a = o.atis?.[idx]
          if (a) {
            turbo = turboDerecesi(a.g, a.o)
            ilerleme += turbo.bonus
          }
        }
      } else ariza = true
      ilerleme = Math.round(ilerleme * 100) / 100
      if (ilerleme >= hedef) bitirdi = k + 1
    })
    const sonIdx = acik[acik.length - 1]
    return { ad: o.ad, ilerleme, bitirdi, ariza, turbo, son: sonIdx === undefined ? null : (o.sonuc[sonIdx] ?? null) }
  })
  const bitirenler = liste.filter((o) => o.bitirdi !== null).length
  const siralama = [...liste].sort((a, b) => {
    if (a.bitirdi !== null || b.bitirdi !== null) {
      if (a.bitirdi === null) return 1
      if (b.bitirdi === null) return -1
      return a.bitirdi - b.bitirdi
    }
    return b.ilerleme - a.ilerleme
  })
  return {
    hedef,
    toplamSoru,
    oynanan: acik.length,
    oyuncular: liste,
    siralama,
    bitirenler,
    bitti: acik.length >= toplamSoru,
    podyumTamam: acik.length < toplamSoru && (kural === 'ilk3' ? bitirenler >= Math.min(3, liste.length) : kural === 'herkes' ? bitirenler >= liste.length : false) && bitirenler > 0,
    kural,
  }
}
