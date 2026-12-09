import type { ComponentProps } from 'react'
import { useHocaDosyasi } from '../lib/hocaGorunumu'
import Gorsel from './Gorsel'

/** Seçilen hoca görünümüyle hoca görseli; tipin dosyası yoksa klasik hoca */
export default function HocaGorseli({ yaris = false, ...p }: Omit<ComponentProps<typeof Gorsel>, 'ad'> & { yaris?: boolean }) {
  const ad = useHocaDosyasi(yaris ? 'hoca-yaris' : 'hoca')
  return <Gorsel ad={ad} {...p} />
}
