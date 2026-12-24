import { HOCA_TIPLERI, hocaTipiSec, secilenHocaTipi, useHazirTipler, type HocaTipi } from '../lib/hocaGorunumu'
import { useState } from 'react'
import { gorselAdresi } from './Gorsel'

/** Hocanın perdedeki karakterini seçtiği küçük alan (Derslerim sayfasında). */
export default function HocaGorunumu() {
  const [secili, setSecili] = useState<HocaTipi>(secilenHocaTipi())
  const hazir = useHazirTipler()
  return (
    <details className="group" data-denetim="hoca-gorunumu">
      {/* Seçili hoca ana sayfada da görünür; tıklayınca seçim açılır */}
      <summary className="cam-panel cursor-pointer list-none flex items-center gap-4 rounded-3xl px-5 py-3 select-none hover:bg-white/10">
        <img
          src={gorselAdresi(`${HOCA_TIPLERI.find((t) => t.anahtar === (hazir[secili] === false ? 'klasik' : secili))!.onek}-normal.webp`)}
          alt=""
          className="h-28 w-16 sm:w-28 shrink-0 object-contain"
          data-denetim="hoca-secili"
        />
        <span className="flex-1 min-w-0">
          <span className="block text-xl font-extrabold">Perdedeki hocam</span>
          <span className="block text-sm text-slate-300">{HOCA_TIPLERI.find((t) => t.anahtar === secili)!.ad}</span>
        </span>
        <span className="ikincil-buton shrink-0 group-open:hidden">Değiştir</span>
        <span className="ikincil-buton shrink-0 hidden group-open:inline-block">Kapat</span>
      </summary>
      <div className="mt-3 space-y-2">
        <p className="text-sm text-slate-300">Derste perdenin köşesinde ve hocayla yarışta görünen karakter. Seçimin hesabına kaydolur.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {HOCA_TIPLERI.map((t) => {
            const var_ = hazir[t.anahtar] === true
            return (
              <button
                key={t.anahtar}
                disabled={!var_}
                aria-pressed={secili === t.anahtar}
                onClick={() => {
                  hocaTipiSec(t.anahtar)
                  setSecili(t.anahtar)
                }}
                className={`rounded-2xl border p-3 text-center transition ${secili === t.anahtar ? 'border-emerald-300 bg-emerald-500/20' : 'border-white/15 bg-white/5'} ${var_ ? 'hover:bg-white/10' : 'opacity-50 cursor-not-allowed'}`}
              >
                <span className="block h-24 flex items-center justify-center">
                  {var_ ? <img src={gorselAdresi(`${t.onek}-normal.webp`)} alt="" className="h-24 object-contain" /> : <span className="text-5xl" aria-hidden>{t.emoji}</span>}
                </span>
                <span className="block text-sm font-bold mt-1">{t.ad}</span>
                {!var_ && hazir[t.anahtar] === false && <span className="block text-[11px] text-slate-400">Görseli henüz eklenmedi</span>}
              </button>
            )
          })}
        </div>
      </div>
    </details>
  )
}
