// Hocanın sahne durumu oturuma da yazılır (sessions.sahne_notu): podyum açık mı, Zapoot sonrası dönüş noktası.
// localStorage hızlı yoldur; bu not sayfa başka cihazda ya da yeni sekmede açılınca durumu geri getirir.
// Sütun yoksa (migration henüz uygulanmamış kurulum) ya da ağ yoksa sessizce atlanır; sahne bundan etkilenmez.
import { supabase } from './supabase'

import { notuBirlestir, type SahneNotu } from './sahneNotuMantik'
export type { DonusNotu, SahneNotu } from './sahneNotuMantik'

export async function sahneNotuOku(oturumId: string): Promise<SahneNotu> {
  const { data, error } = await supabase.from('sessions').select('sahne_notu').eq('id', oturumId).maybeSingle()
  if (error || !data) return {}
  return ((data as { sahne_notu?: SahneNotu }).sahne_notu ?? {}) as SahneNotu
}

export async function sahneNotuYaz(oturumId: string, parca: SahneNotu): Promise<void> {
  try {
    const mevcut = await sahneNotuOku(oturumId)
    await supabase.from('sessions').update({ sahne_notu: notuBirlestir(mevcut, parca) }).eq('id', oturumId)
  } catch {
    /* önemsiz: yerel kayıt yeter */
  }
}
