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
  /** Sürenin ilk üçte birinde verilen doğru cevap sayısı */
  hizliSay: number
  /** Açılan soruların ikinci yarısındaki doğru eksi birinci yarısındaki doğru; 4 sorudan azsa null */
  gelisim: number | null
}

export interface TakimEnerjisi {
  takim: number
  /** Üyelerin enerjilerinin toplamı (kapasite: üye sayısı x 100) */
  toplam: number
  /** Üye başına ortalama (yuvarlanmış) */
  ortalama: number
  uyeler: EnerjiliOyuncu[]
}

function gelisimi(sonuc: OyuncuSonucu[]): number | null {
  const acik = sonuc.filter((s) => s !== null)
  if (acik.length < 4) return null
  const yari = Math.floor(acik.length / 2)
  const dogru = (l: OyuncuSonucu[]) => l.filter((s) => s === 1).length
  return dogru(acik.slice(acik.length - yari)) - dogru(acik.slice(0, yari))
}

/** Oyun sonu hoca özeti: en çok gelişen ve en hızlı en fazla 3 kişi (yalnız artışı ya da hızlı doğrusu olanlar). */
export function oyunSonuOzeti(oyuncular: EnerjiliOyuncu[]): { gelisen: EnerjiliOyuncu[]; hizli: EnerjiliOyuncu[] } {
  const sirala = (deger: (o: EnerjiliOyuncu) => number) =>
    oyuncular.filter((o) => o.oynadi && deger(o) > 0).sort((a, b) => deger(b) - deger(a) || b.dogru - a.dogru || a.ad.localeCompare(b.ad, 'tr')).slice(0, 3)
  return { gelisen: sirala((o) => o.gelisim ?? 0), hizli: sirala((o) => o.hizliSay) }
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
    return { ad: o.ad, k: o.k, takim: takimi.get(anahtar(o))?.takim ?? null, enerji: e.enerji, son: e.son, dogru: (o.sonuc ?? []).filter((s) => s === 1).length, hizliSay: (o.hizli ?? []).filter((h) => h === 1).length, gelisim: gelisimi(o.sonuc ?? []), oynadi: (o.sonuc ?? []).some((s) => s !== null) }
  })
  const varOlan = new Set(oyuncular.map(anahtar))
  for (const [a, u] of takimi) if (!varOlan.has(a)) oyuncular.push({ ad: u.ad, k: u.k, takim: u.takim, enerji: enerjiHesapla([]).enerji, son: null, dogru: 0, hizliSay: 0, gelisim: null, oynadi: false })
  const takimlar = Array.from({ length: takimSayisi }, (_, i) => {
    const l = oyuncular.filter((o) => o.takim === i + 1)
    const toplam = l.reduce((a, o) => a + o.enerji, 0)
    return { takim: i + 1, toplam, ortalama: l.length ? Math.round(toplam / l.length) : 0, uyeler: l }
  })
  // Takımlı oyunda takımı olmayanlar takım toplamına girmez ama ekranda unutulmaz
  const takimsiz = takimSayisi > 0 ? oyuncular.filter((o) => o.takim === null) : []
  return { oyuncular, takimlar, takimsiz }
}
