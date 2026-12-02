import { isimYaz } from '../lib/isimKurali'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import Gorsel, { gorselAdresi, adIndeksi } from './Gorsel'
import { DAG_GENISLIK, DAG_YOLU, DAG_YUKSEKLIK, ZIRVE_YUZDE } from '../lib/dagYolu'
import Konfeti from './Konfeti'
import { HavaiFisek } from './FinalEfekti'
import { GUVENLI_ARALIK, type MerdivenDurumu } from '../lib/merdiven'
import { sesCal, useOyunSesi } from '../lib/ses'
import type { SoruJokerleri } from './MerdivenPaneli'
import type { EnerjiliOyuncu } from '../lib/takimEnerjisi'
import { takimBilgisi } from '../lib/takim'
import { OYUNLAR } from '../lib/oyun'
import { yuzdeIyelik } from '../lib/turkce'
import KimlikRozeti from './KimlikRozeti'

/**
 * Zirveye Tırmanış: sınıf bir tırmanış ekibidir. Dağın eteğinden zirveye kıvrılan patikada kamplar sıralanır;
 * 5, 10, ... kamplar güvenlidir (bayraklı çadır). Ekip patika boyunca yürür, çığda son güvenli kampa kayar.
 * Hareket GSAP zaman çizelgeleriyle akar; boşta ekip nefes alır, kar yağar, yükseldikçe hava kararır.
 */

// Patika arka-dag.webp (1920x1080) üzerindeki gerçek patikadır; koordinatlar src/lib/dagYolu.ts içinde
const YOL = DAG_YOLU

const JOKER_ADLARI: Record<string, string> = {
  yarim: '✂ Kestirme yol: telefonlarda 2 yanlış şık silindi',
  seyirci: '📻 Telsizle şerpaya soruldu: seyirci dağılımı açıldı',
  sure: '🫁 Oksijen tüpü: +15 saniye',
}

interface Nokta {
  x: number
  y: number
}

export default function ZirveSahnesi({ d, sonSonuc, jokerler, sonOran, oyuncular, sigdir = false, kisiler = [] }: { /** Her öğrenci kendi doğru sayısındaki noktada tırmanır; takım oyununda halkası takım rengindedir */ kisiler?: EnerjiliOyuncu[]; /** Harita, kapsayıcısının genişlik ve yüksekliğine sığar (perde) */ sigdir?: boolean; d: MerdivenDurumu; sonSonuc: 'cikti' | 'dustu' | 'joker' | null; jokerler?: SoruJokerleri; sonOran: number | null; oyuncular?: { ad: string; sonuc: (1 | 0 | -1 | null)[] }[] }) {
  const n = Math.max(1, d.toplam)
  useOyunSesi(d.gecmis.length, d.kazandi, true, 'merdiven')
  const yolRef = useRef<SVGPathElement>(null)
  const grupRef = useRef<HTMLDivElement>(null)
  const bobRef = useRef<HTMLDivElement>(null)
  const sarsRef = useRef<HTMLDivElement>(null)
  const cigRef = useRef<HTMLDivElement>(null)
  const bayrakRef = useRef<HTMLDivElement>(null)
  const toastRef = useRef<HTMLDivElement>(null)
  const konum = useRef({ b: d.basamak })
  const [noktalar, setNoktalar] = useState<Nokta[]>([])
  const [giris, setGiris] = useState(d.gecmis.length === 0)
  const [toast, setToast] = useState<string | null>(null)
  const oncekiJoker = useRef<string[]>(jokerler?.kullanilan ?? [])

  // Kamp konumları patikanın üzerinde eşit aralıkla
  useLayoutEffect(() => {
    const p = yolRef.current
    if (!p) return
    const L = p.getTotalLength()
    setNoktalar(
      Array.from({ length: n + 1 }, (_, i) => {
        const q = p.getPointAtLength((L * i) / n)
        return { x: q.x, y: q.y }
      }),
    )
  }, [n])

  function yerlestir(b: number) {
    const p = yolRef.current
    const g = grupRef.current
    if (!p || !g) return
    const L = p.getTotalLength()
    const q = p.getPointAtLength((L * Math.max(0, Math.min(n, b))) / n)
    g.style.left = `${(q.x / DAG_GENISLIK) * 100}%`
    g.style.top = `${(q.y / DAG_YUKSEKLIK) * 100}%`
  }

  // Basamak değişince ekip patika boyunca yürür ya da çığda kayar
  useEffect(() => {
    const hedef = d.basamak
    if (hedef === konum.current.b) {
      yerlestir(hedef)
      return
    }
    const dustu = hedef < konum.current.b
    sesCal(dustu ? 'dusus' : 'dogru')
    const tl = gsap.timeline()
    if (dustu) {
      tl.fromTo(cigRef.current, { opacity: 0, xPercent: 70, yPercent: -70, scale: 0.6 }, { opacity: 1, xPercent: -10, yPercent: 15, scale: 1.6, duration: 0.9, ease: 'power2.in' }, 0)
        .to(sarsRef.current, { rotation: -16, duration: 0.12, yoyo: true, repeat: 5, ease: 'sine.inOut' }, 0.3)
        .to(konum.current, { b: hedef, duration: 1.1, ease: 'power3.in', onUpdate: () => yerlestir(konum.current.b) }, 0.5)
        .to(cigRef.current, { opacity: 0, duration: 0.7 }, '>-0.2')
        .to(sarsRef.current, { rotation: 0, duration: 0.3 })
    } else {
      tl.to(sarsRef.current, { y: -10, duration: 0.18, yoyo: true, repeat: 7, ease: 'sine.inOut' }, 0)
        .to(konum.current, { b: hedef, duration: 1.6, ease: 'power2.inOut', onUpdate: () => yerlestir(konum.current.b) }, 0)
        .to(sarsRef.current, { y: 0, duration: 0.2 })
    }
    return () => {
      tl.kill()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.basamak, n])

  // İlk çizimde ve kamp konumları hazır olunca ekip yerine konur
  useEffect(() => {
    yerlestir(konum.current.b)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noktalar])

  // Boşta yaşam: ekip nefes alır
  useEffect(() => {
    const t = gsap.to(bobRef.current, { y: -4, scaleY: 1.03, transformOrigin: '50% 100%', duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' })
    return () => {
      t.kill()
    }
  }, [])

  // Zirve: bayrak dikilir
  useEffect(() => {
    if (!d.kazandi || !bayrakRef.current) return
    const t = gsap.fromTo(bayrakRef.current, { scale: 0.2, rotation: -30, opacity: 0 }, { scale: 1.6, rotation: 0, opacity: 1, duration: 1, ease: 'elastic.out(1,0.5)' })
    return () => {
      t.kill()
    }
  }, [d.kazandi])

  // Joker kullanılınca kısa animasyon
  useEffect(() => {
    const k = jokerler?.kullanilan ?? []
    const yeni = k.find((x) => !oncekiJoker.current.includes(x))
    oncekiJoker.current = k
    if (yeni && JOKER_ADLARI[yeni]) setToast(JOKER_ADLARI[yeni])
  }, [jokerler?.kullanilan])
  useEffect(() => {
    if (!toast || !toastRef.current) return
    const tl = gsap.timeline({ onComplete: () => setToast(null) })
    tl.fromTo(toastRef.current, { y: 40, opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }).to(toastRef.current, { opacity: 0, y: -20, duration: 0.5, delay: 2.4 })
    return () => {
      tl.kill()
    }
  }, [toast])

  // 10 saniyelik "Nasıl oynanır"
  useEffect(() => {
    if (!giris) return
    const t = setTimeout(() => setGiris(false), 10000)
    return () => clearTimeout(t)
  }, [giris])

  const ilerleme = d.basamak / n
  // Ekip: en çok doğrusu olan 5 öğrenci; son soruda doğru bilen ipi çeker (+1), bilemeyen ipte sallanır
  const ekip = useMemo(() => {
    const liste = oyuncular ?? []
    let son = -1
    for (const o of liste) for (let i = o.sonuc.length - 1; i > son; i--) if (o.sonuc[i] !== null && o.sonuc[i] !== undefined) { son = i; break }
    return [...liste]
      .map((o) => ({ ad: o.ad, dogru: o.sonuc.filter((x) => x === 1).length, son: son >= 0 ? (o.sonuc[son] ?? null) : null }))
      .sort((a, b) => b.dogru - a.dogru || a.ad.localeCompare(b.ad, 'tr'))
      .slice(0, 5)
  }, [oyuncular])
  const kar = useMemo(() => Array.from({ length: 48 }, (_, i) => ({ sol: (i * 37) % 100, gecikme: -((i * 0.73) % 6), sure: 5 + ((i * 7) % 5), boy: 3 + (i % 4) })), [])
  const karSayisi = Math.round(10 + ilerleme * 38)
  const guvenliKamp = (b: number) => b % GUVENLI_ARALIK === 0

  return (
    <div className="relative mx-auto overflow-hidden rounded-3xl border border-white/10 [container-type:inline-size]" style={{ aspectRatio: '16 / 9', width: sigdir ? 'min(100cqw, calc(100cqh * 16 / 9))' : 'min(100%, calc((100dvh - var(--perde-ust, 0px) - var(--perde-alt, 0px) - var(--kadro-alt, 0px) - 7rem) * 16 / 9))', background: `url("${gorselAdresi('arka-dag.webp')}") center / cover, linear-gradient(to top, #1e1b4b, #312e81 45%, #0ea5e9 130%)` }}>
      {/* gökyüzü: yükseldikçe kararır */}
      <div className="absolute inset-0 bg-slate-950 pointer-events-none transition-opacity duration-[1500ms]" style={{ opacity: ilerleme * 0.22 }} aria-hidden />
      {/* patika: yalnızca konum hesabı için (görseldeki gerçek patikayı izler), çizilmez */}
      <svg viewBox={`0 0 ${DAG_GENISLIK} ${DAG_YUKSEKLIK}`} className="absolute inset-0 w-full h-full" aria-hidden>
        <path ref={yolRef} d={YOL} fill="none" stroke="none" />
      </svg>

      {/* kamplar */}
      {noktalar.slice(1).map((q, i) => {
        const b = i + 1
        const cikildi = b <= d.basamak
        const guvenli = guvenliKamp(b)
        return (
          <div key={b} className="absolute -translate-x-1/2 -translate-y-1/2 text-center leading-none" style={{ left: `${(q.x / DAG_GENISLIK) * 100}%`, top: `${(q.y / DAG_YUKSEKLIK) * 100}%` }}>
            <Gorsel ad={guvenli ? 'dag-guvenli-kamp.webp' : 'dag-kamp.webp'} emoji={guvenli ? '⛺' : '🔸'} className={guvenli ? 'w-[5.5cqw] h-[4.4cqw]' : 'w-[3.4cqw] h-[2.6cqw]'} emojiClass={guvenli ? 'text-[3.6cqw]' : 'text-[2cqw] opacity-80'} />
            <span className={`block rounded-full bg-black/55 px-[0.5cqw] text-[1.2cqw] font-bold tabular-nums ${cikildi ? 'text-emerald-300' : guvenli ? 'text-amber-300' : 'text-white/70'}`}>{b}</span>
          </div>
        )
      })}

      {/* zirve bayrağı */}
      <div ref={bayrakRef} className="absolute -translate-x-1/2 -translate-y-full text-[4cqw] leading-none" style={{ left: `${ZIRVE_YUZDE.x}%`, top: `${ZIRVE_YUZDE.y + 1}%`, opacity: d.kazandi ? 1 : 0.9 }}>
        <Gorsel ad="dag-zirve-bayrak.webp" emoji="🚩" className="w-[6cqw] h-[6cqw]" emojiClass="text-[4cqw]" />
      </div>
      {d.kazandi && (
        <>
          <Konfeti />
          <HavaiFisek />
        </>
      )}

      {/* her öğrenci kendi noktasında: doğru sayısı kadar yukarıda */}
      <ul className="contents" aria-label="Tırmanıcılar">
        {[...kisiler]
          .sort((a, b) => a.dogru - b.dogru || a.ad.localeCompare(b.ad, 'tr'))
          .slice(0, 40)
          .map((o, i, tum) => {
            const kamp = Math.min(n, o.dogru)
            const q = noktalar[kamp] ?? noktalar[0]
            if (!q) return null
            // Aynı noktadakiler yan yana dizilir
            const sira = tum.slice(0, i).filter((x) => Math.min(n, x.dogru) === kamp).length
            return (
              <li
                key={`${o.ad}-${i}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-[1500ms] z-[11]"
                style={{ left: `${(q.x / DAG_GENISLIK) * 100 + ((sira % 2 ? -1 : 1) * Math.ceil(sira / 2) % 7) * 2.6 - 4}%`, top: `${(q.y / DAG_YUKSEKLIK) * 100 + Math.floor(sira / 14) * 4 + 4}%` }}
                title={`${o.ad}: ${o.dogru} doğru, enerji ${o.enerji}`}
                data-tirmanici
                data-oyuncu
              >
                <span className="relative block rounded-full p-[0.15cqw]" style={{ boxShadow: o.takim ? `0 0 0 0.22cqw ${takimBilgisi(o.takim).hex}` : undefined }}>
                  <KimlikRozeti ad={o.ad} />
                  <Gorsel ad={`ogrenci-${adIndeksi(o.ad, 8)}.webp`} poz={o.son === 'eksi' ? 'dus' : 'tirman'} emoji="🧗" className="w-[2.4cqw] h-[2.4cqw] drop-shadow-[0_2px_2px_rgba(0,0,0,0.7)]" emojiClass="text-[1.6cqw]" />
                </span>
                <span className="block w-[2.6cqw] h-[0.35cqw] rounded-full bg-black/70 overflow-hidden">
                  <span className={`block h-full ${o.enerji >= 60 ? 'bg-emerald-400' : o.enerji >= 30 ? 'bg-amber-400' : 'bg-rose-500'}`} style={{ width: `${o.enerji}%` }} />
                </span>
                <span data-oyuncu-ad className="whitespace-nowrap rounded bg-slate-950/75 px-0.5 font-bold leading-none" style={{ fontSize: 'max(11px, 1.1cqw)' }}>
                  {isimYaz(o.ad, 41)}
                </span>
              </li>
            )
          })}
      </ul>

      {/* ekip */}
      <div ref={grupRef} className="absolute -translate-x-1/2 -translate-y-[85%] z-10" style={{ left: '9%', top: '95%' }}>
        <div ref={sarsRef}>
          <div ref={bobRef} className="flex flex-col items-center">
            {sonOran !== null && sonSonuc && (
              <span className={`mb-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[1.5cqw] font-bold ${sonSonuc === 'dustu' ? 'bg-rose-500/80 border-rose-200/40' : 'bg-emerald-500/80 border-emerald-200/40'}`}>
                {sonSonuc === 'dustu' ? `Çığ! Sınıfın ${yuzdeIyelik(sonOran ?? 0)} bildi` : `Sınıfın ${yuzdeIyelik(sonOran ?? 0)} bildi`}
              </span>
            )}
            <div className="flex items-end -space-x-[1.2cqw]">
              {(ekip.length > 0 ? ekip : [1, 2, 3, 4, 5].map((k) => ({ ad: '', dogru: 0, son: null as 1 | 0 | -1 | null, k }))).map((o, i) => (
                <div key={`${o.ad}-${i}`} data-oyuncu={o.ad ? '' : undefined} className={`relative flex flex-col items-center ${o.son !== null && o.son !== 1 ? 'opacity-60 rotate-[-8deg]' : ''}`}>
                  {o.son === 1 && sonSonuc && <span className="absolute -top-[1.8cqw] text-[1.4cqw] font-extrabold text-emerald-300 drop-shadow">+1</span>}
                  {o.son !== null && o.son !== 1 && sonSonuc && <span className="absolute -top-[1.8cqw] text-[1.4cqw]">😵</span>}
                  <span className="relative block">
                    <Gorsel ad={`ogrenci-${o.ad ? adIndeksi(o.ad, 8) : (i % 8) + 1}.webp`} poz={d.kazandi ? 'sevin' : o.son !== null && o.son !== 1 && sonSonuc ? 'dus' : 'tirman'} emoji="🧗" className="w-[3.6cqw] h-[3.6cqw] drop-shadow-[0_2px_2px_rgba(0,0,0,0.7)]" emojiClass="text-[2.4cqw]" />
                    {o.ad && <KimlikRozeti ad={o.ad} />}
                  </span>
                  {o.ad && (
                    <span data-oyuncu-ad className="whitespace-nowrap rounded bg-slate-950/75 px-0.5 font-bold leading-none" style={{ fontSize: 'max(11px, 1.1cqw)' }}>
                      {isimYaz(o.ad, 41)}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <span className="mt-0.5 rounded-full bg-black/60 border border-white/15 px-2 text-[1.4cqw] font-bold">Sınıf · {d.basamak}. kamp</span>
          </div>
        </div>
      </div>

      {/* çığ */}
      <div ref={cigRef} className="absolute left-[40%] top-[28%] leading-none pointer-events-none opacity-0 z-20" aria-hidden>
        <Gorsel ad="dag-cig.webp" emoji="🌨️" className="w-[24cqw] h-[24cqw]" emojiClass="text-[14cqw]" />
      </div>

      {/* kar */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
        {kar.slice(0, karSayisi).map((k, i) => (
          <span key={i} className="kar-tanesi absolute -top-4 rounded-full bg-white/80" style={{ left: `${k.sol}%`, width: k.boy, height: k.boy, animationDelay: `${k.gecikme}s`, animationDuration: `${k.sure - ilerleme * 2}s` }} />
        ))}
      </div>

      {/* joker */}
      {toast && (
        <div ref={toastRef} className="absolute left-1/2 top-[6%] -translate-x-1/2 z-30 rounded-2xl bg-amber-400 text-slate-950 px-4 py-2 font-bold text-[1.8cqw] whitespace-nowrap shadow-xl">
          {toast}
        </div>
      )}

      {/* nasıl oynanır: ilk 10 saniye */}
      {giris && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 backdrop-blur-[2px] p-[3cqw]" onClick={() => setGiris(false)}>
          <div className="cam-panel rounded-3xl p-[2.5cqw] max-w-[70cqw] space-y-[1cqw] text-[1.9cqw]">
            <p className="font-display font-extrabold text-[2.8cqw]">⛰ {OYUNLAR.merdiven.ad}: nasıl oynanır?</p>
            <ul className="list-disc pl-[2.5cqw] space-y-[0.6cqw] text-slate-200">
              <li>Sınıf bir tırmanış ekibidir; zirveye {n} kamp var.</li>
              <li>Her soruda sınıfın en az {yuzdeIyelik(d.esik)} doğru bilirse ekip bir kamp yukarı çıkar.</li>
              <li>Bilemezse çığ düşer, ekip son güvenli kampa (⛺ bayraklı) kayar.</li>
              <li>Üç eşya: ✂ Kestirme yol, 📻 Telsizle şerpaya sor, 🫁 Oksijen tüpü.</li>
            </ul>
            <p className="text-[1.4cqw] text-slate-400">Başlamak için dokun ya da 10 saniye bekle.</p>
          </div>
        </div>
      )}
    </div>
  )
}
