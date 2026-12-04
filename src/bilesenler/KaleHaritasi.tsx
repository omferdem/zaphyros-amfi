import { useEffect, useRef } from 'react'
import { arkaPlan, gorselAdresi } from './Gorsel'
import { TAKIMLAR, takimBilgisi } from '../lib/takim'
import { supabase } from '../lib/supabase'
import { sesCal, useOyunSesi } from '../lib/ses'
import {
  KALE_TAM,
  SUR_TAM,
  kaleHaritasiHesapla,
  type KaleDurumKarti,
  type KaleHaritasi,
  type KaleOyuncusu,
} from '../lib/kaleHarita'
import Konfeti from './Konfeti'
import { BuyukVurgu, HavaiFisek } from './FinalEfekti'
import { useSahne } from '../lib/katmanlar'
import SahneKisisi from './SahneKisisi'
import type { EnerjiliOyuncu } from '../lib/takimEnerjisi'
import { OyunKapagi, TakimAmblemi } from './UiGorsel'
import { OYUNLAR } from '../lib/oyun'

export interface KaleHaritaGirdisi {
  takimSayisi: number
  toplamSoru: number
  oyuncular: KaleOyuncusu[]
}

/** takim_oyuncu_sonuclari (0041) çıktısını çeker. */
export async function kaleHaritaVerisi(oturum: string, anahtar: string | null): Promise<KaleHaritaGirdisi | null> {
  const { data } = await supabase.rpc('takim_oyuncu_sonuclari', { p_session: oturum, p_anahtar: anahtar })
  const v = data as { sayi?: number; sorular?: unknown[]; oyuncular?: KaleOyuncusu[]; hata?: string } | null
  if (!v || v.hata || !v.sorular || !v.oyuncular) return null
  return { takimSayisi: v.sayi ?? 0, toplamSoru: v.sorular.length, oyuncular: v.oyuncular }
}

export const kaleHaritaHesapla = (g: KaleHaritaGirdisi): KaleHaritasi | null =>
  kaleHaritasiHesapla(g.oyuncular, g.takimSayisi, g.toplamSoru)

const RENKLER = TAKIMLAR.map((t) => t.hex)

const KALE_STIL = `
@keyframes kale-bayrak { 0%,100% { transform: skewY(0deg) scaleX(1) } 50% { transform: skewY(-9deg) scaleX(.88) } }
@keyframes kale-sarsil { 0%,100% { transform: translate(0,0) } 20% { transform: translate(-1.2px, 0.6px) } 40% { transform: translate(1.2px, -0.6px) } 60% { transform: translate(-0.9px, -0.4px) } 80% { transform: translate(0.9px, 0.4px) } }
`

function takimRengi(takim: number): string {
  return RENKLER[(takim - 1) % RENKLER.length]
}

/** Takım sayısına göre kalelerin harita üzerindeki (160x84 viewBox) merkez koordinatları. */
function kaleMerkezi(sira: number, toplam: number): { x: number; y: number } {
  if (toplam === 2) {
    return sira === 0 ? { x: 25, y: 43 } : { x: 135, y: 43 }
  }
  if (toplam === 3) {
    return [
      { x: 30, y: 27 },
      { x: 130, y: 27 },
      { x: 80, y: 64 },
    ][sira]
  }
  const aci = -Math.PI / 2 + (sira * 2 * Math.PI) / toplam
  return { x: 80 + 56 * Math.cos(aci), y: 43 + 27 * Math.sin(aci) }
}

/** Saldıran takımın ordusunun / mancınık kampının harita üzerindeki yeri. */
function orduNoktasi(
  saldiran: number,
  hedef: number,
  ilerlemeOrani: number,
  toplam: number,
): { x: number; y: number; solaBakar: boolean } {
  const a = kaleMerkezi(saldiran - 1, toplam)
  const b = kaleMerkezi(hedef - 1, toplam)
  if (toplam === 2) {
    // 2 takımda üst şerit 1 -> 2, alt şerit 2 -> 1 (ordular birbirinin üstüne binmez)
    const y = saldiran === 1 ? 29 : 57
    const bas = saldiran === 1 ? a.x + 15 : a.x - 15
    const bit = saldiran === 1 ? b.x - 22 : b.x + 22
    const x = bas + (bit - bas) * Math.max(0.08, ilerlemeOrani)
    return { x, y, solaBakar: bit < bas }
  }
  const dx = b.x - a.x
  const dy = b.y - a.y
  // Çoklu takımda kamp kendi kalesinden hedef kaleye giden hattın %28..%62'sine yerleşir; yan kaymayla çakışma önlenir
  const boy = Math.hypot(dx, dy) || 1
  const nx = -dy / boy
  const ny = dx / boy
  const oran = 0.24 + 0.38 * Math.max(0.08, ilerlemeOrani)
  const yanKayma = 4.2
  return {
    x: a.x + dx * oran + nx * yanKayma,
    y: a.y + dy * oran + ny * yanKayma,
    solaBakar: dx < 0,
  }
}

function KaleCizimi({
  k,
  x,
  y,
  olcek,
  raundAnahtari,
}: {
  k: KaleDurumKarti
  x: number
  y: number
  olcek: number
  raundAnahtari: number
}) {
  const renk = takimRengi(k.takim)
  const bayrakRengi = k.dustu && k.fetheden ? takimRengi(k.fetheden) : renk
  const surCevresi = 2 * Math.PI * 13.5
  const surDolu = (k.sur / SUR_TAM) * surCevresi
  const sarsiliyor = k.sonAlinan > 0 && raundAnahtari > 0

  return (
    <g transform={`translate(${x} ${y}) scale(${olcek})`}>
      <g
        key={`sars-${raundAnahtari}-${k.sonAlinan}`}
        style={sarsiliyor ? { animation: 'kale-sarsil 0.36s ease-in-out 1.05s 3' } : undefined}
      >
        {/* Hendek ve zemin gölgesi */}
        <ellipse cx="0" cy="3.5" rx="14.5" ry="9.5" fill="rgba(2,6,23,0.55)" />

        {/* Dış sur halkası: sur sağlamken mavi/taş zırh, gedik açıldığında kırık kırmızı halka */}
        <circle r="13.5" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.3" />
        {k.sur > 0 ? (
          <circle
            r="13.5"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeDasharray={`${surDolu} ${surCevresi}`}
            strokeLinecap="round"
            transform="rotate(-90)"
          />
        ) : !k.dustu ? (
          <circle r="13.5" fill="none" stroke="#fb7185" strokeWidth="1.2" strokeDasharray="2.2 1.8" />
        ) : null}

        {/* Savunma kalkanı kubbesi */}
        {k.sonKalkan > 0 && !k.dustu && (
          <circle r="15" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="0.7" />
        )}

        {/* Kale gövdesi */}
        <g opacity={k.dustu ? 0.52 : 1}>
          <image
            href={gorselAdresi('kale-merkez.webp')}
            x="-12.5"
            y="-11.5"
            width="25"
            height="22"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>

        {/* Gedik ateşi veya fetih dumanı */}
        {(k.gedikAcildi || k.dustu) && (
          <image href={gorselAdresi('efekt-ates.webp')} x="-5" y="1" width="10" height="10" opacity={k.dustu ? 0.85 : 0.7} />
        )}

        {/* Kale burcundaki bayrak (kale düştüyse fetheden takımın bayrağı çekilir) */}
        <line x1="0" y1="-5.5" x2="0" y2="-13.2" stroke="#e2e8f0" strokeWidth="0.45" />
        <polygon
          points="0,-13.2 6.4,-11.2 0,-9.2"
          fill={bayrakRengi}
          stroke="#ffffff"
          strokeWidth="0.3"
          style={{ transformOrigin: '0px -11.2px', animation: 'kale-bayrak 1.6s ease-in-out infinite' }}
        />

        {/* Kale altı takım etiketi */}
        <rect x="-13" y="10.2" width="26" height="4.8" rx="2.4" fill="#090d24" stroke={renk} strokeWidth="0.45" />
        <text x="0" y="13.5" fontSize="2.7" fontWeight="800" textAnchor="middle" fill="#f8fafc">
          {takimBilgisi(k.takim).ad} · {k.kalanCan}
        </text>
      </g>
    </g>
  )
}

function KusatmaBirligi({
  k,
  toplam,
}: {
  k: KaleDurumKarti
  toplam: number
}) {
  if (k.dustu || (k.hazirlik <= 0 && !k.kampKuruldu)) return null
  const p = orduNoktasi(k.takim, k.hedefTakim, k.ilerlemeOrani, toplam)
  const renk = takimRengi(k.takim)
  const filtre = `url(#kale-boya-${(k.takim - 1) % RENKLER.length})`
  const olcek = toplam <= 3 ? 1 : toplam <= 5 ? 0.82 : 0.68
  const yon = p.solaBakar ? -1 : 1

  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${olcek})`}>
      <ellipse cx="0" cy="3.2" rx="6.8" ry="2" fill="rgba(2,6,23,0.48)" />
      {k.kampKuruldu ? (
        <>
          <image href={gorselAdresi('kale-cadir.webp')} x="-6.8" y="-4.4" width="7.2" height="6.4" filter={filtre} />
          <g transform={`scale(${yon} 1)`}>
            <image href={gorselAdresi('kale-mancinik.webp')} x="-0.5" y="-4.8" width="7.8" height="7.4" />
          </g>
          <image href={gorselAdresi('kale-asker.webp')} x="-8.6" y="-2.8" width="4.2" height="6.2" filter={filtre} />
        </>
      ) : (
        <g transform={`scale(${yon} 1)`}>
          <image href={gorselAdresi('kale-asker.webp')} x="-4.4" y="-4.6" width="4.8" height="7" filter={filtre} />
          <image href={gorselAdresi('kale-asker.webp')} x="0.2" y="-3.8" width="4.4" height="6.4" filter={filtre} />
        </g>
      )}
      <line x1="0" y1="-4" x2="0" y2="-8.6" stroke="#f8fafc" strokeWidth="0.35" />
      <polygon points="0,-8.6 4,-7.4 0,-6.2" fill={renk} stroke="#fff" strokeWidth="0.2" />
    </g>
  )
}

function durumSatiri(k: KaleDurumKarti): string {
  if (k.dustu) return k.fetheden ? `🚩 ${takimBilgisi(k.fetheden).ad} fethetti` : '🚩 Kale düştü'
  if (k.kurtardi) return '⚔️ Direnişle kaleyi kurtardı!'
  const parcalar: string[] = []
  if (!k.kampKuruldu) {
    parcalar.push(`🏕️ Yürüyüş %${Math.round(k.ilerlemeOrani * 100)}`)
  } else if (k.sonVurus > 0 && k.sonHedef) {
    parcalar.push(`🪨 ${takimBilgisi(k.sonHedef).ad} −${k.sonVurus}`)
  } else {
    parcalar.push(`🪨 Hedef: ${takimBilgisi(k.hedefTakim).ad}`)
  }
  if (k.sonKalkan > 0) parcalar.push(`🛡️ Kalkan`)
  if (k.sonOnarim > 0) parcalar.push(`+${k.sonOnarim} sur`)
  if (k.gedikAcildi) parcalar.push('💥 Gedik!')
  return parcalar.join(' · ')
}

/** Karşılıklı kale kuşatması sahnesi: her takım kendi kalesini savunur, doğru cevaplarla mancınık kurup rakip kaleyi kuşatır. */
export function KaleHaritaSahnesi({
  h,
  takimSayisi,
  kucult,
  askerler = [],
}: {
  h: KaleHaritasi
  takimSayisi: number
  kucult: () => void
  askerler?: EnerjiliOyuncu[]
}) {
  const katman = useSahne('oyun')
  useOyunSesi(h.oynanan, h.bitti, true, 'kale')
  const sonSesOynanan = useRef(h.oynanan)
  const bilinenGedikler = useRef<Set<number>>(new Set(h.kaleler.filter((k) => k.gedikAcildi || k.dustu).map((k) => k.takim)))
  const bilinenDusenler = useRef<Set<number>>(new Set(h.kaleler.filter((k) => k.dustu).map((k) => k.takim)))

  useEffect(() => {
    const guncelGedikler = new Set(h.kaleler.filter((k) => k.gedikAcildi || k.dustu).map((k) => k.takim))
    const guncelDusenler = new Set(h.kaleler.filter((k) => k.dustu).map((k) => k.takim))
    const yeniFetih = [...guncelDusenler].some((t) => !bilinenDusenler.current.has(t))
    const yeniGedik = [...guncelGedikler].some((t) => !bilinenGedikler.current.has(t))
    bilinenGedikler.current = guncelGedikler
    bilinenDusenler.current = guncelDusenler

    if (h.oynanan > sonSesOynanan.current && (yeniFetih || yeniGedik || h.sonAtislar.length > 0)) {
      const efekt = yeniFetih ? 'fetih' : yeniGedik ? 'gedik' : 'vurus'
      const t = setTimeout(() => sesCal(efekt), 1050)
      sonSesOynanan.current = h.oynanan
      return () => clearTimeout(t)
    }
    sonSesOynanan.current = h.oynanan
  }, [h.oynanan, h.kaleler, h.sonAtislar.length])

  const n = Math.max(2, takimSayisi || h.kaleler.length)
  const kaleOlcegi = n === 2 ? 1.15 : n === 3 ? 0.96 : n <= 5 ? 0.8 : 0.64
  const askerLimiti = n > 4 ? 4 : 6

  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-4 gap-2">
      <style>{KALE_STIL}</style>
      {h.bitti && h.kazanan !== null && (
        <>
          <Konfeti />
          <HavaiFisek />
          <BuyukVurgu emoji="🏰" alt="Kale kuşatması tamamlandı!" konum="ust" />
        </>
      )}

      {/* Üst başlık */}
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-xl sm:text-2xl font-display font-extrabold">
          <OyunKapagi oyun="kale" boyut={38} className="mr-2" />
          {OYUNLAR.kale.ad}
        </h2>
        <span className="text-xs sm:text-sm text-slate-300 tabular-nums">
          Biten soru {h.oynanan} / {h.toplamSoru}
        </span>
        <span className="sahne-aciklama text-xs text-slate-400 hidden xl:inline">
          Doğru cevaplar ordunu sur önüne taşır, mancınıklarla dış suru yıkıp iç kaleyi düşürür; doğru bilen savunmacı kalkan açar.
        </span>
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>

      {/* Takım kale dayanıklılık kartları (Sur + İç Kale) */}
      <ul
        className="grid gap-1.5 sm:gap-2.5"
        style={{ gridTemplateColumns: `repeat(${Math.min(n, n <= 4 ? n : 5)}, minmax(0, 1fr))` }}
        aria-label="Kale durumları"
      >
        {h.kaleler.map((k) => {
          const b = takimBilgisi(k.takim)
          const renk = takimRengi(k.takim)
          return (
            <li
              key={k.takim}
              className={`cam-panel rounded-2xl px-2.5 py-1.5 sm:px-3 sm:py-2 space-y-1 ${k.dustu ? 'opacity-65' : ''}`}
              data-kale={k.takim}
            >
              <div className="flex items-center justify-between gap-1 text-xs sm:text-base font-display font-extrabold">
                <span className={`truncate ${b.yazi}`}>
                  <TakimAmblemi no={k.takim} boyut="1.15em" /> {b.ad}
                </span>
                <span className="font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap text-slate-100">
                  🛡️{k.sur} · 🏰{k.icKale}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 h-2">
                <div className="rounded-full bg-white/10 overflow-hidden" title={`Dış sur: ${k.sur}/${SUR_TAM}`}>
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-700"
                    style={{ width: `${(k.sur / SUR_TAM) * 100}%` }}
                  />
                </div>
                <div className="rounded-full bg-white/10 overflow-hidden" title={`İç kale: ${k.icKale}/${KALE_TAM}`}>
                  <div
                    className="h-full transition-[width] duration-700"
                    style={{ width: `${(k.icKale / KALE_TAM) * 100}%`, background: renk }}
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-300 truncate leading-tight">{durumSatiri(k)}</p>
            </li>
          )
        })}
      </ul>

      {/* Kuşatma meydanı */}
      <div
        className="relative flex-1 min-h-0 rounded-3xl overflow-hidden border border-white/10 flex flex-col justify-between"
        style={{
          containerType: 'size',
          ...arkaPlan('arka-kale-harita.webp', 'radial-gradient(circle at 50% 45%, #1e293b 0%, #090d24 88%)'),
        }}
      >
        <svg
          viewBox="0 0 160 84"
          className="flex-1 min-h-0 w-full h-full"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Karşılıklı kale kuşatması haritası"
        >
          <defs>
            {RENKLER.map((hex, i) => {
              const [r, g, b] = [1, 3, 5].map(( c ) =>
                (0.25 + 0.75 * (parseInt(hex.slice(c, c + 2), 16) / 255)).toFixed(3),
              )
              return (
                <filter key={hex} id={`kale-boya-${i}`} colorInterpolationFilters="sRGB">
                  <feColorMatrix type="matrix" values={`${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`} />
                </filter>
              )
            })}
          </defs>

          {/* Kuşatma yolları */}
          {h.kaleler.map((k) => {
            const a = kaleMerkezi(k.takim - 1, n)
            const b = kaleMerkezi(k.hedefTakim - 1, n)
            const kamp = orduNoktasi(k.takim, k.hedefTakim, 1, n)
            const renk = takimRengi(k.takim)
            const yol =
              n === 2
                ? `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${k.takim === 1 ? 21 : 65} ${b.x} ${b.y}`
                : `M ${a.x} ${a.y} Q ${kamp.x} ${kamp.y} ${b.x} ${b.y}`
            return (
              <path
                key={`yol-${k.takim}`}
                d={yol}
                fill="none"
                stroke={k.kampKuruldu && !k.dustu ? renk : 'rgba(226,232,240,0.28)'}
                strokeWidth={k.kampKuruldu && !k.dustu ? 0.9 : 0.55}
                strokeDasharray={k.kampKuruldu ? '2.2 1.4' : '1.2 1.6'}
                opacity={k.dustu ? 0.2 : 0.8}
              />
            )
          })}

          {/* Kaleler */}
          {h.kaleler.map((k, i) => {
            const p = kaleMerkezi(i, n)
            return <KaleCizimi key={`kale-${k.takim}`} k={k} x={p.x} y={p.y} olcek={kaleOlcegi} raundAnahtari={h.oynanan} />
          })}

          {/* Kuşatma kampları ve yürüyen birlikler */}
          {h.kaleler.map((k) => (
            <KusatmaBirligi key={`birlik-${k.takim}`} k={k} toplam={n} />
          ))}

          {/* Son sorudaki mancınık atışları ve darbe patlamaları */}
          {h.oynanan > 0 &&
            h.sonAtislar.map((atis, idx) => {
              const kaynak = orduNoktasi(atis.saldiran, atis.hedef, 1, n)
              const hedef = kaleMerkezi(atis.hedef - 1, n)
              const mx = (kaynak.x + hedef.x) / 2
              const my = Math.min(kaynak.y, hedef.y) - 18
              return (
                <g key={`atis-${h.oynanan}-${atis.saldiran}-${atis.hedef}-${idx}`}>
                  {Array.from({ length: atis.tasSayisi }, (_, ti) => {
                    const basla = `${(idx * 0.18 + ti * 0.22).toFixed(2)}s`
                    return (
                      <g key={ti}>
                        <circle r="1.7" fill="#f97316" stroke="#fde047" strokeWidth="0.45" opacity="0">
                          <animateMotion
                            path={`M ${kaynak.x} ${kaynak.y - 2} Q ${mx} ${my} ${hedef.x} ${hedef.y - 2}`}
                            dur="0.95s"
                            begin={basla}
                            fill="freeze"
                          />
                          <animate
                            attributeName="opacity"
                            values="0;1;1;0"
                            keyTimes="0;0.1;0.88;1"
                            dur="0.95s"
                            begin={basla}
                            fill="freeze"
                          />
                        </circle>
                      </g>
                    )
                  })}
                  <g transform={`translate(${hedef.x} ${hedef.y - 2})`} opacity="0">
                    <image href={gorselAdresi('efekt-darbe.webp')} x="-6" y="-6" width="12" height="12" />
                    <animate
                      attributeName="opacity"
                      values="0;1;0"
                      keyTimes="0;0.25;1"
                      dur="0.65s"
                      begin={`${(0.9 + idx * 0.18).toFixed(2)}s`}
                      fill="freeze"
                    />
                  </g>
                </g>
              )
            })}

          {/* Son soruda hasar alan kalelerin üstünde uçan hasar etiketi */}
          {h.oynanan > 0 &&
            h.kaleler
              .filter((k) => k.sonAlinan > 0)
              .map((k) => {
                const p = kaleMerkezi(k.takim - 1, n)
                return (
                  <g key={`hasar-${h.oynanan}-${k.takim}`} opacity="0">
                    <text
                      x={p.x}
                      y={p.y - 14 * kaleOlcegi}
                      fontSize="4.6"
                      fontWeight="900"
                      textAnchor="middle"
                      fill="#fda4af"
                      stroke="#090d24"
                      strokeWidth="0.8"
                      paintOrder="stroke"
                    >
                      −{k.sonAlinan}
                    </text>
                    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.75;1" dur="1.8s" begin="0.95s" fill="freeze" />
                  </g>
                )
              })}
        </svg>

        {/* Alt asker dizilimi (öğrenci karakterleri ve isimleri) */}
        {askerler.length > 0 && (
          <div
            className="shrink-0 w-full flex justify-around items-end gap-2 px-2 pt-[0.6cqh] pb-1 bg-slate-950/60 border-t border-white/5"
            data-denetim="askerler"
          >
            {Array.from({ length: n }, (_, t) => {
              const ordu = askerler.filter((o) => o.takim === t + 1).sort((a, b) => b.enerji - a.enerji)
              const gorunen = ordu.slice(0, askerLimiti)
              return (
                <div key={t} className="flex flex-col items-center min-w-0 flex-1">
                  <ul className="flex flex-wrap items-end justify-center gap-x-1 w-full" aria-label={`${takimBilgisi(t + 1).ad} ordusu`}>
                    {gorunen.map((o, i) => (
                      <SahneKisisi
                        key={`${o.ad}-${i}`}
                        o={o}
                        raund={h.oynanan}
                        genislik="clamp(50px, 7.4cqh, 68px)"
                        dogruSinifi="kisi-ilerle"
                        yanlisSinifi="kisi-dur"
                        gorsel={
                          <svg viewBox="0 0 36 54" className="h-[5.6cqh] min-h-[24px] w-auto" aria-hidden>
                            <image
                              href={gorselAdresi('kale-asker.webp')}
                              width="36"
                              height="54"
                              filter={`url(#kale-boya-${t % RENKLER.length})`}
                            />
                          </svg>
                        }
                      />
                    ))}
                  </ul>
                  {ordu.length > askerLimiti && (
                    <span className="text-[11px] font-bold text-slate-200">+{ordu.length - askerLimiti} asker</span>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Oyun sonu katmanı */}
        {h.bitti && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] z-20">
            <div className="cam-panel rounded-[2rem] p-6 sm:p-8 text-center space-y-2 girdi max-w-xl mx-4">
              <p className="text-6xl sm:text-7xl">{h.kazanan !== null ? '🏆' : '🏰'}</p>
              <p className="text-3xl sm:text-4xl font-display font-extrabold">
                {h.kazanan !== null ? (
                  <>
                    <TakimAmblemi no={h.kazanan} /> {takimBilgisi(h.kazanan).ad} takım{' '}
                    {h.kusatan === h.kazanan ? 'rakip kaleleri fethetti!' : 'kuşatmayı kazandı!'}
                  </>
                ) : (
                  'Kaleler direndi, yenişemediler'
                )}
              </p>
              {h.kazanan !== null && (
                <p className="text-sm text-slate-300">
                  Toplam kuşatma hasarı: {h.kaleler.find((x) => x.takim === h.kazanan)?.verilenHasar ?? 0} · Kalan kale dayanıklılığı:{' '}
                  {h.kaleler.find((x) => x.takim === h.kazanan)?.kalanCan ?? 0}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
