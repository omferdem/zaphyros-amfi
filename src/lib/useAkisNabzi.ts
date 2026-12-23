import { useEffect, useState } from 'react'
import { nabizMetni } from './akisNabzi'
import { supabase } from './supabase'
import type { AdimTuru } from './tipler'

/** Aynı akış birçok şubede önerilir: sorgu kart sayısı kadar yinelenmesin diye sonuç kısa süre saklanır. */
const TAZELIK = 30_000
const bellek = new Map<string, { an: number; metin: Promise<string | null> }>()

async function oku(akisId: string): Promise<string | null> {
  const { data, error } = await supabase.from('lesson_steps').select('tur').eq('lesson_id', akisId).order('sira').order('id')
  if (error) throw error
  return nabizMetni(data as { tur: AdimTuru }[])
}

/** Ders başlatma kartı için akış sağlığı satırı; gösterilecek bir şey yoksa ya da okunamazsa null. */
export function useAkisNabzi(akisId: string | null): string | null {
  const [metin, setMetin] = useState<string | null>(null)
  useEffect(() => {
    setMetin(null)
    if (!akisId) return
    let iptal = false
    let kayit = bellek.get(akisId)
    if (!kayit || Date.now() - kayit.an > TAZELIK) {
      kayit = { an: Date.now(), metin: oku(akisId) }
      bellek.set(akisId, kayit)
      kayit.metin.catch(() => bellek.delete(akisId))
    }
    kayit.metin.then((m) => !iptal && setMetin(m)).catch(() => {})
    return () => {
      iptal = true
    }
  }, [akisId])
  return metin
}
