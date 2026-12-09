// Dersteki yüzüncü kalpte: hoca ekranın ortasında kocaman belirir, elindeki buketi uzatır ve öğrencilere çiçek saçar.
import { useMemo } from 'react'
import Konfeti from './Konfeti'
import HocaGorseli from './HocaGorseli'

const CIZGI = '#2b1b17'

function Gul({ x, y, r, renk, ic }: { x: number; y: number; r: number; renk: string; ic: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={CIZGI} strokeWidth="3.5">
      <circle r={r} fill={renk} />
      <path d={`M ${-r * 0.55} 0 A ${r * 0.55} ${r * 0.55} 0 1 1 ${r * 0.2} ${r * 0.5} A ${r * 0.35} ${r * 0.35} 0 1 1 ${r * 0.1} ${-r * 0.15}`} fill="none" stroke={ic} strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

function Papatya({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={CIZGI} strokeWidth="2.5">
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse key={i} cx="0" cy={-r * 0.65} rx={r * 0.32} ry={r * 0.62} fill="#fffdf5" transform={`rotate(${i * 45})`} />
      ))}
      <circle r={r * 0.42} fill="#fbbf24" />
    </g>
  )
}

/** Buket; tutan el (100,196) noktasındadır */
function Buket() {
  return (
    <svg viewBox="0 0 200 240" className="w-full h-full drop-shadow-2xl">
      <g fill="#22a06b" stroke={CIZGI} strokeWidth="3.5">
        <path d="M60 110 C 20 100 6 70 10 56 C 40 56 62 78 70 104 Z" />
        <path d="M140 110 C 180 100 194 70 190 56 C 160 56 138 78 130 104 Z" />
        <path d="M100 80 C 82 50 88 18 100 6 C 116 22 118 54 100 80 Z" />
      </g>
      <Gul x={62} y={76} r={27} renk="#e11d48" ic="#9f1239" />
      <Gul x={138} y={76} r={27} renk="#f472b6" ic="#be185d" />
      <Papatya x={100} y={48} r={25} />
      <Gul x={100} y={96} r={31} renk="#f43f5e" ic="#9f1239" />
      <Papatya x={38} y={106} r={20} />
      <Papatya x={162} y={108} r={20} />
      <Gul x={66} y={118} r={21} renk="#fb923c" ic="#c2410c" />
      <Gul x={134} y={118} r={21} renk="#a78bfa" ic="#6d28d9" />
      {/* Kâğıt sargı ve kurdele */}
      <path d="M34 118 Q 100 150 166 118 L 114 232 Q 100 238 86 232 Z" fill="#fde68a" stroke={CIZGI} strokeWidth="4" strokeLinejoin="round" />
      <path d="M34 118 Q 84 150 100 232" fill="none" stroke={CIZGI} strokeWidth="2.5" />
      <path d="M100 176 C 70 160 62 192 100 184 C 138 192 130 160 100 176 Z" fill="#ef4444" stroke={CIZGI} strokeWidth="3.5" />
      <path d="M96 184 L 80 214 M104 184 L 120 214" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />
      {/* Sargıyı kavrayan parmaklar */}
      <g fill="#f0b48a" stroke={CIZGI} strokeWidth="3.5">
        <rect x="76" y="188" width="46" height="13" rx="6.5" />
        <rect x="79" y="200" width="44" height="13" rx="6.5" />
        <rect x="83" y="212" width="38" height="12" rx="6" />
      </g>
    </svg>
  )
}

const CICEKLER = ['🌹', '🌷', '🌸', '🌼', '🌺', '💐']

export default function HocaCicek({ kalp }: { kalp: number }) {
  // Buketten izleyiciye doğru uçan çiçekler: büyüyerek yaklaşır
  const ucanlar = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        emoji: CICEKLER[i % CICEKLER.length],
        x: (Math.random() - 0.5) * 96,
        y: 8 + Math.random() * 42,
        gecikme: 1.4 + Math.random() * 7,
        sure: 1.8 + Math.random() * 1.2,
        don: (Math.random() - 0.5) * 540,
      })),
    [],
  )
  return (
    <div className="fixed inset-0 z-[58] pointer-events-none overflow-hidden cicek-sahne" data-denetim="cicek" role="status" aria-label={`${kalp} kalp: hoca çiçek sunuyor`}>
      <div className="absolute inset-0 bg-slate-950/80" />
      <Konfeti adet={80} />
      <p className="absolute inset-x-0 top-[5vh] text-center font-display font-extrabold text-[min(9vh,6vw)] text-rose-300 animate-pop">❤️ {kalp} kalp!</p>
      <div className="absolute left-1/2 bottom-[11vh] w-[min(70vh,80vw)] h-[min(70vh,80vw)] -translate-x-1/2">
        <div className="cicek-hoca relative w-full h-full">
          <HocaGorseli poz="mutlu" emoji="🧑‍🏫" className="w-full h-full" emojiClass="text-[40vh]" />
          <div className="absolute" style={{ left: '47%', top: '32%', width: '42%', height: '50%' }}>
            <div className="cicek-buket w-full h-full">
              <Buket />
            </div>
          </div>
        </div>
      </div>
      {ucanlar.map((u, i) => (
        <span key={i} className="cicek-ucan" style={{ ['--x' as string]: `${u.x}vw`, ['--y' as string]: `${u.y}vh`, ['--don' as string]: `${u.don}deg`, animationDelay: `${u.gecikme}s`, animationDuration: `${u.sure}s` }}>
          {u.emoji}
        </span>
      ))}
      <p className="absolute inset-x-0 bottom-[3vh] text-center font-display font-extrabold text-[min(6vh,5vw)] text-white cicek-yazi">Bu çiçekler size 💐</p>
    </div>
  )
}
