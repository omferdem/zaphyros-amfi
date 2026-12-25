// Tam ekran slaytta parmak hareketleri: çift dokunma çıkar, sağa / sola dokunma ya da kaydırma slayt değiştirir.
import { useEffect, useRef } from 'react'

export type Hareket = 'ileri' | 'geri' | 'cift' | null

/** İkinci dokunuş bu süre içinde gelirse çift dokunmadır; tek dokunuşun işi bu kadar bekler */
export const CIFT_MS = 280
const KAYDIRMA = 45

/** Kaydırma: parmak sola giderse ileri (sayfa çevirir gibi) */
export function kaydirma(dx: number, dy: number): Hareket {
  if (Math.abs(dx) < KAYDIRMA || Math.abs(dx) < Math.abs(dy) * 1.3) return null
  return dx < 0 ? 'ileri' : 'geri'
}

/** Tek dokunuş: sağ üçte bir ileri, sol üçte bir geri, orta boş */
export function dokunusYeri(x: number, genislik: number): Hareket {
  if (genislik <= 0) return null
  const o = x / genislik
  return o > 0.65 ? 'ileri' : o < 0.35 ? 'geri' : null
}

export const ciftMi = (onceki: { t: number; x: number; y: number } | null, t: number, x: number, y: number): boolean => !!onceki && t - onceki.t <= CIFT_MS + 40 && Math.hypot(x - onceki.x, y - onceki.y) < 90

const DUGME = 'button, a, input, select, textarea, label, summary, iframe'

/** Öğeye yayılacak dokunma dinleyicileri. `yalnizCift` iken tek dokunuş ve kaydırma sayfaya bırakılır; `tekli` kapalıysa tek dokunuş bir şey yapmaz. */
export function useDokunus(yap: (h: Exclude<Hareket, null>) => void, yalnizCift = false, tekli = true) {
  const is = useRef(yap)
  is.current = yap
  const bas = useRef<{ x: number; y: number } | null>(null)
  const son = useRef<{ t: number; x: number; y: number } | null>(null)
  const bekleyen = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(bekleyen.current), [])
  return {
    onPointerDown: (e: React.PointerEvent) => {
      bas.current = e.isPrimary && !(e.target as Element).closest(DUGME) ? { x: e.clientX, y: e.clientY } : null
    },
    onPointerCancel: () => {
      bas.current = null
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const b = bas.current
      bas.current = null
      if (!b) return
      const dx = e.clientX - b.x
      const dy = e.clientY - b.y
      const k = kaydirma(dx, dy)
      if (k) {
        son.current = null
        if (!yalnizCift) is.current(k)
        return
      }
      if (Math.hypot(dx, dy) > 25) return
      clearTimeout(bekleyen.current)
      if (ciftMi(son.current, e.timeStamp, e.clientX, e.clientY)) {
        son.current = null
        return is.current('cift')
      }
      son.current = { t: e.timeStamp, x: e.clientX, y: e.clientY }
      if (yalnizCift || !tekli) return
      const kutu = e.currentTarget.getBoundingClientRect()
      const y = dokunusYeri(e.clientX - kutu.left, kutu.width)
      if (y) bekleyen.current = setTimeout(() => is.current(y), CIFT_MS)
    },
  }
}
