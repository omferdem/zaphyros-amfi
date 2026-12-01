// Atış aşaması: telefon oyun modunu sorar; hoca kumandadan ısınma turu açar ya da atışları durdurur.
// Broadcast yalnız "yeniden sor" ve "ısınma" haberidir; durdurmanın kendisi veritabanındadır (0066), öğrenci taklit edemez.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { OYUNLAR, type OyunAnahtari } from './oyun'

const kanalAdi = (oturum: string) => `atis:${oturum}`

export interface OyunDurumu {
  /** Atış ya da hamle aşaması olan oyun; başka oyunda ya da 0066 yoksa null */
  mod: OyunAnahtari | null
  /** Hoca bu sorudaki atışları durdurdu */
  dur: boolean
}

export async function oyunDurumuSor(oturum: string): Promise<OyunDurumu> {
  const { data, error } = await supabase.rpc('oyun_kurali', { p_session: oturum })
  const v = data as { mod?: string; dur?: boolean } | null
  const mod = !error && v?.mod && v.mod in OYUNLAR && OYUNLAR[v.mod as OyunAnahtari].beceri ? (v.mod as OyunAnahtari) : null
  return { mod, dur: !!mod && !!v?.dur }
}

/** `anahtar` (soru ve sonucu) değişince ya da hocadan haber gelince yeniden sorar; `isinma` ısınma çağrısında artar */
export function useOyunDurumu(oturum: string, anahtar: string): OyunDurumu & { isinma: number } {
  const [d, setD] = useState<OyunDurumu>({ mod: null, dur: false })
  const [haber, setHaber] = useState(0)
  const [isinma, setIsinma] = useState(0)
  useEffect(() => {
    let iptal = false
    void oyunDurumuSor(oturum).then((v) => !iptal && setD(v))
    return () => {
      iptal = true
    }
  }, [oturum, anahtar, haber])
  useEffect(() => {
    const kanal = supabase
      .channel(kanalAdi(oturum))
      .on('broadcast', { event: 'dur' }, () => setHaber((h) => h + 1))
      .on('broadcast', { event: 'isinma' }, () => {
        setHaber((h) => h + 1)
        setIsinma((n) => n + 1)
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum])
  return { ...d, isinma }
}

export async function atisHaberi(oturum: string, olay: 'dur' | 'isinma') {
  const kanal = supabase.channel(kanalAdi(oturum))
  await kanal.httpSend(olay, { t: Date.now() }).catch(() => {})
  void supabase.removeChannel(kanal)
}
