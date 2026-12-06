// Roket: bitişe varan öğrencinin telefonu soru yerine bayrak ekranı gösterir. Bilgi sunucudan beceri_baslat / beceri_at
// yanıtıyla gelir (ek istek yok) ve telefonda saklanır; yeni bir oyun turunda (oturum değişince) kendiliğinden kalkar.
import { useEffect, useState } from 'react'

const anahtar = (oturum: string) => `amfi_roket_bitti_${oturum}`
const OLAY = 'amfi-roket-bitti'

export function roketBitisiOku(oturum: string): number | null {
  try {
    const v = localStorage.getItem(anahtar(oturum))
    return v ? Number(v) || 1 : null
  } catch {
    return null
  }
}

export function roketBitisiYaz(oturum: string, sira: number | null): void {
  try {
    if (sira === null) localStorage.removeItem(anahtar(oturum))
    else localStorage.setItem(anahtar(oturum), String(sira))
  } catch {
    /* saklanamazsa bu açılışta bayrak gösterilmez */
  }
  window.dispatchEvent(new Event(OLAY))
}

/** Telefondaki bitiş sırası (bitirmediyse null); olay gelince güncellenir */
export function useRoketBitisi(oturum: string, etkin: boolean): number | null {
  const [sira, setSira] = useState<number | null>(() => (etkin ? roketBitisiOku(oturum) : null))
  useEffect(() => {
    const oku = () => setSira(etkin ? roketBitisiOku(oturum) : null)
    oku()
    window.addEventListener(OLAY, oku)
    return () => window.removeEventListener(OLAY, oku)
  }, [oturum, etkin])
  return sira
}
