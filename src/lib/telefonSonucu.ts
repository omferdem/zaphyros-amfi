// Sonuç açılınca telefon puan durumunu ve enerjisini tek istekte sorar (0068). Fonksiyon henüz yoksa eski iki istek yapılır;
// zaman aşımı gibi başka hatalarda yeniden denenmez, sunucuya ikinci yük bindirilmez.
import { cihazKimligi } from './cihaz'
import { supabase } from './supabase'

/** Enerji bilgisi geldiğinde üstteki kimlik şeridine haber verilir */
export const ENERJIM_OLAYI = 'amfi:enerjim'
/** Bütün sınıf aynı anda sormasın: istek bu süre içinde rastgele bir anda gider */
export const SONUC_YAYILIMI = 2500

export async function telefonSonucu(oturum: string): Promise<{ sonucum: unknown; enerji: unknown } | null> {
  const p = { p_session: oturum, p_cihaz: cihazKimligi() }
  const { data, error } = await supabase.rpc('telefon_sonucum', p)
  if (!error) return data as { sonucum: unknown; enerji: unknown } | null
  if (error.code !== 'PGRST202') return null
  const [s, e] = await Promise.all([supabase.rpc('benim_sonucum', p), supabase.rpc('benim_enerjim', p)])
  return { sonucum: s.data, enerji: e.data }
}
