// "Mahalle Kapışması" perde sahnesi: yan görünümlü sokak, takım başına bir dövüşçü ve can çubuğu. Hareketler GSAP ile
// (atılma, sıçrama, dönüş, savrulma, kamera sarsıntısı). Kan yok; yenilen yere serilir, yıldız döner. Kavga görselleri
// (kavga-N-poz.webp, arka-sokak.webp) yoksa öğrenci karakterleri ve sahne zemini, o da yoksa emoji kullanılır.
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { HAMLE_BILGISI, type Dovuscu, type KavgaDurumu } from '../lib/kavga'
import { takimBilgisi } from '../lib/takim'
import { useOyunSesi, sesCal } from '../lib/ses'
import { useSahne } from '../lib/katmanlar'
import Gorsel, { arkaPlan, gorselAdresi } from './Gorsel'
import Konfeti from './Konfeti'
import UiGorsel, { OyunKapagi, TakimAmblemi } from './UiGorsel'
import { OYUNLAR } from '../lib/oyun'

type Poz = 'bekle' | 'yumruk' | 'tekme' | 'salto' | 'yere' | 'zafer'
const POZ_EMOJI: Record<Poz, string> = { bekle: '🧍', yumruk: '🥊', tekme: '🦵', salto: '🤸', yere: '😵', zafer: '🙌' }

/** Yedek karakterler: takım başına bir öğrenci ve her hareket için en yakın pozu */
const YEDEK_KARAKTER = [1, 4, 6]
const YEDEK_POZ: Record<Poz, string | undefined> = { bekle: undefined, yumruk: 'cek', tekme: 'kos', salto: 'sevin', yere: 'dus', zafer: 'sevin' }

function Dovusucu({ takim, poz }: { takim: number; poz: Poz }) {
  const [yok, setYok] = useState<string | null>(null)
  const ad = `kavga-${takim}-${poz}.webp`
  if (yok !== ad) return <img src={gorselAdresi(ad)} alt="" className="h-full w-full object-contain object-bottom select-none" draggable={false} onError={() => setYok(ad)} />
  return (
    <Gorsel
      ad={`ogrenci-${YEDEK_KARAKTER[takim - 1] ?? 1}.webp`}
      poz={YEDEK_POZ[poz]}
      emoji={POZ_EMOJI[poz]}
      className="h-full w-full object-bottom drop-shadow-2xl"
      emojiClass="text-[clamp(3rem,14vh,9rem)] leading-none drop-shadow-2xl"
    />
  )
}

function pozu(d: Dovuscu, vuruyor: boolean, kazanan: boolean): Poz {
  if (d.yerde) return 'yere'
  if (kazanan) return 'zafer'
  return vuruyor && d.hamle && !d.kalkti ? d.hamle : 'bekle'
}

export default function KavgaSahnesi({ d, soru, toplam, bekleyen = 0, kucult }: { d: KavgaDurumu; soru?: number; toplam?: number; bekleyen?: number; kucult: () => void }) {
  const katman = useSahne('oyun')
  useOyunSesi(soru ?? d.oynanan, false, true, 'kavga')
  const alan = useRef<HTMLDivElement>(null)
  const kutular = useRef(new Map<number, HTMLDivElement>())
  const [vuruyor, setVuruyor] = useState(false)
  const oynanan = useRef(d.oynanan)
  const imza = d.dovusculer.map((x) => `${x.can}|${x.hamle}|${x.hedef}`).join(',')
  const sonImza = useRef(imza)
  const bitti = toplam !== undefined && d.oynanan >= toplam && d.oynanan > 0

  // Yeni hamleler geldikçe (soru açılınca ve atışlar ulaştıkça) dövüş canlandırılır
  useEffect(() => {
    if (imza === sonImza.current) return
    const yeniSoru = d.oynanan !== oynanan.current
    sonImza.current = imza
    oynanan.current = d.oynanan
    const vuranlar = d.dovusculer.filter((x) => x.hamle && x.hedef && !x.kalkti)
    if (vuranlar.length === 0 || (!yeniSoru && vuruyor)) return
    setVuruyor(true)
    const cizgi = gsap.timeline({ onComplete: () => setVuruyor(false) })
    vuranlar.forEach((v, i) => {
      const ak = kutular.current.get(v.takim)
      const bk = v.hedef ? kutular.current.get(v.hedef) : null
      // Yalnız karakter hareket eder; renk çizgisi ve etiket yerinde kalır
      const a = ak?.querySelector('[data-hareket]')
      const b = bk?.querySelector('[data-hareket]')
      if (!ak || !bk || !a || !b) return
      const fark = (bk.offsetLeft - ak.offsetLeft) * 0.62
      const t = i * 0.55
      cizgi.to(a, { x: fark, y: v.hamle === 'salto' ? '-42%' : v.hamle === 'tekme' ? '-22%' : 0, rotation: v.hamle === 'salto' ? (fark > 0 ? 360 : -360) : 0, duration: 0.45, ease: 'power2.in' }, t)
      cizgi.call(() => sesCal('vurus'), [], t + 0.45)
      cizgi.to(b, { x: fark > 0 ? 28 : -28, duration: 0.08, yoyo: true, repeat: 3 }, t + 0.45)
      const yildiz = bk.querySelector('[data-yildiz]')
      if (yildiz && !v.bosa) cizgi.fromTo(yildiz, { opacity: 1, scale: 0.5 }, { opacity: 0, scale: 1.3, duration: 0.7, ease: 'power1.out', immediateRender: false }, t + 0.45)
      if (alan.current) cizgi.to(alan.current, { x: 10, duration: 0.05, yoyo: true, repeat: 5, clearProps: 'x' }, t + 0.45)
      cizgi.to(a, { x: 0, y: 0, rotation: 0, duration: 0.4, ease: 'power1.out' }, t + 0.75)
    })
    return () => {
      cizgi.progress(1).kill()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imza, d.oynanan])

  const kazanan = bitti ? d.siralama[0]?.takim : undefined
  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-5 gap-3">
      {kazanan && <Konfeti adet={60} />}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold">
          <OyunKapagi oyun="kavga" boyut={40} className="mr-2" />
          {OYUNLAR.kavga.ad}
        </h2>
        {toplam !== undefined && (
          <span className="text-sm text-slate-300">
            Biten soru {soru ?? d.oynanan} / {toplam}
          </span>
        )}
        {bekleyen > 0 && <span className="text-sm font-bold text-ze-yellow">{bekleyen} kişi hamle seçiyor…</span>}
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>
      <ul className="grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${d.dovusculer.length}, minmax(0, 1fr))` }} aria-label="Takım canları">
        {d.dovusculer.map((x) => {
          const b = takimBilgisi(x.takim)
          return (
            <li key={x.takim} className="cam-panel rounded-2xl p-2 sm:p-3 space-y-1" data-dovuscu={x.takim} data-can={x.can}>
              <p className="flex items-baseline justify-between gap-2 font-display font-extrabold text-xs sm:text-2xl">
                <span className={`truncate ${b.yazi}`}>
                  <TakimAmblemi no={x.takim} boyut="1.25em" /> {b.ad}
                </span>
                <span className="font-mono tabular-nums whitespace-nowrap">
                  <UiGorsel ad="enerji-kalp" boyut={22} className="max-xl:!hidden" /> {x.can}
                </span>
              </p>
              <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full transition-[width] duration-700" style={{ width: `${x.can}%`, background: b.hex }} />
              </div>
              <p className="text-[11px] sm:text-sm text-slate-300 truncate">
                {x.uye} kişi{x.kombo > 1 ? ` · 🔥 ${x.kombo}'lü kombo` : ''}
                {x.alinan > 0 ? ` · −${x.alinan}` : ''}
                {x.kalkti ? ' · ayağa kalktı!' : ''}
              </p>
            </li>
          )
        })}
      </ul>
      <div ref={alan} data-denetim="oyun-alani" className="relative flex-1 min-h-0 rounded-3xl overflow-hidden border border-white/10" style={arkaPlan('arka-sokak.webp', `url("${gorselAdresi('arka-arena.webp')}"), linear-gradient(180deg, #312e81, #1e293b)`)}>
        <div className="absolute inset-x-0 bottom-[8%] h-[70%] flex items-end justify-around px-[4%]">
          {d.dovusculer.map((x, i) => {
            const b = takimBilgisi(x.takim)
            const poz = pozu(x, vuruyor, kazanan === x.takim)
            // Sağ yarıdaki dövüşçü sola bakar
            const ters = i >= Math.ceil(d.dovusculer.length / 2)
            return (
              <div key={x.takim} ref={(e) => void (e ? kutular.current.set(x.takim, e) : kutular.current.delete(x.takim))} className="relative h-full w-[26%] flex flex-col items-center justify-end">
                {x.yerde && (
                  <span className="absolute top-[34%] z-10 w-[55%] animate-pulse" aria-hidden>
                    <Gorsel ad="kavga-yildiz.webp" emoji="💫" className="w-full" emojiClass="block text-center text-3xl sm:text-5xl" />
                  </span>
                )}
                {/* İsabet anında hedefin üstünde kısa süre yıldız belirir */}
                <img data-yildiz src={gorselAdresi('kavga-yildiz.webp')} alt="" className="absolute top-[30%] z-10 w-[70%] opacity-0 pointer-events-none" onError={(e) => (e.currentTarget.hidden = true)} />
                <div data-hareket className="h-[72%] w-full">
                  <div className={`h-full w-full flex items-end justify-center ${ters ? '-scale-x-100' : ''} ${poz === 'bekle' ? 'karakter-canli' : ''}`} data-poz={poz}>
                    <Dovusucu takim={x.takim} poz={poz} />
                  </div>
                </div>
                <span className="h-2 w-[70%] rounded-full blur-[2px]" style={{ background: b.hex }} aria-hidden />
                <p className="mt-1 whitespace-nowrap rounded-full bg-slate-950/85 px-3 py-0.5 text-xs sm:text-base font-bold" data-denetim="etiket">
                  <TakimAmblemi no={x.takim} /> {x.yerde ? 'yerde' : x.hamle && !x.kalkti ? `${HAMLE_BILGISI[x.hamle].ad}${x.bosa ? ', boşa gitti' : ''}` : 'hazır'}
                </p>
              </div>
            )
          })}
        </div>
        {d.oynanan === 0 && <p className="absolute left-1/2 -translate-x-1/2 top-3 w-max max-w-[94%] text-center rounded-full bg-slate-950/85 px-4 py-1.5 text-sm sm:text-lg font-bold">Doğru bilen telefonundan hamlesini seçer</p>}
      </div>
    </div>
  )
}
