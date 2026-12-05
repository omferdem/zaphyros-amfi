import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EJDERHA_BOLGELERI, VURUS_SURESI_MS, bolgeBilgisi, ejderhaBolgesi, ejderhaNisani, type EjderhaBolgesi } from '../lib/ejderhaVurus'
import { useBeceriAtisi, useVurusSayaci } from '../lib/useBeceriAtisi'
import FazSeridi from './FazSeridi'
import Gorsel from './Gorsel'

/** Yalnız değerli üç bölgenin çerçevesi çizilir; öğrenci nereye nişan alacağını görür. */
const IPUCU_BOLGELERI = EJDERHA_BOLGELERI.filter((b) => b.anahtar === 'goz' || b.anahtar === 'kalp' || b.anahtar === 'kafa')

const BILGI = '🐉 Bu soruda ok hakkın yok. Sonraki soruyu bilirsen ejderhaya ok atarsın.'

/** Veritabanına yazılan güç (0-100): bölge çarpanıyla orantılı; hasarı çarpan belirler, güç yalnız kayıt içindir. */
function atisGucu(b: EjderhaBolgesi): number {
  return Math.round(Math.min(100, bolgeBilgisi(b).carpan * 33))
}

/**
 * Telefondaki Ejderha atışı: soru sonucu açılınca doğru bilen öğrenci 12 saniye içinde gezinen nişanı ejderhanın
 * bir bölgesinde durdurup ok atar. Göz ×3, kalp ×2,5, kafa ×2, gövde ×1,25, kanat ×1, kuyruk ×0,75, ıska ×0,4.
 */
export default function EjderhaAtisi({ oturum, durduruldu = false }: { oturum: string; durduruldu?: boolean }) {
  const { d, hata, at } = useBeceriAtisi(oturum, BILGI)
  const nisanRef = useRef<HTMLDivElement>(null)
  const konumRef = useRef({ x: 0.5, y: 0.5 })
  const [bolge, setBolge] = useState<EjderhaBolgesi>('govde')
  const bolgeRef = useRef<EjderhaBolgesi>('govde')

  const hazir = d.asama === 'hazir' && !durduruldu
  const ms = useVurusSayaci(
    hazir ? d.sifir : null,
    (t) => {
      const p = ejderhaNisani(t)
      konumRef.current = p
      const el = nisanRef.current
      if (el) {
        el.style.left = `${p.x * 100}%`
        el.style.top = `${p.y * 100}%`
      }
      const b = ejderhaBolgesi(p.x, p.y)
      if (b !== bolgeRef.current) {
        bolgeRef.current = b
        setBolge(b)
      }
    },
    () => void at(bolgeRef.current, atisGucu(bolgeRef.current), true),
  )

  function ates() {
    if (d.asama !== 'hazir') return
    const b = ejderhaBolgesi(konumRef.current.x, konumRef.current.y)
    void at(b, atisGucu(b), false)
  }

  if (d.asama === 'yok') return null
  if (d.asama === 'bilgi') {
    return (
      <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-yok">
        {d.metin}
      </p>
    )
  }
  if (d.asama === 'hazir' && durduruldu) {
    return (
      <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-durdu">
        ✋ Hocan atışları durdurdu.
      </p>
    )
  }
  if (d.asama === 'atildi') {
    const b = bolgeBilgisi(d.bolge)
    return (
      <div className="glass-panel p-4 space-y-1.5 text-center animate-pop" data-denetim="ejderha-sonuc">
        <p className="font-display font-extrabold text-2xl" style={{ color: b.renk }}>
          {b.etiket}
        </p>
        {d.otomatik && <p className="text-xs text-slate-400">Süre doldu: ok kendiliğinden atıldı, gücü kırıldı.</p>}
        <p className="text-xs text-slate-300">Ejderhanın canını perdede izle.</p>
      </div>
    )
  }

  const kalan = Math.max(0, VURUS_SURESI_MS - ms)
  const canli = bolgeBilgisi(bolge)
  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2.5 select-none overflow-y-auto"
      data-denetim="ejderha-atis"
      role="dialog"
      aria-label="Ejderha atışı"
    >
      <FazSeridi mod="ejderha" asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-base sm:text-lg">🏹 Ejderhanın zayıf noktasını vur!</p>
        <p className="font-mono font-extrabold text-xl tabular-nums shrink-0">{Math.ceil(kalan / 1000)}s</p>
      </div>
      <div className="h-2 shrink-0 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / VURUS_SURESI_MS) * 100}%` }} />
      </div>
      <p className="text-center text-sm font-bold" style={{ color: canli.renk }}>
        {canli.etiket}
      </p>
      <button
        type="button"
        onPointerDown={ates}
        className="relative mx-auto w-full max-w-[min(94vw,54vh)] aspect-square rounded-3xl border-2 border-rose-400/40 bg-gradient-to-b from-rose-950/50 via-slate-900 to-slate-950 overflow-hidden active:scale-[0.99] transition-transform"
        aria-label="Ejderha: nişan zayıf noktadayken dokun"
      >
        <Gorsel ad="ejderha.webp" emoji="🐉" className="absolute inset-0 w-full h-full" emojiClass="absolute inset-0 grid place-items-center text-[10rem]" />
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
          {IPUCU_BOLGELERI.map((z) =>
            z.bilgi.elipsler.map((e, i) => (
              <ellipse
                key={`${z.anahtar}${i}`}
                cx={e.x * 100}
                cy={e.y * 100}
                rx={e.rx * 100}
                ry={e.ry * 100}
                fill={z.bilgi.renk}
                fillOpacity={bolge === z.anahtar ? 0.35 : 0.1}
                stroke={z.bilgi.renk}
                strokeWidth="0.6"
                strokeDasharray="2 1.5"
              />
            )),
          )}
        </svg>
        {/* Gezinen nişan */}
        <div ref={nisanRef} className="absolute w-12 h-12 pointer-events-none" style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }} aria-hidden>
          <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-[0_0_8px_rgba(34,227,210,0.9)]">
            <circle cx="24" cy="24" r="17" fill="none" stroke="#0f172a" strokeWidth="5" />
            <circle cx="24" cy="24" r="17" fill="none" stroke={canli.renk} strokeWidth="2.5" />
            <path d="M24 2v12M24 34v12M2 24h12M34 24h12" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            <path d="M24 2v12M24 34v12M2 24h12M34 24h12" stroke={canli.renk} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="24" cy="24" r="2.2" fill={canli.renk} />
          </svg>
        </div>
      </button>
      <button type="button" className="parlak-buton rounded-2xl py-4 font-display font-extrabold text-2xl" onPointerDown={ates}>
        🏹 OK AT!
      </button>
      <p className="text-center text-[11px] text-slate-400">👁️ Göz ×3 · 💎 Kalp ×2,5 · 🎯 Kafa ×2 · Gövde ×1,25 · Kanat ×1 · Kuyruk ×0,75 · Iska ×0,4</p>
      {hata && <p className="text-sm text-ze-danger text-center">Gönderilemedi, tekrar bas.</p>}
    </div>,
    document.body,
  )
}
