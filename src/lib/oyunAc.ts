import { supabase } from './supabase'
import { OYUN_OLAYI, type OyunAnahtari } from './oyun'

/** Takımla oynanabilen oyunlar ve seçilebilir grup sayıları (halat çekme her zaman 2 takımdır). */
export const GRUPLU_OYUNLAR: OyunAnahtari[] = ['takim', 'kule', 'kale', 'kavga']
/** Hem bireysel hem takımla oynanabilen oyunlar: takım seçilirse (grup sayısı verilirse) öğrenciler takımlara ayrılır, oyunun sahnesi aynı kalır, sıralama ve final takım bazında da gösterilir. */
export const TAKIM_SECILEBILIR: OyunAnahtari[] = ['ejderha', 'merdiven', 'hoca', 'okculuk', 'dart', 'nisan']
export const GRUP_SAYILARI = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const
/** Oyunun kaldırdığı takım sayıları: Mahalle Kapışması en çok 3 takımla oynanır */
export const grupSayilari = (mod: string | null): readonly number[] => (mod === 'kavga' ? [2, 3] : GRUP_SAYILARI)

/**
 * Yarışma kipini açar (anahtar verilirse) ya da bireysele döner (null). Önce öteki oyunların panelleri, takım ve hocayla yarış
 * kapatılır: perdede yalnızca seçilen oyun kalır. Takımlı oyunlarda grup sayısı verilebilir (varsayılan 3; halat 2).
 * Hata varsa false döner.
 */
export async function oyunuAc(oturumId: string, anahtar: OyunAnahtari | null, grup: number | null = null, takimiKoru = false): Promise<boolean> {
  const takimli = anahtar === 'takim' || anahtar === 'halat' || anahtar === 'kule' || anahtar === 'kale' || anahtar === 'kavga' || (anahtar !== null && TAKIM_SECILEBILIR.includes(anahtar) && grup !== null)
  // Seçilmeyen kipler kapanır (hata önemsenmez, zaten kapalı olabilir)
  // takimiKoru: yarım bırakılan takım oyununun üyelikleri silinmez (takim_beklet kipi zaten kapatmıştır)
  if (!takimli && !takimiKoru) await supabase.rpc('takim_ayarla', { p_session: oturumId, p_anahtar: null, p_sayi: 0 })
  if (anahtar !== 'hoca') await supabase.rpc('hoca_yaris_ayarla', { p_session: oturumId, p_anahtar: null, p_acik: false })
  if (anahtar === null) {
    window.dispatchEvent(new CustomEvent(OYUN_OLAYI, { detail: { oyun: '__kapat' } }))
    return true
  }
  let hata = false
  if (takimli) {
    const sayi = anahtar === 'halat' ? 2 : Math.min(anahtar === 'kavga' ? 3 : 10, Math.max(2, grup ?? 3))
    const { data, error } = await supabase.rpc('takim_ayarla', { p_session: oturumId, p_anahtar: null, p_sayi: sayi })
    hata = !!error || !!(data as { hata?: string })?.hata
  }
  if (anahtar === 'hoca') {
    const { data, error } = await supabase.rpc('hoca_yaris_ayarla', { p_session: oturumId, p_anahtar: null, p_acik: true })
    hata = hata || !!error || !!(data as { hata?: string })?.hata
  }
  if (hata) return false
  // Olay yalnızca seçilen oyunu açar; öteki paneller kendilerini kapatır
  window.dispatchEvent(new CustomEvent(OYUN_OLAYI, { detail: { oyun: anahtar } }))
  return true
}
