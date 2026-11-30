import { gorselAdresi } from './Gorsel'
import { TAKIMLAR } from '../lib/takim'
import { supabase } from '../lib/supabase'
import { useOyunSesi } from '../lib/ses'
import { HALKA_SAYISI, HUCRE_SAYISI, evDilimi, kaleHaritasiHesapla, type KaleHaritasi, type KaleOyuncusu } from '../lib/kaleHarita'
import { takimBilgisi } from '../lib/takim'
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

export const kaleHaritaHesapla = (g: KaleHaritaGirdisi): KaleHaritasi | null => kaleHaritasiHesapla(g.oyuncular, g.takimSayisi, g.toplamSoru)

const RENKLER = TAKIMLAR.map((t) => t.hex)
const R_DIS = 46
const R_IC = 17

function dilimYolu(halka: number, dilim: number): string {
  const kalinlik = (R_DIS - R_IC) / HALKA_SAYISI
  const r2 = R_DIS - halka * kalinlik - 0.6
  const r1 = r2 - kalinlik + 1.2
  const a0 = (dilim / HUCRE_SAYISI) * 2 * Math.PI - Math.PI / 2 + 0.02
  const a1 = ((dilim + 1) / HUCRE_SAYISI) * 2 * Math.PI - Math.PI / 2 - 0.02
  const nokta = (r: number, a: number) => `${50 + r * Math.cos(a)} ${50 + r * Math.sin(a)}`
  return `M ${nokta(r2, a0)} A ${r2} ${r2} 0 0 1 ${nokta(r2, a1)} L ${nokta(r1, a1)} A ${r1} ${r1} 0 0 0 ${nokta(r1, a0)} Z`
}

function merkez(halka: number, dilim: number): { x: number; y: number } {
  const kalinlik = (R_DIS - R_IC) / HALKA_SAYISI
  const r = R_DIS - halka * kalinlik - kalinlik / 2
  const a = ((dilim + 0.5) / HUCRE_SAYISI) * 2 * Math.PI - Math.PI / 2
  return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) }
}

const ZEMIN = ['#4d7c2f', '#7a6330', '#6b6b66']
const ZEMIN_ACIK = ['#6a9a43', '#9a8244', '#8b8b85']

/** Hücrenin sahibi takımın rengiyle çadır, bayrak ve asker çizer (halka küçüldükçe ölçek küçülür). */
function KampCizimi({ x, y, renk, olcek, ad, takim }: { x: number; y: number; renk: string; olcek: number; ad: string; takim: number }) {
  return (
    <g transform={`translate(${x} ${y + 0.8 * olcek}) scale(${olcek})`}>
      <ellipse cx="0" cy="2.2" rx="4.2" ry="1.1" fill="rgba(0,0,0,0.35)" />
      <image href={gorselAdresi('kale-cadir.webp')} x="-3.4" y="-3.6" width="6.8" height="6" filter={`url(#kale-boya-${takim})`} />
      <image href={gorselAdresi('kale-asker.webp')} x="-5.4" y="-3.4" width="3.6" height="5.4" filter={`url(#kale-boya-${takim})`} />
      {/* bayrak */}
      <line x1="2.6" y1="0.5" x2="2.6" y2="-5.6" stroke="#3f2d1a" strokeWidth="0.3" />
      <polygon points="2.6,-5.6 5.5,-4.7 2.6,-3.8" fill={renk} stroke="#fff" strokeWidth="0.2" />
      {ad && (
        <text x="0" y="4.4" fontSize="1.7" textAnchor="middle" fill="#fff" fontWeight="bold" stroke="rgba(0,0,0,0.7)" strokeWidth="0.3" paintOrder="stroke">
          {ad}
        </text>
      )}
    </g>
  )
}

/** Hedef kale: hendek, surlar, dört kule ve ortada ana bina; kuşatan takımın bayrağı çekilir. */
function KaleCizimi({ bayrak }: { bayrak: string }) {
  return (
    <g transform="translate(50 50)">
      <circle r="16.6" fill="#0c4a6e" opacity="0.65" />
      <circle r="16.6" fill="none" stroke="#38bdf8" strokeWidth="0.5" strokeDasharray="1.2 1.6" opacity="0.7" />
      <image href={gorselAdresi('kale-merkez.webp')} x="-15" y="-13" width="30" height="26" preserveAspectRatio="xMidYMid meet" />
      <line x1="0" y1="-5.8" x2="0" y2="-11.4" stroke="#3f2d1a" strokeWidth="0.35" />
      <polygon points="0,-11.4 5,-9.8 0,-8.2" fill={bayrak} stroke="#fff" strokeWidth="0.25" style={{ transformOrigin: '0px -9.8px', animation: 'kale-bayrak 1.6s ease-in-out infinite' }} />
    </g>
  )
}

const KALE_STIL = `@keyframes kale-bayrak { 0%,100% { transform: skewY(0deg) scaleX(1) } 50% { transform: skewY(-9deg) scaleX(.88) } }`

/** Kale kuşatması hücre haritası: ortada hedef kale, takımların kampları halkalar hâlinde toprağı paylaşır. */
export function KaleHaritaSahnesi({ h, takimSayisi, kucult, askerler = [] }: { h: KaleHaritasi; takimSayisi: number; kucult: () => void; /** Her öğrenci bir asker: ad, takım, enerji, son sonuç */ askerler?: EnerjiliOyuncu[] }) {
  const katman = useSahne('oyun')
  useOyunSesi(h.oynanan, h.bitti, true, 'kale')
  const sirali = [...h.takimlar].sort((a, b) => b.ic - a.ic || b.toplam - a.toplam)
  const kalabalik = h.hucreler.filter((c) => c.takim !== null).length > 24
  const kalinlik = (R_DIS - R_IC) / HALKA_SAYISI
  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-4 gap-2">
      <style>{KALE_STIL}</style>
      {h.bitti && h.kazanan !== null && (
        <>
          <Konfeti />
          <HavaiFisek />
          <BuyukVurgu emoji="🚩" alt="Kale ele geçirildi!" konum="ust" />
        </>
      )}
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-2xl font-display font-extrabold">
          <OyunKapagi oyun="kale" boyut={40} className="mr-2" />
          {OYUNLAR.kale.ad}
        </h2>
        <span className="text-sm text-slate-300 tabular-nums">Biten soru {h.oynanan}</span>
        <span className="text-xs text-slate-400 hidden xl:inline">2 doğruda 1 hücre; boş toprak bitince rakibin komşu hücresi alınır. İç halkayı tutan takım kaleyi kuşatır.</span>
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>
      <div className="flex-1 min-h-0 grid lg:grid-cols-[1fr_12rem] gap-3">
        <div className="relative min-h-0 rounded-3xl overflow-hidden border border-white/10 flex flex-col items-center justify-center" style={{ containerType: 'size', background: 'radial-gradient(circle at 50% 50%, #1e293b 0%, #0f172a 80%)' }}>
          <svg viewBox="0 0 100 100" className="flex-1 min-h-0 max-h-full w-auto max-w-full" role="img" aria-label="Kale haritası">
            <defs>
              <filter id="kale-doku" x="0" y="0" width="100%" height="100%">
                <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="g" />
                <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.04  0 0 0 0 0.02  0 0 0 0.55 -0.12" />
              </filter>
              {/* Beyaz çadır ve zırh takım rengine boyanır (renkler tek kaynaktan: takim.ts) */}
              {RENKLER.map((hex, i) => {
                const [r, g, b] = [1, 3, 5].map((k) => (0.25 + 0.75 * (parseInt(hex.slice(k, k + 2), 16) / 255)).toFixed(3))
                return (
                  <filter key={hex} id={`kale-boya-${i}`} colorInterpolationFilters="sRGB">
                    <feColorMatrix type="matrix" values={`${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`} />
                  </filter>
                )
              })}
              <clipPath id="kale-disk">
                <circle cx="50" cy="50" r={R_DIS + 2} />
              </clipPath>
            </defs>
            <circle cx="50" cy="50" r={R_DIS + 2.6} fill="#3f2d1a" />
            <g clipPath="url(#kale-disk)">
              <circle cx="50" cy="50" r={R_DIS + 2} fill="#4d7c2f" />
              {Array.from({ length: HALKA_SAYISI }, (_, i) => (
                <circle key={i} cx="50" cy="50" r={R_DIS + 2 - i * kalinlik} fill={ZEMIN[i]} />
              ))}
              <rect width="100" height="100" filter="url(#kale-doku)" />
              <image href={gorselAdresi('arka-kale-harita.webp')} x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" />
            </g>
            {h.hucreler.map((c) => {
              const renk = c.takim === null ? null : RENKLER[(c.takim - 1) % RENKLER.length]
              return (
                <path
                  key={`${c.halka}-${c.dilim}`}
                  d={dilimYolu(c.halka, c.dilim)}
                  fill={renk ?? ZEMIN_ACIK[c.halka]}
                  fillOpacity={renk ? 0.4 : 0.1}
                  stroke={renk ?? 'rgba(255,255,255,0.35)'}
                  strokeOpacity={renk ? 0.95 : 1}
                  strokeWidth={renk ? 0.45 : 0.25}
                  strokeDasharray={renk ? undefined : '0.9 0.9'}
                >
                  <title>{c.sahip ? `${c.sahip} (${takimBilgisi(c.takim ?? 1).ad}) · ${c.soru}. soruda` : 'Boş toprak'}</title>
                </path>
              )
            })}
            {h.hucreler
              .filter((c) => c.takim !== null && c.sahip)
              .map((c) => {
                const p = merkez(c.halka, c.dilim)
                const ilk = (c.sahip ?? '').trim().split(/\s+/)[0] ?? ''
                const ad = kalabalik && c.halka === 2 ? '' : ilk.slice(0, 7)
                return <KampCizimi key={`k-${c.halka}-${c.dilim}`} x={p.x} y={p.y} renk={RENKLER[((c.takim ?? 1) - 1) % RENKLER.length]} olcek={[1, 0.92, 0.78][c.halka] ?? 0.8} ad={ad} takim={((c.takim ?? 1) - 1) % RENKLER.length} />
              })}
            <KaleCizimi bayrak={h.kusatan !== null ? RENKLER[(h.kusatan - 1) % RENKLER.length] : '#e5e7eb'} />
            {/* Bu sorudaki hamleler: asker evinden hücreye koşar, bayrak diker; ele geçirmede iki asker çarpışır */}
            {h.oynanan > 0 &&
              h.hucreler
                .filter((c) => c.takim !== null && c.soru === h.oynanan)
                .map((c, i) => {
                  const ev = merkez(0, evDilimi(c.takim ?? 1, takimSayisi))
                  const hedef = merkez(c.halka, c.dilim)
                  const gecikme = Math.min(2.5, i * 0.12)
                  return (
                    <g key={`hamle-${h.oynanan}-${c.halka}-${c.dilim}`}>
                      <text fontSize="3.4" textAnchor="middle" opacity="0">
                        🪖
                        <animateMotion path={`M ${ev.x} ${ev.y} L ${hedef.x} ${hedef.y}`} dur="2.4s" begin={`${gecikme}s`} fill="freeze" />
                        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.4s" begin={`${gecikme}s`} fill="freeze" />
                      </text>
                      {c.geriAlindi && (
                        <text x={hedef.x} y={hedef.y} fontSize="5" textAnchor="middle" opacity="0">
                          💥
                          <animate attributeName="opacity" values="0;1;0" dur="0.8s" begin={`${gecikme + 2.2}s`} fill="freeze" />
                        </text>
                      )}
                    </g>
                  )
                })}
            {/* Mancınık: her soruda taşlar kaleye düşer */}
            {h.oynanan > 0 &&
              Array.from({ length: Math.min(5, Math.max(1, h.hucreler.filter((c) => c.soru === h.oynanan).length)) }, (_, i) => {
                const a = ((i * 2.4 + h.oynanan) % (2 * Math.PI)) - Math.PI / 2
                const x0 = 50 + (R_DIS + 1) * Math.cos(a)
                const y0 = 50 + (R_DIS + 1) * Math.sin(a)
                return (
                  <g key={`mnc-${h.oynanan}-${i}`}>
                    <image href={gorselAdresi('kale-mancinik.webp')} x={x0 - 4} y={y0 - 4} width="8" height="8" opacity="0">
                      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.8;1" dur="2.6s" begin={`${0.1 + i * 0.35}s`} fill="freeze" />
                    </image>
                  <text key={`tas-${h.oynanan}-${i}`} fontSize="3" textAnchor="middle" opacity="0">
                    🪨
                    <animateMotion path={`M ${x0} ${y0} Q 50 ${y0 - 30} 50 50`} dur="1.4s" begin={`${0.3 + i * 0.35}s`} fill="freeze" />
                    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="1.4s" begin={`${0.3 + i * 0.35}s`} fill="freeze" />
                  </text>
                  </g>
                )
              })}
          </svg>
          {askerler.length > 0 && (
            <div className="shrink-0 w-full flex justify-around items-end gap-2 px-2 pt-[1cqh] pb-1 bg-slate-950/50" data-denetim="askerler">
              {Array.from({ length: takimSayisi }, (_, t) => {
                const ordu = askerler.filter((o) => o.takim === t + 1).sort((a, b) => b.enerji - a.enerji)
                const gorunen = ordu.slice(0, 10)
                return (
                  <div key={t} className="flex flex-col items-center min-w-0 flex-1">
                    <ul className="flex flex-wrap items-end justify-center gap-x-1 w-full" aria-label={`${takimBilgisi(t + 1).ad} ordusu`}>
                      {gorunen.map((o, i) => (
                        <SahneKisisi
                          key={`${o.ad}-${i}`}
                          o={o}
                          raund={h.oynanan}
                          genislik="clamp(30px, 6.4cqh, 64px)"
                          dogruSinifi="kisi-ilerle"
                          yanlisSinifi="kisi-dur"
                          gorsel={
                            <svg viewBox="0 0 36 54" className="h-[6.4cqh] min-h-[26px] w-auto" aria-hidden>
                              <image href={gorselAdresi('kale-asker.webp')} width="36" height="54" filter={`url(#kale-boya-${t % RENKLER.length})`} />
                            </svg>
                          }
                        />
                      ))}
                    </ul>
                    {ordu.length > 10 && <span className="text-[11px] font-bold text-slate-200">+{ordu.length - 10} asker</span>}
                  </div>
                )
              })}
            </div>
          )}
          {h.bitti && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px]">
              <div className="cam-panel rounded-[2rem] p-8 text-center space-y-2 girdi">
                <p className="text-7xl">{h.kazanan !== null ? '🏆' : '🏰'}</p>
                <p className="text-4xl font-display font-extrabold">
                  {h.kazanan !== null ? <><TakimAmblemi no={h.kazanan} /> {takimBilgisi(h.kazanan).ad} takım {h.kusatan === h.kazanan ? 'kaleyi kuşattı!' : 'kazandı!'}</> : 'Kale kimseye düşmedi'}
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="cam-panel rounded-2xl p-2.5 space-y-1.5 overflow-y-auto text-xs">
          <h3 className="font-bold text-slate-300">Durum ({takimSayisi} takım)</h3>
          {sirali.map((t, i) => {
            const b = takimBilgisi(t.takim)
            return (
              <div key={t.takim} className="rounded-lg border border-white/10 px-2 py-1" style={{ borderLeft: `4px solid ${RENKLER[(t.takim - 1) % RENKLER.length]}` }}>
                <p className="font-bold leading-tight">
                  {i + 1}. <TakimAmblemi no={t.takim} boyut={18} /> {b.ad}
                </p>
                <p className="text-[11px] text-slate-300 tabular-nums leading-tight">
                  İç {t.ic}/{HUCRE_SAYISI} · toplam {t.toplam}
                  {t.geriAlinan > 0 && ` · ${t.geriAlinan} alınan`}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
