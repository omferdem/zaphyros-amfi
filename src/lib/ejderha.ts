// Ejderha Savaşı: bütün sınıf birlikte bir ejderhaya karşı savaşır. Doğru cevap ejderhaya vurur; yanlış ya da cevapsız
// kalan kahraman bir can kaybeder, canı bitenler savaş dışı kalır. Saf kurallar (ekran ve veritabanı bilmez).
import type { ZombiOyuncusu, ZombiSorusu } from './zombi'
import { ZORLUK, type Zorluk } from './zorluk'
import { ejderhaCarpani, type EjderhaBolgesi } from './ejderhaVurus'

export const KAHRAMAN_CANI = 3
/** Ejderhanın canı: oyuncu sayısı × soru sayısı × bu oran. Yani sınıf ortalamada yarıdan azını bilse bile kazanabilir. */
export const EJDERHA_ORANI = 0.45

export interface Kahraman {
  ad: string
  kalan: number
  /** Savaş dışı kaldığı soru sırası (1'den); hâlâ ayaktaysa null */
  dustu: number | null
  vurus: number
  /** Ejderhaya verdiği toplam hasar (ok bölgesinin çarpanıyla) */
  hasar: number
  /** Son oynanan sorudaki sonucu (1 doğru, 0 yanlış, -1 cevapsız); sonuç yoksa null. Perde animasyonları bunu kullanır. */
  son: 1 | 0 | -1 | null
  /** Son soruda okunun saplandığı bölge (atış yoksa null); perde oku oraya uçurur */
  sonBolge: EjderhaBolgesi | null
  /** Sunucunun hesapladığı isabet noktası (0-1, ejderha görseli); eski kayıtlarda null */
  sonNokta: { x: number; y: number } | null
  /** Son sorudaki hasar çarpanı (atış yoksa 1) */
  sonCarpan: number
  /** Son sorudaki atış süre dolunca kendiliğinden mi yapıldı */
  sonOtomatik: boolean
}

export interface EjderhaDurumu {
  enCok: number
  can: number
  /** Her oynanan soruda ejderhaya vurulan toplam hasar */
  hasarlar: number[]
  kahramanlar: Kahraman[]
  ayakta: number
  oynanan: number
  toplamSoru: number
  bitti: boolean
  kazandi: boolean
}

export function ejderhaHesapla(sorular: ZombiSorusu[], oyuncular: ZombiOyuncusu[], zorluk: Zorluk = 'orta'): EjderhaDurumu | null {
  const toplamSoru = sorular.length
  if (toplamSoru === 0 || oyuncular.length === 0) return null
  const enCok = Math.max(1, Math.ceil(oyuncular.length * toplamSoru * ZORLUK.ejderhaOrani[zorluk]))
  const acik = sorular.map((s, i) => (s.acildi ? i : -1)).filter((i) => i >= 0)
  const kahramanlar: Kahraman[] = oyuncular.map((o) => ({ ad: o.ad, kalan: KAHRAMAN_CANI, dustu: null, vurus: 0, hasar: 0, son: null, sonBolge: null, sonNokta: null, sonCarpan: 1, sonOtomatik: false }))
  const hasarlar: number[] = []
  const sonIdx = acik[acik.length - 1]
  oyuncular.forEach((o, j) => {
    kahramanlar[j].son = sonIdx === undefined ? null : (o.sonuc[sonIdx] ?? null)
    const a = sonIdx === undefined ? null : (o.atis?.[sonIdx] ?? null)
    if (a && kahramanlar[j].son === 1) {
      kahramanlar[j].sonBolge = (a.b as EjderhaBolgesi | null | undefined) ?? 'iska'
      kahramanlar[j].sonCarpan = ejderhaCarpani(a)
      kahramanlar[j].sonNokta = a.x != null && a.y != null ? { x: a.x, y: a.y } : null
      kahramanlar[j].sonOtomatik = a.o
    }
  })
  let toplamHasar = 0
  let bittigiSoru: number | null = null
  acik.forEach((idx, k) => {
    if (bittigiSoru !== null) return
    let hasar = 0
    oyuncular.forEach((o, j) => {
      const h = kahramanlar[j]
      if (h.dustu !== null) return
      if (o.sonuc[idx] === 1) {
        // Kayıtlı atışın bölge çarpanı hasarı belirler; atış yoksa 1 (eski davranış)
        const carpan = ejderhaCarpani(o.atis?.[idx])
        hasar += carpan
        h.hasar = Math.round((h.hasar + carpan) * 100) / 100
        h.vurus++
      } else {
        h.kalan--
        if (h.kalan <= 0) h.dustu = k + 1
      }
    })
    hasar = Math.round(hasar * 100) / 100
    toplamHasar = Math.round((toplamHasar + hasar) * 100) / 100
    hasarlar.push(hasar)
    if (toplamHasar >= enCok) bittigiSoru = k + 1
  })
  const can = Math.max(0, Math.ceil(enCok - toplamHasar - 1e-9))
  const kazandi = toplamHasar >= enCok
  return {
    enCok,
    can,
    hasarlar,
    kahramanlar,
    ayakta: kahramanlar.filter((h) => h.dustu === null).length,
    oynanan: acik.length,
    toplamSoru,
    bitti: kazandi || acik.length >= toplamSoru,
    kazandi,
  }
}
