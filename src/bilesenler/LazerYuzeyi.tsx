import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { KALEM_RENKLERI, lazerKanali } from './Cizim'

/** En sık gönderim aralığı: saniyede en çok 20 mesaj. */
const ARALIK_MS = 50

/**
 * Telefon kumandasında dokunmatik yüzey: parmağın hareketi perdedeki lazeri oynatır, basılı tutunca perdede çizer.
 * Başta kapalıdır: yüzey yalnız hoca Lazer ya da Kalem'i açınca çıkar, böylece sayfayı kaydıran parmak lazeri açmaz.
 * Mesajlar Broadcast ile HTTP üzerinden gider (abone olunmaz); veritabanına bir şey yazılmaz.
 */
export default function LazerYuzeyi({ oturum }: { oturum: string }) {
  const kanal = useMemo(() => supabase.channel(lazerKanali(oturum), { config: { broadcast: { self: false } } }), [oturum])
  const son = useRef(0)
  const basili = useRef(false)
  const [arac, setArac] = useState<'kapali' | 'lazer' | 'kalem'>('kapali')
  const kalem = arac === 'kalem'

  function gonder(e: React.PointerEvent, d: boolean, zorla = false) {
    const simdi = Date.now()
    if (!zorla && simdi - son.current < ARALIK_MS) return
    son.current = simdi
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
    void kanal.httpSend('lazer', { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, d }).catch(() => {})
  }

  function komut(k: string, r?: number) {
    void kanal.httpSend('komut', { k, r }).catch(() => {})
  }
  // Karekodun açık mı kapalı mı olduğunu yalnız perde bilir: burada komutun gittiği söylenir
  const [kodMesaji, setKodMesaji] = useState<string | null>(null)
  function koduDegistir() {
    void kanal
      .httpSend('komut', { k: 'kod' })
      .then(() => setKodMesaji('✓ Perdeye gönderildi'))
      .catch(() => setKodMesaji('Gönderilemedi, tekrar dene'))
    setTimeout(() => setKodMesaji(null), 2500)
  }
  /** Açık araca yeniden basmak kapatır */
  function sec(a: 'lazer' | 'kalem') {
    const yeni = arac === a ? 'kapali' : a
    setArac(yeni)
    if (yeni === 'kapali') komut('kapat')
    else komut('mod', yeni === 'kalem' ? 1 : 0)
  }
  // Başka sekmeye geçince yüzey kaybolur; perdede açık kalmasın
  const aracRef = useRef(arac)
  aracRef.current = arac
  useEffect(
    () => () => {
      if (aracRef.current !== 'kapali') void kanal.httpSend('komut', { k: 'kapat' }).catch(() => {})
    },
    [kanal],
  )

  return (
    <section className="cam-panel rounded-2xl p-4 space-y-2">
      <div className="grid grid-cols-2 gap-2" data-denetim="kumanda-lazer">
        {(['lazer', 'kalem'] as const).map((a) => (
          <button key={a} className={arac === a ? 'parlak-buton rounded-xl px-3 py-2.5 text-sm font-bold' : 'ikincil-buton !py-2.5 text-sm'} onClick={() => sec(a)} aria-pressed={arac === a}>
            {a === 'lazer' ? '🔴 Lazer' : '✏️ Kalem'}: {arac === a ? 'açık' : 'kapalı'}
          </button>
        ))}
      </div>
      {arac !== 'kapali' && (
      <>
      <h3 className="text-xs font-bold text-slate-300">{kalem ? 'Basılı tutunca perdede çizer' : 'Parmağını kaydır, yalnızca işaret eder'}</h3>
      <div
        className="h-56 rounded-2xl border border-white/15 bg-slate-950/60 touch-none select-none flex items-center justify-center text-slate-400 text-xs"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          basili.current = true
          gonder(e, kalem, true)
        }}
        onPointerMove={(e) => gonder(e, basili.current && kalem)}
        onPointerUp={(e) => {
          basili.current = false
          gonder(e, false, true)
        }}
        onPointerCancel={(e) => {
          basili.current = false
          gonder(e, false, true)
        }}
      >
        Dokunmatik yüzey
      </div>
      {kalem && (
        <div className="flex flex-wrap items-center gap-1.5">
          {KALEM_RENKLERI.map((r, i) => (
            <button key={r.renk} aria-label={r.ad} onClick={() => komut('renk', i)} className="w-8 h-8 rounded-full border-2 border-white/40" style={{ background: r.renk }} />
          ))}
          <button className="ikincil-buton !py-1.5 !px-2.5 text-xs" onClick={() => komut('silgi')}>
            🧽 Silgi
          </button>
          <button className="ikincil-buton !py-1.5 !px-2.5 text-xs" onClick={() => komut('geri')}>
            ↶ Geri al
          </button>
          <button className="ikincil-buton !py-1.5 !px-2.5 text-xs" onClick={() => komut('temizle')}>
            🗑 Temizle
          </button>
        </div>
      )}
      </>
      )}
      <button className="ikincil-buton !py-1.5 !px-2.5 text-xs" onClick={koduDegistir}>
        {kodMesaji ?? '🔳 Karekodu gizle / göster'}
      </button>
    </section>
  )
}
