// Keskin Nişancı hedeflerinin çizimi (dünya birimiyle, SVG içinde). Oyuncak balon, teneke ve drone; gerçek silah ya da
// insan hedef yoktur.
import { useState } from 'react'
import type { NisanHedefi } from '../lib/nisan'
import { gorselAdresi } from './Gorsel'

/** Görselin yerleşimi: en (yarıçapın katı), boy/en oranı, hedef merkezinin üstten yeri (boyun oranı) ve puanın yüksekliği */
const GORSELI = {
  kirmizi: { dosya: 'nisan-balon-kirmizi.webp', en: 1.8, oran: 256 / 129, orta: 0.29, yazi: 0.25 },
  mavi: { dosya: 'nisan-balon-mavi.webp', en: 1.8, oran: 256 / 160, orta: 0.34, yazi: 0.25 },
  yesil: { dosya: 'nisan-balon-yesil.webp', en: 1.8, oran: 256 / 139, orta: 0.3, yazi: 0.25 },
  altin: { dosya: 'nisan-balon-altin.webp', en: 1.8, oran: 256 / 132, orta: 0.28, yazi: 0.25 },
  teneke: { dosya: 'nisan-teneke.webp', en: 1.34, oran: 256 / 172, orta: 0.5, yazi: 0.2 },
  drone: { dosya: 'nisan-ufo-drone.webp', en: 2.4, oran: 249 / 256, orta: 0.54, yazi: 1.05 },
} as const

const BALON = { kirmizi: '#f43f5e', mavi: '#38bdf8', yesil: '#34d399', altin: '#fbbf24' } as const

export default function NisanHedefiCizimi({ h }: { h: NisanHedefi }) {
  const r = h.r
  const [yok, setYok] = useState(false)
  const g = GORSELI[h.tur]
  if (!yok)
    return (
      <g transform={`translate(${h.x} ${h.y})`} data-hedef={h.no}>
        <image href={gorselAdresi(g.dosya)} x={(-g.en * r) / 2} y={-g.en * r * g.oran * g.orta} width={g.en * r} height={g.en * r * g.oran} onError={() => setYok(true)} />
        <text y={r * g.yazi} textAnchor="middle" fontSize={r * 0.6} fontWeight="800" fill="#fff" stroke="#0f172a" strokeWidth={r * 0.14} paintOrder="stroke">
          {h.puan}
        </text>
      </g>
    )
  // Görsel yüklenemezse çizim
  return (
    <g transform={`translate(${h.x} ${h.y})`} data-hedef={h.no}>
      {h.tur === 'teneke' ? (
        <>
          <rect x={-r * 0.65} y={-r * 0.9} width={r * 1.3} height={r * 1.8} rx={r * 0.18} fill="#94a3b8" stroke="#0f172a" strokeWidth={r * 0.12} />
          <rect x={-r * 0.65} y={-r * 0.35} width={r * 1.3} height={r * 0.7} fill="#e11d48" />
          <ellipse cx="0" cy={-r * 0.9} rx={r * 0.65} ry={r * 0.18} fill="#cbd5e1" stroke="#0f172a" strokeWidth={r * 0.08} />
          <text y={r * 0.2} textAnchor="middle" fontSize={r * 0.55} fontWeight="800" fill="#fff">
            {h.puan}
          </text>
        </>
      ) : h.tur === 'drone' ? (
        <>
          <ellipse cy={r * 0.1} rx={r} ry={r * 0.45} fill="#a78bfa" stroke="#0f172a" strokeWidth={r * 0.12} />
          <path d={`M${-r * 0.45} ${-r * 0.2}a${r * 0.45} ${r * 0.5} 0 0 1 ${r * 0.9} 0Z`} fill="#e0f2fe" stroke="#0f172a" strokeWidth={r * 0.1} />
          {[-0.6, 0, 0.6].map((k) => (
            <circle key={k} cx={r * k} cy={r * 0.18} r={r * 0.11} fill="#fde047" />
          ))}
          <text y={r * 0.95} textAnchor="middle" fontSize={r * 0.55} fontWeight="800" fill="#fff" stroke="#0f172a" strokeWidth={r * 0.12} paintOrder="stroke">
            {h.puan}
          </text>
        </>
      ) : (
        <>
          <path d={`M0 ${r * 0.9}q${-r * 0.3} ${r * 0.5} ${r * 0.1} ${r}`} fill="none" stroke="#e2e8f0" strokeWidth={r * 0.07} />
          <ellipse rx={r * 0.85} ry={r} fill={BALON[h.tur]} stroke="#0f172a" strokeWidth={r * 0.1} />
          <path d={`M${-r * 0.15} ${r * 0.95}h${r * 0.3}l${-r * 0.15} ${r * 0.2}Z`} fill={BALON[h.tur]} />
          <ellipse cx={-r * 0.32} cy={-r * 0.4} rx={r * 0.18} ry={r * 0.28} fill="#ffffff90" />
          <text y={r * 0.25} textAnchor="middle" fontSize={r * 0.62} fontWeight="800" fill="#fff" stroke="#0f172a" strokeWidth={r * 0.12} paintOrder="stroke">
            {h.puan}
          </text>
        </>
      )}
    </g>
  )
}
