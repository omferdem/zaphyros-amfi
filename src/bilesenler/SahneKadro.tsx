// Sahnenin altındaki avatar şeridi: oyundaki her öğrencinin avatarı, üstünde enerji çubuğu, ALTINDA ADI (isimKurali: 40'a kadar
// tam ad, 72'ye kadar ilk ad, üstünde sayfalı şerit). Puan yoktur (canlı sıralama sağdaki kutuda). Sıra sabittir (takım, alfabe).
// Takım rengi avatarın altındaki çizgidir.
import { useContext, useEffect, useMemo, useState } from 'react'
import { kadroGruplari } from '../lib/kadro'
import { seritSirasi, seritYerlesimi } from '../lib/siralama'
import { SAYFA_SURESI_MS, genislikOlcer, isimYaz, sayfadakiler } from '../lib/isimKurali'
import { useKadroPuanlari, type KadroPuani } from '../lib/kadroPuanlari'
import type { EnerjiliOyuncu, TakimEnerjisi } from '../lib/takimEnerjisi'
import { takimBilgisi } from '../lib/takim'
import { KATMAN, SahneIcinde, useUstKatman } from '../lib/katmanlar'
import { useEnerjiler } from './EnerjiPaneli'
import { usePerdeDegiskeni } from './PerdeKabugu'
import AvatarSimgesi from './Avatar'

export type { KadroPuani }

const renk = (e: number) => (e >= 60 ? 'bg-emerald-400' : e >= 30 ? 'bg-amber-400' : 'bg-rose-500')

export default function SahneKadro({ oturum }: { oturum: string }) {
  const veri = useEnerjiler(oturum, null)
  const puanlar = useKadroPuanlari(oturum)
  return <KadroSeridi veri={veri} puanlar={puanlar} />
}

/** Şeridin kendisi; canlı oyunda sunucu verisiyle, oyun önizlemesinde örnek veriyle çizilir. */
export function KadroSeridi({ veri, puanlar }: { veri: { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[] }; puanlar: KadroPuani[] }) {
  // Provada (SahneIcinde) kendi katmanı şeridi örter sayılmaz: şerit prova sahnesinin parçasıdır
  const provada = useContext(SahneIcinde)
  const ust = useUstKatman()
  const ortulu = !provada && ust >= KATMAN.menu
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
  const [sabit, setSabit] = useState(false)
  const gorunur = !ortulu && veri.oyuncular.length > 0
  const tum = seritSirasi(kadroGruplari(veri, puanlar))
  const y = seritYerlesimi(tum.length, Math.max(0, genislik - sagPay - 8))
  const hucreler = sayfadakiler(tum, sayfa)
  const olc = useMemo(() => genislikOlcer(y.isim.punto), [y.isim.punto])
  const siginca = (s: string) => olc(s) <= y.en - 4
  const sayfaAdet = y.sayfali ? y.sayfa : 1
  useEffect(() => {
    if (!y.sayfali || sabit) return
    const t = setInterval(() => setSayfa((s) => (s + 1) % sayfaAdet), SAYFA_SURESI_MS)
    return () => clearInterval(t)
  }, [y.sayfali, sabit, sayfaAdet])
  const boy = y.satir * y.boy + 6 + (y.sayfali ? 16 : 0)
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
      data-kadro-kisi={tum.length}
      data-kadro-gorunen={hucreler.length}
      data-kadro-sayfa={y.sayfali ? `${(sayfa % sayfaAdet) + 1}/${sayfaAdet}` : undefined}
      data-kadro-satir={y.satir}
      aria-label="Kadro"
      className="fixed z-[42] left-0 bg-slate-950 border-t border-white/15 pt-1 px-1 overflow-hidden"
      style={{ right: 'var(--perde-sag, 0px)', bottom: 'var(--perde-alt, 0px)', height: boy }}
    >
      <ol className="flex flex-wrap content-start" style={{ gap: 0 }}>
        {hucreler.map(({ o, anahtar }) => {
          const t = typeof anahtar === 'number' ? takimBilgisi(anahtar) : null
          const dusuk = o.enerji < 30
          return (
            <li
              key={o.k ?? o.ad}
              className="flex flex-col items-center justify-end"
              style={{ width: y.en, height: y.boy }}
              data-kadro-hucre
              data-enerji={o.enerji}
              data-puan={o.puan}
              data-sira={o.sira ?? ''}
              data-takim={typeof anahtar === 'number' ? anahtar : undefined}
              title={`${o.ad}: ${o.puan} puan, enerji ${o.enerji}`}
            >
              <span className="block h-[4px] rounded-full bg-white/10 overflow-hidden" style={{ width: y.en - 4 }} aria-hidden>
                <span className={`block h-full ${renk(o.enerji)} transition-[width] duration-700`} style={{ width: `${o.enerji}%` }} />
              </span>
              <span className={`mt-[2px] block rounded-[3px] ${dusuk ? 'ring-1 ring-rose-400/80' : ''}`} style={{ width: y.avatar, height: y.avatar, borderBottom: `2px solid ${t?.hex ?? 'transparent'}` }}>
                <AvatarSimgesi ad={o.ad} className="w-full h-full text-[8px]" />
              </span>
              <span data-kadro-ad className="block w-full text-center text-slate-100 font-semibold leading-tight whitespace-nowrap overflow-hidden" style={{ fontSize: y.isim.punto, height: y.isim.punto + 3 }}>
                {isimYaz(o.ad, tum.length, siginca)}
              </span>
            </li>
          )
        })}
      </ol>
      {y.sayfali && (
        <div className="flex items-center justify-center gap-1.5 h-4" data-kadro-sayfalar>
          {Array.from({ length: sayfaAdet }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Sayfa ${i + 1}`}
              onClick={() => {
                setSayfa(i)
                setSabit(true)
              }}
              className={`h-2 rounded-full ${i === sayfa % sayfaAdet ? 'w-4 bg-ze-lime' : 'w-2 bg-white/30'}`}
            />
          ))}
          <span className="text-[11px] text-slate-300 ml-1">
            sayfa {(sayfa % sayfaAdet) + 1}/{sayfaAdet}
            {sabit ? ' (sabit)' : ''}
          </span>
        </div>
      )}
    </section>
  )
}
