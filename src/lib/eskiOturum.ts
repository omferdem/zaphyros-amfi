// Unutulmuş açık oturum denetimi (saf fonksiyon).

/** Açık kalmış eski oturum: 12 saati geçen ve bitmemiş dersler uyarılır (hoca sonraki derste unutulmuş oturumu kapatır). */
export function eskiAcikOturum(o: { basladi: string; bitti: string | null }, simdi = Date.now()): boolean {
  return !o.bitti && simdi - new Date(o.basladi).getTime() > 12 * 3600 * 1000
}
