// Hoca nabzı: açık oturum varken hoca ekranlarından yalnız biri 10 saniyede bir küçük bir yayın yollar. Aynı
// tarayıcıdaki sekmelerden biri kilidi tutar; başka cihazdaki kumanda perdenin nabzını duyuyorsa susar.
import { useEffect } from 'react'
import { NABIZ_ARALIGI, nabizGonderilsinMi, type NabizRolu } from './kanalSagligi'
import { NABIZ_OLAYI, tazeleKonusu } from './tazele'
import { yayinGonder } from './yayin'

export function useNabiz(oturum: string, rol: NabizRolu, etkin: boolean): void {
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
        if (nabizGonderilsinMi(rol, sonPerde, Date.now())) void yayinGonder(tazeleKonusu(oturum), 'nabiz', { rol })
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
  }, [oturum, rol, etkin])
}
