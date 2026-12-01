import { OYUN_ANLATIMI, type OyunAnahtari } from '../lib/oyun'

/** Hocanın oyunu 20 saniyede anlatacağı hazır cümle: ne yapacağız, ne kazanılır, ne kaybedilmez */
export default function NasilAnlatilir({ oyun }: { oyun: OyunAnahtari }) {
  return (
    <details className="rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2 text-left" data-denetim="nasil-anlatilir">
      <summary className="cursor-pointer text-xs font-bold text-slate-200">Nasıl anlatılır? (20 saniye)</summary>
      <p className="mt-1 text-sm text-slate-100">"{OYUN_ANLATIMI[oyun]}"</p>
    </details>
  )
}
