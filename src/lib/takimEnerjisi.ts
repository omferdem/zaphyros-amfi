// Takım enerjisi: üyelerin bireysel enerjilerinin toplamı. Bireysel enerjinin tek kaynağı enerjiHesapla'dır.
import { enerjiHesapla, type OyuncuSonucu } from './oyunMotoru'

export interface EnerjiliOyuncu {
  ad: string
  /** Sunucunun verdiği oyuncu anahtarı (0065); aynı görünen adlı iki öğrenciyi ayırır */
  k?: string
  takim: number | null
  enerji: number
  /** En az bir soru açılmış */
  oynadi: boolean
  /** Son açılan sorunun etkisi */
  son: 'arti' | 'eksi' | 'bos' | null
  /** Toplam doğru */
  dogru: number
}

export interface TakimEnerjisi {
  takim: number
  /** Üyelerin enerjilerinin toplamı (kapasite: üye sayısı x 100) */
  toplam: number
  /** Üye başına ortalama (yuvarlanmış) */
  ortalama: number
  uyeler: EnerjiliOyuncu[]
}

/**
 * Sonuç listesi ile takım üyeliklerini oyuncu anahtarı (yoksa ad) üzerinden birleştirir. Takımda olup henüz sonucu olmayan (yeni katılan) öğrenci
 * taban enerjiyle sayılır. Takım sayısı 0 ise takım toplamı ve takımsız listesi üretilmez.
 */
export function takimEnerjileri(
  sonuclar: { ad: string; k?: string; sonuc: OyuncuSonucu[]; hizli?: (1 | 0)[] }[],
  uyeler: { ad: string; k?: string; takim: number }[],
  takimSayisi: number,
): { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[] } {
  const anahtar = (o: { ad: string; k?: string }) => o.k ?? o.ad
  const takimi = new Map(takimSayisi > 0 ? uyeler.map((u) => [anahtar(u), u]) : [])
  const oyuncular: EnerjiliOyuncu[] = sonuclar.map((o) => {
    const e = enerjiHesapla(o.sonuc ?? [], o.hizli)
    return { ad: o.ad, k: o.k, takim: takimi.get(anahtar(o))?.takim ?? null, enerji: e.enerji, son: e.son, dogru: (o.sonuc ?? []).filter((s) => s === 1).length, oynadi: (o.sonuc ?? []).some((s) => s !== null) }
  })
  const varOlan = new Set(oyuncular.map(anahtar))
  for (const [a, u] of takimi) if (!varOlan.has(a)) oyuncular.push({ ad: u.ad, k: u.k, takim: u.takim, enerji: enerjiHesapla([]).enerji, son: null, dogru: 0, oynadi: false })
  const takimlar = Array.from({ length: takimSayisi }, (_, i) => {
    const l = oyuncular.filter((o) => o.takim === i + 1)
    const toplam = l.reduce((a, o) => a + o.enerji, 0)
    return { takim: i + 1, toplam, ortalama: l.length ? Math.round(toplam / l.length) : 0, uyeler: l }
  })
  // Takımlı oyunda takımı olmayanlar takım toplamına girmez ama ekranda unutulmaz
  const takimsiz = takimSayisi > 0 ? oyuncular.filter((o) => o.takim === null) : []
  return { oyuncular, takimlar, takimsiz }
}
