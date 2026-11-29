// Takım enerjisi: üyelerin bireysel enerjilerinin toplamı. Bireysel enerjinin tek kaynağı enerjiHesapla'dır.
import { enerjiHesapla, type OyuncuSonucu } from './oyunMotoru'

export interface EnerjiliOyuncu {
  ad: string
  takim: number | null
  enerji: number
  /** En az bir soru açılmış */
  oynadi: boolean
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
 * Sonuç listesi ile takım üyeliklerini ad üzerinden birleştirir. Takımda olup henüz sonucu olmayan (yeni katılan) öğrenci
 * taban enerjiyle sayılır. Takım sayısı 0 ise takım toplamı üretilmez.
 */
export function takimEnerjileri(
  sonuclar: { ad: string; sonuc: OyuncuSonucu[]; hizli?: (1 | 0)[] }[],
  uyeler: { ad: string; takim: number }[],
  takimSayisi: number,
): { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[] } {
  const takimi = new Map(takimSayisi > 0 ? uyeler.map((u) => [u.ad, u.takim]) : [])
  const oyuncular: EnerjiliOyuncu[] = sonuclar.map((o) => ({
    ad: o.ad,
    takim: takimi.get(o.ad) ?? null,
    enerji: enerjiHesapla(o.sonuc, o.hizli).enerji,
    oynadi: (o.sonuc ?? []).some((s) => s !== null),
  }))
  const varOlan = new Set(oyuncular.map((o) => o.ad))
  for (const [ad, takim] of takimi) if (!varOlan.has(ad)) oyuncular.push({ ad, takim, enerji: enerjiHesapla([]).enerji, oynadi: false })
  const takimlar = Array.from({ length: takimSayisi }, (_, i) => {
    const l = oyuncular.filter((o) => o.takim === i + 1)
    const toplam = l.reduce((a, o) => a + o.enerji, 0)
    return { takim: i + 1, toplam, ortalama: l.length ? Math.round(toplam / l.length) : 0, uyeler: l }
  })
  return { oyuncular, takimlar }
}
