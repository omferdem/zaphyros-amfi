import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { pencereAbone, pencereKapat, siradakiPencere, type PencereIstegi } from '../lib/pencere'

function Kutu({ p }: { p: PencereIstegi }) {
  const [deger, setDeger] = useState(p.tur === 'girdi' ? p.deger : '')
  const kutu = useRef<HTMLFormElement>(null)
  const tehlike = p.tur !== 'bilgi' && p.tur !== 'secim' && !!p.tehlike
  const bitir = (onay: boolean, secim: string | null = null) => {
    pencereKapat(p.no)
    if (p.tur === 'secim') p.coz(onay ? (secim ?? p.dugmeler[0].deger) : null)
    else if (p.tur === 'onay') p.coz(onay)
    else if (p.tur === 'bilgi') p.coz()
    else p.coz(onay ? deger : null)
  }
  const bitirRef = useRef(bitir)
  bitirRef.current = bitir

  // Kutu açıkken tuşlar arkadaki ekrana (sahne kısayolları, sunum kumandası) ulaşmaz; Tab kutunun içinde döner
  useEffect(() => {
    const onceki = document.activeElement as HTMLElement | null
    const tus = (e: KeyboardEvent) => {
      e.stopPropagation()
      if (e.key === 'Escape') {
        e.preventDefault()
        bitirRef.current(false)
        return
      }
      const odaklar = [...(kutu.current?.querySelectorAll<HTMLElement>('button, input') ?? [])]
      const i = odaklar.indexOf(document.activeElement as HTMLElement)
      if (e.key === 'Tab') {
        e.preventDefault()
        odaklar[(i + (e.shiftKey ? -1 : 1) + odaklar.length) % odaklar.length]?.focus()
      } else if (i < 0) {
        // Odak kutunun dışına düştüyse tuş sayfayı oynatmasın, odak geri alınsın
        e.preventDefault()
        odaklar[0]?.focus()
      }
    }
    window.addEventListener('keydown', tus, true)
    return () => {
      window.removeEventListener('keydown', tus, true)
      onceki?.focus?.()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4" data-denetim="pencere" data-katman="modal" onClick={(e) => e.target === e.currentTarget && bitir(false)}>
      <form
        ref={kutu}
        role={p.tur === 'girdi' ? 'dialog' : 'alertdialog'}
        aria-modal="true"
        aria-labelledby={`pencere-${p.no}`}
        className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-slate-900 border border-white/15 shadow-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 text-left text-white animate-pop"
        onSubmit={(e) => {
          e.preventDefault()
          bitir(true)
        }}
      >
        <div className="space-y-2">
          <h2 id={`pencere-${p.no}`} className="font-display font-extrabold text-lg leading-snug whitespace-pre-line">
            {p.baslik}
          </h2>
          {p.tur !== 'bilgi' && p.metin && <p className="text-sm text-slate-300 whitespace-pre-line">{p.metin}</p>}
        </div>
        {p.tur === 'girdi' && <input autoFocus className="giris-kutusu w-full min-h-11" aria-labelledby={`pencere-${p.no}`} value={deger} onChange={(e) => setDeger(e.target.value)} />}
        {p.tur === 'secim' ? (
          <div className="flex flex-col sm:flex-row gap-2">
            {p.dugmeler.map((d, i) => (
              <button key={d.deger} type={i === 0 ? 'submit' : 'button'} autoFocus={i === 0} className={`flex-1 min-h-12 rounded-xl px-5 py-2 font-bold ${d.tehlike ? 'bg-rose-600 hover:bg-rose-500 text-white' : i === 0 ? 'parlak-buton' : 'ikincil-buton'}`} onClick={i === 0 ? undefined : () => bitir(true, d.deger)}>
                {d.etiket}
              </button>
            ))}
            <button type="button" className="min-h-11 px-3 text-sm text-slate-300 underline" onClick={() => bitir(false)}>
              Vazgeç
            </button>
          </div>
        ) : (
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          {p.tur !== 'bilgi' && (
            <button type="button" autoFocus={tehlike && p.tur !== 'girdi'} className="ikincil-buton min-h-11" onClick={() => bitir(false)}>
              {(p.tur === 'onay' && p.vazgecEtiketi) || 'Vazgeç'}
            </button>
          )}
          <button type="submit" disabled={p.tur === 'girdi' && !!p.gerekliMetin && deger.trim() !== p.gerekliMetin.trim()} autoFocus={!tehlike && p.tur !== 'girdi'} className={`min-h-11 rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed ${tehlike ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'parlak-buton'}`}>
            {p.tur === 'bilgi' ? 'Tamam' : (p.onayEtiketi ?? 'Tamam')}
          </button>
        </div>
        )}
      </form>
    </div>
  )
}

export default function PencereKatmani() {
  const p = useSyncExternalStore(pencereAbone, siradakiPencere, () => null)
  if (!p) return null
  return createPortal(<Kutu key={p.no} p={p} />, document.body)
}
