// Oyun sonu özeti: sınıfın doğru oranı, ortalama enerji ve en çok gelişen öğrenci (ikinci yarıdaki doğru oranı artışı).
import { enerjiHesapla, type OyuncuSonucu } from './oyunMotoru'

export interface OyunOzetiSonucu {
  oyuncu: number
  /** Açılan sorulardaki doğru cevap yüzdesi */
  dogruOrani: number
  ortalamaEnerji: number
  /** İlk yarıya göre ikinci yarıda en çok gelişen; kimse gelişmediyse boş */
  gelisen: { ad: string; once: number; sonra: number } | null
}

export function oyunOzeti(oyuncular: { ad: string; sonuc: OyuncuSonucu[]; hizli?: (1 | 0)[] }[]): OyunOzetiSonucu | null {
  const liste = oyuncular.map((o) => ({ ...o, acik: (o.sonuc ?? []).filter((s) => s !== null) })).filter((o) => o.acik.length > 0)
  if (liste.length === 0) return null
  const oran = (s: OyuncuSonucu[]) => (s.length ? Math.round((100 * s.filter((x) => x === 1).length) / s.length) : 0)
  let gelisen: OyunOzetiSonucu['gelisen'] = null
  for (const o of liste) {
    // Karşılaştırma için en az 4 soru gerekir
    if (o.acik.length < 4) continue
    const orta = Math.floor(o.acik.length / 2)
    const once = oran(o.acik.slice(0, orta))
    const sonra = oran(o.acik.slice(orta))
    if (sonra > once && (!gelisen || sonra - once > gelisen.sonra - gelisen.once)) gelisen = { ad: o.ad, once, sonra }
  }
  return {
    oyuncu: liste.length,
    dogruOrani: oran(liste.flatMap((o) => o.acik)),
    ortalamaEnerji: Math.round(liste.reduce((a, o) => a + enerjiHesapla(o.sonuc, o.hizli).enerji, 0) / liste.length),
    gelisen,
  }
}
