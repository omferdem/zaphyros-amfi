// Derse kalan süre: şubenin ders saati ve hocanın ders süresinden kendiliğinden bulunur; perde ve kumanda aynı hesabı kullanır.
import { useEffect, useState } from 'react'
import { DERS_DK, dersBitisi, saatleriCoz } from './dersSaati'
import { supabase } from './supabase'

/** Ders süresi (dakika) hocanın hesabında durur: bütün şubelerde ve bilgisayarlarda aynıdır */
export async function dersSuresiOku(): Promise<number> {
  const { data } = await supabase.auth.getSession()
  const n = Number(data.session?.user.user_metadata?.ders_dk)
  return Number.isInteger(n) && n >= 20 && n <= 300 ? n : DERS_DK
}

export async function dersSuresiYaz(dk: number): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { ders_dk: dk } })
  if (error) throw error
}

/** Dersin biteceği an (ms); undefined: okunuyor, null: ders saati girilmemiş ya da bu ders o saatte değil */
export function useDersBitisi(oturum: string, etkin = true): number | null | undefined {
  const [bitis, setBitis] = useState<number | null | undefined>(undefined)
  useEffect(() => {
    setBitis(undefined)
    if (!etkin || !oturum) return
    let iptal = false
    void Promise.all([supabase.from('sessions').select('basladi, tur, courses(ders_saatleri)').eq('id', oturum).maybeSingle(), dersSuresiOku()])
      .then(([{ data }, dk]) => {
        const o = data as unknown as { basladi: string; tur: string; courses: { ders_saatleri: string | null } | null } | null
        if (!iptal) setBitis(!o || o.tur === 'etkinlik' ? null : dersBitisi(saatleriCoz(o.courses?.ders_saatleri), o.basladi, dk, new Date()))
      })
      .catch(() => !iptal && setBitis(null))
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
