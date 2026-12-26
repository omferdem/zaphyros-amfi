// "Yenile" haberi: hoca perdesi ya da kumanda bir şey değiştirince telefonlara (ve perdeye) neyin değiştiğini yayınlar;
// telefonlar yalnız o zaman, birbirine dağılmış kısa bir gecikmeyle sorar. Haber veri taşımaz: gerçek bilgi sunucudan
// okunur, bu yüzden sahte haber en fazla fazladan bir sorguya yol açar. Yayın veritabanına yazılmaz.
import { useEffect, useRef } from 'react'
import { supabase } from './supabase'
import { kanalSagligi } from './kanalSagligi'
import { yayinGonder } from './yayin'

export type Tazelenen = 'sinif' | 'oyun' | 'bilgi' | 'quiz' | 'perde' | 'varlik'

const OLAY = 'amfi-tazele'
/** Başka bir hoca ekranının nabzı duyuldu */
export const NABIZ_OLAYI = 'amfi-nabiz'
/** Hoca açık soruya cevap vermeyenlere hatırlattı */
export const HATIRLAT_OLAYI = 'amfi-hatirlat'
/** Açık soru panosu ya da akran tartışması 2. tur haberi */
export const SORU_PANOSU_OLAYI = 'amfi-soru-panosu'
export const AKRAN_TUR2_OLAYI = 'amfi-akran-tur2'
const kanalAdi = (oturum: string) => `tazele:${oturum}`

let sonPanoHaberi: unknown = null
export const sonPanoDurumu = () => sonPanoHaberi
/** Bütün sınıf aynı anda sormasın */
const DAGILIM = 2500

export const tazeleKonusu = kanalAdi

export function tazeleGonder(oturum: string, ...neler: Tazelenen[]): void {
  void yayinGonder(kanalAdi(oturum), 'tazele', { neler })
}

/** Sayfada bir kez: gelen haberi tarayıcı olayına çevirir ve nabzı sayar. `kanalNo` değişince kanal yeniden kurulur */
export function useTazeleKanali(oturum: string, kanalNo = 0): void {
  useEffect(() => {
    const kanal = supabase
      .channel(kanalAdi(oturum))
      .on('broadcast', { event: 'tazele' }, ({ payload }) => {
        kanalSagligi.haber()
        const neler = (payload as { neler?: Tazelenen[] } | null)?.neler
        if (Array.isArray(neler)) window.dispatchEvent(new CustomEvent(OLAY, { detail: neler }))
      })
      .on('broadcast', { event: 'nabiz' }, ({ payload }) => {
        kanalSagligi.haber()
        window.dispatchEvent(new CustomEvent(NABIZ_OLAYI, { detail: payload }))
      })
      .on('broadcast', { event: 'hatirlat' }, ({ payload }) => {
        kanalSagligi.haber()
        window.dispatchEvent(new CustomEvent(HATIRLAT_OLAYI, { detail: payload }))
      })
      .on('broadcast', { event: 'soru_panosu' }, ({ payload }) => {
        kanalSagligi.haber()
        sonPanoHaberi = payload
        window.dispatchEvent(new CustomEvent(SORU_PANOSU_OLAYI, { detail: payload }))
      })
      .on('broadcast', { event: 'akran_tur2' }, ({ payload }) => {
        kanalSagligi.haber()
        window.dispatchEvent(new CustomEvent(AKRAN_TUR2_OLAYI, { detail: payload }))
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum, kanalNo])
}

/** Haber gelince `yap` çalışır; `dagilim` 0 ise hemen */
export function useTazele(ne: Tazelenen, yap: () => void, dagilim = DAGILIM): void {
  const is = useRef(yap)
  is.current = yap
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const dinle = (e: Event) => {
      if (!(e as CustomEvent<Tazelenen[]>).detail.includes(ne)) return
      clearTimeout(t)
      t = setTimeout(() => is.current(), Math.random() * dagilim)
    }
    window.addEventListener(OLAY, dinle)
    return () => {
      clearTimeout(t)
      window.removeEventListener(OLAY, dinle)
    }
  }, [ne, dagilim])
}
