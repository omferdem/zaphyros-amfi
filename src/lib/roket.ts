// Roket Yarışı: her öğrenci bir roket; doğru cevap roketi ileri iter, ilk varan podyuma çıkar.
// İtki kuralları (0081 ozel.roket_ilerleme ile aynı): doğru +1, hızlı doğru +1, turbo +0,25 / +0,5 / +0,75, seri (3. doğru +0,5, 5. ve sonrası +1);
// yanlış ya da cevapsız -0,5 (0'ın altına inmez), seriyi sıfırlar ve ertesi sorudaki doğruyu arızaya sayar. Pist uzunluğu itkiyle ölçülür.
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
  /** İtki: doğru +1, hızlı doğru +1, turbo en çok +0,75, seri bonusu; yanlışta -0,5 (bitiş çizgisinde durur) */
  ilerleme: number
  /** Arka arkaya doğru sayısı (yanlış ya da cevapsız sıfırlar); 3 ve üzeri ek itki verir */
  seri: number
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
  /** Sahnedeki ya da yeni açılan soru final sprintte mi (son 3 soru); perde bandı için */
  sprint: boolean
}

/** Pist en az bu kadar itkidir: bir soruda en çok 3,75 kazanılabildiği için hiç kimse 2 soruda bitiremez (0081 ozel.roket_ilerleme ile aynı) */
export const ROKET_PIST_MIN = 8
/** Final sprint: son 3 soruda (en az 6 soruluk oyunda) kazanılan itki bu çarpanla büyür (0082 ozel.roket_ilerleme ile aynı) */
export const ROKET_SPRINT_CARPANI = 1.5
export const ROKET_SPRINT_SORU = 3
export function roketSprintMi(soruIndeksi: number, toplamSoru: number): boolean {
  return toplamSoru >= 2 * ROKET_SPRINT_SORU && soruIndeksi >= toplamSoru - ROKET_SPRINT_SORU
}
/** Yanlış ya da cevapsız soruda kaybedilen itki (ilerleme 0'ın altına inmez) */
export const ROKET_YANLIS_KAYBI = 0.5

/** Seri bonusu: 3. doğrudan itibaren +0,5, 5. doğrudan itibaren +1 */
export function roketSeriBonusu(seri: number): number {
  return seri >= 5 ? 1 : seri >= 3 ? 0.5 : 0
}

/** Pist uzunluğu (itki): soru sayısı × oran, tam sayı hesabıyla yuvarlanır (SQL ile aynı sonuç) */
export function roketHedefi(toplamSoru: number, zorluk: Zorluk = 'orta'): number {
  return Math.max(ROKET_PIST_MIN, Math.floor((toplamSoru * Math.round(ZORLUK.roketOrani[zorluk] * 100) + 50) / 100))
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
    let seri = 0
    let turbo: TurboDerecesi | null = null
    acik.forEach((idx, k) => {
      if (bitirdi !== null) return
      turbo = null
      if (o.sonuc[idx] === 1) {
        // Motor arızası: yanlıştan sonraki ilk soruda doğru bile ilerletmez, ama geri de gitmez
        if (ariza) ariza = false
        else {
          seri++
          let kazanc = 1 + roketSeriBonusu(seri)
          // Hızlı doğru +1 ek itki (soru başına en çok 1)
          if (o.hizli?.[idx] === 1) kazanc++
          // Beceri: turbo ibresini yeşil bölgede durduran ek itki kazanır (atış yoksa 0)
          const a = o.atis?.[idx]
          if (a) {
            turbo = turboDerecesi(a.g, a.o)
            kazanc += turbo.bonus
          }
          // Final sprint: son 3 soruda kazanç 1,5 katına çıkar
          if (roketSprintMi(idx, toplamSoru)) kazanc *= ROKET_SPRINT_CARPANI
          ilerleme += kazanc
        }
      } else {
        ariza = true
        seri = 0
        ilerleme = Math.max(0, ilerleme - ROKET_YANLIS_KAYBI)
      }
      ilerleme = Math.round(ilerleme * 100) / 100
      if (ilerleme >= hedef) bitirdi = k + 1
    })
    const sonIdx = acik[acik.length - 1]
    return { ad: o.ad, ilerleme, seri, bitirdi, ariza, turbo, son: sonIdx === undefined ? null : (o.sonuc[sonIdx] ?? null) }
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
    sprint: toplamSoru >= 2 * ROKET_SPRINT_SORU && acik.length > 0 && acik[acik.length - 1] >= toplamSoru - ROKET_SPRINT_SORU,
  }
}
