// Hoca nabzı: açık oturum varken hoca ekranlarından yalnız biri 10 saniyede bir küçük bir yayın yollar. Aynı
// tarayıcıdaki sekmelerden biri kilidi tutar; başka cihazdaki kumanda perdenin nabzını duyuyorsa susar.
import { useEffect, type RefObject } from 'react'
import { NABIZ_ARALIGI, nabizGonderilsinMi, type NabizRolu } from './kanalSagligi'
import { NABIZ_OLAYI, tazeleKonusu } from './tazele'
import { yayinGonder } from './yayin'

/** `telefon`: son 2 dakikada görünen telefon sayısı; kumanda bunu nabızdan okur, ayrıca dinlemez. `basladi`: ders başlangıcı; nabza geçen süre (sn) olarak eklenir, telefon dersin kaçıncı dakikasında olduğunu buradan bilir */
export function useNabiz(oturum: string, rol: NabizRolu, etkin: boolean, basladi: string | null = null, telefon?: RefObject<number | null>): void {
  useEffect(() => {
    if (!etkin) return
    let sonPerde: number | null = null
    const duy = (e: Event) => {
      if ((e as CustomEvent<{ rol?: string } | null>).detail?.rol === 'perde') sonPerde = Date.now()
    }
    window.addEventListener(NABIZ_OLAYI, duy)
    let durdu = false
    let birak = () => {}
    let zamanlayici: ReturnType<typeof setInterval> | undefined
    const basla = () => {
      const yolla = () => {
        if (nabizGonderilsinMi(rol, sonPerde, Date.now())) void yayinGonder(tazeleKonusu(oturum), 'nabiz', { rol, ...(basladi ? { gecen: Math.max(0, Math.round((Date.now() - Date.parse(basladi)) / 1000)) } : {}), ...(telefon?.current != null ? { telefon: telefon.current } : {}) })
      }
      yolla()
      zamanlayici = setInterval(yolla, NABIZ_ARALIGI)
    }
    if (navigator.locks)
      void navigator.locks.request(`amfi-nabiz-${oturum}`, () => {
        if (durdu) return Promise.resolve()
        basla()
        return new Promise<void>((coz) => (birak = coz))
      })
    else basla()
    return () => {
      durdu = true
      clearInterval(zamanlayici)
      birak()
      window.removeEventListener(NABIZ_OLAYI, duy)
    }
  }, [oturum, rol, etkin, basladi, telefon])
}
