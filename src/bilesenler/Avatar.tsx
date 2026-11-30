import { SEKIL_KIRPMASI, avatar } from '../lib/avatar'

/** Takma adın simgesi: renkli şekil içinde hayvan */
export default function AvatarSimgesi({ ad, className = 'w-6 h-6 text-sm' }: { ad: string; className?: string }) {
  const a = avatar(ad)
  return (
    <span className={`inline-flex items-center justify-center shrink-0 leading-none ${className}`} style={{ background: a.renk, clipPath: SEKIL_KIRPMASI[a.sekil] }} data-avatar aria-hidden>
      {a.hayvan}
    </span>
  )
}
