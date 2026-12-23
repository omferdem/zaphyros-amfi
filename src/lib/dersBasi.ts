// Telefon, dersin ilk dakikalarında olup olmadığını bilir: hocanın nabız yayını geçen süreyi taşır. Nabız gelmezse
// (perde kapalı, kanal kopuk) telefonun derse ilk girdiği an başlangıç sayılır. Sunucuya ek sorgu gitmez.
import { useEffect, useState } from 'react'
import { oku, sakla } from './cihaz'
import { DERS_BASI_MS } from './dersBasiKurali'
import { NABIZ_OLAYI } from './tazele'

/** Ders başladığından beri 10 dakika geçmediyse true (etkinlikte hep false) */
export function useDersBasi(oturum: string, dersMi: boolean): boolean {
  const [basladi, setBasladi] = useState(() => {
    const anahtar = `amfi_ders_giris_${oturum}`
    const kayit = Number(oku(anahtar))
    if (kayit > 0) return kayit
    const simdi = Date.now()
    sakla(anahtar, String(simdi))
    return simdi
  })
  const [, ciz] = useState(0)
  useEffect(() => {
    if (!dersMi) return
    const duy = (e: Event) => {
      const gecen = (e as CustomEvent<{ gecen?: unknown } | null>).detail?.gecen
      if (typeof gecen !== 'number' || !(gecen >= 0)) return
      const an = Date.now() - gecen * 1000
      // Her nabızda yeniden çizilmesin: yalnız belirgin fark varsa düzeltilir
      setBasladi((b) => (Math.abs(b - an) > 5000 ? an : b))
    }
    window.addEventListener(NABIZ_OLAYI, duy)
    return () => window.removeEventListener(NABIZ_OLAYI, duy)
  }, [dersMi])
  const kalan = basladi + DERS_BASI_MS - Date.now()
  useEffect(() => {
    if (!dersMi || kalan <= 0) return
    const t = setTimeout(() => ciz((n) => n + 1), kalan + 50)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dersMi, basladi])
  return dersMi && kalan > 0
}
