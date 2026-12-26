import { akranKarsilastir } from '../lib/akranTartismasi'

/**
 * İki turlu akran tartışması sonunda 1. Tur (bireysel) ve 2. Tur (tartışma sonrası) dağılımlarını yan yana gösterir.
 */
export default function AkranKarsilastirma({
  etiketler,
  ilkDagilim,
  sonDagilim,
  dogruIndex,
}: {
  etiketler: string[]
  ilkDagilim: number[]
  sonDagilim: number[]
  dogruIndex?: number | null
}) {
  const k = akranKarsilastir(etiketler, ilkDagilim, sonDagilim, dogruIndex)
  return (
    <section className="cam-panel rounded-2xl p-4 lg:p-5 space-y-3 border border-cyan-300/35" data-denetim="akran-karsilastirma">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm lg:text-base font-extrabold text-cyan-200">
          🗣️ Akran Tartışması Değişimi (1. Tur: {k.ilkToplam} oy → 2. Tur: {k.sonToplam} oy)
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {k.satirlar.map((s, i) => {
          const artti = s.farkYuzde > 0
          const azaldi = s.farkYuzde < 0
          return (
            <div
              key={i}
              className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-3 ${
                s.dogru ? 'border-emerald-300/60 bg-emerald-500/15' : 'border-white/10 bg-white/5'
              }`}
            >
              <span className="font-bold text-sm lg:text-base truncate">
                {s.dogru && '✓ '}
                {s.etiket}
              </span>
              <span className="font-mono text-xs lg:text-sm font-extrabold whitespace-nowrap tabular-nums">
                %{s.ilkYuzde} → %{s.sonYuzde}{' '}
                <span className={artti ? 'text-emerald-300' : azaldi ? 'text-rose-300' : 'text-slate-400'}>
                  ({artti ? `+${s.farkYuzde}` : s.farkYuzde}p)
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
