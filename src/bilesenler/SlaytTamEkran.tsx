import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDokunus } from '../lib/dokunus'
import { oku, sakla } from '../lib/cihaz'

const IPUCU = 'amfi_tam_ekran_ipucu'

/**
 * Kumandada slaytın tam ekranı. Sağa dokunmak ya da sola kaydırmak ileri, tersi geri; çift dokunmak kumandaya döner. Slayt
 * olmayan adımda (soru, video, etkinlik kartı) `children` görünür. iPhone sayfayı gerçek tam ekrana almaz; orada bütün sayfayı kaplar.
 */
export default function SlaytTamEkran({ gorsel, gecis, sira, sirada, durum, not, ileri, geri, kapat, children }: { gorsel: string | null; gecis: boolean; sira: string; sirada: string | null; durum: string; not: string | null; ileri: () => void; geri: () => void; kapat: () => void; children?: React.ReactNode }) {
  const [ipucu, setIpucu] = useState(() => Number(oku(IPUCU) ?? 0) < 3)
  const [notAcik, setNotAcik] = useState(false)
  const kapatRef = useRef(kapat)
  kapatRef.current = kapat
  const dokunus = useDokunus((h) => {
    setIpucu(false)
    if (h === 'cift') kapat()
    else if (h === 'ileri') ileri()
    else geri()
  })
  useEffect(() => {
    sakla(IPUCU, String(Number(oku(IPUCU) ?? 0) + 1))
    const t = setTimeout(() => setIpucu(false), 4000)
    // Bütün sayfa tam ekrana alınır ki onay kutuları da görünsün
    void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})
    // Telefonun geri tuşu tarayıcının tam ekranından çıkarır: kumandaya dönülür
    const degisti = () => !document.fullscreenElement && kapatRef.current()
    document.addEventListener('fullscreenchange', degisti)
    const kaydir = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(t)
      document.removeEventListener('fullscreenchange', degisti)
      document.body.style.overflow = kaydir
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [])

  return createPortal(
    <div {...dokunus} data-denetim="slayt-tam-ekran" className={`fixed inset-0 z-[80] flex select-none flex-col bg-black text-white ${children ? 'touch-pan-y' : 'touch-none'}`}>
      {/* Kaydırma kutusu dokunma kuralını kendinde de ister; yoksa yana kaydırma tarayıcının "geri" hareketi olur */}
      <div className={`flex min-h-0 flex-1 items-center justify-center overscroll-none ${children ? 'touch-pan-y overflow-y-auto' : 'touch-none overflow-hidden'}`}>
        {children ? (
          <div className="m-auto w-full max-w-xl p-4 text-base">{children}</div>
        ) : gorsel ? (
          <img src={gorsel} alt="" draggable={false} className={`pointer-events-none max-h-full max-w-full object-contain transition-opacity ${gecis ? 'opacity-40' : ''}`} />
        ) : (
          <p className="text-slate-400">Slayt yükleniyor…</p>
        )}
      </div>
      {notAcik && not && <p className="max-h-[35dvh] overflow-y-auto whitespace-pre-line border-t border-amber-300/40 bg-amber-950 p-3 text-sm text-amber-50">{not}</p>}
      <div className="flex shrink-0 items-center gap-2 bg-slate-950 px-3 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1 text-xs text-slate-300">
        <span className="font-mono tabular-nums">{sira}</span>
        <span className="min-w-0 flex-1 truncate" role="status">
          {durum || (sirada ? `Sırada: ${sirada}` : 'Son adım')}
        </span>
        {not && (
          <button className="rounded-lg bg-amber-500/25 px-3 py-2 font-bold text-amber-100" aria-pressed={notAcik} onClick={() => setNotAcik((a) => !a)}>
            📝 Not
          </button>
        )}
        <button className="rounded-lg bg-white/10 px-3 py-2 font-bold" onClick={kapat}>
          ✕ Kumanda
        </button>
      </div>
      {ipucu && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-between bg-black/45 px-5 text-center font-bold">
          <span>
            ◀<br />
            Geri
          </span>
          <span className="max-w-40">Çift dokun: kumandaya dön</span>
          <span>
            ▶<br />
            İleri
          </span>
        </div>
      )}
    </div>,
    document.body,
  )
}
