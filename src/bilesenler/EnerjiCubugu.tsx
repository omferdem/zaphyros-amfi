// Sahnedeki her öğrencinin üstünde duran tek enerji çubuğu (kadro şeridi, Kale, Kule, Halat ve ejderha gibi oyun sahneleri aynı bileşeni kullanır).
// Veri: enerjiHesapla (lib/oyunMotoru.ts) 0..100. Renk yeşilden (100) sarıya (60) kırmızıya (0). Rakam yazılmaz; title ve aria-label "enerji N" der.
import { enerjiRengi, enerjiYuzdesi } from '../lib/enerjiCubugu'

export default function EnerjiCubugu({ enerji, genislik = '100%', yukseklik = 5 }: { enerji: number; genislik?: number | string; yukseklik?: number }) {
  const e = enerjiYuzdesi(enerji)
  return (
    <span
      data-denetim="enerji-cubugu"
      data-enerji={e}
      role="img"
      aria-label={`enerji ${e}`}
      title={`enerji ${e}`}
      className="block mx-auto overflow-hidden rounded-full bg-white/10 shrink-0"
      style={{ width: genislik, height: yukseklik }}
    >
      <span className="block h-full rounded-full transition-[width,background-color] duration-300 ease-out" style={{ width: `${e}%`, backgroundColor: enerjiRengi(e) }} />
    </span>
  )
}
