import { useEffect, useRef, useState } from 'react'
import { hakKullan } from '../lib/hatirlat'
import { HATIRLAT_OLAYI } from '../lib/tazele'
import { titret } from '../lib/titresim'
import { cevapladiMi } from '../lib/cevapKaydi'

const GORUNME = 15_000

/** Öğrenci telefonu: hoca hatırlatınca, bu soruya cevap vermediyse kısa titreşim ve yazı. Cevap verince ya da 15 saniyede kaybolur. */
export default function HatirlatmaNotu({ oturum, adim }: { oturum: string; adim: { id: string; tur: string; soru_durum?: string | null } }) {
  const [gorunur, setGorunur] = useState(false)
  const son = useRef(adim)
  son.current = adim
  useEffect(() => {
    setGorunur(false)
    const dinle = (e: Event) => {
      const a = son.current
      if ((e as CustomEvent<{ adim?: unknown } | null>).detail?.adim !== a.id || a.soru_durum !== 'acik') return
      if (cevapladiMi(oturum, a) || !hakKullan('telefon', oturum, a.id)) return
      titret([120, 80, 120])
      setGorunur(true)
    }
    window.addEventListener(HATIRLAT_OLAYI, dinle)
    return () => window.removeEventListener(HATIRLAT_OLAYI, dinle)
  }, [oturum, adim.id])
  useEffect(() => {
    if (!gorunur) return
    const bitis = setTimeout(() => setGorunur(false), GORUNME)
    const bak = setInterval(() => cevapladiMi(oturum, son.current) && setGorunur(false), 700)
    return () => {
      clearTimeout(bitis)
      clearInterval(bak)
    }
  }, [gorunur, oturum])
  if (!gorunur || adim.soru_durum !== 'acik') return null
  return (
    <p role="status" data-denetim="hatirlatma" className="rounded-2xl border border-amber-300/50 bg-amber-500/15 px-4 py-3 mb-3 text-center text-sm font-bold text-amber-100">
      Hocan cevabını bekliyor
    </p>
  )
}
