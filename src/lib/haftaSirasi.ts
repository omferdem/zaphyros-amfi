// Hafta numarası taşıyan adlar ("1. hafta: ...", "10. hafta: ...") sayısal sıraya dizilir.
// Yalnız hafta numaralı öğeler birbiriyle yer değiştirir; numarasız öğeler (ör. "Giriş") yerinde kalır.
import { adaGoreHafta } from './gecis'

export function haftayaGoreSirala<T>(liste: T[], ad: (t: T) => string | null | undefined): T[] {
  const yerler: number[] = []
  const haftalilar: { t: T; hafta: number; i: number }[] = []
  liste.forEach((t, i) => {
    const h = adaGoreHafta(ad(t))
    if (h === null) return
    yerler.push(i)
    haftalilar.push({ t, hafta: h, i })
  })
  haftalilar.sort((a, b) => a.hafta - b.hafta || a.i - b.i)
  const sonuc = [...liste]
  yerler.forEach((yer, k) => {
    sonuc[yer] = haftalilar[k].t
  })
  return sonuc
}
