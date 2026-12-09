// Duraklatma (0084): hoca açık soruyu, etkinliği ve quizi durdurur; sayaçlar kaldığı saniyede bekler.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Perde ve kumanda: açık soruyu ve şubenin açık quizini birlikte durdurur ya da sürdürür */
export async function oyunDuraklat(oturum: string, dur: boolean, anahtar: string | null = null): Promise<boolean> {
  const { data, error } = await supabase.rpc('oyun_duraklat', { p_session: oturum, p_dur: dur, p_anahtar: anahtar })
  return !error && (data as { durum?: string } | null)?.durum === 'tamam'
}

export async function quizDuraklat(quiz: string, dur: boolean): Promise<boolean> {
  const { error } = await supabase.rpc('quiz_duraklat', { p_quiz: quiz, p_dur: dur })
  return !error
}

/**
 * Geri sayım: [kalan ms, kur(kalan ms)]. Duraklatılmışken kalan sabit durur, devam edince oradan akar.
 * Devam anında eski bitiş kullanılmaz (yoksa süre dolmuş sanılıp soru kapanırdı).
 */
export function useSayac(durakladi: boolean, baslangic: number | null | undefined = null): [number | null, (ms: number | null | undefined) => void] {
  const [s, setS] = useState<{ bitis: number | null; donmus: number | null }>(() => ({ bitis: typeof baslangic === 'number' ? Date.now() + baslangic : null, donmus: null }))
  const [simdi, setSimdi] = useState(Date.now())
  const akiyor = s.bitis !== null
  useEffect(() => {
    if (!akiyor) return
    const t = setInterval(() => setSimdi(Date.now()), 200)
    return () => clearInterval(t)
  }, [akiyor])

  // Çizim sırasında düzeltilir: React ara kareyi ekrana ve etkilere vermeden yeniden çizer
  if (durakladi && s.bitis !== null) setS({ bitis: null, donmus: Math.max(0, s.bitis - Date.now()) })
  else if (!durakladi && s.donmus !== null) setS({ bitis: Date.now() + s.donmus, donmus: null })

  const kur = useCallback((ms: number | null | undefined) => {
    setS({ bitis: typeof ms === 'number' ? Date.now() + ms : null, donmus: null })
    setSimdi(Date.now())
  }, [])
  const kalan = s.donmus ?? (s.bitis === null ? null : Math.max(0, s.bitis - simdi))
  return [kalan, kur]
}
