// Atış ve hamle pencerelerinin saati: hoca duraklatınca durur, devam edince kaldığı yerden sürer.
// Sunucu devam edilince açık kayıtların başlangıcını duraklama süresi kadar ileri alır (0085), böylece iki saat aynı kalır.
import { useEffect } from 'react'

let biriken = 0
let durakBasi: number | null = null

/** performance.now() yerine kullanılır: duraklama süresi sayılmaz */
export function atisZamani(): number {
  return (durakBasi ?? performance.now()) - biriken
}

export function atisSaatiDurdur(durakladi: boolean) {
  if (durakladi && durakBasi === null) durakBasi = performance.now()
  else if (!durakladi && durakBasi !== null) {
    biriken += performance.now() - durakBasi
    durakBasi = null
  }
}

/** Telefondaki soru ekranı bir kez çağırır; ayrılırken saat serbest kalır */
export function useAtisSaati(durakladi: boolean) {
  useEffect(() => {
    atisSaatiDurdur(durakladi)
  }, [durakladi])
  useEffect(() => () => atisSaatiDurdur(false), [])
}
