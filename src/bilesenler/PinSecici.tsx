import { useRef, useState } from 'react'
import { pinAlaniTemizle, type PinAlani } from '../lib/etkinlikTurleri'

/**
 * Hocanın görsel üzerinde doğru hedef bölgeyi (yeşil kutu) fare ya da dokunuşla sürükleyerek seçmesini sağlar.
 * Koordinatlar görsel boyutuna göre yüzde (0-100) olarak tutulur; perde ve her telefon ekranında aynı yere denk gelir.
 */
export default function PinSecici({
  gorsel,
  alan,
  degisti,
}: {
  gorsel: string
  alan: PinAlani
  degisti: (yeni: PinAlani) => void
}) {
  const kutuRef = useRef<HTMLDivElement>(null)
  const [baslangic, setBaslangic] = useState<{ x: number; y: number } | null>(null)

  function yuzdeKonum(clientX: number, clientY: number): { x: number; y: number } | null {
    const el = kutuRef.current
    if (!el) return null
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return null
    return {
      x: Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)),
      y: Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100)),
    }
  }

  return (
    <div className="space-y-2" data-denetim="pin-secici">
      <p className="text-xs text-slate-300">
        Görselin üzerinde <b>doğru bölgeyi</b> basılı tutup sürükleyerek çiz (haritada bir bölge, şemada bir kutu, resimde bir kişi). Öğrencinin koyduğu pin bu yeşil alanın içine düşerse doğru sayılır.
      </p>
      <div
        ref={kutuRef}
        onPointerDown={(e) => {
          const p = yuzdeKonum(e.clientX, e.clientY)
          if (!p) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setBaslangic(p)
          degisti(pinAlaniTemizle({ x: p.x - 6, y: p.y - 6, g: 12, yk: 12 }))
        }}
        onPointerMove={(e) => {
          if (!baslangic) return
          const p = yuzdeKonum(e.clientX, e.clientY)
          if (!p) return
          const sol = Math.min(baslangic.x, p.x)
          const ust = Math.min(baslangic.y, p.y)
          const g = Math.max(4, Math.abs(p.x - baslangic.x))
          const yk = Math.max(4, Math.abs(p.y - baslangic.y))
          degisti(pinAlaniTemizle({ x: sol, y: ust, g, yk }))
        }}
        onPointerUp={() => setBaslangic(null)}
        onPointerCancel={() => setBaslangic(null)}
        className="relative inline-block max-w-full select-none touch-none cursor-crosshair rounded-2xl overflow-hidden border border-white/15 bg-slate-950"
      >
        <img src={gorsel} alt="Pin hedef görseli" draggable={false} className="block max-h-80 w-auto max-w-full object-contain pointer-events-none" />
        <div
          style={{ left: `${alan.x}%`, top: `${alan.y}%`, width: `${alan.g}%`, height: `${alan.yk}%` }}
          className="pointer-events-none absolute border-2 border-emerald-300 bg-emerald-400/25 rounded-lg shadow-[0_0_0_2px_rgba(0,0,0,0.5)] flex items-center justify-center"
        >
          <span className="rounded bg-emerald-950/85 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">✓ Doğru alan</span>
        </div>
      </div>
    </div>
  )
}
