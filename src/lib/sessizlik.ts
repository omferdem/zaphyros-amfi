// Kumandadaki "sınıftan ses yok" satırı (saf fonksiyon). Yalnız hocanın telefonunda görünür.

export const SESSIZLIK_SN = 12 * 60
/** Yeniden açılan eski derste son cevap günler öncesindendir; o zaman uyarının anlamı yoktur */
const TAVAN_SN = 3 * 3600

export interface SessizlikGirdisi {
  /** Sunucunun bildirdiği: son cevaptan bu yana geçen saniye */
  sessizSn: number | null | undefined
  adimTuru: string | undefined
  /** Yoklama, oyun, quiz, mola ya da duraklatma sürüyor */
  engel: boolean
  /** "Şimdi değil" denen an (ms) */
  sustu: number | null
  simdi: number
}

/** Uyarıdaki dakika; uyarı çıkmayacaksa null */
export function sessizDakika({ sessizSn, adimTuru, engel, sustu, simdi }: SessizlikGirdisi): number | null {
  if (sessizSn == null || adimTuru !== 'slayt' || engel) return null
  if (sessizSn < SESSIZLIK_SN || sessizSn > TAVAN_SN) return null
  if (sustu !== null && simdi - sustu < SESSIZLIK_SN * 1000) return null
  return Math.floor(sessizSn / 60)
}
