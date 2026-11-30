import { useState } from 'react'
import { KAPAK_ADI, UI_GORSEL, type UiAdi } from '../lib/uiGorsel'
import { OYUNLAR, type OyunAnahtari } from '../lib/oyun'
import { takimBilgisi } from '../lib/takim'
import { gorselAdresi } from './Gorsel'

interface Ortak {
  /** Kenar uzunluğu (px) ya da CSS uzunluğu; verilmezse yazı boyuna uyar */
  boyut?: number | string
  alt?: string
  className?: string
}

/** Kare görsel: boyutu baştan belli olduğu için yüklenirken düzen kaymaz; yüklenemezse emoji aynı yeri kaplar. */
function Kare({ dosya, emoji, boyut = '1.25em', alt = '', className = '' }: Ortak & { dosya: string; emoji: string }) {
  const [yok, setYok] = useState<string | null>(null)
  const olcu = typeof boyut === 'number' ? `${boyut}px` : boyut
  const stil = { width: olcu, height: olcu }
  if (yok === dosya)
    return (
      <span className={`inline-flex items-center justify-center shrink-0 align-[-0.25em] leading-none ${className}`} style={{ ...stil, fontSize: `calc(${olcu.endsWith('em') ? '1em' : olcu} * 0.8)` }} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
        {emoji}
      </span>
    )
  return (
    <img
      src={gorselAdresi(dosya)}
      alt={alt}
      width={typeof boyut === 'number' ? boyut : 24}
      height={typeof boyut === 'number' ? boyut : 24}
      loading="lazy"
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none align-[-0.25em] ${className}`}
      style={stil}
      onError={() => setYok(dosya)}
    />
  )
}

export default function UiGorsel({ ad, ...ortak }: Ortak & { ad: UiAdi }) {
  return <Kare dosya={`ui-${ad}.webp`} emoji={UI_GORSEL[ad]} {...ortak} />
}

/** Oyun seçim kartı ve lobi başlığındaki kapak görseli */
export function OyunKapagi({ oyun, ...ortak }: Ortak & { oyun: OyunAnahtari }) {
  return <Kare dosya={`ui-kapak-${KAPAK_ADI[oyun]}.webp`} emoji={OYUNLAR[oyun].emoji} {...ortak} />
}

/** Takım amblemi: renk ve şekil birlikte (renk körü dostu). Yüklenemezse takımın simgesi görünür. */
export function TakimAmblemi({ no, ...ortak }: Ortak & { no: number }) {
  const sira = Math.max(1, Math.min(10, no))
  return <Kare dosya={`ui-takim-${sira}.webp`} emoji={takimBilgisi(sira).emoji} {...ortak} />
}
