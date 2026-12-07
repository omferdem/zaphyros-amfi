import { useEffect, useState } from 'react'
import { yorumSec, type Yorum } from '../lib/yorum'

const OLAY = 'amfi-yorum'
const sonAnahtarlar: string[] = []

/** Adaylardan tekrar etmeyen birini seçip perdedeki yorumcu bandına yollar. */
export function yorumYayinla(adaylar: Yorum[]): void {
  const y = yorumSec(adaylar, sonAnahtarlar)
  if (!y) return
  sonAnahtarlar.push(y.anahtar)
  if (sonAnahtarlar.length > 6) sonAnahtarlar.shift()
  window.dispatchEvent(new CustomEvent<Yorum>(OLAY, { detail: y }))
}

/** Perdenin üstünde tek satırlık yorumcu bandı; her yorum 6 saniye kalır. */
export default function YorumBandi() {
  const [yorum, setYorum] = useState<{ metin: string; id: number } | null>(null)

  useEffect(() => {
    let sayac = 0
    let zaman: ReturnType<typeof setTimeout> | undefined
    let oncelikliBitis = 0
    function dinle(e: Event) {
      const y = (e as CustomEvent<Yorum>).detail
      if (!y?.metin) return
      if (!y.oncelikli && Date.now() < oncelikliBitis) return
      oncelikliBitis = y.oncelikli ? Date.now() + 6000 : 0
      setYorum({ metin: y.metin, id: ++sayac })
      clearTimeout(zaman)
      zaman = setTimeout(() => setYorum(null), 6000)
    }
    window.addEventListener(OLAY, dinle)
    return () => {
      window.removeEventListener(OLAY, dinle)
      clearTimeout(zaman)
    }
  }, [])

  if (!yorum) return null
  return (
    <div key={yorum.id} className="pointer-events-none fixed -translate-x-1/2 z-[58] max-w-[min(92vw,40rem)] w-max pop"
      style={{ top: 'calc(var(--perde-ust, 0px) + 11rem)', left: 'calc((100vw - var(--perde-sag, 0px) - var(--enerji-sag, 0px)) / 2)' }}
      role="status"
    >
      <p className="cam-panel rounded-full px-6 py-2 text-lg sm:text-xl font-display font-extrabold text-center shadow-2xl">{yorum.metin}</p>
    </div>
  )
}
