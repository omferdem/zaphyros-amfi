// Toplu süre ezme (v0.89.0): hoca o oturumdaki bütün soruların süresini tek ayarla değiştirir; sorunun kendi süresi dokunulmaz.
import { supabase } from './supabase'
import { toastGoster } from './hocaToast'

export const SURE_SECENEKLERI = [10, 15, 20, 30, 45, 60, 90] as const
export const SURE_OLAYI = 'amfi-sure-degisti'

export interface SureDegisti {
  sure_ezme: number | null
  kalan_ms: number | null
}

export const sureEtiketi = (sn: number | null | undefined): string => (sn ? `${sn} sn` : 'Soruların kendi süresi')

/**
 * Süreyi koyar (sn) ya da kaldırır (null). `simdiki`: açık soruya da uygulanır, geçen süre korunur (kalan en az 3 sn);
 * kapalıysa açık sorunun kalan süresi aynı kalır. Başarıyı ve hatayı toast ile bildirir; perde yeni süreyi olaydan öğrenir.
 */
export async function sureEzmeAyarla(oturumId: string, sn: number | null, simdiki: boolean, anahtar: string | null = null): Promise<boolean> {
  const { data, error } = await supabase.rpc('sure_ezme_ayarla', { p_session: oturumId, p_sn: sn, p_simdiki: simdiki, p_anahtar: anahtar })
  const v = data as { durum?: string; hata?: string; kalan_ms?: number | null } | null
  if (error || !v || v.durum !== 'tamam') {
    toastGoster(v?.hata === 'sn_gecersiz' ? 'Süre 5 ile 300 saniye arasında olmalı' : 'Süre ayarlanamadı, tekrar dene', 'hata')
    return false
  }
  toastGoster(sn ? `Süre: ${sn} sn` : 'Süre: soruların kendi süresi')
  window.dispatchEvent(new CustomEvent<SureDegisti>(SURE_OLAYI, { detail: { sure_ezme: sn, kalan_ms: typeof v.kalan_ms === 'number' ? v.kalan_ms : null } }))
  return true
}
