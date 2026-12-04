/** İki aşamalı oyunlarda telefonun üstündeki küçük şerit: şu an soru mu, atış mı */
export default function FazSeridi({ mod, asama }: { mod: string; asama: 'soru' | 'atis' }) {
  const hamle = mod === 'kavga' || mod === 'kale'
  const parca = (etkin: boolean, simge: string, ad: string) => (
    <span aria-current={etkin ? 'step' : undefined} className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${etkin ? 'bg-ze-cyan text-slate-950' : 'border border-white/20 text-slate-400 opacity-60'}`}>
      <span aria-hidden>{simge}</span> {ad}
    </span>
  )
  return (
    <div className="flex flex-col items-center gap-1 shrink-0" data-denetim="faz-seridi" data-asama={asama}>
      <div className="flex items-center gap-2">
        {parca(asama === 'soru', '✏️', 'Soru')}
        {parca(asama === 'atis', '🎯', hamle ? 'Hamle' : 'Atış')}
      </div>
      {asama === 'soru' && <p className="text-xs font-bold text-center">{hamle ? 'Doğru bil, hamle kazan.' : 'Doğru bil, atış kazan.'}</p>}
    </div>
  )
}
