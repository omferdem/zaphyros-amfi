import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cihazKimligi } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import { NEFES_MS, NISAN_BOY, NISAN_EN, nisanHedefleri, nisanIsabeti, nisanSallantisi, nisanSuresi, nisanZorlugu, type NisanZorlugu } from '../lib/nisan'
import { titresimAcikMi, titresimAyarla, titret } from '../lib/titresim'
import NisanHedefiCizimi from './NisanHedefiCizimi'
import FazSeridi from './FazSeridi'
import { gorselAdresi } from './Gorsel'
import { useBeceriKaydi } from '../lib/beceriKaydi'
import { atisZamani } from '../lib/atisSaati'

interface Atis {
  ms: number
  x: number
  y: number
  otomatik: boolean
}
interface Sonuc {
  x: number
  y: number
  hedef: number | null
  puan: number
}
interface Hak {
  hata?: string
  tohum?: number
  mermi?: number
  teselli?: boolean
  gecen_ms?: number
  zorluk?: string
  sure_ms?: number
  bitti?: boolean
  atislar?: Sonuc[]
}

type Durum =
  | { asama: 'yok' }
  | { asama: 'hak_yok' }
  | { asama: 'nisan'; tohum: number; mermi: number; teselli: boolean; sifir: number; zorluk: NisanZorlugu; sureMs: number }
  | { asama: 'sonuc'; atislar: Sonuc[]; mermi: number; toplam: number | null }

/** Dürbünde görünen karenin kenarı (dünya birimi) */
const GORUS = 52
/** Bu süreden kısa dokunuş atış sayılmaz (yanlışlıkla ateşlemeyi önler) */
const EN_KISA_TUTUS = 180

const sinirla = (n: number, en: number) => Math.max(0, Math.min(en, n))

/**
 * Telefondaki dürbün: parmak sürüklenerek nişan alınır, basılı tutunca sallantı azalır (2 sn sonra yorulur), parmak
 * kaldırılınca atış gider. Atışlar mermi bitince ya da süre dolunca tek mesajda gönderilir; isabeti sunucu hesaplar.
 * Oyun "Keskin Nişancı" değilse hiçbir şey çizmez.
 */
export default function NisanAtisi({ oturum, kaydet = false, soruPuani = null, durduruldu = false }: { oturum: string; /** Etkinlikte beceri denemesi kaydı tutulur */ kaydet?: boolean; /** Bu sorudan alınan puan */ soruPuani?: number | null; durduruldu?: boolean }) {
  const [d, setD] = useState<Durum>({ asama: 'yok' })
  const [ms, setMs] = useState(0)
  const [nisan, setNisan] = useState({ x: NISAN_EN / 2, y: NISAN_BOY / 2 })
  const [atilan, setAtilan] = useState<(Atis & { hedef: number | null })[]>([])
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(false)
  const [durbunYok, setDurbunYok] = useState(false)
  const [titresim, setTitresim] = useState(titresimAcikMi)
  const tutus = useRef<{ an: number; px: number; py: number; id: number } | null>(null)
  const atislar = useRef<(Atis & { hedef: number | null })[]>([])
  const bitti = useRef(false)
  const konum = useRef(nisan)
  konum.current = nisan

  const ilkDokunma = useBeceriKaydi(oturum, 'nisan', kaydet, d.asama === 'nisan' ? d.sifir : null, d.asama === 'sonuc')

  const sonucuGoster = useCallback(
    async (liste: Sonuc[], mermi: number) => {
      const { data } = await supabase.rpc('nisan_benim', { p_session: oturum, p_cihaz: cihazKimligi() })
      const toplam = (data as { puan?: number } | null)?.puan
      setD({ asama: 'sonuc', atislar: liste, mermi, toplam: typeof toplam === 'number' ? toplam : null })
    },
    [oturum],
  )

  useEffect(() => {
    let iptal = false
    void supabase.rpc('nisan_baslat', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      const v = data as Hak | null
      if (iptal || !v) return
      if (v.hata === 'hak_yok' || v.hata === 'cevap_yok') return setD({ asama: 'hak_yok' })
      if (v.hata || v.tohum === undefined || !v.mermi) return
      if (v.bitti) {
        bitti.current = true
        void sonucuGoster(v.atislar ?? [], v.mermi)
        return
      }
      const zorluk = nisanZorlugu(v.zorluk)
      const sureMs = typeof v.sure_ms === 'number' && v.sure_ms > 0 ? v.sure_ms : nisanSuresi(zorluk)
      setD({ asama: 'nisan', tohum: v.tohum, mermi: v.mermi, teselli: !!v.teselli, sifir: atisZamani() - (v.gecen_ms ?? 0), zorluk, sureMs })
    })
    return () => {
      iptal = true
    }
  }, [oturum, sonucuGoster])

  const gonder = useCallback(
    async (mermi: number) => {
      setGonderiliyor(true)
      setHata(false)
      const liste = atislar.current.map(({ ms, x, y, otomatik }) => ({ ms, x, y, otomatik }))
      const { data, error } = await supabase.rpc('nisan_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_atislar: liste })
      setGonderiliyor(false)
      const v = data as (Hak & { durum?: string }) | null
      if (v && (v.durum || v.hata === 'zaten_atildi')) {
        const sonuc = v.atislar ?? []
        titret(sonuc.some((a) => a.hedef !== null) ? [60, 40, 120] : 60)
        return sonucuGoster(sonuc, mermi)
      }
      // Soru değiştiyse ya da süre geçtiyse mermiler sonraki soruya kalır
      if (v?.hata === 'atis_yok' || v?.hata === 'sure_doldu') return setD({ asama: 'yok' })
      if (error || v?.hata) setHata(true)
    },
    [oturum, sonucuGoster],
  )

  const acik = d.asama === 'nisan' && !durduruldu ? d : null

  const ates = useCallback(
    (otomatik: boolean) => {
      if (!acik || bitti.current) return
      const gecen = Math.min(acik.sureMs, Math.round(atisZamani() - acik.sifir))
      const s = nisanSallantisi(gecen, tutus.current ? atisZamani() - tutus.current.an : 0, acik.zorluk)
      const x = Math.round(sinirla(konum.current.x + s.x, NISAN_EN) * 100) / 100
      const y = Math.round(sinirla(konum.current.y + s.y, NISAN_BOY) * 100) / 100
      const vurulan = atislar.current.flatMap((a) => (a.hedef === null ? [] : [a.hedef]))
      const isabet = nisanIsabeti(acik.tohum, gecen, x, y, vurulan, acik.zorluk)
      atislar.current = [...atislar.current, { ms: gecen, x, y, otomatik, hedef: isabet?.no ?? null }]
      setAtilan(atislar.current)
      titret(isabet ? 90 : 30)
      if (atislar.current.length >= acik.mermi) {
        bitti.current = true
        void gonder(acik.mermi)
      }
    },
    [acik, gonder],
  )

  // Saat ve süre sonu: hiç atış yapılmadıysa bir mermi kendiliğinden gider, kalanlar saklanır
  useEffect(() => {
    if (!acik) return
    let kare = 0
    const don = () => {
      if (bitti.current) return
      const gecen = atisZamani() - acik.sifir
      if (gecen >= acik.sureMs) {
        if (atislar.current.length === 0) ates(true)
        if (!bitti.current) {
          bitti.current = true
          void gonder(acik.mermi)
        }
        setMs(acik.sureMs)
        return
      }
      setMs(gecen)
      kare = requestAnimationFrame(don)
    }
    kare = requestAnimationFrame(don)
    return () => cancelAnimationFrame(kare)
  }, [acik, ates, gonder])

  function bas(e: React.PointerEvent<HTMLDivElement>) {
    if (!acik || bitti.current || tutus.current) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* desteklenmiyor */
    }
    tutus.current = { an: atisZamani(), px: e.clientX, py: e.clientY, id: e.pointerId }
  }
  function surukle(e: React.PointerEvent<HTMLDivElement>) {
    const t = tutus.current
    if (!t || t.id !== e.pointerId) return
    const olcek = (GORUS * 1.6) / Math.max(200, e.currentTarget.clientWidth)
    const dx = (e.clientX - t.px) * olcek
    const dy = (e.clientY - t.py) * olcek
    t.px = e.clientX
    t.py = e.clientY
    konum.current = { x: sinirla(konum.current.x + dx, NISAN_EN), y: sinirla(konum.current.y + dy, NISAN_BOY) }
    setNisan(konum.current)
  }
  function birak(e: React.PointerEvent<HTMLDivElement>) {
    const t = tutus.current
    if (!t || t.id !== e.pointerId) return
    if (atisZamani() - t.an >= EN_KISA_TUTUS) ates(false)
    tutus.current = null
  }

  if (d.asama === 'yok') return null
  if (d.asama === 'hak_yok') return <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-yok">🎯 Merminiz bitti. Doğru bil, yeni mermi kazan.</p>
  if (d.asama === 'nisan' && durduruldu) return <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-durdu">✋ Hocan atışları durdurdu.</p>

  if (d.asama === 'sonuc') {
    const puan = d.atislar.reduce((t, a) => t + a.puan, 0)
    const isabet = d.atislar.filter((a) => a.hedef !== null).length
    const kalan = Math.max(0, d.mermi - d.atislar.length)
    return (
      <div className="glass-panel p-4 space-y-2 text-center animate-pop" data-denetim="nisan-sonuc">
        <p className="font-display font-extrabold text-2xl">{isabet === 0 ? 'Iska' : `${isabet} isabet!`}</p>
        <p className="font-mono font-bold text-ze-lime" data-denetim="sonuc-satiri">
          {soruPuani !== null ? `Soru +${soruPuani} · ` : ''}Atış +{puan}
        </p>
        {atilan.some((a) => a.otomatik) && <p className="text-xs text-slate-400">Süre doldu: otomatik atış, puanı yarım.</p>}
        <p className="text-xs text-slate-300">
          {kalan > 0 ? `${kalan} mermin sonraki soruya kaldı. ` : ''}
          {isabet > 0 ? 'Aynı hedefi senden önce vuran olduysa puan %70 olur.' : ''}
        </p>
        {d.toplam !== null && <p className="text-xs text-slate-300">Toplam nişan puanın: {d.toplam}</p>}
        <button
          className="text-xs text-slate-400 underline py-1"
          aria-pressed={!titresim}
          onClick={() => {
            titresimAyarla(!titresim)
            setTitresim(!titresim)
          }}
        >
          {titresim ? 'Titreşimi kapat' : 'Titreşim kapalı. Aç'}
        </button>
      </div>
    )
  }

  const tutulan = tutus.current ? atisZamani() - tutus.current.an : 0
  const s = nisanSallantisi(ms, tutulan, d.zorluk)
  const mx = sinirla(nisan.x + s.x, NISAN_EN)
  const my = sinirla(nisan.y + s.y, NISAN_BOY)
  const vurulan = new Set(atilan.map((a) => a.hedef))
  const hedefler = nisanHedefleri(d.tohum, ms, d.zorluk).filter((h) => !vurulan.has(h.no))
  const kalan = Math.max(0, d.sureMs - ms)
  const nefes = tutulan === 0 ? 1 : Math.max(0, 1 - tutulan / NEFES_MS)
  return createPortal(
    <div onPointerDownCapture={ilkDokunma} className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2 select-none touch-none" data-denetim="nisan" role="dialog" aria-label="Nişan al">
      <FazSeridi mod="nisan" asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-lg" data-denetim="mermi" aria-label={`${d.mermi - atilan.length} mermi`}>
          🎯 {'●'.repeat(d.mermi - atilan.length)}
          <span className="text-slate-600">{'●'.repeat(atilan.length)}</span>
        </p>
        <p className="font-mono font-extrabold text-xl tabular-nums">{Math.ceil(kalan / 1000)}s</p>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / d.sureMs) * 100}%` }} />
      </div>
      {/* Küçük harita: hedefler ve dürbünün yeri */}
      <svg viewBox={`0 0 ${NISAN_EN} ${NISAN_BOY}`} className="w-full max-h-[16vh] rounded-xl bg-sky-950 border border-white/10" aria-hidden>
        {hedefler.map((h) => (
          <circle key={h.no} cx={h.x} cy={h.y} r={h.r * 0.55} fill={h.tur === 'altin' ? '#fbbf24' : '#e2e8f0'} />
        ))}
        <rect x={mx - GORUS / 2} y={my - GORUS / 2} width={GORUS} height={GORUS} rx="26" fill="none" stroke="#22e3d2" strokeWidth="1.5" />
      </svg>
      <div className="flex-1 min-h-0 flex items-center justify-center" onPointerDown={bas} onPointerMove={surukle} onPointerUp={birak} onPointerCancel={() => (tutus.current = null)} data-denetim="durbun">
        <svg viewBox={`${mx - GORUS / 2} ${my - GORUS / 2} ${GORUS} ${GORUS}`} className="w-full h-full" role="img" aria-label="Dürbün">
          <defs>
            <clipPath id="durbun-kes">
              <circle cx={mx} cy={my} r={GORUS / 2 - 0.5} />
            </clipPath>
            <linearGradient id="durbun-gok" x1="0" y1="0" x2="0" y2={NISAN_BOY} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#0c4a6e" />
              <stop offset="0.7" stopColor="#38bdf8" />
              <stop offset="0.71" stopColor="#4d7c0f" />
              <stop offset="1" stopColor="#1a2e05" />
            </linearGradient>
          </defs>
          <g clipPath="url(#durbun-kes)">
            <rect x={mx - GORUS} y={my - GORUS} width={GORUS * 2} height={GORUS * 2} fill="url(#durbun-gok)" />
            {/* Manzara dünyaya sabittir: dürbün hareket edince yer değiştirir. Dosya yoksa alttaki gök ve çimen görünür */}
            <image href={gorselAdresi('arka-nisan-manzara.webp')} x="0" y="0" width={NISAN_EN} height={NISAN_BOY} preserveAspectRatio="xMidYMid slice" />
            {hedefler.map((h) => (
              <NisanHedefiCizimi key={h.no} h={h} />
            ))}
            {atilan.map((a, i) => (
              <circle key={i} cx={a.x} cy={a.y} r="1.4" fill={a.hedef === null ? '#0f172a' : '#fde047'} />
            ))}
          </g>
          {durbunYok ? (
            <>
              <circle cx={mx} cy={my} r={GORUS / 2 - 0.5} fill="none" stroke="#020617" strokeWidth="1.6" />
              <circle cx={mx} cy={my} r={GORUS / 2 - 1.6} fill="none" stroke="#22e3d2" strokeWidth="0.35" />
              <path d={`M${mx - GORUS / 2} ${my}h${GORUS / 2 - 3}M${mx + 3} ${my}h${GORUS / 2 - 3}M${mx} ${my - GORUS / 2}v${GORUS / 2 - 3}M${mx} ${my + 3}v${GORUS / 2 - 3}`} stroke="#020617" strokeWidth="0.45" />
            </>
          ) : (
            // Dürbün görselinde saydam daire kenarın %77'sidir; daire görüş alanına denk gelecek şekilde büyütülür
            <image href={gorselAdresi('nisan-durbun.webp')} x={mx - GORUS / 1.548} y={my - GORUS / 1.548} width={GORUS / 0.774} height={GORUS / 0.774} onError={() => setDurbunYok(true)} />
          )}
          <circle cx={mx} cy={my} r="0.6" fill="#ef4444" />
        </svg>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-300" aria-hidden>
        <span>Nefes</span>
        <span className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
          <span className={`block h-full ${nefes > 0 ? 'bg-ze-lime' : 'bg-ze-danger'}`} style={{ width: `${nefes * 100}%` }} />
        </span>
      </div>
      {d.teselli && <p className="text-center text-xs text-ze-yellow">Teselli mermisi: puanı dörtte bir.</p>}
      {hata ? (
        <button className="parlak-buton rounded-2xl py-4 font-display font-extrabold text-lg" onClick={() => void gonder(d.mermi)}>
          Gönderilemedi, tekrar dene
        </button>
      ) : (
        <p className="text-center text-sm font-bold py-2">{gonderiliyor ? 'Atışların gönderiliyor…' : 'Sürükle, nefesini tut, parmağını kaldırınca atış gider'}</p>
      )}
    </div>,
    document.body,
  )
}
