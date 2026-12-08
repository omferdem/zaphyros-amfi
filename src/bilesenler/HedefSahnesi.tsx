// "Hedefi Vur" perde sahnesi: büyük hedef tahtası, takım renginde saplanan oklar, puan balonu ve canlı skor tablosu.
import { useEffect, useRef, useState } from 'react'
import { halkaAdi, type HedefAtisi, type HedefBicimi, type HedefDurumu } from '../lib/hedef'
import { useOyunSesi, sesCal } from '../lib/ses'
import { takimBilgisi } from '../lib/takim'
import { arkaPlan, adIndeksi, gorselAdresi } from './Gorsel'
import HedefTahtasi from './HedefTahtasi'
import Konfeti from './Konfeti'
import { useSahne } from '../lib/katmanlar'
import { TakimAmblemi } from './UiGorsel'
import { OK_TUTMA_MS, gorunenOklar, ilkAcilisGorulmesi, useOkTutma } from '../lib/okSonmesi'

/** Bireysel oyunda her öğrencinin kendi rengi (takım paletinin ilk sekizi) */
function renk(a: { ad: string; takim: number | null }): string {
  return takimBilgisi(a.takim ?? adIndeksi(a.ad, 8)).hex
}

const anahtari = (a: HedefAtisi) => `${a.adim}|${a.ad}|${a.x}`

/** Ok ve dart görselinin yerel koordinattaki ölçüsü: ucu (0,0), gövde sola uzanır */
const OK_OLCUSU = { okculuk: { dosya: 'ok-ok.webp', en: 44, boy: 10.1 }, dart: { dosya: 'ok-dart.webp', en: 36, boy: 9.4 } } as const

/** Tahtaya saplanmış ok ya da dart: ucu isabet noktasında, gövdesi sağ alta uzanır; beyaz tüyler takım rengine boyanır */
function Ok({ a, bicim, soluk, gorselYok, gorselHatasi }: { a: HedefAtisi; bicim: HedefBicimi; soluk: number; gorselYok: boolean; gorselHatasi: () => void }) {
  const r = renk(a)
  const o = OK_OLCUSU[bicim]
  return (
    <g transform={`translate(${a.x * 100} ${a.y * 100})`} opacity={soluk} data-ok>
      <circle r="2.6" fill={r} stroke="#0f172a" strokeWidth="1" />
      {gorselYok ? (
        <>
          <path d="M0 0L20 20" stroke="#0f172a" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M16 16L27 17L23 21L21 23L17 27Z" fill={r} stroke="#0f172a" strokeWidth="1" />
        </>
      ) : (
        <g transform="rotate(-135)">
          <image href={gorselAdresi(o.dosya)} x={-o.en} y={-o.boy / 2} width={o.en} height={o.boy} onError={gorselHatasi} />
          <rect x={-o.en} y={-o.boy / 2} width={o.en * 0.32} height={o.boy} fill={r} mask={`url(#tuy-${bicim})`} />
        </g>
      )}
    </g>
  )
}

export default function HedefSahnesi({ d, soru, toplam, kucult }: { d: HedefDurumu; /** Oynanan soru sayısı */ soru?: number; toplam?: number; kucult: () => void }) {
  const katman = useSahne('oyun')
  const dart = d.bicim === 'dart'
  useOyunSesi(soru ?? 0, false, true, d.bicim)
  // Yeni gelen atışlar için balon, ses ve tam orta kutlaması
  const gorulen = useRef<Set<string> | null>(null)
  const [balonlar, setBalonlar] = useState<HedefAtisi[]>([])
  const [kutlama, setKutlama] = useState<HedefAtisi | null>(null)
  // Oklar görüldükleri andan itibaren söner (okSonmesi): görülme anları burada tutulur
  const [tutma] = useOkTutma()
  const tutmaMs = OK_TUTMA_MS[tutma]
  const gorulme = useRef<Map<string, number>>(new Map())
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    const an = Date.now()
    if (!gorulen.current) {
      gorulen.current = new Set(d.atislar.map(anahtari))
      // İlk açılışta eski atışlar tahtaya yığılmaz: yalnız son 3 atış 3 sn gösterilir
      gorulme.current = ilkAcilisGorulmesi(d.atislar.map(anahtari), an, tutmaMs)
      setSimdi(an)
      return
    }
    for (const a of d.atislar) if (!gorulme.current.has(anahtari(a))) gorulme.current.set(anahtari(a), an)
    setSimdi(an)
    const yeni = d.atislar.filter((a) => !gorulen.current!.has(anahtari(a)))
    if (yeni.length === 0) return
    yeni.forEach((a) => gorulen.current!.add(anahtari(a)))
    setBalonlar(yeni.slice(-8))
    const tam = [...yeni].reverse().find((a) => a.halka >= 10)
    if (tam) setKutlama(tam)
    sesCal(tam ? 'alkis' : 'vurus')
  }, [d.atislar])
  const oklar = gorunenOklar(d.atislar.map((a) => ({ anahtar: anahtari(a), a })), gorulme.current, simdi, tutmaMs)
  // Sönme akıcı görünsün diye görünür ok varken yarım saniyede bir yenilenir
  useEffect(() => {
    if (oklar.length === 0 || !Number.isFinite(tutmaMs)) return
    const t = setInterval(() => setSimdi(Date.now()), 400)
    return () => clearInterval(t)
  }, [oklar.length, tutmaMs])
  useEffect(() => {
    if (balonlar.length === 0) return
    const t = setTimeout(() => setBalonlar([]), 2600)
    return () => clearTimeout(t)
  }, [balonlar])
  useEffect(() => {
    if (!kutlama) return
    const t = setTimeout(() => setKutlama(null), 3200)
    return () => clearTimeout(t)
  }, [kutlama])

  const n = d.atislar.length
  const [gorselYok, setGorselYok] = useState(false)
  const olcu = OK_OLCUSU[d.bicim]
  const takimli = d.takimlar.length > 0
  const enYuksek = Math.max(1, ...d.takimlar.map((t) => t.puan))
  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-5 gap-3">
      {kutlama && <Konfeti adet={50} />}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold">{dart ? '🎯 Hedefi Vur: Dart' : '🏹 Hedefi Vur: Okçuluk'}</h2>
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
      <div className="relative flex-1 min-h-0 rounded-3xl overflow-hidden border border-white/10 flex flex-col md:flex-row gap-3 p-3" style={arkaPlan('arka-ok-alan.webp', 'linear-gradient(180deg, #0b2a4a, #14532d)')}>
        <div className="relative flex-1 min-h-0 min-w-0">
          <HedefTahtasi bicim={d.bicim} className="absolute inset-0 w-full h-full drop-shadow-2xl" etiket={`Hedef tahtası, ${n} atış`}>
            {/* Parlaklık maskesi: yalnızca görselin açık renkli (tüy) yerleri boyanır */}
            <mask id={`tuy-${d.bicim}`} maskUnits="userSpaceOnUse" x={-olcu.en} y={-olcu.boy} width={olcu.en} height={olcu.boy * 2}>
              <image href={gorselAdresi(olcu.dosya)} x={-olcu.en} y={-olcu.boy / 2} width={olcu.en} height={olcu.boy} style={{ filter: 'brightness(1.5) contrast(4)' }} />
            </mask>
            {kutlama && <image key={anahtari(kutlama)} href={gorselAdresi('ok-isabet.webp')} x={kutlama.x * 100 - 38} y={kutlama.y * 100 - 38} width="76" height="76" opacity="0.9" className="hedef-patlama" />}
            {oklar.map((o) => (
              <Ok key={o.anahtar} a={o.a} bicim={d.bicim} soluk={o.soluk} gorselYok={gorselYok} gorselHatasi={() => setGorselYok(true)} />
            ))}
            {balonlar.map((a, i) => (
              <g key={`balon-${anahtari(a)}`} transform={`translate(${Math.max(-95, Math.min(95, a.x * 100))} ${Math.max(-105, a.y * 100 - 12 - (i % 4) * 15)})`} className="animate-pop">
                <rect x="-30" y="-9" width="60" height="13" rx="6.5" fill="#0f172ae6" stroke={renk(a)} strokeWidth="1.2" />
                <text textAnchor="middle" y="0.5" fontSize="7.5" fontWeight="800" fill="#fff">
                  {a.ad.slice(0, 10)} +{a.puan}
                </text>
              </g>
            ))}
          </HedefTahtasi>
          {kutlama && (
            <p className="absolute left-1/2 -translate-x-1/2 top-2 whitespace-nowrap rounded-full bg-amber-300 text-slate-950 font-display font-extrabold text-xl sm:text-3xl px-5 py-1.5 animate-pop" data-denetim="etiket">
              ⭐ {kutlama.ad}: {halkaAdi(kutlama.halka)}
            </p>
          )}
          {n === 0 && <p className="absolute left-1/2 -translate-x-1/2 bottom-2 w-max max-w-[94%] text-center rounded-full bg-slate-950/85 px-4 py-1.5 text-sm sm:text-lg font-bold">Doğru bilen telefonundan nişan alır</p>}
        </div>
        <aside className={`${takimli ? '' : 'sahne-liderleri '}md:w-[min(24rem,32%)] max-h-[38%] md:max-h-none shrink-0 overflow-y-auto cam-panel rounded-2xl p-3 space-y-3`} aria-label="Skor tablosu">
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
            {d.oyuncular.slice(0, takimli ? 6 : 12).map((o, i) => (
              <li key={`${o.ad}-${i}`} className="flex items-center gap-2 rounded-xl bg-slate-950/60 px-2.5 py-1">
                <span className="w-6 font-mono text-slate-400">{i + 1}.</span>
                <span className="w-3 h-3 rounded-full shrink-0" style={{ background: renk(o) }} aria-hidden />
                <span className="flex-1 truncate font-bold">{o.ad}</span>
                <span className="font-mono tabular-nums text-ze-cyan">{o.puan}</span>
              </li>
            ))}
          </ol>
          {d.oyuncular.length > (takimli ? 6 : 12) && <p className="text-xs text-slate-400">+{d.oyuncular.length - (takimli ? 6 : 12)} nişancı daha</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}
