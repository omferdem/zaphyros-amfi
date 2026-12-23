// Telefonun kendi cevap kaydı: hangi soruya cevap verdiği yalnız o telefonda saklanır.
import { oku } from './cihaz'

export const fikirAnahtari = (oturum: string, adim: string) => `amfi_fikir_${oturum}_${adim}`
export const oyAnahtari = (oturum: string, adim: string) => `amfi_oy_${oturum}_${adim}`
export const cevapAnahtari = (adim: string) => `amfi_cevap_${adim}`

export function cevapladiMi(oturum: string, adim: { id: string; tur: string }): boolean {
  if (adim.tur === 'soru') return oku(cevapAnahtari(adim.id)) !== null
  if (adim.tur === 'oylama') return oku(oyAnahtari(oturum, adim.id)) !== null
  const f = oku(fikirAnahtari(oturum, adim.id))
  return f !== null && f !== '[]'
}
