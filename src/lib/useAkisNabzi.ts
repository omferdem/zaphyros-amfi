import { useEffect, useState } from 'react'
import { nabizMetni } from './akisNabzi'
import { supabase } from './supabase'
import type { AdimAyari, AdimTuru } from './tipler'

/** Aynı akış birçok şubede önerilir: sorgu kart sayısı kadar yinelenmesin diye sonuç kısa süre saklanır. */
const TAZELIK = 30_000
export interface AkisOzeti {
  /** Akış sağlığı satırı; gösterilecek bir şey yoksa null */
  nabiz: string | null
  adimSayisi: number
}
const bellek = new Map<string, { an: number; ozet: Promise<AkisOzeti> }>()

async function oku(akisId: string): Promise<AkisOzeti> {
  const { data, error } = await supabase.from('lesson_steps').select('tur, ayar').eq('lesson_id', akisId).order('sira').order('id')
  if (error) throw error
  return { nabiz: nabizMetni(data as { tur: AdimTuru; ayar: AdimAyari }[]), adimSayisi: data.length }
}

/** Ders başlatma kartı için akışın özeti; okunamazsa null. */
export function useAkisNabzi(akisId: string | null): AkisOzeti | null {
  const [ozet, setOzet] = useState<AkisOzeti | null>(null)
  useEffect(() => {
    setOzet(null)
    if (!akisId) return
    let iptal = false
    let kayit = bellek.get(akisId)
    if (!kayit || Date.now() - kayit.an > TAZELIK) {
      kayit = { an: Date.now(), ozet: oku(akisId) }
      bellek.set(akisId, kayit)
      kayit.ozet.catch(() => bellek.delete(akisId))
    }
    kayit.ozet.then((o) => !iptal && setOzet(o)).catch(() => {})
    return () => {
      iptal = true
    }
  }, [akisId])
  return ozet
}
