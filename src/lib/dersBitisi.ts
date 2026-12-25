// Derse kalan süre: hocanın yazdığı ders bitiş saatinden bulunur; perde ve kumanda aynı hesabı kullanır.
import { useEffect, useState } from 'react'
import { dersBitisi, saatleriCoz } from './dersSaati'
import { supabase } from './supabase'

/** Dersin biteceği an (ms); undefined: okunuyor, null: bitiş saati girilmemiş ya da bu ders o saatte değil */
export function useDersBitisi(oturum: string, etkin = true): number | null | undefined {
  const [bitis, setBitis] = useState<number | null | undefined>(undefined)
  useEffect(() => {
    setBitis(undefined)
    if (!etkin || !oturum) return
    let iptal = false
    void supabase
      .from('sessions')
      .select('basladi, tur, courses(ders_saatleri)')
      .eq('id', oturum)
      .maybeSingle()
      .then(({ data }) => {
        const o = data as unknown as { basladi: string; tur: string; courses: { ders_saatleri: string | null } | null } | null
        if (!iptal) setBitis(!o || o.tur === 'etkinlik' ? null : dersBitisi(saatleriCoz(o.courses?.ders_saatleri), o.basladi, new Date()))
      })
    return () => {
      iptal = true
    }
  }, [oturum, etkin])
  return bitis
}

/** "32 dk", son dakikada "1 dk", bitince "süre doldu" */
export const kalanDakika = (bitis: number, simdi: number): string => (bitis <= simdi ? 'süre doldu' : `${Math.ceil((bitis - simdi) / 60_000)} dk`)

/** Dakika yazısı için yavaş saat */
export function useDakikaSaati(etkin: boolean): number {
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    if (!etkin) return
    setSimdi(Date.now())
    const t = setInterval(() => setSimdi(Date.now()), 5000)
    return () => clearInterval(t)
  }, [etkin])
  return simdi
}
