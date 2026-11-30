import { SEKIL_KIRPMASI, kimlik } from '../lib/kimlik'
import { gorselAdresi } from './Gorsel'

/**
 * Sahne karakterinin köşesindeki küçük kimlik rozeti: öğrencinin telefonundaki ve kadro şeridindeki avatar, kendi rengi ve
 * şekliyle. Kapsayıcısı konumlanmış (relative ya da absolute) olmalıdır.
 */
export default function KimlikRozeti({ ad, className = '-right-[6%] bottom-0' }: { ad: string; className?: string }) {
  const k = kimlik(ad)
  return (
    <span aria-hidden data-kimlik={k.kod} className={`absolute z-10 flex items-center justify-center w-[44%] min-w-[10px] max-w-[26px] aspect-square pointer-events-none ${className}`} style={{ background: k.renk, clipPath: SEKIL_KIRPMASI[k.sekil] }}>
      <img src={gorselAdresi(k.gorsel)} alt="" draggable={false} loading="lazy" className="w-[82%] h-[82%] object-contain" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
    </span>
  )
}
