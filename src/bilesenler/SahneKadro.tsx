// Sahnenin altındaki kadro şeridi: oyundaki her öğrenci avatarı, adı, sırası, puanı ve enerjisiyle takım sütunlarında.
// Sığmayan kalabalıkta liste 5 saniyede bir döner; her takımın ilk üçü hep ekranda kalır.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { sonrakiAralik } from '../lib/yenidenDene'
import { BASLIK_BOY, HUCRE_BOY, kadroAdi, kadroGruplari, kadroYerlesimi, sayfaSayisi, sayfadakiler, type KadroGrubu, type KadroOyuncusu } from '../lib/kadro'
import type { EnerjiliOyuncu, TakimEnerjisi } from '../lib/takimEnerjisi'
import { takimBilgisi } from '../lib/takim'
import { KATMAN, useUstKatman } from '../lib/katmanlar'
import { useEnerjiler } from './EnerjiPaneli'
import { usePerdeDegiskeni } from './PerdeKabugu'
import AvatarSimgesi from './Avatar'
import { TakimAmblemi } from './UiGorsel'

export interface KadroPuani {
  ad: string
  k?: string
  puan: number
  sira: number
}

const SAYFA_SURESI = 5000
const PUAN_ARALIGI = 6000
const renk = (e: number) => (e >= 60 ? 'bg-emerald-400' : e >= 30 ? 'bg-amber-400' : 'bg-rose-500')

function useKadroPuanlari(oturum: string): KadroPuani[] {
  const [puanlar, setPuanlar] = useState<KadroPuani[]>([])
  useEffect(() => {
    let iptal = false
    let t: number | undefined
    let hata = 0
    async function cek() {
      let veri: unknown = null
      try {
        veri = (await supabase.rpc('puan_tablosu', { p_session: oturum, p_limit: 1000 })).data
      } catch {
        veri = null
      }
      if (iptal) return
      const tamam = Array.isArray(veri)
      if (tamam) setPuanlar(veri as KadroPuani[])
      hata = tamam ? 0 : hata + 1
      // Puan yalnız sonuç açılınca değişir: enerjiden seyrek sorulur
      t = window.setTimeout(() => void cek(), Math.max(PUAN_ARALIGI, sonrakiAralik(hata)))
    }
    void cek()
    return () => {
      iptal = true
      clearTimeout(t)
    }
  }, [oturum])
  return puanlar
}

export default function SahneKadro({ oturum }: { oturum: string }) {
  const veri = useEnerjiler(oturum, null)
  const puanlar = useKadroPuanlari(oturum)
  return <KadroSeridi veri={veri} puanlar={puanlar} />
}

/** Şeridin kendisi; canlı oyunda sunucu verisiyle, oyun önizlemesinde örnek veriyle çizilir. */
export function KadroSeridi({ veri, puanlar }: { veri: { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[] }; puanlar: KadroPuani[] }) {
  const ortulu = useUstKatman() >= KATMAN.menu
  const [genislik, setGenislik] = useState(() => window.innerWidth)
  const [sagPay, setSagPay] = useState(0)
  useEffect(() => {
    const olc = () => {
      setGenislik(window.innerWidth)
      setSagPay(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--perde-sag')) || 0)
    }
    olc()
    const t = setInterval(olc, 1000)
    window.addEventListener('resize', olc)
    return () => {
      clearInterval(t)
      window.removeEventListener('resize', olc)
    }
  }, [])
  const [sayfa, setSayfa] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setSayfa((s) => s + 1), SAYFA_SURESI)
    return () => clearInterval(t)
  }, [])

  const gorunur = !ortulu && veri.oyuncular.length > 0
  const gruplar = kadroGruplari(veri, puanlar)
  const yer = kadroYerlesimi(gruplar, genislik - sagPay)
  const darSatir = yer.dar ? Math.ceil(gruplar.length / 2) : 1
  const darEni = (genislik - sagPay) / Math.min(2, gruplar.length)
  const boy = darSatir * (BASLIK_BOY + yer.satir * HUCRE_BOY) + 6
  usePerdeDegiskeni('--kadro-alt', gorunur ? `${boy}px` : '0px')
  useEffect(() => {
    if (!gorunur) return
    document.documentElement.dataset.kadro = '1'
    return () => {
      delete document.documentElement.dataset.kadro
    }
  }, [gorunur])
  if (!gorunur) return null
  return (
    <section
      data-denetim="kadro"
      data-kadro-kisi={veri.oyuncular.length}
      data-kadro-sayfa={Math.max(...gruplar.map((g, i) => sayfaSayisi(g.oyuncular.length, yer.sutunlar[i] * yer.satir)))}
      aria-label="Kadro"
      className="fixed z-[42] left-0 grid gap-px bg-slate-950 border-t border-white/15 pt-1 overflow-hidden"
      style={{
        right: 'var(--perde-sag, 0px)',
        bottom: 'var(--perde-alt, 0px)',
        height: boy,
        gridTemplateColumns: yer.dar ? `repeat(${Math.min(2, gruplar.length)}, minmax(0, 1fr))` : yer.sutunlar.map((s) => `minmax(0, ${s}fr)`).join(' '),
      }}
    >
      {gruplar.map((g, i) => (
        <Sutun key={g.anahtar} g={g} sutun={yer.sutunlar[i]} satir={yer.satir} sayfa={sayfa} hucreEni={(yer.dar ? darEni : ((genislik - sagPay) * yer.sutunlar[i]) / yer.sutunlar.reduce((a, s) => a + s, 0)) / yer.sutunlar[i]} />
      ))}
    </section>
  )
}

function Sutun({ g, sutun, satir, sayfa, hucreEni }: { g: KadroGrubu; sutun: number; satir: number; sayfa: number; hucreEni: number }) {
  const takim = typeof g.anahtar === 'number' ? takimBilgisi(g.anahtar) : null
  const kapasite = sutun * satir
  const gorunen = sayfadakiler(g.oyuncular, kapasite, sayfa)
  const sayfalar = sayfaSayisi(g.oyuncular.length, kapasite)
  const dar = sutun * hucreEni < 280
  return (
    <div
      className="min-w-0 flex flex-col border-l border-white/10 first:border-l-0"
      data-kadro-sutun={g.anahtar}
      data-toplam={g.toplam}
      data-ort={g.ortalama}
      data-uye={g.oyuncular.length}
      data-sinif-ortalamasi={g.anahtar === 'sinif' ? g.ortalama : undefined}
    >
      <p className="flex items-center gap-1 px-1 text-[12px] leading-none font-bold whitespace-nowrap overflow-hidden" style={{ height: BASLIK_BOY, borderBottom: `2px solid ${takim?.hex ?? '#64748b'}` }}>
        {typeof g.anahtar === 'number' && <TakimAmblemi no={g.anahtar} boyut={16} />}
        <span className={takim?.yazi ?? 'text-slate-200'}>{takim ? takim.ad : g.anahtar === 'sinif' ? 'Sınıf' : `Takımsız (${g.oyuncular.length})`}</span>
        {g.anahtar !== 'takimsiz' && (
          <span className="ml-auto font-semibold text-slate-300 tabular-nums">
            {sutun * hucreEni < 170 ? `${g.toplam} · ort. ${g.ortalama}` : dar ? `${g.toplam} · ort. ${g.ortalama} · ${g.oyuncular.length}` : `toplam ${g.toplam}, ort. ${g.ortalama}, ${g.oyuncular.length} kişi`}
          </span>
        )}
      </p>
      <ol key={sayfalar > 1 ? sayfa % sayfalar : 0} className={`grid ${sayfalar > 1 ? 'kadro-sayfa' : ''}`} style={{ gridAutoFlow: 'column', gridTemplateColumns: `repeat(${sutun}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${satir}, ${HUCRE_BOY}px)` }}>
        {gorunen.map((o) => (
          <Hucre key={o.k ?? o.ad} o={o} />
        ))}
      </ol>
    </div>
  )
}

/** Ad en çok `enCok` harfle yazılır; hücre darsa sığana kadar bir harf daha kısalır (yazı küçülmez, yarım harf kalmaz) */
function HucreAdi({ ad, enCok }: { ad: string; enCok: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    for (let n = enCok; n >= 2; n--) {
      const k = kadroAdi(ad, n)
      el.textContent = k.metin
      el.toggleAttribute('data-kisaltildi', k.kisaltildi)
      if (el.scrollWidth <= el.clientWidth) break
    }
  })
  return <span ref={ref} className="min-w-0 flex-1 whitespace-nowrap overflow-hidden text-[14px] leading-[15px] font-semibold text-white" data-kadro-ad />
}

function Hucre({ o }: { o: KadroOyuncusu }) {
  const puanli = o.sira !== null
  const dusuk = o.enerji < 30
  return (
    <li
      className={`relative flex items-center gap-[3px] min-w-0 overflow-hidden px-[2px] rounded-[3px] border ${dusuk ? 'border-rose-400/70' : 'border-transparent'}`}
      style={{ height: HUCRE_BOY }}
      data-kadro-hucre
      data-enerji={o.enerji}
      data-puan={o.puan}
      data-sira={o.sira ?? ''}
      title={`${o.ad}: ${o.puan} puan, enerji ${o.enerji}`}
    >
      <span className="w-[17px] shrink-0 text-right text-[11px] leading-none tabular-nums text-slate-400">{puanli ? `${o.sira}.` : ''}</span>
      <AvatarSimgesi ad={o.ad} className="w-4 h-4 text-[9px]" />
      <HucreAdi ad={o.ad} enCok={puanli ? 6 : 7} />
      {puanli && <span className="shrink-0 text-[11px] leading-none tabular-nums text-amber-200">{o.puan}</span>}
      <span className={`shrink-0 w-[19px] text-right text-[11px] leading-none font-bold tabular-nums ${dusuk ? 'text-rose-300' : 'text-slate-200'}`}>{o.enerji}</span>
      <span className="absolute inset-x-[2px] bottom-0 h-[3px] rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <span className={`block h-full ${renk(o.enerji)} transition-[width] duration-700`} style={{ width: `${o.enerji}%` }} />
      </span>
    </li>
  )
}
