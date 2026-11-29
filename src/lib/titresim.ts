// Telefon titreşimi. Öğrenci kapatabilir (erişilebilirlik); tercih yalnızca o telefonda saklanır.
import { oku, sakla } from './cihaz'

const ANAHTAR = 'amfi_titresim'

export const titresimAcikMi = () => oku(ANAHTAR) !== '0'
export const titresimAyarla = (acik: boolean) => sakla(ANAHTAR, acik ? '1' : '0')

export function titret(desen: number | number[]): void {
  if (!titresimAcikMi()) return
  try {
    navigator.vibrate?.(desen)
  } catch {
    /* titreşim desteklenmiyor */
  }
}
