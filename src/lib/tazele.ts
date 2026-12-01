// "Yenile" haberi: hoca perdesi ya da kumanda bir şey değiştirince telefonlara (ve perdeye) neyin değiştiğini yayınlar;
// telefonlar yalnız o zaman, birbirine dağılmış kısa bir gecikmeyle sorar. Haber veri taşımaz: gerçek bilgi sunucudan
// okunur, bu yüzden sahte haber en fazla fazladan bir sorguya yol açar. Yayın veritabanına yazılmaz.
import { useEffect, useRef } from 'react'
import { supabase } from './supabase'

export type Tazelenen = 'sinif' | 'oyun' | 'bilgi' | 'quiz' | 'perde'

const OLAY = 'amfi-tazele'
const kanalAdi = (oturum: string) => `tazele:${oturum}`
/** Bütün sınıf aynı anda sormasın */
const DAGILIM = 2500

export function tazeleGonder(oturum: string, ...neler: Tazelenen[]): void {
  const kanal = supabase.channel(kanalAdi(oturum))
  void kanal
    .httpSend('tazele', { neler })
    .catch(() => {})
    .finally(() => void supabase.removeChannel(kanal))
}

/** Sayfada bir kez: gelen haberi tarayıcı olayına çevirir */
export function useTazeleKanali(oturum: string): void {
  useEffect(() => {
    const kanal = supabase
      .channel(kanalAdi(oturum))
      .on('broadcast', { event: 'tazele' }, ({ payload }) => {
        const neler = (payload as { neler?: Tazelenen[] } | null)?.neler
        if (Array.isArray(neler)) window.dispatchEvent(new CustomEvent(OLAY, { detail: neler }))
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum])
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
