// Atış aşaması: telefon oyun modunu sorar; hoca kumandadan ısınma turu açar ya da atışları durdurur.
// Broadcast yalnız "yeniden sor" ve "ısınma" haberidir; durdurmanın kendisi veritabanındadır (0066), öğrenci taklit edemez.
import { useEffect, useRef, useState } from 'react'
import { useTazele } from './tazele'
import { ARALIK } from './yoklamaAraligi'
import { supabase } from './supabase'
import { OYUNLAR, type OyunAnahtari } from './oyun'

const kanalAdi = (oturum: string) => `atis:${oturum}`

export interface OyunDurumu {
  /** Atış ya da hamle aşaması olan oyun; başka oyunda ya da 0066 yoksa null */
  mod: OyunAnahtari | null
  /** Hoca bu sorudaki atışları durdurdu */
  dur: boolean
}

/** Sunucu yanıt vermezse null döner (önceki bilgi korunur) */
export async function oyunDurumuSor(oturum: string): Promise<OyunDurumu | null> {
  const { data, error } = await supabase.rpc('oyun_kurali', { p_session: oturum })
  if (error || !data) return null
  const v = data as { mod?: string; dur?: boolean }
  const mod = v.mod && v.mod in OYUNLAR && OYUNLAR[v.mod as OyunAnahtari].beceri ? (v.mod as OyunAnahtari) : null
  return { mod, dur: !!mod && !!v.dur }
}

/** `anahtar` (adım) değişince ya da hocadan haber gelince yeniden sorar; `isinma` ısınma çağrısında artar. `bilinen`:
 * sunucudan en az bir yanıt alındı */
export function useOyunDurumu(oturum: string, anahtar: string): OyunDurumu & { isinma: number; bilinen: boolean } {
  const [d, setD] = useState<OyunDurumu>({ mod: null, dur: false })
  const [bilinen, setBilinen] = useState(false)
  const [haber, setHaber] = useState(0)
  const [isinma, setIsinma] = useState(0)
  // Her soruda bütün sınıf sormaz: oyun değişince hoca haber verir; haber kaçarsa bilgi en çok bir buçuk dakika eskir
  const sonSoru = useRef({ an: 0, haber: -1, oturum: '' })
  // Durdurma yalnız verildiği soru içindir: sunucu yeniden sorulmadan da sonraki soruda kalkar
  const [durAdimi, setDurAdimi] = useState<string | null>(null)
  useTazele('oyun', () => setHaber((h) => h + 1), 1500)
  useEffect(() => {
    const s = sonSoru.current
    const taze = s.oturum === oturum && s.haber === haber && Date.now() - s.an < ARALIK.oyun
    if (taze) return
    let iptal = false
    const t = setTimeout(() => {
      void oyunDurumuSor(oturum).then((v) => {
        if (iptal) return
        setBilinen(!!v)
        if (!v) return
        // Oyun yokken yanıt eski sayılır: oyun başlayınca ilk adımda yeniden sorulur
        sonSoru.current = { an: v.mod ? Date.now() : 0, haber, oturum }
        setD(v)
        setDurAdimi(v.dur ? anahtar : null)
      })
    }, Math.random() * 1200)
    return () => {
      iptal = true
      clearTimeout(t)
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
  return { ...d, dur: d.dur && durAdimi === anahtar, isinma, bilinen }
}

export async function atisHaberi(oturum: string, olay: 'dur' | 'isinma') {
  const kanal = supabase.channel(kanalAdi(oturum))
  await kanal.httpSend(olay, { t: Date.now() }).catch(() => {})
  void supabase.removeChannel(kanal)
}
