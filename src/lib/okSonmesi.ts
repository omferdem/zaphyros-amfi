// Hedef tahtasındaki oklar ve dartlar kendiliğinden söner: ilk 5/8'i tam görünür, kalan 3/8'inde sönerek kaybolur (varsayılan
// toplam 8 saniye). Aynı anda en çok 12 ok çizilir. Sayfa yeni açıldığında ya da yeniden bağlanınca eski atışlar tahtaya
// yığılmaz: yalnız son 3 atış 3 saniye gösterilir. Hoca ⋯ menüsünden süreyi seçer (yerel ayar).
import { useEffect, useState } from 'react'
import { oku, sakla } from './cihaz'

export type OkTutma = 'kisa' | 'orta' | 'uzun' | 'hep'
export const OK_TUTMA_MS: Record<OkTutma, number> = { kisa: 5000, orta: 8000, uzun: 20000, hep: Number.POSITIVE_INFINITY }
export const OK_TUTMA_ADI: Record<OkTutma, string> = { kisa: 'Kısa (5 sn)', orta: 'Orta (8 sn)', uzun: 'Uzun (20 sn)', hep: 'Hep' }
export const EN_COK_OK = 12
export const ILK_ACILIS_OK = 3
export const ILK_ACILIS_MS = 3000

/** Okun yaşına göre görünürlüğü: 1 tam, 0 yok */
export function okOpakligi(yasMs: number, toplamMs: number): number {
  if (!Number.isFinite(toplamMs) || yasMs <= 0) return 1
  const tam = (toplamMs * 5) / 8
  if (yasMs <= tam) return 1
  if (yasMs >= toplamMs) return 0
  return 1 - (yasMs - tam) / (toplamMs - tam)
}

/**
 * Çizilecek oklar (eskiden yeniye): görülme anı kayıtlıysa yaşına göre sönük, süresi dolanlar ve 12'yi aşan en eskiler çıkar.
 * Kayıtsız atış yeni sayılır.
 */
export function gorunenOklar<T extends { anahtar: string }>(atislar: T[], gorulme: ReadonlyMap<string, number>, simdi: number, toplamMs: number): (T & { soluk: number })[] {
  const l = atislar
    .map((a) => ({ ...a, soluk: okOpakligi(simdi - (gorulme.get(a.anahtar) ?? simdi), toplamMs) }))
    .filter((a) => a.soluk > 0)
  return l.slice(-EN_COK_OK)
}

/** Sayfa ilk açıldığında mevcut atışların görülme anları: son 3 atış 3 saniye daha gösterilir, öncekiler görünmez */
export function ilkAcilisGorulmesi(anahtarlar: string[], simdi: number, toplamMs: number): Map<string, number> {
  const m = new Map<string, number>()
  const sonlar = new Set(anahtarlar.slice(-ILK_ACILIS_OK))
  const sure = Number.isFinite(toplamMs) ? toplamMs : ILK_ACILIS_MS
  for (const k of anahtarlar) m.set(k, sonlar.has(k) ? simdi - Math.max(0, sure - ILK_ACILIS_MS) : simdi - sure - 1)
  return m
}

const ANAHTAR = 'amfi_ok_tutma'
const OLAY = 'amfi-ok-tutma'

export function okTutmaOku(): OkTutma {
  const v = oku(ANAHTAR)
  return v === 'kisa' || v === 'uzun' || v === 'hep' ? v : 'orta'
}

export function useOkTutma(): [OkTutma, (v: OkTutma) => void] {
  const [v, setV] = useState<OkTutma>(okTutmaOku)
  useEffect(() => {
    const g = () => setV(okTutmaOku())
    window.addEventListener(OLAY, g)
    return () => window.removeEventListener(OLAY, g)
  }, [])
  return [
    v,
    (yeni) => {
      sakla(ANAHTAR, yeni)
      window.dispatchEvent(new Event(OLAY))
    },
  ]
}
