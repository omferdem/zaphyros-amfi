import { supabase } from './supabase'
import { zombiGoster } from './zombiGoster'
import type { VurusKaydi } from './ejderhaVurus'

/**
 * Ejderha ve roket sahneleri için zombi_goster sonuçlarına oyuncu başına beceri atışlarını (0073 beceri_goster) ekler.
 * Atış verisi gelmezse (fonksiyon yoksa, hata varsa) sonuçlar olduğu gibi döner: oyun eski kurallarla sürer.
 */
export async function zombiGosterBeceri(oturum: string, anahtar: string | null) {
  const [yanit, atislar] = await Promise.all([zombiGoster(oturum, anahtar), supabase.rpc('beceri_goster', { p_session: oturum, p_anahtar: anahtar })])
  const liste = (atislar.data as { oyuncular?: { k: string; atis: (VurusKaydi | null)[] | null }[] } | null)?.oyuncular
  const oyuncular = (yanit.data as { oyuncular?: { k?: string; atis?: (VurusKaydi | null)[] }[] } | null)?.oyuncular
  if (liste?.length && oyuncular) {
    const harita = new Map(liste.map((x) => [x.k, x.atis ?? []]))
    for (const o of oyuncular) if (o.k && harita.has(o.k)) o.atis = harita.get(o.k)
  }
  return yanit
}
