// "Keskin Nişancı" perde sahnesi: geniş manzarada yürüyen hedefler, takım renginde patlamalar, "kim vurdu" ve skor.
import { useEffect, useMemo, useRef, useState } from 'react'
import { NISAN_BOY, NISAN_EN, etiketYerleri, nisanHedefleri, nisanSuresi, nisanZorlugu, type NisanAtisi, type NisanDurumu } from '../lib/nisan'
import { useOyunSesi, sesCal } from '../lib/ses'
import { takimBilgisi } from '../lib/takim'
import { useSahne } from '../lib/katmanlar'
import { adIndeksi, arkaPlan, gorselAdresi } from './Gorsel'
import Konfeti from './Konfeti'
import NisanHedefiCizimi from './NisanHedefiCizimi'
import { OyunKapagi, TakimAmblemi } from './UiGorsel'
import { OYUNLAR } from '../lib/oyun'

const renk = (a: { ad: string; takim: number | null }) => takimBilgisi(a.takim ?? adIndeksi(a.ad, 8)).hex
const anahtari = (a: NisanAtisi) => `${a.adim}|${a.ad}|${a.x}|${a.y}`

export default function NisanSahnesi({ d, soru, toplam, kucult }: { d: NisanDurumu; soru?: number; toplam?: number; kucult: () => void }) {
  const katman = useSahne('oyun')
  useOyunSesi(soru ?? 0, false, true, 'okculuk')
  const zorluk = nisanZorlugu(d.zorluk)
  const sureMs = nisanSuresi(zorluk)
  const hedefRef = useRef<Map<number, SVGGElement>>(new Map())

  // Hedefler perdede de aynı yolda yürür; konumlar React yeniden çizimi olmadan doğrudan SVG transform ile 60 FPS güncellenir
  useEffect(() => {
    if (d.tohum === null) return
    const tohum = d.tohum
    const basla = performance.now()
    let kare = 0
    const don = () => {
      const ms = (performance.now() - basla) % sureMs
      for (const h of nisanHedefleri(tohum, ms, zorluk)) {
        hedefRef.current.get(h.no)?.setAttribute('transform', `translate(${h.x} ${h.y})`)
      }
      kare = requestAnimationFrame(don)
    }
    kare = requestAnimationFrame(don)
    return () => cancelAnimationFrame(kare)
  }, [d.tohum, zorluk, sureMs])

  const gorulen = useRef<Set<string> | null>(null)
  const [patlama, setPatlama] = useState<NisanAtisi[]>([])
  const [altin, setAltin] = useState<NisanAtisi | null>(null)
  useEffect(() => {
    if (!gorulen.current) {
      gorulen.current = new Set(d.atislar.map(anahtari))
      return
    }
    const yeni = d.atislar.filter((a) => !gorulen.current!.has(anahtari(a)))
    if (yeni.length === 0) return
    yeni.forEach((a) => gorulen.current!.add(anahtari(a)))
    setPatlama(yeni.slice(-8))
    const g = yeni.find((a) => a.hedef === 6)
    if (g) setAltin(g)
    sesCal(g ? 'alkis' : 'vurus')
  }, [d.atislar])
  useEffect(() => {
    if (patlama.length === 0) return
    const t = setTimeout(() => setPatlama([]), 2600)
    return () => clearTimeout(t)
  }, [patlama])
  useEffect(() => {
    if (!altin) return
    const t = setTimeout(() => setAltin(null), 3200)
    return () => clearTimeout(t)
  }, [altin])

  const vurulan = new Set(patlama.map((a) => a.hedef))
  // Ad yalnız isabette yazılır; ıskalar küçük bir iz bırakır
  const isabetler = patlama.filter((a) => a.hedef !== null)
  const yerler = etiketYerleri(isabetler)
  const temelHedefler = useMemo(() => (d.tohum === null ? [] : nisanHedefleri(d.tohum, 0, zorluk)), [d.tohum, zorluk])
  const hedefler = temelHedefler.filter((h) => !vurulan.has(h.no))
  const takimli = d.takimlar.length > 0
  const enYuksek = Math.max(1, ...d.takimlar.map((t) => t.puan))
  const kac = takimli ? 6 : 12
  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-5 gap-3">
      {altin && <Konfeti adet={50} />}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold">
          <OyunKapagi oyun="nisan" boyut={40} className="mr-2" />
          {OYUNLAR.nisan.ad}
        </h2>
        {toplam !== undefined && (
          <span className="text-sm text-slate-300">
            Biten soru {soru} / {toplam}
          </span>
        )}
        {d.bekleyen > 0 && <span className="text-sm font-bold text-ze-yellow">{d.bekleyen} kişi nişan alıyor…</span>}
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1 min-h-0 min-w-0 rounded-3xl overflow-hidden border border-white/10" style={arkaPlan('arka-nisan-manzara.webp', 'linear-gradient(180deg, #0c4a6e, #14532d)')}>
          <svg viewBox={`0 0 ${NISAN_EN} ${NISAN_BOY}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 w-full h-full" role="img" aria-label={`Nişan alanı, ${d.atislar.length} atış`}>
            {hedefler.map((h) => (
              <g
                key={h.no}
                ref={(el) => {
                  if (el) hedefRef.current.set(h.no, el)
                  else hedefRef.current.delete(h.no)
                }}
                transform={`translate(${h.x} ${h.y})`}
              >
                <NisanHedefiCizimi h={{ ...h, x: 0, y: 0 }} />
              </g>
            ))}
            {patlama.map((a) => (
              <g key={anahtari(a)} transform={`translate(${a.x} ${a.y})`}>
                {a.hedef === null ? (
                  <circle r="1.6" fill={renk(a)} stroke="#0f172a" strokeWidth="0.5" />
                ) : (
                  <>
                    <image href={gorselAdresi('nisan-patlama.webp')} x="-11" y="-10.7" width="22" height="21.4" className="nisan-patlama" />
                    <circle r="2" fill="none" stroke={renk(a)} strokeWidth="0.9" />
                  </>
                )}
              </g>
            ))}
            {isabetler.map((a, i) => (
              <g key={`ad-${anahtari(a)}`} transform={`translate(${yerler[i].x} ${yerler[i].y})`}>
                <rect x="-14" y="-2.5" width="28" height="5" rx="2.5" fill="#0f172ae6" stroke={renk(a)} strokeWidth="0.5" />
                <text textAnchor="middle" y="1.1" fontSize="3" fontWeight="800" fill="#fff">
                  {a.ad.slice(0, 10)} +{a.puan}
                </text>
              </g>
            ))}
          </svg>
          <img src={gorselAdresi('nisan-tufek.webp')} alt="" className="absolute bottom-0 right-3 h-[18%] object-contain pointer-events-none opacity-90" onError={(e) => (e.currentTarget.hidden = true)} />
          {altin && (
            <p className="absolute left-1/2 -translate-x-1/2 top-2 whitespace-nowrap rounded-full bg-amber-300 text-slate-950 font-display font-extrabold text-xl sm:text-3xl px-5 py-1.5 animate-pop" data-denetim="etiket">
              ⭐ {altin.ad}: altın hedef!
            </p>
          )}
          {d.atislar.length === 0 && <p className="absolute left-1/2 -translate-x-1/2 bottom-2 w-max max-w-[94%] text-center rounded-full bg-slate-950/85 px-4 py-1.5 text-sm sm:text-lg font-bold">Doğru bilen mermi kazanır, telefonundan nişan alır</p>}
        </div>
        <aside className={`${takimli ? '' : 'sahne-liderleri '}md:w-[min(22rem,28%)] max-h-[38%] md:max-h-none shrink-0 overflow-y-auto cam-panel rounded-2xl p-3 space-y-3`} aria-label="Skor tablosu">
          {takimli && <p className="text-xs font-bold text-slate-300">Takım puanı: üye başı yetenek + soru</p>}
          {takimli && (
            <ul className="space-y-2">
              {d.takimlar.map((t) => {
                const b = takimBilgisi(t.takim)
                return (
                  <li key={t.takim}>
                    <p className="flex justify-between gap-2 font-display font-extrabold text-lg">
                      <span className={b.yazi}>
                        <TakimAmblemi no={t.takim} boyut={26} /> {b.ad}
                      </span>
                      <span className="font-mono tabular-nums">{t.puan}</span>
                    </p>
                    <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full transition-[width] duration-700" style={{ width: `${(t.puan / enYuksek) * 100}%`, background: b.hex }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="sahne-liderleri space-y-3">
          <p className="text-xs font-bold text-slate-300">{takimli ? 'En iyi nişancılar' : 'Nişancılar'}</p>
          {d.oyuncular.length === 0 && <p className="text-sm text-slate-400">Henüz atış yok.</p>}
          <ol className="space-y-1">
            {d.oyuncular.slice(0, kac).map((o, i) => (
              <li key={`${o.ad}-${i}`} className="flex items-center gap-2 rounded-xl bg-slate-950/60 px-2.5 py-1">
                <span className="w-6 font-mono text-slate-400">{i + 1}.</span>
                <span className="w-3 h-3 rounded-full shrink-0" style={{ background: renk(o) }} aria-hidden />
                <span className="flex-1 truncate font-bold">{o.ad}</span>
                <span className="font-mono tabular-nums text-ze-cyan">{o.puan}</span>
              </li>
            ))}
          </ol>
          {d.oyuncular.length > kac && <p className="text-xs text-slate-400">+{d.oyuncular.length - kac} nişancı daha</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}
