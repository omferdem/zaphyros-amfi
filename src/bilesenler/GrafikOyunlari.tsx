import { isimYaz } from '../lib/isimKurali'
import { kavgaHesapla, type KavgaOzeti } from '../lib/kavga'
import KavgaSahnesi from './KavgaSahnesi'
import type { NisanDurumu } from '../lib/nisan'
import NisanSahnesi from './NisanSahnesi'
import { zombiGoster } from '../lib/zombiGoster'
import { zombiGosterBeceri } from '../lib/beceriVerisi'
import { bolgeBilgisi, ejderhaBolgesi } from '../lib/ejderhaVurus'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { kaleDurumuYayinla, type KaleTelefonOzeti } from '../lib/atisKanali'
import { OYUN_OLAYI, type OyunAnahtari } from '../lib/oyun'
import { kaliteSeviyesi } from '../lib/kalite'
import { roketHesapla, roketKuraliOku, type RoketDurumu } from '../lib/roket'
import { arenaHesapla, type ArenaDurumu } from '../lib/arena'
import { type KuleDurumu } from '../lib/kule'
import { kuleTurHesapla, type TakimOzeti } from '../lib/takimOyunlari'
import { type KaleKusatmaDurumu } from '../lib/kaleKusatma'
import { OrmanSahnesi } from './OrmanSahnesi'
import { KuleSantiyesi } from './KuleSantiyesi'
import { ormanHesapla, type OrmanSonucu } from '../lib/orman'
import { KaleHaritaSahnesi, kaleKusatmaDurumu, kaleKusatmaVerisi } from './KaleHaritasi'
import Gorsel, { adIndeksi, arkaPlan, useOyunOnYukle } from './Gorsel'
import { SILAHLAR, useRaund } from './Hareket'
import { Sinema, merkez, rastgele } from './Sinema'
import { takimBilgisi } from '../lib/takim'
import { KAHRAMAN_CANI, ejderhaHesapla, type EjderhaDurumu } from '../lib/ejderha'
import type { ZombiOyuncusu, ZombiSorusu } from '../lib/zombi'
import Konfeti from './Konfeti'
import { useEnerjiler } from './EnerjiPaneli'
import HedefSahnesi from './HedefSahnesi'
import type { HedefBicimi, HedefDurumu } from '../lib/hedef'
import { BuyukVurgu, HavaiFisek } from './FinalEfekti'
import { sesCal, useOyunSesi } from '../lib/ses'
import { yorumYayinla } from './YorumBandi'
import { liderDegisimi, type LiderAdayi } from '../lib/liderlik'
import { oyunSkoruSil, oyunSkoruYayinla, skorYazi, type OyunSkoru } from '../lib/oyunSkoru'
import { zorlukOku } from '../lib/zorluk'
import gsap from 'gsap'
import { oyuncuYorumlari } from '../lib/yorum'
import { useSahne } from '../lib/katmanlar'
import { OyunKapagi, TakimAmblemi } from './UiGorsel'
import { OYUNLAR } from '../lib/oyun'
import KimlikRozeti from './KimlikRozeti'
import type { EnerjiliOyuncu } from '../lib/takimEnerjisi'
import { DURUM_OLAYI } from '../lib/oturumYazimi'

type Veri = { sorular: ZombiSorusu[]; oyuncular: ZombiOyuncusu[] }

function karakter(ad: string, liste: string[]): string {
  let h = 0
  for (let i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) >>> 0
  return liste[h % liste.length]
}

/**
 * Ortak kabuk: oyunun açık/kapalı durumunu saklar, oyun olayını dinler, oyuncu verisini (zombi_goster) çeker ve
 * perdede küçük özet + büyük sahne arasında geçiş sağlar. Oyuna özgü kurallar ve görünüm dışarıdan verilir.
 */
export function OyunKabugu<D, V = Veri>({
  oyun,
  baslik,
  oturum,
  anahtar,
  mod,
  hesapla,
  getir,
  ozet,
  sahne,
  perdeEtkisi,
  konum,
  aralik = 6000,
  buyutMetni = '⛶ Sahneyi büyüt',
  beceri = false,
  liderlik,
  skor,
}: {
  /** Oyunun kendi puanı (sorular ve beceri birlikte); perdedeki skor tablosuna ve finale yazılır */
  skor?: (d: D, v: V) => OyunSkoru
  /** Verilirse perdede lider değişince "… oyunda öne geçti" bandı çıkar (oyunun kendi puanıyla) */
  liderlik?: (d: D) => LiderAdayi[]
  oyun: OyunAnahtari
  baslik: string
  oturum: string
  anahtar: string | null
  mod: 'perde' | 'kumanda'
  hesapla: (v: V) => D | null
  /** Veri kaynağı; verilmezse oyuncu sonuçları (zombi_goster) çekilir */
  getir?: (oturum: string, anahtar: string | null) => Promise<V | null>
  /** Oyuncu sonuçlarına telefondaki beceri atışları (ejderha oku, roket turbosu) da eklenir */
  beceri?: boolean
  ozet: (d: D) => React.ReactNode
  sahne: (d: D, kucult: () => void) => React.ReactNode
  /** Perdede oyun açıkken sahne küçültülse bile ayakta kalan görünmez etki (ör. telefon yayını) */
  perdeEtkisi?: (d: D) => React.ReactNode
  /** Kapalıyken düğmenin ve açıkken özet kutusunun perdedeki dikey yeri (Tailwind bottom sınıfı) */
  konum: string
  /** Yedek yoklama aralığı (ms); veri oturum güncellemesi olmadan değişiyorsa kısaltılır */
  aralik?: number
  /** Küçültülmüş paneldeki büyüt düğmesi metni */
  buyutMetni?: string
}) {
  const kayit = `amfi_${oyun}_${oturum}`
  const [acik, setAcik] = useState(() => {
    try {
      return localStorage.getItem(kayit) === '1'
    } catch {
      return false
    }
  })
  // Büyük sahne oyun gerçekten başlayınca (ilk sonuç ya da oyuncu geldi) kendiliğinden açılır; lobide karekod ve kod görünür kalır.
  // Hoca "Küçült" ya da "Büyüt" derse bu tercih sayfa yenilense de (sessionStorage) korunur.
  const tercihAnahtari = `amfi_sahne_${oyun}_${oturum}`
  const [tercih, setTercih] = useState<'1' | '0' | null>(() => {
    try {
      const t = sessionStorage.getItem(tercihAnahtari)
      return t === '1' || t === '0' ? t : null
    } catch {
      return null
    }
  })
  const setBuyuk = useCallback(
    (b: boolean | null) => {
      setTercih(b === null ? null : b ? '1' : '0')
      try {
        if (b === null) sessionStorage.removeItem(tercihAnahtari)
        else sessionStorage.setItem(tercihAnahtari, b ? '1' : '0')
      } catch {
        /* depolama kapalıysa tercih yalnız bu açılışta durur */
      }
    },
    [tercihAnahtari],
  )
  const [veri, setVeriHam] = useState<V | null>(null)
  // İçerik değişmediyse yeniden çizilmez (3,5 sn yoklama boşuna render üretmesin)
  const sonKarma = useRef('')
  const setVeri = useCallback((v: V) => {
    const k = JSON.stringify(v)
    if (k === sonKarma.current) return
    sonKarma.current = k
    setVeriHam(v)
  }, [])
  useOyunOnYukle(oyun, acik && mod === 'perde')

  const yenile = useCallback(async () => {
    if (getir) {
      const v = await getir(oturum, anahtar)
      if (v) setVeri(v)
      return
    }
    const { data } = await (beceri ? zombiGosterBeceri(oturum, anahtar) : zombiGoster(oturum, anahtar))
    const v = data as { sorular?: ZombiSorusu[]; oyuncular?: ZombiOyuncusu[] } | null
    if (v?.sorular && v.oyuncular) setVeri({ sorular: v.sorular, oyuncular: v.oyuncular } as unknown as V)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oturum, anahtar, beceri, getir, setVeri])

  // Oyun açık değilken sunucuya sorulmaz (beş oyun paneli aynı sayfada durur; boşuna istek atmasınlar)
  useEffect(() => {
    if (!acik) return
    yenile()
    // Yedek yoklama; asıl güncelleme aşağıdaki olaydan gelir
    const t = setInterval(() => {
      if (!document.hidden) void yenile()
    }, aralik)
    // Olay odaklı: soru açılıp kapanınca ve adım değişince veri hemen çekilir (sahne 3,5 saniye beklemez)
    let gecikmeli: ReturnType<typeof setTimeout> | undefined
    const hemen = () => {
      void yenile()
      clearTimeout(gecikmeli)
      gecikmeli = setTimeout(() => void yenile(), 900)
    }
    window.addEventListener(DURUM_OLAYI, hemen)
    return () => {
      clearInterval(t)
      clearTimeout(gecikmeli)
      window.removeEventListener(DURUM_OLAYI, hemen)
    }
  }, [yenile, acik, oyun, oturum, aralik])

  function ac(a: boolean) {
    setAcik(a)
    try {
      localStorage.setItem(kayit, a ? '1' : '0')
    } catch {
      // Depolama kapalıysa durum yalnızca bu açılışta tutulur
    }
  }

  useEffect(() => {
    function dinle(e: Event) {
      if ((e as CustomEvent<{ oyun: string }>).detail?.oyun === oyun) {
        ac(true)
        setBuyuk(null)
      } else {
        // Başka bir oyun seçildi ya da bireysele dönüldü: bu oyun kapanır
        ac(false)
        setBuyuk(null)
      }
    }
    window.addEventListener(OYUN_OLAYI, dinle)
    return () => window.removeEventListener(OYUN_OLAYI, dinle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oturum])

  const d = useMemo(() => (veri ? hesapla(veri) : null), [veri, hesapla])

  const oyuncuSayisi = (veri as unknown as { oyuncular?: unknown[] } | null)?.oyuncular?.length ?? 0
  const oynananSoru = (veri as unknown as { sorular?: { acildi?: boolean }[] } | null)?.sorular?.filter((s) => s.acildi).length ?? 0
  // Takım oyunlarının verisinde oyuncu listesi yoktur (kale, kapışma): oynanan soru sayısı da başladığını gösterir
  const baslamis = oyuncuSayisi > 0 || oynananSoru > 0 || ((d as { oynanan?: number } | null)?.oynanan ?? 0) > 0
  const buyuk = tercih !== null ? tercih === '1' : mod === 'perde' && baslamis

  // Oyun soru sayısı dolmadan bitebilir (ejderha öldü, herkes bitişe vardı): sahne bunu duyurur, ortak final açılır
  const bittiBildirildi = useRef(false)
  useEffect(() => {
    const bitti = !!(d as { bitti?: boolean } | null)?.bitti
    if (bitti && !bittiBildirildi.current) window.dispatchEvent(new Event('amfi-oyun-bitti'))
    bittiBildirildi.current = bitti
  }, [d])

  useEffect(() => {
    if (mod === 'perde' && acik && d && veri && skor) oyunSkoruYayinla(oyun, skor(d, veri))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, acik])
  useEffect(() => {
    if (!acik) return
    return () => oyunSkoruSil(oyun)
  }, [acik, oyun])

  const lider = useRef<string | null>(null)
  useEffect(() => {
    if (!d || !liderlik || mod !== 'perde') return
    const s = liderDegisimi(lider.current, liderlik(d))
    lider.current = s.lider
    if (s.yorum) yorumYayinla([s.yorum])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d])

  // Yorumcu bandı: her yeni sonuçta (oynanan soru sayısı artınca) doğru serisi lideri anılır
  const oncekiOynanan = useRef<number | null>(null)
  useEffect(() => {
    const v = veri as unknown as { sorular?: { acildi?: boolean }[]; oyuncular?: { ad: string; sonuc: (1 | 0 | -1 | null)[] }[] } | null
    if (getir || !v?.sorular || !v.oyuncular) return
    const oynanan = v.sorular.filter((s) => s.acildi).length
    const onceki = oncekiOynanan.current
    oncekiOynanan.current = oynanan
    if (onceki === null || oynanan <= onceki) return
    yorumYayinla(oyuncuYorumlari(v.oyuncular, oynanan))
  }, [veri, getir])
  const perde = mod === 'perde'

  // Bu oyun seçili değilse ve henüz açılmadıysa hiçbir şey göstermeyiz (düğmeler yalnızca oyun seçilince çıkar)
  if (!acik) return null
  // Veri gelene kadar perdede oyunun başlangıç sahnesi zaten durur (Sahne.tsx); ayrı bir "başlar" kutusu çizilmez
  if (!d) return null
  if (!perde) return <div className="text-sm">{ozet(d)}</div>
  return (
    <>
      {perdeEtkisi?.(d)}
      {!buyuk && (
        <div className={`fixed ${konum} z-30 w-[min(22rem,90vw)]`} style={{ right: 'calc(var(--perde-sag, 0px) + var(--enerji-sag, 0px) + 16px)', marginBottom: 'calc(var(--perde-alt, 0px) + var(--kadro-alt, 0px))' }}>
          <div className="cam-panel rounded-2xl p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <b>{baslik}</b>
              <button className="ml-auto text-xs text-slate-500 hover:text-white" onClick={() => ac(false)} title="Oyunu gizle">
                ✕
              </button>
            </div>
            {ozet(d)}
            <button className="parlak-buton rounded-xl px-3 py-1.5 text-sm font-bold w-full" onClick={() => setBuyuk(true)}>
              {buyutMetni}
            </button>
          </div>
        </div>
      )}
      {buyuk && oyuncuSayisi >= 250 && <p className="fixed left-1/2 -translate-x-1/2 top-16 z-[57] rounded-full bg-amber-400 text-slate-950 px-4 py-1 text-sm font-bold">250 oyuncu sınırına ulaşıldı; fazlası perdede çizilmiyor</p>}
      {buyuk && sahne(d, () => setBuyuk(false))}
    </>
  )
}

// ---------------------------------------------------------------------------------------------------- Roket yarışı

const ROKETLER = ['🚀', '🛸', '🚀', '🚀']

export function RoketPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<RoketDurumu>
      oyun="roket"
      baslik={`${OYUNLAR.roket.emoji} ${OYUNLAR.roket.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      beceri
      hesapla={(v) => roketHesapla(v.sorular, v.oyuncular, zorlukOku(oturum), roketKuraliOku(oturum))}
      // Bitiren her zaman yoldakinin önündedir; erken bitiren daha öndedir
      liderlik={(d) => d.oyuncular.map((o) => ({ ad: o.ad, deger: o.bitirdi === null ? o.ilerleme : 1000000 - o.bitirdi }))}
      skor={(d, v) => ({ baslik: 'İtki', kisiler: d.oyuncular.map((o, i) => ({ k: v.oyuncular[i]?.k, ad: o.ad, deger: o.ilerleme, yazi: `${o.bitirdi === null ? '' : '🏁'}${skorYazi(o.ilerleme)}`, sira: o.bitirdi === null ? o.ilerleme : 1000000 - o.bitirdi })) })}
      konum="bottom-28"
      ozet={(d) => (
        <p className="text-sm">
          Biten soru {d.oynanan} / {d.toplamSoru} · bitiren <b className="text-emerald-300">{d.bitirenler}</b> · lider <b>{d.siralama[0]?.ad ?? '-'}</b>
        </p>
      )}
      sahne={(d, kucult) => <RoketSahnesi d={d} kucult={kucult} />}
    />
  )
}

export function RoketSahnesi({ d, kucult }: { d: RoketDurumu; kucult: () => void }) {
  const katman = useSahne('oyun')
  useOyunSesi(d.oynanan, d.bitti, true, 'roket')
  const n = d.oyuncular.length
  const seritSayisi = Math.max(4, Math.min(14, n))
  const boy = n > 60 ? 'text-xl' : n > 30 ? 'text-2xl' : 'text-3xl'
  const podyum = d.siralama.slice(0, 3)
  const kalite = kaliteSeviyesi(n)
  const ilk12 = new Set(d.siralama.slice(0, 12))
  const ilk10 = new Set(d.siralama.slice(0, 10))
  const [devam, setDevam] = useState(false)
  const { aktif: aktifRaund, raund } = useRaund(d.oynanan, 4500)
  const roketRef = useRef<Map<number, HTMLElement>>(new Map())
  // Yeni soruda: doğru bilenler turbo ile fırlar; yanlış bilenlere gökten meteor çarpar, roket sarsılıp döner
  useEffect(() => {
    if (raund === 0) return
    const s = new Sinema()
    void (async () => {
      const dogrular = d.oyuncular.map((o, i) => ({ o, i })).filter((x) => x.o.son === 1 && x.o.bitirdi === null).slice(0, 16)
      dogrular.forEach(({ o, i }, k) => {
        const p = merkez(roketRef.current.get(i))
        if (!p) return
        const mukemmel = !!o.turbo?.mukemmel
        void s.patlama(p, { resim: 'efekt-turbo.webp', emoji: '💨', boyut: mukemmel ? 150 : 90, sure: mukemmel ? 950 : 700, gecik: k * 40 })
        // Beceri: telefonda turbo ibresini tutturan roket etiketle ve ek itkiyle öne atılır
        if (o.turbo && o.turbo.bonus > 0) void s.yazi({ x: p.x, y: p.y - 30 }, `${o.turbo.mukemmel ? '🔥' : '⚡'} +${o.turbo.bonus.toString().replace('.', ',')}`, { renk: o.turbo.mukemmel ? '#fde047' : '#67e8f9', boyut: o.turbo.mukemmel ? 28 : 20, gecik: k * 40 + 200, sure: 1400 })
      })
      if (dogrular.length > 0) sesCal('roket')
      await s.bekle(900)
      if (s.durdu) return
      const yanlislar = d.oyuncular.map((o, i) => ({ o, i })).filter((x) => x.o.son !== null && x.o.son !== 1 && x.o.bitirdi === null).slice(0, 14)
      yanlislar.forEach(({ i }, k) => {
        const el = roketRef.current.get(i)
        const p = merkez(el)
        if (!p) return
        const gecik = k * 140
        void s.ucur({ from: { x: p.x + rastgele(160, 320), y: -60 }, to: p, emoji: '☄️', boyut: 64, sure: 750, gecik, yay: -30, don: 40, iz: '🔥', olcek: 1.1 }).then(() => {
          if (s.durdu) return
          void s.patlama(p, { resim: 'efekt-darbe.webp', emoji: '💥', boyut: 80 })
          s.sars(el, { siddet: 16, sure: 700 })
          if (k === 0) sesCal('yanlis')
        })
      })
    })()
    return () => s.durdur()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raund])
  return (
    <div {...katman} data-denetim="sahne" data-kalite={kalite} className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-5 gap-3">
      {d.bitti && <Konfeti />}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold roket-baslik">
          <OyunKapagi oyun="roket" boyut={40} className="mr-2" />
          {OYUNLAR.roket.ad}
        </h2>
        <span className="text-sm text-slate-300">
          Biten soru {d.oynanan} / {d.toplamSoru}
        </span>
        {d.sprint && !d.bitti && (
          <span className="rounded-full bg-amber-400 text-slate-950 px-3 py-0.5 text-sm font-extrabold animate-pulse" data-denetim="final-sprint" role="status">
            🏁 FİNAL SPRINT: itkiler x1,5
          </span>
        )}
        <span className="text-sm text-slate-300" title="Doğru +1, hızlı +1, turbo en çok +0,75, 3 ve 5 seri +0,5 / +1; yanlış -0,5 ve motor arızası">Pist: {d.hedef} itki</span>
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>
      <div className="relative flex-1 min-h-0 rounded-3xl overflow-hidden roket-uzay border border-white/10" style={{ ...arkaPlan('arka-roket-yatay.webp'), containerType: 'size', contain: 'layout paint' }}>
        <div className="absolute left-[3%] top-[8%] text-6xl opacity-70 roket-gezegen" aria-hidden>
          🪐
        </div>
        <div className="absolute right-[2%] top-0 bottom-0 w-[6%] roket-bitis flex items-center justify-center" aria-hidden>
          <span className="text-4xl rotate-90 tracking-[0.3em] text-white/70 font-bold">VARIŞ</span>
        </div>
        {d.oyuncular.map((o, i) => {
          const oran = Math.min(1, o.ilerleme / d.hedef)
          const serit = i % seritSayisi
          const bitti = o.bitirdi !== null
          // Kalite basamağı: kalabalıkta yalnız öndeki 12 roket ad, rozet ve iz taşır (DOM ve boyama yükü)
          const onde = kalite === 'tam' || ilk12.has(o) || o.ariza || o.seri >= 3 || bitti
          const izli = kalite === 'tam' || ilk10.has(o)
          return (
            <div
              key={`${o.ad}-${i}`}
              data-oyuncu
              ref={(el) => {
                if (el) roketRef.current.set(i, el)
                else roketRef.current.delete(i)
              }}
              className="absolute left-0 top-0 -translate-y-1/2 flex items-center"
              style={
                {
                  '--x': 4 + oran * 84,
                  '--y': 8 + (serit / seritSayisi) * 84 + 4,
                  transform: 'translate3d(calc(var(--x) * 1cqw), calc(var(--y) * 1cqh), 0)',
                  transition: 'transform 1400ms ease-out',
                  willChange: 'transform',
                } as React.CSSProperties
              }
              title={`${o.ad}: ${hasarYazi(o.ilerleme)} itki`}
            >
              {izli && <span className="roket-iz" style={{ width: `${Math.max(1, oran * 14)}vw` }} aria-hidden />}
              <span className={`relative inline-block ${aktifRaund && o.son === 1 ? 'roket-hizlan' : ''}`}>
                <span className={`relative inline-block ${bitti ? 'roket-varti' : 'roket-ucus'}`}>
                  {onde && <KimlikRozeti ad={o.ad} className="left-0 -bottom-1" />}
                  <span className="inline-block" style={{ transform: 'rotate(90deg)' }}>
                    <Gorsel ad={`roket-${adIndeksi(o.ad, 6)}.webp`} emoji={karakter(o.ad, ROKETLER)} className={n > 60 ? 'w-8 h-8' : n > 30 ? 'w-11 h-11' : 'w-14 h-14'} emojiClass={`${boy} inline-block`} />
                  </span>
                </span>
              </span>
              {o.seri >= 3 && !bitti && (
                <span className="ml-1 text-xs font-extrabold text-amber-300" title={`${o.seri} doğru art arda: seri bonusu`} aria-label="Seri">
                  🔥{o.seri}
                </span>
              )}
              {o.ariza && !bitti && (
                <span className="ml-1 text-lg" title="Motor arızası: bu soruda ilerleyemez" aria-label="Motor arızası">
                  💨
                </span>
              )}
              {onde && <span data-oyuncu-ad className={`${n <= 40 ? 'text-xs' : 'text-[11px]'} font-bold px-1 rounded bg-slate-950/70 whitespace-nowrap ml-1 max-w-24 overflow-hidden`}>{isimYaz(o.ad, n)}</span>}
            </div>
          )
        })}
        {podyum.length > 0 && podyum[0].ilerleme > 0 && (
          <div className="sahne-liderleri absolute left-3 bottom-3 cam-panel rounded-2xl p-3 text-sm space-y-0.5 z-10">
            <p className="font-bold text-xs text-slate-300">Liderler</p>
            {podyum.map((o, i) => (
              <p key={`${o.ad}-${i}`}>
                {['🥇', '🥈', '🥉'][i]} {o.ad} <span className="text-slate-400">({hasarYazi(o.ilerleme)})</span>
              </p>
            ))}
          </div>
        )}
        {d.bitti && <RoketFinali siralama={d.siralama} podyum={podyum} hedef={d.hedef} />}
        {/* Bitiş kuralı sağlandı ama soru kalmış: hoca seçmeden oyun kapanmaz */}
        {d.podyumTamam && !d.bitti && !devam && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px]" data-denetim="podyum-tamam">
            <div className="cam-panel rounded-3xl p-6 text-center space-y-3 girdi max-w-md">
              <p className="text-5xl" aria-hidden>
                🏆
              </p>
              <p className="font-display font-extrabold text-3xl">Podyum tamam</p>
              <p className="text-sm text-slate-300">
                {podyum
                  .filter((o) => o.bitirdi !== null)
                  .map((o, i) => `${['🥇', '🥈', '🥉'][i] ?? ''} ${o.ad}`)
                  .join('  ')}
              </p>
              <div className="flex gap-2 justify-center">
                <button className="parlak-buton rounded-xl px-4 py-2 font-bold" onClick={() => window.dispatchEvent(new Event('amfi-oyun-bitti'))}>
                  Oyunu bitir
                </button>
                <button className="ikincil-buton" onClick={() => setDevam(true)}>
                  Devam et
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <p className="sahne-aciklama text-xs text-slate-500 text-center">Doğru cevap roketi iter, hızlı cevap bir itki daha verir, telefonda turbo ibresini yeşilde tutturan ek itki kazanır. 3 ve 5 doğru art arda gelirse seri bonusu eklenir. Yanlış bilen yarım itki kaybeder ve motoru arızalanır.</p>
    </div>
  )
}

/** Roket finali: bitişe varanlar uzaya fırlar, sırayla gezegenlere iner; ardından podyum ve tam sıralama. */
function RoketFinali({ siralama, podyum, hedef }: { siralama: RoketDurumu['siralama']; podyum: RoketDurumu['siralama']; hedef: number }) {
  const [asama, setAsama] = useState(0)
  const [hepsi, setHepsi] = useState(false)
  useEffect(() => {
    const t = [1200, 3200, 5200].map((ms, i) => setTimeout(() => setAsama(i + 1), ms))
    return () => t.forEach(clearTimeout)
  }, [])
  const GEZEGENLER = ['🪐', '🌕', '🔴']
  const bitirenler = siralama.filter((o) => o.bitirdi !== null)
  return (
    <div className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-[2px] overflow-y-auto">
      <div className="min-h-full flex flex-col items-center justify-center gap-4 p-6 text-center">
        {asama === 0 && (
          <div className="space-y-2">
            <p className="text-7xl roket-fisla" aria-hidden>
              🚀
            </p>
            <p className="text-3xl font-display font-extrabold">{bitirenler.length > 0 ? 'Bitişe varanlar uzaya fırlıyor!' : 'Yarış bitti'}</p>
          </div>
        )}
        {asama >= 1 && (
          <>
            <p className="text-3xl font-display font-extrabold">🏁 Yarış bitti</p>
            <div className="flex items-end justify-center gap-6 flex-wrap">
              {podyum.map((o, i) => (
                <div key={`${o.ad}-${i}`} className={`text-center transition-all duration-700 ${asama >= 3 - i ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
                  <p className="text-6xl">{GEZEGENLER[i]}</p>
                  <p className="text-4xl -mt-3">{o.bitirdi !== null ? '🚀' : '🛰️'}</p>
                  <p className="text-xl font-bold">
                    {['🥇', '🥈', '🥉'][i]} {o.ad}
                  </p>
                  <p className="text-xs text-slate-400">{o.bitirdi !== null ? `${o.bitirdi}. soruda vardı` : `${hasarYazi(o.ilerleme)} / ${hedef} itki`}</p>
                </div>
              ))}
            </div>
          </>
        )}
        {asama >= 3 && siralama.length > 3 && (
          <div className="space-y-2">
            <button className="ikincil-buton" onClick={() => setHepsi((h) => !h)}>
              {hepsi ? 'Gizle' : 'Tümünü göster'}
            </button>
            {hepsi && (
              <ol className="max-w-md text-left space-y-1">
                {siralama.slice(3).map((o, i) => (
                  <li key={`${o.ad}-${i}`} className="glass-panel px-4 py-1 flex justify-between text-sm">
                    <span>
                      {i + 4}. {o.ad}
                    </span>
                    <span className="font-mono">{o.bitirdi !== null ? `${o.bitirdi}. soru` : `${hasarYazi(o.ilerleme)} doğru`}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// -------------------------------------------------------------------------------------------------- Ejderha savaşı

const KAHRAMANLAR = ['🧙', '🥷', '🦸', '🧝', '🤺', '🏹', '🧑‍🚀', '👩‍🚒', '🦹', '🧚']

/** Hasar çarpanlı atışlarda ondalık olabilir: tamsa tam, değilse virgüllü yazılır. */
/** Kayıtlı atışı olmayan okun ejderha üzerindeki yedek noktası: gövde, kanat ya da kuyruk bölgesinden rastgele (göz ve kalp seçilmez) */
function yedekNokta(): { x: number; y: number } {
  for (let i = 0; i < 40; i++) {
    const p = { x: rastgele(0.08, 0.92), y: rastgele(0.12, 0.88) }
    const b = ejderhaBolgesi(p.x, p.y)
    if (b === 'govde' || b === 'kanat' || b === 'kuyruk') return p
  }
  return { x: 0.52, y: 0.72 }
}

const hasarYazi = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')

export function EjderhaPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<EjderhaDurumu>
      oyun="ejderha"
      baslik={`${OYUNLAR.ejderha.emoji} ${OYUNLAR.ejderha.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      beceri
      hesapla={(v) => ejderhaHesapla(v.sorular, v.oyuncular, zorlukOku(oturum))}
      liderlik={(d) => d.kahramanlar.map((k) => ({ ad: k.ad, deger: k.hasar }))}
      skor={(d, v) => ({ baslik: 'Hasar', kisiler: d.kahramanlar.map((h, i) => ({ k: v.oyuncular[i]?.k, ad: h.ad, deger: h.hasar, yazi: skorYazi(h.hasar) })) })}
      konum="bottom-28"
      ozet={(d) => (
        <div className="space-y-1.5 text-sm">
          <p>
            Ejderha canı <b className="text-rose-300">{d.can}</b> / {d.enCok} · ayakta <b className="text-emerald-300">{d.ayakta}</b>
          </p>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-linear-to-r from-rose-500 to-orange-400 transition-[width] duration-700" style={{ width: `${(d.can / d.enCok) * 100}%` }} />
          </div>
          {d.bitti && <p className={d.kazandi ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>{d.kazandi ? '🏆 Ejderha yenildi!' : '🔥 Ejderha kazandı'}</p>}
        </div>
      )}
      sahne={(d, kucult) => <EjderhaSahnesi d={d} kucult={kucult} />}
    />
  )
}

export function EjderhaSahnesi({ d, kucult }: { d: EjderhaDurumu; kucult: () => void }) {
  const katman = useSahne('oyun')
  useOyunSesi(d.oynanan, d.bitti, d.kazandi, 'ejderha')
  const n = d.kahramanlar.length
  const boy = n > 80 ? 'text-2xl' : n > 40 ? 'text-4xl' : n > 20 ? 'text-5xl' : 'text-6xl'
  const adBoy = 'text-sm max-w-24'
  const sonHasar = d.hasarlar[d.hasarlar.length - 1] ?? 0
  const oran = d.can / d.enCok
  const { raund } = useRaund(d.oynanan, 9000)
  // Efekt soru açıldığında başlar ama telefon atışları sonradan kaydedilir: en güncel durum buradan okunur
  const dRef = useRef(d)
  dRef.current = d
  const ejderhaRef = useRef<HTMLDivElement>(null)
  const kahramanRef = useRef<Map<number, HTMLLIElement>>(new Map())
  // Bu sorunun okları ejderha üzerinde iz olarak kalır; yeni soruda silinir
  const [izler, setIzler] = useState<{ x: number; y: number; renk: string; buyuk: boolean; aci: number }[]>([])
  // Bu sorunun bölge sayacı ("3 göz, 5 kafa") ve gözün vurulduğu atıştan sonra 2 sn körleşme görseli
  const [bolgeSayaci, setBolgeSayaci] = useState<Record<string, number>>({})
  const [kor, setKor] = useState(false)
  // Her yeni soruda bir sahne oynar: doğru bilenler silahlarıyla ejderhaya koşup vurur, ejderha kükrer ve ağzından ateş
  // topları fırlatır; yanlış bilenler vurulup devrilir. Sıra: saldırı, hasar, kükreme, ateş, devrilme.
  useEffect(() => {
    if (raund === 0) return
    const s = new Sinema()
    const soluk: HTMLElement[] = []
    let solTimer: ReturnType<typeof setTimeout> | undefined
    void (async () => {
      // Doğru bilen oyuncuların telefon atışları (12 sn'lik beceri aşaması) kaydedilene kadar en çok 13 sn beklenir; oklar böylece
      // gerçek nişan noktalarına gider ve hasar gerçek çarpanlarla hesaplanır. Herkes attıysa hemen başlar.
      const t0 = Date.now()
      while (!s.durdu && Date.now() - t0 < 13000) {
        const bekleyen = dRef.current.kahramanlar.filter((h) => h.son === 1 && h.dustu === null && h.sonNokta === null).length
        if (bekleyen === 0) break
        await s.bekle(400)
      }
      if (s.durdu) return
      const dd = dRef.current
      const e = ejderhaRef.current
      if (!e) return
      const r = e.getBoundingClientRect()
      const govde = { x: r.left + r.width * 0.52, y: r.top + r.height * 0.55 }
      const agiz = { x: r.left + r.width * 0.13, y: r.top + r.height * 0.43 }
      const gorunen = (i: number) => {
        const li = kahramanRef.current.get(i)
        const p = merkez(li)
        return li && p && p.y > 0 && p.y < window.innerHeight ? { li, p } : null
      }
      const saldirganlar = dd.kahramanlar
        .map((h, i) => ({ h, i, g: gorunen(i) }))
        .filter((x) => x.h.son === 1 && x.h.dustu === null && x.g)
        .slice(0, 36)
      const kayiplar = dd.kahramanlar
        .map((h, i) => ({ h, i, g: gorunen(i) }))
        .filter((x) => x.h.son !== null && x.h.son !== 1 && (x.h.dustu === null || x.h.dustu === dd.oynanan) && x.g)
        .slice(0, 24)

      // 1) Saldırı: doğru bilen kahraman yayını gerer, ok telefonda seçilen bölgeye (göz, kalp, kafa, gövde, kanat, kuyruk) saplanır
      setIzler([])
      setBolgeSayaci({})
      const yeniIzler: { x: number; y: number; renk: string; buyuk: boolean; aci: number }[] = []
      const sayac: Record<string, number> = {}
      // Oklar 8 saniye sonra solar; aynı noktaya binenler hafif açıyla kaydırılır
      solTimer = setTimeout(() => setIzler([]), 8000)
      saldirganlar.forEach(({ h, g }, k) => {
        const li = g!.li
        const bolge = h.sonBolge
        const bilgi = bolgeBilgisi(bolge)
        // Kayıtlı atış yoksa ok gövdeye gider (eski davranış); kayıtlıysa seçilen bölgeye
        // Okun indiği yer telefondaki gerçek nişan noktasıdır (sunucu hesabı); eski kayıtlarda nokta yoksa gövde ortası
        // Atışı yoksa ok gövde, kanat ve kuyruk üzerinde rastgele bir noktaya gider (hepsi sırtta yığılmasın)
        const ham = h.sonNokta ?? yedekNokta()
        const binen = yeniIzler.filter((z) => Math.hypot(z.x - ham.x, z.y - ham.y) < 0.018).length
        const kaydir = binen * 0.014
        const nokta = { x: ham.x + Math.cos(binen * 2.4) * kaydir, y: ham.y + Math.sin(binen * 2.4) * kaydir }
        const hedef = { x: r.left + nokta.x * r.width, y: r.top + nokta.y * r.height }
        const gecik = k * 55 + rastgele(0, 220)
        const onemli = bolge === 'goz' || bolge === 'kalp'
        s.nabiz(li, { olcek: 1.25, aci: -6, sure: 520, gecik })
        const aci = (Math.atan2(hedef.y - g!.p.y, hedef.x - g!.p.x) * 180) / Math.PI
        void s.ucur({ from: g!.p, to: hedef, resim: 'ok-ok.webp', emoji: '➳', boyut: 70, sure: 620, gecik: gecik + 160, yay: 40, aci, iz: onemli ? '✨' : undefined }).then(() => {
          if (s.durdu) return
          void s.patlama(hedef, { resim: onemli ? 'ok-isabet.webp' : 'efekt-darbe.webp', emoji: onemli ? '🎯' : '💥', boyut: onemli ? 120 : bolge === 'iska' ? 54 : 84, sure: onemli ? 620 : 420 })
          s.sars(e, { siddet: onemli ? 14 : 5, sure: onemli ? 420 : 280 })
          // Aynı anda en çok 6 etiket; kalanlar sağ üstteki bölge sayacına düşer
          if (bolge && k < 6) void s.yazi({ x: hedef.x, y: hedef.y - 14 }, `${bilgi.ad.toLocaleUpperCase('tr')} ×${String(bilgi.carpan).replace('.', ',')} · ${h.ad.split(' ')[0]}`, { renk: bilgi.renk, boyut: onemli ? 26 : 18, sure: 1700 })
          if (bolge && bolge !== 'iska') {
            sayac[bolge] = (sayac[bolge] ?? 0) + 1
            setBolgeSayaci({ ...sayac })
          }
          if (bolge === 'goz') {
            setKor(true)
            setTimeout(() => setKor(false), 2000)
          }
          yeniIzler.push({ x: nokta.x, y: nokta.y, renk: bilgi.renk, buyuk: onemli, aci: binen * 25 })
          setIzler(yeniIzler.slice(-36))
          if (onemli) sesCal('vurus')
          else if (k % 4 === 0) sesCal('tik')
        })
      })
      await s.bekle(1000 + saldirganlar.length * 55 + 700)
      if (s.durdu) return

      // 2) Hasar
      if (dd.hasarlar[dd.hasarlar.length - 1] > 0) {
        void s.yazi({ x: govde.x, y: r.top + r.height * 0.22 }, `−${hasarYazi(dd.hasarlar[dd.hasarlar.length - 1] ?? 0)}`, { boyut: 76, sure: 1700 })
        sesCal('vurus')
      }
      await s.bekle(900)
      if (s.durdu || dd.kazandi) return

      // 3) Kükreme ve ateş: ejderha ağzından ateş topları fırlatır, yanlış bilenleri vurur
      if (kayiplar.length > 0) {
        sesCal('kukreme')
        s.nabiz(e, { olcek: 1.16, aci: -4, sure: 900 })
        sesCal('whoosh')
        await s.bekle(650)
        if (s.durdu) return
        kayiplar.forEach(({ h, g }, k) => {
          const gecik = k * 130
          void s.patlama(agiz, { resim: 'efekt-ates.webp', emoji: '🔥', boyut: 70, sure: 380, gecik })
          void s
            .ucur({ from: agiz, to: g!.p, resim: 'efekt-ates.webp', emoji: '🔥', boyut: 74, sure: 720, gecik, yay: 30, iz: '🔥', olcek: 1.3 })
            .then(() => {
              if (s.durdu) return
              void s.patlama(g!.p, { resim: 'efekt-darbe.webp', emoji: '💥', boyut: 86 })
              s.devril(g!.li, { kalk: h.dustu === null })
              void s.yazi({ x: g!.p.x, y: g!.p.y - 24 }, '−1 ❤', { boyut: 26, renk: '#fda4af', sure: 1300 })
              if (k === 0) sesCal('yanlis')
            })
        })
      }
    })()
    return () => {
      s.durdur()
      clearTimeout(solTimer)
      for (const li of soluk) li.style.opacity = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raund])

  // Final: ejderha yenildiyse yere düşer; kazandıysa kükreyip büyür
  useEffect(() => {
    const el = ejderhaRef.current
    if (!d.bitti || !el) return
    const t = d.kazandi
      ? gsap.to(el, { y: '34vh', rotation: 75, scale: 0.85, duration: 1.8, delay: 0.6, ease: 'power2.in' })
      : gsap.to(el, { scale: 1.14, duration: 0.5, yoyo: true, repeat: 5, ease: 'sine.inOut' })
    return () => {
      t.kill()
    }
  }, [d.bitti, d.kazandi])

  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-5 gap-3">
      {d.bitti && d.kazandi && (
        <>
          <Konfeti />
          <HavaiFisek />
        </>
      )}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold ejderha-baslik">
          <OyunKapagi oyun="ejderha" boyut={40} className="mr-2" />
          {OYUNLAR.ejderha.ad}
        </h2>
        <span className="text-sm text-slate-300">
          Biten soru {d.oynanan} / {d.toplamSoru}
        </span>
        <span className="text-sm">
          Ayakta <b className="text-emerald-300 tabular-nums">{d.ayakta}</b> / {n}
        </span>
        <span className="sahne-aciklama text-xs text-slate-400">
          Doğru bilen ejderhaya ok atar: 👁️ göz ×3 · 💎 kalp ×2,5 · 🎯 kafa ×2. Yanlış ya da cevapsız kahraman bir can kaybeder ({KAHRAMAN_CANI} can).
        </span>
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>
      <div className="relative flex-1 min-h-0 rounded-3xl overflow-hidden ejderha-magara border border-white/10 flex flex-col" style={{ ...arkaPlan('arka-ejderha.webp'), containerType: 'size' }}>
        {/* Ölçüler oyun alanının yüksekliğine göredir: alçak perdede de kahramanlar tam görünür */}
        <div className="relative shrink-0 flex flex-col items-center pt-2 pb-1 gap-1">
          <div ref={ejderhaRef} className={`relative leading-none ${d.kazandi ? 'ejderha-oldu' : 'ejderha-nefes'}`}>
            <Gorsel
              ad={d.kazandi ? 'ejderha-oldu.webp' : kor ? 'ejderha-nisan-kor.webp' : oran < 0.4 ? 'ejderha-nisan-yaralandi.webp' : 'ejderha-nisan.webp'}
              emoji={d.kazandi ? '💀' : '🐉'}
              className={`${n > 14 ? 'h-[min(30cqh,22rem)]' : n > 8 ? 'h-[min(35cqh,22rem)]' : 'h-[min(42cqh,22rem)]'} w-auto`}
              emojiClass="text-[min(11rem,36cqh)] leading-none"
            />
            {/* Canlı bölge sayacı */}
            {Object.keys(bolgeSayaci).length > 0 && (
              <p data-denetim="bolge-sayaci" className="absolute -top-1 right-0 translate-x-full ml-2 whitespace-nowrap rounded-lg bg-slate-950/80 px-2 py-1 text-xs font-bold text-amber-200">
                {Object.entries(bolgeSayaci)
                  .sort((a, b) => b[1] - a[1])
                  .map(([b, n]) => `${n} ${bolgeBilgisi(b).ad.toLocaleLowerCase('tr')}`)
                  .join(', ')}
              </p>
            )}
            {/* Bu sorunun okları: saplandıkları yerde parlayan izler (8 sn sonra solar) */}
            {izler.map((z, i) => (
              <span
                key={i}
                aria-hidden
                className={`absolute rounded-full pointer-events-none ${z.buyuk ? 'w-4 h-4 animate-ping' : 'w-2.5 h-2.5'}`}
                style={{ left: `${z.x * 100}%`, top: `${z.y * 100}%`, background: z.renk, boxShadow: `0 0 10px ${z.renk}`, transform: `translate(-50%, -50%) rotate(${z.aci}deg)` }}
              />
            ))}
          </div>
          <div className="w-[min(40rem,86%)] space-y-1">
            <div className="h-[min(1.5rem,5cqh)] rounded-full bg-black/50 border border-white/15 overflow-hidden">
              <div className="h-full bg-linear-to-r from-rose-600 via-orange-500 to-amber-300 transition-[width] duration-1000 ease-out" style={{ width: `${Math.max(0, oran) * 100}%` }} />
            </div>
            <p className="text-center text-sm tabular-nums">
              <b>{d.can}</b> / {d.enCok} can {sonHasar > 0 && <span className="text-emerald-300">· son soruda −{hasarYazi(sonHasar)}</span>}
            </p>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-1">
          <ul className={`flex flex-wrap justify-center ${n > 40 ? 'gap-x-2 gap-y-2' : 'gap-x-2 gap-y-1'}`}>
            {d.kahramanlar.map((h, i) => {
              const dustu = h.dustu !== null
              return (
                <li
                  data-oyuncu
                  key={`${h.ad}-${i}`}
                  ref={(el) => {
                    if (el) kahramanRef.current.set(i, el)
                    else kahramanRef.current.delete(i)
                  }}
                  className={`relative text-center leading-none transition-opacity duration-700 ${dustu ? 'opacity-40 grayscale' : 'ejderha-kahraman'}`}
                >
                  {!dustu && <span className="absolute -right-1 top-0 text-base sm:text-xl pointer-events-none" aria-hidden>{SILAHLAR[adIndeksi(h.ad, SILAHLAR.length) - 1]}</span>}
                  <div className={`relative ${boy}`}><KimlikRozeti ad={h.ad} />{dustu ? '💤' : <Gorsel ad={`kahraman-${adIndeksi(h.ad, 8)}.webp`} poz={d.kazandi ? 'sevin' : 'vur'} emoji={karakter(h.ad, KAHRAMANLAR)} className={n > 60 ? 'w-9 h-9' : n > 40 ? 'w-11 h-11' : n > 14 ? 'w-[min(3.5rem,11cqh)] h-[min(3.5rem,11cqh)]' : 'w-[min(5rem,13cqh)] h-[min(5rem,13cqh)]'} emojiClass={boy} />}</div>
                  <div data-oyuncu-ad className={`${n <= 40 ? adBoy : 'text-[11px] max-w-16'} font-bold whitespace-nowrap overflow-hidden mx-auto`}>{isimYaz(h.ad, n)}</div>
                  <div className={n > 40 ? "text-[9px] tracking-tighter" : "text-xs tracking-tighter"}>{'❤️'.repeat(Math.max(0, h.kalan)) + '🖤'.repeat(KAHRAMAN_CANI - Math.max(0, h.kalan))}</div>
                </li>
              )
            })}
          </ul>
        </div>
        {d.bitti && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px]">
            <div className="cam-panel rounded-[2rem] p-8 text-center space-y-2 girdi">
              <p className="text-7xl">{d.kazandi ? '🏆' : '🔥'}</p>
              <p className="text-4xl font-display font-extrabold">{d.kazandi ? 'Ejderha yenildi!' : 'Ejderha kazandı'}</p>
              <p className="text-slate-300">{d.kazandi ? `${d.ayakta} kahraman ayakta kaldı` : `Ejderhanın ${d.can} canı kaldı`}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------------------------------- Son kalan arenası

const ARENA_KARAKTERLERI = ['🥷', '🤺', '🧙', '🦸', '🧑‍🚀', '🦹', '🧝', '🤠', '👩‍🚀', '🧑‍🎤']

export function OrmanPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<OrmanSonucu>
      oyun="orman"
      baslik="🌲 Orman'dan eve dönüş"
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      hesapla={(v) => ormanHesapla(v.sorular, v.oyuncular, zorlukOku(oturum))}
      konum="bottom-28"
      ozet={(d) => (
        <p className="text-sm">
          Evde <b className="text-emerald-300">{d.oyuncular.filter((o) => o.durum === 'evde').length}</b> / {d.oyuncular.length} · biten soru {d.oynanan} / {d.toplamSoru}
        </p>
      )}
      sahne={(d, kucult) => <OrmanSahnesi d={d} kucult={kucult} />}
    />
  )
}

export function ArenaPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<ArenaDurumu>
      oyun="arena"
      skor={(d, v) => ({ baslik: 'Can', kisiler: d.oyuncular.map((o, i) => ({ k: v.oyuncular[i]?.k, ad: o.ad, deger: Math.max(0, o.kalan), yazi: o.elendi === null ? String(o.kalan) : '✖', sira: o.elendi === null ? 1000000 + o.dogru : o.elendi * 1000 + o.dogru })) })}
      baslik={`${OYUNLAR.arena.emoji} ${OYUNLAR.arena.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      hesapla={(v) => arenaHesapla(v.sorular, v.oyuncular, zorlukOku(oturum))}
      konum="bottom-28"
      ozet={(d) => (
        <p className="text-sm">
          Ayakta <b className="text-emerald-300">{d.ayakta}</b> / {d.oyuncular.length} · biten soru {d.oynanan} / {d.toplamSoru}
        </p>
      )}
      sahne={(d, kucult) => <ArenaSahnesi d={d} kucult={kucult} />}
    />
  )
}

export function ArenaSahnesi({ d, kucult }: { d: ArenaDurumu; kucult: () => void }) {
  const katman = useSahne('oyun')
  useOyunSesi(d.oynanan, d.bitti, true, 'arena')
  const oncekiAyakta = useRef(d.ayakta)
  useEffect(() => {
    if (d.ayakta < oncekiAyakta.current) sesCal('dusus')
    oncekiAyakta.current = d.ayakta
  }, [d.ayakta])
  const { raund } = useRaund(d.oynanan, 6000)
  const savasciRef = useRef<Map<number, HTMLLIElement>>(new Map())
  // Yeni soruda: doğru bilenler zıplayıp zafer pozu verir; yanlış bilenlerin üstüne dev çekiç düşer, canı bitenler arenadan fırlar
  useEffect(() => {
    if (raund === 0) return
    const s = new Sinema()
    void (async () => {
      const gor = (i: number) => {
        const li = savasciRef.current.get(i)
        const p = merkez(li)
        return li && p && p.y > 0 && p.y < window.innerHeight ? { li, p } : null
      }
      d.oyuncular
        .map((o, i) => ({ o, i, g: gor(i) }))
        .filter((x) => x.o.son === 1 && x.o.elendi === null && x.g)
        .slice(0, 18)
        .forEach(({ g }, k) => s.nabiz(g!.li, { olcek: 1.3, aci: 8, sure: 700, gecik: k * 30 }))
      const kayiplar = d.oyuncular
        .map((o, i) => ({ o, i, g: gor(i) }))
        .filter((x) => x.o.son !== null && x.o.son !== 1 && (x.o.elendi === null || x.o.elendi === d.oynanan) && x.g)
        .slice(0, 16)
      kayiplar.forEach(({ o, g }, k) => {
        const gecik = k * 130
        void s.ucur({ from: { x: g!.p.x, y: -90 }, to: g!.p, emoji: '🔨', boyut: 78, sure: 650, gecik, yay: 0, don: 25, olcek: 1.2 }).then(async () => {
          if (s.durdu) return
          if (o.kalkanKirdi) {
            void s.patlama(g!.p, { resim: 'efekt-kalkan.webp', emoji: '🛡️', boyut: 100 })
            void s.yazi({ x: g!.p.x, y: g!.p.y - 36 }, '🛡️ KALKAN!', { renk: '#7dd3fc', boyut: 26 })
            s.nabiz(g!.li, { olcek: 1.18, aci: -4, sure: 500 })
            if (k === 0) sesCal('dogru')
            return
          }
          void s.patlama(g!.p, { resim: 'efekt-darbe.webp', emoji: '💥', boyut: 90 })
          s.sars(g!.li, { siddet: 12, sure: 600 })
          if (k === 0) sesCal('yanlis')
          if (o.elendi === d.oynanan) {
            // Canı bitti: arenadan lava doğru fırlar
            await s.bekle(350)
            if (s.durdu) return
            g!.li.style.visibility = 'hidden'
            await s.ucur({ from: g!.p, to: { x: g!.p.x + rastgele(-120, 120), y: window.innerHeight + 40 }, resim: `kahraman-${adIndeksi(o.ad, 8)}.webp`, emoji: karakter(o.ad, ARENA_KARAKTERLERI), boyut: 60, sure: 1100, yay: 180, don: 540 })
            void s.patlama({ x: g!.p.x, y: window.innerHeight - 40 }, { emoji: '🔥', boyut: 70 })
          } else {
            s.devril(g!.li, { kalk: true })
          }
        })
      })
    })()
    return () => s.durdur()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raund])
  const n = d.oyuncular.length
  const kalite = kaliteSeviyesi(n)
  const boy = n > 80 ? 'text-2xl' : n > 40 ? 'text-3xl' : n > 20 ? 'text-5xl' : 'text-6xl'
  const adBoy = 'text-sm max-w-24'
  const ayaktakiler = d.oyuncular.filter((o) => o.elendi === null)
  const dusenler = d.oyuncular.filter((o) => o.elendi !== null)
  const kazananlar = d.bitti ? d.kazananlar.slice(0, 3) : []
  return (
    <div {...katman} data-denetim="sahne" data-kalite={kalite} className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-5 gap-3">
      {d.bitti && !d.kimseKalmadi && kazananlar.length > 0 && (
        <>
          <Konfeti />
          <HavaiFisek patlama={5} />
          <BuyukVurgu emoji="🏆" alt="Arenanın kazananı!" konum="ust" />
        </>
      )}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold arena-baslik">
          <OyunKapagi oyun="arena" boyut={40} className="mr-2" />
          {OYUNLAR.arena.ad}
        </h2>
        <span className="text-sm text-slate-300">
          Biten soru {d.oynanan} / {d.toplamSoru}
        </span>
        <span className="text-sm">
          Ayakta <b className="text-emerald-300 tabular-nums">{d.ayakta}</b> / {n}
        </span>
        <span className="sahne-aciklama text-xs text-slate-400">{d.can} can · 3 doğru üst üste = 🛡️ kalkan (1 yanlışı emer) · Canı biten düşer.</span>
        {d.aniOlum && (
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/60 text-orange-200 animate-pulse">
            🔥 SON TURLAR · LAV YÜKSELİYOR!
          </span>
        )}
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>
      <div className={`relative flex-1 min-h-0 rounded-3xl overflow-hidden arena-zemin border flex flex-col ${d.aniOlum ? 'border-orange-500/80 shadow-[inset_0_0_40px_rgba(249,115,22,0.4)]' : 'border-white/10'}`} style={arkaPlan('arka-arena.webp')}>
        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          <ul className={`flex flex-wrap justify-center arena-platform rounded-[2rem] mx-auto max-w-6xl ${n > 40 ? 'gap-x-2 gap-y-3 p-3' : 'gap-x-5 gap-y-4 p-5'}`}>
            {ayaktakiler.map((o, i) => (
              <li
                data-oyuncu
                key={`${o.ad}-${i}`}
                ref={(el) => {
                  const gi = d.oyuncular.indexOf(o)
                  if (el) savasciRef.current.set(gi, el)
                  else savasciRef.current.delete(gi)
                }}
                className="relative text-center leading-none arena-savasci"
              >
                <div className={`relative ${boy} ${o.kalkan ? 'ring-2 ring-sky-400/80 rounded-full shadow-[0_0_14px_rgba(56,189,248,0.5)]' : ''}`}>
                  <KimlikRozeti ad={o.ad} />
                  {o.kalkan && (
                    <span className="absolute -top-2 -right-2 text-sm bg-sky-950/90 border border-sky-400/70 rounded-full px-1 shadow z-10" title="Kalkan aktif: sonraki yanlışı emer">
                      🛡️
                    </span>
                  )}
                  <Gorsel ad={`kahraman-${adIndeksi(o.ad, 8)}.webp`} poz="vur" emoji={karakter(o.ad, ARENA_KARAKTERLERI)} className={n > 60 ? 'w-12 h-12' : n > 40 ? 'w-14 h-14' : n > 20 ? 'w-16 h-16' : 'w-20 h-20'} emojiClass={boy} />
                </div>
                <div data-oyuncu-ad className={`${n <= 40 ? adBoy : 'text-[11px] max-w-16'} font-bold whitespace-nowrap overflow-hidden mx-auto`}>{isimYaz(o.ad, n)}</div>
                <div className={n > 40 ? 'text-[10px] font-bold tabular-nums' : 'text-xs'}>{n > 40 ? `❤️ ${Math.max(0, o.kalan)}` : '❤️'.repeat(Math.max(0, o.kalan)) + '🖤'.repeat(d.can - Math.max(0, o.kalan))}</div>
              </li>
            ))}
          </ul>
        </div>
        <div className="arena-lav px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 min-h-14">
          <span className="text-xs font-bold text-orange-200 mr-1">🌋 Düşenler ({dusenler.length})</span>
          {dusenler.map((o, i) => (
            <span key={`${o.ad}-${i}`} className="text-xs text-orange-100/80">
              💀 {o.ad}
            </span>
          ))}
        </div>
        {d.bitti && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px]">
            <div className="cam-panel rounded-[2rem] p-8 text-center space-y-2 girdi">
              <p className="text-7xl">{d.kimseKalmadi ? '💀' : kazananlar.length > 0 ? '👑' : '🏟️'}</p>
              <p className="text-4xl font-display font-extrabold">{d.kimseKalmadi ? 'Arenada kimse kalamadı' : kazananlar.length > 0 ? 'Arenanın son kalanları' : 'Arena bitti: kazanan yok'}</p>
              {d.kimseKalmadi && d.sonDusen && <p className="text-xl text-slate-200">Son düşen: {d.sonDusen.ad} ({d.sonDusen.dogru} doğru)</p>}
              {!d.kimseKalmadi && kazananlar.length === 0 && <p className="text-slate-300 text-sm">Ayakta kalanlar soruların yarısını bilemedi.</p>}
              {kazananlar.map((o, i) => (
                <p key={`${o.ad}-${i}`} className="text-2xl">
                  {['🥇', '🥈', '🥉'][i]} {o.ad} <span className="text-slate-400 text-base">({o.dogru} doğru)</span>
                </p>
              ))}
              {d.kazananlar.length > 3 && <p className="text-slate-300 text-sm">… ve {d.kazananlar.length - 3} kişi daha ayakta</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------- Hedefi Vur

async function hedefVerisi(oturum: string, anahtar: string | null): Promise<HedefDurumu | null> {
  const { data } = await supabase.rpc('hedef_goster', { p_session: oturum, p_anahtar: anahtar })
  const v = data as (HedefDurumu & { hata?: string }) | null
  return v && !v.hata && v.atislar ? v : null
}

const hedefHesapla = (v: HedefDurumu) => v

/** Okçuluk, dart ve nişancı: oyun puanı atışlardan gelir; takımınki üye atışlarının toplamıdır */
const atisSkoru = (d: { oyuncular: { ad: string; puan: number }[]; takimlar: { takim: number; puan: number }[] }): OyunSkoru => ({
  baslik: 'Atış',
  kisiler: d.oyuncular.map((o) => ({ ad: o.ad, deger: o.puan, yazi: String(o.puan) })),
  takimlar: d.takimlar.map((t) => ({ takim: t.takim, deger: t.puan, yazi: String(t.puan) })),
})

/** Atışlar soru durumu değişmeden geldiği için veri 1,5 saniyede bir çekilir. */
export function HedefPaneli({ bicim, oturum, anahtar, mod }: { bicim: HedefBicimi; oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<HedefDurumu, HedefDurumu>
      oyun={bicim}
      baslik={bicim === 'dart' ? '🎯 Dart' : '🏹 Okçuluk'}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      getir={hedefVerisi}
      skor={atisSkoru}
      hesapla={hedefHesapla}
      konum="bottom-28"
      aralik={1500}
      ozet={(d) => (
        <p className="text-sm">
          Atış {d.oyuncular.reduce((t, o) => t + o.atis, 0)} · önde <b>{d.takimlar[0] ? takimBilgisi(d.takimlar[0].takim).ad : (d.oyuncular[0]?.ad ?? '-')}</b>
          {d.bekleyen > 0 ? ` · ${d.bekleyen} kişi nişanda` : ''}
        </p>
      )}
      sahne={(d, kucult) => <HedefSahnesi d={d} kucult={kucult} />}
    />
  )
}

// ---------------------------------------------------------------------------------------------- Keskin Nişancı

async function nisanVerisi(oturum: string, anahtar: string | null): Promise<NisanDurumu | null> {
  const { data } = await supabase.rpc('nisan_goster', { p_session: oturum, p_anahtar: anahtar })
  const v = data as (NisanDurumu & { hata?: string }) | null
  return v && !v.hata && v.atislar ? v : null
}

const nisanHesapla = (v: NisanDurumu) => v

export function NisanPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<NisanDurumu, NisanDurumu>
      oyun="nisan"
      baslik="🔭 Keskin Nişancı"
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      getir={nisanVerisi}
      skor={atisSkoru}
      hesapla={nisanHesapla}
      liderlik={(d) => d.oyuncular.map((o) => ({ ad: o.ad, deger: o.puan }))}
      konum="bottom-28"
      aralik={1500}
      ozet={(d) => (
        <p className="text-sm">
          Atış {d.oyuncular.reduce((t, o) => t + o.atis, 0)} · önde <b>{d.takimlar[0] ? takimBilgisi(d.takimlar[0].takim).ad : (d.oyuncular[0]?.ad ?? '-')}</b>
          {d.bekleyen > 0 ? ` · ${d.bekleyen} kişi nişanda` : ''}
        </p>
      )}
      sahne={(d, kucult) => <NisanSahnesi d={d} kucult={kucult} />}
    />
  )
}

// ---------------------------------------------------------------------------------------------- Mahalle Kapışması

async function kavgaVerisi(oturum: string): Promise<KavgaOzeti | null> {
  const { data } = await supabase.rpc('kavga_goster', { p_session: oturum })
  const v = data as (KavgaOzeti & { hata?: string }) | null
  return v && !v.hata && v.sorular ? v : null
}

const kavgaDurumu = (v: KavgaOzeti) => ({ ...kavgaHesapla(v), bekleyen: v.bekleyen })

export function KavgaPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<ReturnType<typeof kavgaDurumu>, KavgaOzeti>
      oyun="kavga"
      baslik={`${OYUNLAR.kavga.emoji} ${OYUNLAR.kavga.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      getir={kavgaVerisi}
      skor={(d) => ({ baslik: 'Can', takimlar: d.siralama.map((x, i) => ({ takim: x.takim, deger: -i, yazi: String(x.can) })) })}
      hesapla={kavgaDurumu}
      konum="bottom-28"
      aralik={1500}
      ozet={(d) => (
        <p className="text-sm">
          {d.siralama.map((x) => `${takimBilgisi(x.takim).ad} ${x.can}`).join(' · ')}
          {d.bekleyen > 0 ? ` · ${d.bekleyen} kişi seçiyor` : ''}
        </p>
      )}
      sahne={(d, kucult) => <KavgaSahnesi d={d} bekleyen={d.bekleyen} kucult={kucult} />}
    />
  )
}

// ---------------------------------------------------------------------------------------------- Kule yarışı

async function kuleOzeti(oturum: string, anahtar: string | null): Promise<TakimOzeti | null> {
  const { data } = await supabase.rpc('takim_soru_ozeti', { p_session: oturum, p_anahtar: anahtar })
  const v = data as (TakimOzeti & { hata?: string }) | null
  return v && !v.hata && v.takimlar ? v : null
}

export function KulePaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<KuleDurumu, TakimOzeti>
      oyun="kule"
      baslik={`${OYUNLAR.kule.emoji} ${OYUNLAR.kule.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      getir={kuleOzeti}
      skor={(d) => ({ baslik: 'Blok', takimlar: d.satirlar.map((s) => ({ takim: s.takim, deger: s.blok, yazi: skorYazi(s.blok) })) })}
      hesapla={(v) => kuleTurHesapla(v)}
      konum="bottom-28"
      ozet={(d) => {
        const en = [...d.satirlar].sort((a, b) => a.sira - b.sira)[0]
        return (
          <p className="text-sm">
            Biten soru {d.oynanan} / {d.toplamSoru} · önde {en ? <><TakimAmblemi no={en.takim} /> {takimBilgisi(en.takim).ad}</> : '-'}
          </p>
        )
      }}
      sahne={(d, kucult) => <KuleSahnesiAdli oturum={oturum} anahtar={anahtar} d={d} kucult={kucult} />}
    />
  )
}

/** Kule sahnesi ve takım üyeleri (ad, enerji, son sonuç). */
function KuleSahnesiAdli({ oturum, anahtar, d, kucult }: { oturum: string; anahtar: string | null; d: KuleDurumu; kucult: () => void }) {
  const { takimlar } = useEnerjiler(oturum, anahtar)
  const uyeler = useMemo(() => Object.fromEntries(takimlar.map((t) => [t.takim, t.uyeler])), [takimlar])
  return <KuleSantiyesi d={d} kucult={kucult} uyeler={uyeler} />
}

export function KuleSahnesi({ d, kucult, uyeler }: { d: KuleDurumu; kucult: () => void; uyeler?: Record<number, EnerjiliOyuncu[]> }) {
  return <KuleSantiyesi d={d} kucult={kucult} uyeler={uyeler} />
}

function KaleSahnesiAdli({ oturum, anahtar, d, kucult }: { oturum: string; anahtar: string | null; d: KaleKusatmaDurumu; kucult: () => void }) {
  const { oyuncular } = useEnerjiler(oturum, anahtar)
  return <KaleHaritaSahnesi d={d} takimSayisi={d.kaleler.length} kucult={kucult} askerler={oyuncular} />
}

// -------------------------------------------------------------------------------------------------- Kale kuşatması

function kaleTelefonOzetiUret(d: KaleKusatmaDurumu): KaleTelefonOzeti {
  return {
    oynanan: d.oynanan,
    kaleler: d.kaleler.map((k) => ({
      takim: k.takim,
      sur: k.sur,
      icKale: k.icKale,
      gedikAcildi: k.gedikAcildi,
      dustu: k.dustu,
      fetheden: k.fetheden,
      kampKuruldu: true,
      ilerlemeYuzde: 100,
      sonVurus: k.sonVurus,
      sonHedef: k.sonHedef,
      sonAlinan: k.sonAlinan,
      sonKalkan: k.sonKalkan > 0,
      sonOnarim: k.sonOnarim,
      kurtardi: k.kurtardi,
    })),
  }
}

/** Perdedeki kale durumunu her yeni soruda mevcut `atis:` kanalı üzerinden öğrenci telefonlarına duyurur (0 ek DB yükü). */
function KaleTelefonYayini({ oturum, d }: { oturum: string; d: KaleKusatmaDurumu }) {
  const ozet = useMemo(() => kaleTelefonOzetiUret(d), [d])
  const damga = useMemo(
    () => `${ozet.oynanan}:${ozet.kaleler.map((k) => `${k.takim}-${k.sur}-${k.icKale}-${Number(k.dustu)}`).join(',')}`,
    [ozet],
  )
  useEffect(() => {
    if (ozet.oynanan <= 0) return
    kaleDurumuYayinla(oturum, ozet)
    const yedek = setTimeout(() => kaleDurumuYayinla(oturum, ozet), 1200)
    return () => clearTimeout(yedek)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oturum, damga])
  useEffect(
    () => () => {
      kaleDurumuYayinla(oturum, { oynanan: 0, kaleler: [] })
    },
    [oturum],
  )
  return null
}

export function KalePaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<KaleKusatmaDurumu, KaleKusatmaDurumu>
      oyun="kale"
      baslik={`${OYUNLAR.kale.emoji} ${OYUNLAR.kale.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      getir={kaleKusatmaVerisi}
      skor={(d) => ({ baslik: 'Kale', takimlar: d.siralama.map((k, i) => ({ takim: k.takim, deger: -i, yazi: String(k.kalanCan) })) })}
      hesapla={kaleKusatmaDurumu}
      konum="bottom-28"
      aralik={1500}
      perdeEtkisi={(d) => <KaleTelefonYayini oturum={oturum} d={d} />}
      ozet={(d) => {
        const en = d.siralama[0]
        return (
          <p className="text-sm">
            Biten soru {d.oynanan} / {d.toplamSoru} · önde{' '}
            {en && (en.verilenHasar > 0 || en.sonOnarim > 0) ? (
              <>
                <TakimAmblemi no={en.takim} /> {takimBilgisi(en.takim).ad} (kale {en.kalanCan})
              </>
            ) : (
              '-'
            )}
            {d.bekleyen > 0 ? ` · ${d.bekleyen} kişi hamle seçiyor` : ''}
          </p>
        )
      }}
      sahne={(d, kucult) => <KaleSahnesiAdli oturum={oturum} anahtar={anahtar} d={d} kucult={kucult} />}
    />
  )
}
