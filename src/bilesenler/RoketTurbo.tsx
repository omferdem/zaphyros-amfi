import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { VURUS_SURESI_MS, turboDerecesi, turboGucu, turboKonumu } from '../lib/ejderhaVurus'
import { useBeceriAtisi, useVurusSayaci } from '../lib/useBeceriAtisi'
import FazSeridi from './FazSeridi'
import Gorsel from './Gorsel'

const BILGI = '🚀 Bu soruda turbo hakkın yok. Sonraki soruyu bilirsen turbo basarsın.'

/**
 * Telefondaki Roket turbosu: soru sonucu açılınca doğru bilen öğrenci 12 saniye içinde gidip gelen turbo ibresini ortadaki
 * yeşil bölgede durdurur. Mükemmel +0,75, iyi +0,5, hafif +0,25 ek itki; ıskalarsa ek itki yok (doğru cevabın itkisi korunur).
 */
export default function RoketTurbo({ oturum, durduruldu = false }: { oturum: string; durduruldu?: boolean }) {
  const { d, hata, at } = useBeceriAtisi(oturum, BILGI)
  const konumRef = useRef(50)
  const [konum, setKonum] = useState(50)
  const hazir = d.asama === 'hazir' && !durduruldu
  const ms = useVurusSayaci(
    hazir ? d.sifir : null,
    (t) => {
      const k = turboKonumu(t, d.asama === 'hazir' ? d.tohum : 0, d.asama === 'hazir' ? d.hiz : 100)
      konumRef.current = k
      msRef.current = t
      setKonum(k)
    },
    () => {
      if (d.asama === 'hazir') void at(d.adim, VURUS_SURESI_MS, true)
    },
  )
  const msRef = useRef(0)

  function ates() {
    if (d.asama !== 'hazir') return
    void at(d.adim, msRef.current, false)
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
        ✋ Hocan turboyu durdurdu.
      </p>
    )
  }
  if (d.asama === 'atildi') {
    const t = turboDerecesi(d.guc, d.otomatik)
    return (
      <div className="glass-panel p-4 space-y-1.5 text-center animate-pop" data-denetim="roket-sonuc">
        <p className={`font-display font-extrabold text-2xl ${t.mukemmel ? 'text-amber-300' : t.bonus > 0 ? 'text-cyan-200' : 'text-slate-200'}`}>{t.etiket}</p>
        {t.bonus > 0 && <p className="text-sm font-bold text-emerald-300">+{String(t.bonus).replace('.', ',')} ek itki</p>}
        {d.otomatik && <p className="text-xs text-slate-400">Süre doldu: otomatik turbo, ek itki yok.</p>}
        <p className="text-xs text-slate-300">Roketini perdede izle.</p>
      </div>
    )
  }

  const kalan = Math.max(0, VURUS_SURESI_MS - ms)
  const guc = turboGucu(konum)
  const anlik = turboDerecesi(guc)
  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2.5 select-none overflow-y-auto"
      data-denetim="roket-turbo"
      role="dialog"
      aria-label="Roket turbosu"
    >
      <FazSeridi mod="roket" asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-base sm:text-lg">🚀 Turbo ibresini yeşilde durdur!</p>
        <p className="font-mono font-extrabold text-xl tabular-nums shrink-0">{Math.ceil(kalan / 1000)}s</p>
      </div>
      <div className="h-2 shrink-0 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / VURUS_SURESI_MS) * 100}%` }} />
      </div>
      <button
        type="button"
        onPointerDown={ates}
        className="flex-1 min-h-[260px] rounded-3xl border-2 border-indigo-400/40 bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 p-4 flex flex-col justify-between gap-4 active:scale-[0.99] transition-transform"
        aria-label="Turbo ibresi: yeşil bölgede dokun"
      >
        {/* Roket: ibre yeşile yaklaştıkça alevi büyür */}
        <div className="flex-1 grid place-items-center">
          <div className="relative" style={{ transform: `translateY(${-(guc / 100) * 14}px) scale(${0.9 + (guc / 100) * 0.35})`, transition: 'transform 80ms linear', filter: guc >= 100 ? 'drop-shadow(0 0 22px #fde047)' : 'drop-shadow(0 0 10px rgba(251,146,60,0.7))' }}>
            <Gorsel ad="roket-1.webp" emoji="🚀" className="w-32 h-32" emojiClass="text-8xl" />
            <span className="absolute left-1/2 -translate-x-1/2 text-5xl" style={{ top: '88%', opacity: 0.35 + (guc / 100) * 0.65, transform: `translateX(-50%) scaleY(${0.6 + (guc / 100) * 0.9})` }} aria-hidden>
              🔥
            </span>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-rose-400">Tutmadı</span>
            <span className="text-amber-300">Hafif</span>
            <span className="text-sky-300">İyi</span>
            <span className="text-emerald-300 text-sm">🔥 MÜKEMMEL</span>
            <span className="text-sky-300">İyi</span>
            <span className="text-amber-300">Hafif</span>
            <span className="text-rose-400">Tutmadı</span>
          </div>
          <div className="relative h-14 rounded-2xl overflow-hidden border border-white/20 flex">
            <div className="w-[22%] bg-rose-500/35" />
            <div className="w-[12%] bg-amber-500/35" />
            <div className="w-[9%] bg-sky-500/45" />
            <div className="w-[14%] bg-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.7)]" />
            <div className="w-[9%] bg-sky-500/45" />
            <div className="w-[12%] bg-amber-500/35" />
            <div className="w-[22%] bg-rose-500/35" />
            <div className="absolute top-0 bottom-0 w-3 -ml-1.5 rounded-full bg-white shadow-[0_0_16px_#ffffff]" style={{ left: `${konum}%` }} />
          </div>
          <p className={`text-center font-display font-extrabold text-xl ${anlik.mukemmel ? 'text-emerald-300' : anlik.bonus > 0 ? 'text-sky-200' : 'text-rose-300'}`}>{anlik.etiket}</p>
        </div>
      </button>
      <button type="button" className="parlak-buton rounded-2xl py-4 font-display font-extrabold text-2xl" onPointerDown={ates}>
        🔥 TURBO!
      </button>
      {hata && <p className="text-sm text-ze-danger text-center">Gönderilemedi, tekrar bas.</p>}
    </div>,
    document.body,
  )
}
