// Hedef tahtası (SVG). Birim: tahtanın yarıçapı 100. Çocuk öğeler aynı koordinatla çizilir (nişan noktası, oklar).
import type { HedefBicimi } from '../lib/hedef'

const OK_RENKLERI = ['#f8fafc', '#f8fafc', '#1e293b', '#1e293b', '#38bdf8', '#38bdf8', '#f43f5e', '#f43f5e', '#fbbf24', '#fbbf24']
const DART_RENKLERI = ['#1e293b', '#f1e4c3', '#1e293b', '#f1e4c3', '#1e293b', '#f1e4c3', '#10b981', '#f1e4c3', '#10b981', '#f43f5e']

export default function HedefTahtasi({ bicim, className = '', children, etiket = 'Hedef tahtası' }: { bicim: HedefBicimi; className?: string; children?: React.ReactNode; etiket?: string }) {
  const renkler = bicim === 'dart' ? DART_RENKLERI : OK_RENKLERI
  return (
    <svg viewBox="-125 -125 250 250" className={className} role="img" aria-label={etiket}>
      <circle r="104" fill="#0f172a" stroke="#ffffff55" strokeWidth="1.5" />
      {renkler.map((renk, i) => (
        <circle key={i} r={100 - i * 10} fill={renk} stroke={bicim === 'dart' || i === 2 || i === 3 ? '#94a3b8' : '#33415566'} strokeWidth="0.6" />
      ))}
      <circle r="3.5" fill="#fde047" stroke="#92400e" strokeWidth="0.8" />
      {/* Halka numaraları yatay eksende */}
      {renkler.slice(0, 9).map((_, i) => (
        <text key={i} x={95 - i * 10} y="2.6" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#64748b" aria-hidden>
          {i + 1}
        </text>
      ))}
      {children}
    </svg>
  )
}
