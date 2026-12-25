import { useMemo, type ReactNode } from 'react'
import { useOyunSesi } from '../lib/ses'
import Gorsel, { adIndeksi, arkaPlan } from './Gorsel'
import Konfeti from './Konfeti'
import type { SeritOyuncusu } from './EnerjiSeridi'
import { useSahne } from '../lib/katmanlar'
import { OyunKapagi } from './UiGorsel'
import { OYUNLAR } from '../lib/oyun'
import KimlikRozeti from './KimlikRozeti'
import HocaGorseli from './HocaGorseli'

const STIL = `
@keyframes hy-kos { 0%,100% { transform: translateY(0) rotate(0) } 20%,60% { transform: translateY(-14px) rotate(3deg) } 40%,80% { transform: translateY(0) rotate(-3deg) } }
@keyframes hy-sars { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-12px) rotate(-3deg) } 60% { transform: translateX(10px) rotate(2deg) } }
@keyframes hy-don { 0% { transform: rotateX(90deg) scale(1.7); opacity: 0 } 100% { transform: none; opacity: 1 } }
@media (prefers-reduced-motion: reduce) { .hy-kosan { animation: none !important; transition: none !important } }
`

/** Bir kulvar: koşan, puanı kadar yol alır; bayrak bütün soruların bilindiği yerdir. */
function Kulvar({ ad, puan, toplam, renk, vurdu, sarsildi, anahtar, kosan }: { ad: string; puan: number; toplam: number; renk: string; vurdu: boolean; sarsildi: boolean; anahtar: string; kosan: ReactNode }) {
  const oran = Math.min(1, puan / Math.max(1, toplam))
  return (
    <div className="flex items-stretch gap-3" data-kulvar={ad}>
      <div className="w-[12vw] min-w-24 shrink-0 rounded-2xl bg-slate-950/80 flex flex-col items-center justify-center py-2" style={{ boxShadow: `inset 0 0 0 2px ${renk}66` }}>
        <p className="font-display font-extrabold text-2xl">{ad}</p>
        <p key={puan} className="font-display font-extrabold tabular-nums text-[clamp(2.5rem,min(9vw,11vh),7rem)] leading-none" style={{ color: renk, animation: 'hy-don 0.7s ease-out' }}>
          {puan}
        </p>
      </div>
      <div className="relative flex-1 min-w-0 h-[min(26vh,20vw)] rounded-2xl overflow-hidden bg-[#b4532a]/85" style={{ boxShadow: `inset 0 0 0 3px ${renk}99` }}>
        {/* Koşu pisti: her soru bir çizgi */}
        <div className="absolute inset-y-0 left-[9%] right-[9%]" aria-hidden>
          {Array.from({ length: toplam + 1 }, (_, i) => (
            <span key={i} className="absolute inset-y-0 w-0.5 bg-white/25" style={{ left: `${(i / Math.max(1, toplam)) * 100}%` }} />
          ))}
          <span className="absolute bottom-2 left-0 h-2 rounded-full transition-[width] duration-1000" style={{ width: `${oran * 100}%`, background: renk }} />
          <span className="absolute top-2 left-full -translate-x-1/2 text-5xl">🏁</span>
        </div>
        <div className="hy-kosan absolute inset-y-0 flex items-end pb-4 -translate-x-1/2 transition-[left] duration-1000 ease-out" style={{ left: `${9 + oran * 82}%` }}>
          <div key={anahtar} className="hy-kosan" style={{ animation: vurdu ? 'hy-kos 1s ease-in-out' : sarsildi ? 'hy-sars 0.7s ease-in-out' : undefined }}>
            {kosan}
          </div>
        </div>
      </div>
    </div>
  )
}

/** En çok doğru cevabı olan beş öğrenci (hocayla yarışta sınıfın katkısı). */
export function enCokKatkiVerenler(oyuncular: SeritOyuncusu[], adet = 5): { ad: string; dogru: number; acilan: number }[] {
  return oyuncular
    .map((o) => ({ ad: o.ad, dogru: o.sonuc.filter((s) => s === 1).length, acilan: o.sonuc.filter((s) => s !== null).length }))
    .filter((o) => o.dogru > 0)
    .sort((a, b) => b.dogru - a.dogru || a.ad.localeCompare(b.ad, 'tr'))
    .slice(0, adet)
}

/**
 * Hocayla yarış büyük sahnesi: stadyumda iki kulvar; bilen bir adım koşar, skor solda büyük yazar. Yarış bitince "Sınıf hocayı yendi!" ya da
 * "Hoca bu sefer kazandı" ile sınıfa en çok katkı veren 5 öğrenci gösterilir.
 */
export function HocaYarisSahnesi({
  hoca,
  sinif,
  son,
  oynanan,
  toplam,
  oyuncular,
  bitti,
  kapat,
}: {
  hoca: number
  sinif: number
  son: { hoca_dogru: boolean; sinif_orani: number | null } | null
  oynanan: number
  toplam: number
  oyuncular: SeritOyuncusu[]
  bitti: boolean
  kapat: () => void
}) {
  const katman = useSahne('oyun')
  useOyunSesi(oynanan, bitti, sinif >= hoca)
  const katki = useMemo(() => enCokKatkiVerenler(oyuncular), [oyuncular])
  const sonuc = sinif > hoca ? 'sinif' : sinif < hoca ? 'hoca' : 'berabere'
  const solVurdu = son && son.hoca_dogru
  const sinifPuanladi = !!son && son.sinif_orani !== null && son.sinif_orani >= 60
  const sagVurdu = sinifPuanladi

  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 flex flex-col" style={arkaPlan('arka-halat.webp', 'linear-gradient(#1e1b4b, #0f172a)')}>
      <style>{STIL}</style>
      {bitti && sonuc === 'sinif' && <Konfeti />}
      <div className="flex items-center gap-3 px-5 py-3 bg-slate-950/70">
        <h2 className="text-2xl font-display font-extrabold">
          <OyunKapagi oyun="hoca" boyut={40} className="mr-2" />
          {OYUNLAR.hoca.ad}
        </h2>
        <span className="text-sm text-slate-300 tabular-nums">
          Biten soru {oynanan} / {toplam}
        </span>
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kapat}>
          {bitti ? 'Kapat' : 'Küçült'}
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col justify-center gap-[2vh] px-5 py-3">
        <Kulvar
          ad="Hoca"
          puan={hoca}
          toplam={toplam}
          renk="#fcd34d"
          vurdu={!!solVurdu}
          sarsildi={!!son && !son.hoca_dogru}
          anahtar={`h-${oynanan}`}
          kosan={<HocaGorseli poz={bitti ? (sonuc === 'hoca' ? 'ziplar' : 'uzgun') : son ? (son.hoca_dogru ? 'mutlu' : 'uzgun') : 'normal'} emoji="👨‍🏫" className="h-[min(22vh,16vw)]" emojiClass="text-7xl" alt="Hoca" />}
        />
        <Kulvar
          ad="Sınıf"
          puan={sinif}
          toplam={toplam}
          renk="#6ee7b7"
          vurdu={sagVurdu}
          sarsildi={!!son && !sinifPuanladi}
          anahtar={`s-${oynanan}`}
          kosan={<Gorsel ad="ogrenci-sinif.webp" emoji="🧑‍🎓" className="h-[min(22vh,16vw)]" emojiClass="text-7xl" alt="Sınıf" />}
        />
      </div>

      <div className="mx-auto mb-24 rounded-2xl bg-slate-950/75 px-6 py-3 text-center">
        {son && !bitti && (
          <p className="text-xl">
            Hoca: <b className={son.hoca_dogru ? 'text-emerald-300' : 'text-rose-300'}>{son.hoca_dogru ? '✔ doğru bildi' : '✘ yanıldı'}</b>
            {son.sinif_orani !== null && (
              <>
                {' · '}Sınıf: <b>%{son.sinif_orani}</b>
              </>
            )}
          </p>
        )}
        {!son && !bitti && <p className="text-slate-200">Bilen bir adım koşar; sınıf %60 doğruyla ilerler.</p>}
      </div>

      {bitti && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/70 backdrop-blur-[2px]">
          <div className="cam-panel rounded-[2rem] p-8 text-center space-y-4 girdi w-[min(40rem,92vw)]">
            <p className="text-7xl">{sonuc === 'sinif' ? '🏆' : sonuc === 'hoca' ? '🥊' : '🤝'}</p>
            <p className="text-4xl font-display font-extrabold">{sonuc === 'sinif' ? 'Sınıf hocayı yendi!' : sonuc === 'hoca' ? 'Hoca bu sefer kazandı' : 'Berabere'}</p>
            <p className="text-3xl font-display font-extrabold tabular-nums">
              Hoca {hoca} <span className="text-slate-400">–</span> {sinif} Sınıf
            </p>
            {katki.length > 0 && (
              <div className="text-left space-y-1.5">
                <p className="text-sm font-bold text-slate-300 text-center">Sınıfa en çok katkı verenler</p>
                {katki.map((k, i) => (
                  <div key={`${k.ad}-${i}`} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-1.5">
                    <span className="w-7 text-center text-lg">{['🥇', '🥈', '🥉', '4', '5'][i]}</span>
                    <span className="relative block shrink-0">
                      <Gorsel ad={`ogrenci-${adIndeksi(k.ad, 8)}.webp`} poz="kos" emoji="🧑" className="w-9 h-9" emojiClass="text-2xl" />
                      <KimlikRozeti ad={k.ad} />
                    </span>
                    <span className="flex-1 font-bold truncate">{k.ad}</span>
                    <span className="tabular-nums text-emerald-300 font-bold">
                      {k.dogru} / {k.acilan} doğru
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
