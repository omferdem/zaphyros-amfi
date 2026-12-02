import type { EnerjiliOyuncu } from '../lib/takimEnerjisi'
import { takimBilgisi } from '../lib/takim'
import { isimYaz } from '../lib/isimKurali'
import KimlikRozeti from './KimlikRozeti'

/** Karakterin altında ya da üstünde küçük enerji barı */
export function MiniBar({ enerji, className = 'w-full' }: { enerji: number; className?: string }) {
  return (
    <span className={`block h-[0.7cqh] min-h-[3px] rounded-full bg-black/70 overflow-hidden ${className}`} title={`Enerji ${enerji}`}>
      <span className={`block h-full ${enerji >= 60 ? 'bg-emerald-400' : enerji >= 30 ? 'bg-amber-400' : 'bg-rose-500'} transition-[width] duration-700`} style={{ width: `${enerji}%` }} />
    </span>
  )
}

/**
 * Sahnedeki tek öğrenci: sonuca göre hareket eder (doğruda `dogruSinifi` ve simgesi, yanlışta `yanlisSinifi`), altında
 * enerji barı, çevresinde takım rengi durur. Altında adı HER ZAMAN yazar (dar karo: ilk ad, en çok 8 karakter, en az 11 px). `raund` değişince hareket yeniden oynar.
 */
export default function SahneKisisi({ o, raund, gorsel, dogruSinifi, yanlisSinifi, dogruSimgesi, yanlisSimgesi, genislik }: { o: EnerjiliOyuncu; raund: number; gorsel: React.ReactNode; dogruSinifi: string; yanlisSinifi: string; dogruSimgesi?: React.ReactNode; yanlisSimgesi?: React.ReactNode; genislik: string }) {
  const dogru = o.son === 'arti'
  const yanlis = o.son === 'eksi' || o.son === 'bos'
  const renk = o.takim ? takimBilgisi(o.takim).hex : '#94a3b8'
  return (
    <li className="relative flex flex-col items-center" style={{ width: genislik }} data-kisi={o.son ?? 'yok'} data-oyuncu>
      <span key={raund} className={`relative inline-flex justify-center rounded-[40%] ${dogru ? dogruSinifi : yanlis ? yanlisSinifi : ''}`} style={{ boxShadow: `0 0 0 2px ${renk}` }} title={o.ad}>
        {dogru && dogruSimgesi}
        {yanlis && yanlisSimgesi}
        {gorsel}
        <KimlikRozeti ad={o.ad} />
      </span>
      <MiniBar enerji={o.enerji} className="w-[80%]" />
      <span data-oyuncu-ad className="whitespace-nowrap rounded bg-slate-950/80 px-1 font-bold leading-tight" style={{ borderBottom: `2px solid ${renk}`, fontSize: 'max(11px, min(1.6cqh, 13px))' }}>
        {isimYaz(o.ad, 41)}
      </span>
    </li>
  )
}
