import { useState } from 'react'
import { SEKIL_KIRPMASI, avatar, avatarGorseli } from '../lib/avatar'
import { gorselAdresi } from './Gorsel'

/** Takma adın simgesi: avatar görseli; yüklenemezse renkli şekil içinde hayvan */
export default function AvatarSimgesi({ ad, className = 'w-6 h-6 text-sm' }: { ad: string; className?: string }) {
  const a = avatar(ad)
  const dosya = avatarGorseli(ad)
  const [yok, setYok] = useState<string | null>(null)
  if (yok !== dosya)
    return <img src={gorselAdresi(dosya)} alt="" width={24} height={24} loading="lazy" draggable={false} className={`inline-block shrink-0 object-contain select-none ${className}`} data-avatar onError={() => setYok(dosya)} />
  return (
    <span className={`inline-flex items-center justify-center shrink-0 leading-none ${className}`} style={{ background: a.renk, clipPath: SEKIL_KIRPMASI[a.sekil] }} data-avatar aria-hidden>
      {a.hayvan}
    </span>
  )
}
