// Atış aşaması: telefon oyun modunu sorar; hoca kumandadan ısınma turu açar ya da atışları durdurur.
// Broadcast yalnız "yeniden sor" ve "ısınma" haberidir; durdurmanın kendisi veritabanındadır (0066), öğrenci taklit edemez.
import { useEffect, useRef, useState } from 'react'
import { useTazele } from './tazele'
import { yayinGonder } from './yayin'
import { OYUN_ESKIME } from './yoklamaAraligi'
import { supabase } from './supabase'
import { OYUNLAR, type OyunAnahtari } from './oyun'

const kanalAdi = (oturum: string) => `atis:${oturum}`

export interface OyunDurumu {
  /** Atış ya da hamle aşaması olan oyun; başka oyunda ya da 0066 yoksa null */
  mod: OyunAnahtari | null
  /** Hoca bu sorudaki atışları durdurdu */
  dur: boolean
  /** Zombi turunda beceri aşaması (barikat ve kurtarma) açık; hoca kapatmışsa ya da başka oyunda false (0077) */
  zombiBeceri?: boolean
}

export interface KaleTelefonSatiri {
  takim: number
  sur: number
  icKale: number
  gedikAcildi: boolean
  dustu: boolean
  fetheden: number | null
  kampKuruldu: boolean
  ilerlemeYuzde: number
  sonVurus: number
  sonHedef: number | null
  sonAlinan: number
  sonKalkan: boolean
  sonOnarim: number
  kurtardi: boolean
}

export interface KaleTelefonOzeti {
  oynanan: number
  kaleler: KaleTelefonSatiri[]
}

/** Sunucu yanıt vermezse null döner (önceki bilgi korunur) */
export async function oyunDurumuSor(oturum: string): Promise<OyunDurumu | null> {
  const { data, error } = await supabase.rpc('oyun_kurali', { p_session: oturum })
  if (error || !data) return null
  const v = data as { mod?: string; dur?: boolean; zb?: boolean }
  const mod = v.mod && v.mod in OYUNLAR && OYUNLAR[v.mod as OyunAnahtari].beceri ? (v.mod as OyunAnahtari) : null
  return { mod, dur: !!mod && !!v.dur, zombiBeceri: v.mod === 'zombi' && v.zb === true }
}

/** `anahtar` (adım) değişince ya da hocadan haber gelince yeniden sorar; `isinma` ısınma çağrısında artar. `bilinen`:
 * sunucudan en az bir yanıt alındı */
export function useOyunDurumu(
  oturum: string,
  anahtar: string,
): OyunDurumu & { isinma: number; bilinen: boolean; kale: KaleTelefonOzeti | null } {
  const [d, setD] = useState<OyunDurumu>({ mod: null, dur: false })
  const [bilinen, setBilinen] = useState(false)
  const [haber, setHaber] = useState(0)
  const [isinma, setIsinma] = useState(0)
  const [kale, setKale] = useState<KaleTelefonOzeti | null>(null)
  // Her soruda bütün sınıf sormaz: oyun değişince hoca haber verir; haber kaçarsa bilgi en çok bir buçuk dakika eskir
  const sonSoru = useRef({ an: 0, haber: -1, oturum: '' })
  // Durdurma yalnız verildiği soru içindir: sunucu yeniden sorulmadan da sonraki soruda kalkar
  const [durAdimi, setDurAdimi] = useState<string | null>(null)
  useTazele('oyun', () => setHaber((h) => h + 1), 1500)
  useEffect(() => {
    const s = sonSoru.current
    const taze = s.oturum === oturum && s.haber === haber && Date.now() - s.an < OYUN_ESKIME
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
    setKale(null)
    const kanal = supabase
      .channel(kanalAdi(oturum))
      .on('broadcast', { event: 'dur' }, () => setHaber((h) => h + 1))
      .on('broadcast', { event: 'isinma' }, () => {
        setHaber((h) => h + 1)
        setIsinma((n) => n + 1)
      })
      .on('broadcast', { event: 'kale' }, ({ payload }) => {
        const v = payload as KaleTelefonOzeti | null
        setKale(v && Array.isArray(v.kaleler) && v.kaleler.length > 0 && v.oynanan > 0 ? v : null)
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum])
  return { ...d, dur: d.dur && durAdimi === anahtar, isinma, bilinen, kale }
}

export const atisHaberi = (oturum: string, olay: 'dur' | 'isinma') => yayinGonder(kanalAdi(oturum), olay, { t: Date.now() })

export const kaleDurumuYayinla = (oturum: string, ozet: KaleTelefonOzeti) =>
  yayinGonder(kanalAdi(oturum), 'kale', ozet as unknown as Record<string, unknown>)
