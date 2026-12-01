import { useState } from 'react'
import { yayinGonder } from '../lib/yayin'
import { tazeleKonusu } from '../lib/tazele'

/** Perdede: bazı telefonlar soruyu almamış olabilir; tek dokunuşla soru yeniden yayınlanır (durum haberi ve nabız). */
export default function GerideUyarisi({ oturum, adim }: { oturum: string; adim: string }) {
  const [yollandi, setYollandi] = useState(false)
  function yayinla() {
    setYollandi(true)
    void yayinGonder(`oturum:${oturum}`, 'durum', { yenile: adim })
    void yayinGonder(tazeleKonusu(oturum), 'nabiz', { rol: 'perde' })
    setTimeout(() => setYollandi(false), 8000)
  }
  return (
    <p className="w-full flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-amber-200" role="status" data-denetim="geride">
      <span>⚠ Bazı telefonlar soruyu almamış olabilir.</span>
      <button className="rounded-xl bg-amber-400 text-slate-950 font-bold px-3 py-1.5 disabled:opacity-60" disabled={yollandi} onClick={yayinla}>
        {yollandi ? '✓ Yeniden yayınlandı' : 'Soruyu yeniden yayınla'}
      </button>
    </p>
  )
}
