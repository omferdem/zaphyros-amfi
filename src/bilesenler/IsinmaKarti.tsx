// Isınma: cihaz bu oyunu ilk kez görüyorsa ya da hoca ısınma turu açtıysa, puansız bir deneme atışı. Sunucuya hiçbir
// şey yazmaz (atış süresi başlamaz, beceri denemesi kaydı tutulmaz).
import { useEffect, useRef, useState } from 'react'
import { oku, sakla } from '../lib/cihaz'
import { hedefKonumu } from '../lib/hedef'
import { HAMLELER, HAMLE_BILGISI } from '../lib/kavga'
import { KALE_HAMLELERI, KALE_HAMLE_BILGISI } from '../lib/kaleKusatma'
import HedefTahtasi from './HedefTahtasi'

export const isinmaAnahtari = (mod: string) => `amfi_isinma_${mod}`
export const isinmaGoruldu = (mod: string) => oku(isinmaAnahtari(mod)) === '1'

const TOHUM = 4242

export default function IsinmaKarti({ mod, sureMs, kapat }: { mod: string; /** Hoca açtıysa kart bu süre sonunda kendiliğinden kapanır */ sureMs?: number; kapat?: () => void }) {
  const [asama, setAsama] = useState<'davet' | 'deneme' | 'bitti' | 'kapali'>('davet')
  const hamle = mod === 'kavga' || mod === 'kale'
  function bitir() {
    sakla(isinmaAnahtari(mod), '1')
    setAsama('kapali')
    kapat?.()
  }
  const bitirRef = useRef(bitir)
  bitirRef.current = bitir
  useEffect(() => {
    if (!sureMs) return
    const t = setTimeout(() => bitirRef.current(), sureMs)
    return () => clearTimeout(t)
  }, [sureMs])
  if (asama === 'kapali') return null
  return (
    <section className="glass-panel p-2 space-y-2 text-center" data-denetim="isinma" data-asama={asama}>
      {/* Tek satır: açık sorunun şıkları aşağı itilmesin */}
      <div className="flex items-center gap-2">
        <p className="flex-1 min-w-0 text-xs font-bold text-left leading-tight">{sureMs ? 'Isınma turu: puansız deneme' : `İlk kez mi? Puansız ${hamle ? 'hamle' : 'atış'} denemesi`}</p>
        {asama === 'davet' && (
          <button className="ikincil-buton !py-1.5 !px-3 text-xs shrink-0" onClick={() => setAsama('deneme')}>
            Dene
          </button>
        )}
        <button className="shrink-0 text-xs text-slate-300 underline py-2 px-1" onClick={bitir}>
          Geç
        </button>
      </div>
      {asama === 'deneme' &&
        (mod === 'kale' ? (
          <div className="grid grid-cols-3 gap-2">
            {KALE_HAMLELERI.map((h) => (
              <button key={h} className="rounded-2xl border border-white/15 bg-white/10 py-3 font-bold" onClick={() => setAsama('bitti')}>
                <span className="block text-3xl" aria-hidden>
                  {KALE_HAMLE_BILGISI[h].emoji}
                </span>
                {KALE_HAMLE_BILGISI[h].kisa}
              </button>
            ))}
          </div>
        ) : hamle ? (
          <div className="grid grid-cols-3 gap-2">
            {HAMLELER.map((h) => (
              <button key={h} className="rounded-2xl border border-white/15 bg-white/10 py-3 font-bold" onClick={() => setAsama('bitti')}>
                <span className="block text-3xl" aria-hidden>
                  {HAMLE_BILGISI[h].emoji}
                </span>
                {HAMLE_BILGISI[h].ad}
              </button>
            ))}
          </div>
        ) : (
          <DenemeHedefi bitti={() => setAsama('bitti')} />
        ))}
      {asama === 'bitti' && <p className="text-sm font-bold text-ze-lime">Tamam, böyle olacak. Bu deneme puana sayılmadı.</p>}
    </section>
  )
}

function DenemeHedefi({ bitti }: { bitti: () => void }) {
  const [ms, setMs] = useState(0)
  useEffect(() => {
    const sifir = performance.now()
    let kare = 0
    const don = () => {
      setMs((performance.now() - sifir) % 8000)
      kare = requestAnimationFrame(don)
    }
    kare = requestAnimationFrame(don)
    return () => cancelAnimationFrame(kare)
  }, [])
  const k = hedefKonumu('okculuk', TOHUM, ms)
  return (
    <button className="mx-auto block" onPointerDown={bitti} onClick={(e) => e.detail === 0 && bitti()} aria-label="Deneme tahtası: nişan ortadayken dokun">
      <HedefTahtasi bicim="dart" className="w-40 h-40">
        <g transform={`translate(${k.x * 100} ${k.y * 100})`}>
          <circle r="9" fill="none" stroke="#0f172a" strokeWidth="4.5" />
          <circle r="9" fill="none" stroke="#22e3d2" strokeWidth="2.5" />
          <circle r="2" fill="#22e3d2" />
        </g>
      </HedefTahtasi>
      <span className="block text-xs text-slate-300">Nişan ortadayken dokun</span>
    </button>
  )
}
