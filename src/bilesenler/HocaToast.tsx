import { useEffect, useState } from 'react'
import { TOAST_OLAYI, type ToastIstegi } from '../lib/hocaToast'

/** Perdede bir kez bağlanır; toastGoster() çağrılarını üstte ortada kısa bir etiket olarak gösterir */
export default function HocaToast() {
  const [t, setT] = useState<(ToastIstegi & { no: number }) | null>(null)
  useEffect(() => {
    let no = 0
    const dinle = (e: Event) => setT({ ...(e as CustomEvent<ToastIstegi>).detail, no: ++no })
    window.addEventListener(TOAST_OLAYI, dinle)
    return () => window.removeEventListener(TOAST_OLAYI, dinle)
  }, [])
  useEffect(() => {
    if (!t) return
    const z = setTimeout(() => setT(null), t.sureMs)
    return () => clearTimeout(z)
  }, [t])
  if (!t) return null
  const hata = t.tur === 'hata'
  return (
    <p
      key={t.no}
      role={hata ? 'alert' : 'status'}
      data-denetim="hoca-toast"
      data-tur={t.tur}
      className={`fixed left-1/2 -translate-x-1/2 z-[200] rounded-full px-4 py-2 text-sm font-bold shadow-2xl pointer-events-none whitespace-nowrap animate-pop ${hata ? 'bg-rose-600 text-white border border-rose-300' : 'bg-emerald-500 text-slate-950'}`}
      style={{ top: 'calc(var(--perde-ust, 0px) + 10px)' }}
    >
      {t.metin}
    </p>
  )
}
