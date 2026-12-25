import { useEffect, useRef, useState } from 'react'

/**
 * Hoca perdesinin ortak kabuğu: üstte sabit araç şeridi (44 px), sağda isteğe bağlı kod şeridi, altta isteğe bağlı kontrol şeridi.
 * Sahneler bu şeritlerin altında/yanında kalan alana çizilir; değerler CSS değişkenleri olarak yayınlanır
 * (--perde-ust, --perde-sag, --perde-alt) ve `.perde-alan` sınıfı bunları okur. Böylece hiçbir şerit sahnenin üstüne binmez.
 */
export const ARAC_YUKSEKLIK = 44

/** Bileşen ekrandayken kök öğeye bir CSS değişkeni yazar; kalkınca siler. */
export function usePerdeDegiskeni(ad: string, deger: string) {
  useEffect(() => {
    document.documentElement.style.setProperty(ad, deger)
    return () => {
      document.documentElement.style.removeProperty(ad)
    }
  }, [ad, deger])
}

/** Üst araç şeridi: asla sarmaz; fare 3 sn hareketsizse yer değiştirmeden soluklaşır. Paneli açıkken yazı tahtasının (z-70) da üstündedir. */
export function AracSeridi({ children }: { children: React.ReactNode }) {
  usePerdeDegiskeni('--perde-ust', `${ARAC_YUKSEKLIK}px`)
  const [soluk, setSoluk] = useState(false)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null
    const uyan = () => {
      setSoluk(false)
      if (t) clearTimeout(t)
      t = setTimeout(() => setSoluk(true), 3000)
    }
    uyan()
    window.addEventListener('pointermove', uyan)
    window.addEventListener('keydown', uyan)
    window.addEventListener('pointerdown', uyan)
    return () => {
      if (t) clearTimeout(t)
      window.removeEventListener('pointermove', uyan)
      window.removeEventListener('keydown', uyan)
      window.removeEventListener('pointerdown', uyan)
    }
  }, [])
  return (
    <div
      data-denetim="arac"
      className={`@container fixed top-0 inset-x-0 z-[65] has-[[data-panel][open]]:z-[75] has-[[data-panel][open]]:!opacity-100 flex flex-nowrap items-center gap-2 px-2 bg-slate-950/85 backdrop-blur border-b border-white/10 transition-opacity duration-700 ${soluk ? 'opacity-30 hover:opacity-100 focus-within:opacity-100' : 'opacity-100'}`}
      style={{ height: ARAC_YUKSEKLIK }}
    >
      {children}
    </div>
  )
}

/** Sağ kenardaki kod şeridi: kod ve adres 90 derece sola dönük yazılır; yoklama açıksa altında küçük karekod durur. */
export function KodSerit({
  kod,
  adres,
  qr,
  qrHata,
  kalanOran,
  katilan,
  acik,
  qrGizli,
  qrAc,
  donuyor,
  girisQr = null,
  buyut,
}: {
  kod: string
  adres: string
  qr: string | null
  qrHata: boolean
  kalanOran: number
  katilan: number
  acik: boolean
  qrGizli: boolean
  qrAc: (ac: boolean) => void
  /** true: yoklama karekodu (6 sn'de bir döner); false: yalnızca giriş karekodu (sabit, yoklama yazmaz) */
  donuyor: boolean
  /** Etkinlikte giriş karekodu: düşen öğrenci oyun sürerken de geri dönebilsin diye şeritte küçük durur */
  girisQr?: string | null
  buyut?: () => void
}) {
  // Dar ekranda (telefon) şerit kapalı başlar; içeriğe yer kalsın
  const [dar] = useState(() => typeof window !== 'undefined' && window.innerWidth < 700)
  const [kapali, setKapali] = useState(dar)
  const qrVar = donuyor ? acik && !qrGizli : !!qr
  // Giriş karekodu (etkinlik) amfinin arka sırasından okunsun diye büyük; döner yoklama karekodu küçük kalır
  const boy = donuyor ? 128 : 288
  const kucukQr = !qrVar && !!girisQr
  // Telefonda kapalı şerit yer kaplamaz: yalnız kenarda küçük bir kulakçık kalır
  const genislik = kapali ? (dar ? 0 : 40) : qrVar ? boy + 20 : kucukQr ? 104 : 56
  usePerdeDegiskeni('--perde-sag', `${genislik}px`)
  if (kapali)
    return (
      <button
        data-denetim={dar ? 'kod-kulakcik' : 'kod'}
        onClick={() => setKapali(false)}
        aria-label="Kod şeridini göster"
        title="Katılım kodunu göster"
        className={`fixed right-0 z-[64] text-slate-300 hover:text-white text-xs ${dar ? 'flex justify-end !bg-transparent !p-0' : 'bg-slate-900/70'}`}
        style={dar ? { top: '45%', height: 64, width: 40, minWidth: 0 } : { top: ARAC_YUKSEKLIK, bottom: 0, width: 40 }}
      >
        {/* Telefonda görünen kulakçık ince kalır, dokunma alanı 40 pikseldir */}
        <span className={dar ? 'grid h-full w-[22px] place-items-center rounded-l-xl border border-r-0 border-white/15 bg-slate-900/70' : ''}>◂</span>
      </button>
    )
  return (
    <aside
      data-denetim="kod"
      className="fixed right-0 z-[64] flex flex-col items-center gap-2 py-2 bg-slate-950/70 border-l border-white/10"
      style={{ top: ARAC_YUKSEKLIK, bottom: 0, width: genislik }}
    >
      <button onClick={() => setKapali(true)} aria-label="Kod şeridini gizle" title="Şeridi gizle" className="shrink-0 h-10 min-h-10 w-full text-sm text-slate-400 hover:text-white">
        ▸
      </button>
      {kucukQr && (
        <button type="button" data-denetim="kodu-buyut" onClick={buyut} className="shrink-0 w-full px-2 flex flex-col items-center gap-1" title="Karekodu ve kodu büyük göster">
          <img src={girisQr!} alt="Giriş karekodu" className="w-full rounded-md bg-white" />
          <span className="text-xs font-bold text-sari leading-tight">Kodu büyüt</span>
        </button>
      )}
      <div className="flex-1 min-h-0 w-full flex items-start justify-center overflow-hidden pt-1">
        <p className="whitespace-nowrap text-center font-bold leading-tight text-[clamp(18px,2.8vh,22px)] [writing-mode:vertical-rl] rotate-180">
          <span className="text-slate-300">Kod </span>
          <span className="font-mono text-sari tracking-widest text-[1.4em]">{kod}</span>
          <span className="text-slate-400 [@media(max-height:480px)]:hidden"> · {adres}</span>
          <span className="text-emerald-300"> · {katilan}</span>
        </p>
      </div>
      {qrVar && (
        <div className="shrink-0 flex flex-col items-center gap-1 pb-1">
          <div className="bg-white rounded-lg p-1.5 flex items-center justify-center" style={{ width: boy, height: boy }}>
            {qr ? <img src={qr} alt="Yoklama QR kodu" className="w-full h-full [image-rendering:pixelated]" /> : <span className="text-slate-400 text-[10px] text-center">{qrHata ? 'Bağlantı yok' : '…'}</span>}
          </div>
          {donuyor ? (
            <>
              <div className="h-1 rounded-full bg-white/10 overflow-hidden" style={{ width: boy - 8 }}>
                <div className="h-full bg-linear-to-r from-pink-500 to-violet-500" style={{ width: `${kalanOran * 100}%` }} />
              </div>
              <button className="text-[10px] text-slate-400 hover:text-white underline" onClick={() => qrAc(false)}>
                karekodu gizle
              </button>
            </>
          ) : (
            <span className="text-sm font-bold text-slate-200">Karekodu okut</span>
          )}
        </div>
      )}
      {acik && qrGizli && (
        <button className="shrink-0 text-[10px] text-slate-400 hover:text-white underline pb-1" onClick={() => qrAc(true)}>
          karekodu göster
        </button>
      )}
    </aside>
  )
}

/** Alt kontrol şeridi: yüksekliğini ölçüp --perde-alt olarak yayınlar; sahne bunun üstünde biter. */
export function AltSerit({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const yaz = () => document.documentElement.style.setProperty('--perde-alt', `calc(${Math.ceil(el.getBoundingClientRect().height)}px + var(--prova-alt, 0px))`)
    yaz()
    const ro = new ResizeObserver(yaz)
    ro.observe(el)
    return () => {
      ro.disconnect()
      document.documentElement.style.removeProperty('--perde-alt')
    }
  }, [])
  return (
    <div ref={ref} data-denetim="alt" className={`fixed left-0 z-[60] flex flex-col items-center gap-2 p-2 ${className}`} style={{ right: 'var(--perde-sag, 0px)', bottom: 'var(--prova-alt, 0px)' }}>
      {children}
    </div>
  )
}
