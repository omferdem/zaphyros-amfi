// Etkinlikten düşen öğrenci geri dönebilsin diye kod her ekranda durur; dokununca kopyalanır.
import { useEffect, useState } from 'react'

export default function EtkinlikKodKarti({ kod, dar = false }: { kod: string; /** Açık soruda tek satır */ dar?: boolean }) {
  const [kopyalandi, setKopyalandi] = useState(false)
  useEffect(() => {
    if (!kopyalandi) return
    const t = setTimeout(() => setKopyalandi(false), 2000)
    return () => clearTimeout(t)
  }, [kopyalandi])
  return (
    <button
      type="button"
      data-denetim="etkinlik-kodu"
      className={`pressable w-full rounded-2xl border border-sari/40 bg-sari/10 flex items-center justify-between gap-2 text-left ${dar ? 'px-3 py-1.5' : 'px-4 py-3'}`}
      onClick={() => void navigator.clipboard?.writeText(kod).then(() => setKopyalandi(true), () => {})}
    >
      <span className={dar ? 'text-xs text-slate-200' : 'text-sm text-slate-200'}>
        Etkinlik kodun:{' '}
        <b className={`font-mono font-extrabold tracking-widest text-sari whitespace-nowrap ${dar ? 'text-base' : 'block text-3xl'}`}>
          {kod.slice(0, 3)} {kod.slice(3)}
        </b>
      </span>
      <span className="shrink-0 text-[11px] text-slate-300" role="status">
        {kopyalandi ? '✓ Kopyalandı' : 'Kopyala'}
      </span>
    </button>
  )
}
