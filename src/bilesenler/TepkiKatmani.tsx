import { useCallback, useEffect, useRef, useState } from 'react'
import { EN_COK_UCAN, useTepkiDinle, type Tepki } from '../lib/tepki'
import UiGorsel from './UiGorsel'
import { TEPKI_GORSELI } from '../lib/uiGorsel'
import HocaCicek from './HocaCicek'
import HocaGorseli from './HocaGorseli'

interface Ucan {
  id: number
  emoji: Tepki
  /** Başlangıç yatay konumu (%) ve yolun savrulma miktarları (vw) */
  x: number
  s1: number
  s2: number
  sure: number
  /** Birleşmiş emoji sayısı ("×4") */
  adet: number
  kalp: boolean
}

type HocaDurumu = 'sakin' | 'gulumse' | 'ziplar' | 'selam' | 'dusun' | 'gul' | 'saskin' | 'onay'

/** Kalp dışındaki tepkilerde hocanın hâli */
const TEPKI_HALI: Partial<Record<Tepki, HocaDurumu>> = { '👏': 'selam', '🤔': 'dusun', '😂': 'gul', '😮': 'saskin', '👍': 'onay' }

const HOCA_BALONU: Partial<Record<HocaDurumu, string>> = { selam: '🙏', dusun: '💭', gul: '😄', saskin: '❗', onay: '👍' }

/** Her hâlde görünen poz: eldeki üç görselden biri */
const HOCA_POZU: Record<HocaDurumu, 'normal' | 'mutlu' | 'ziplar'> = { sakin: 'normal', gulumse: 'mutlu', ziplar: 'ziplar', selam: 'mutlu', dusun: 'normal', gul: 'mutlu', saskin: 'normal', onay: 'mutlu' }

const HOCA_POZLARI = [
  ['normal', '🧑‍🏫'],
  ['mutlu', '😊'],
  ['ziplar', '🥳'],
] as const

/** Bir derste bu kadar kalp gelince hoca ekranın ortasında çiçek sunar (ders başına bir kez) */
const CICEK_KALBI = 50

/**
 * Perde: öğrencilerin emojileri alttan yukarı kıvrımlı bir yolda yükselip solar. ❤️ sağ alttaki hoca karakterine uçar;
 * hoca büyüyüp sevinçle hoplar, kalpler üst üste gelirse havada dönerek zıplar; kalp ona varınca etrafa kalp saçılır.
 * Öteki tepkilere de karşılık verir (alkışa selam, 🤔 düşünme, 😂 gülme, 😮 şaşırma, 👍 baş sallama).
 * Aynı anda en çok 25 emoji uçar, fazlası "×N" olarak birleşir.
 */
export default function TepkiKatmani({ oturum, etkin, beklet = false, ayar }: { oturum: string; etkin: boolean; /** Soru süresi işlerken çiçek sahnesi açılmaz */ beklet?: boolean; ayar?: (acik: boolean) => void }) {
  const [ucanlar, setUcanlar] = useState<Ucan[]>([])
  const [hocaDurumu, setHocaDurumu] = useState<HocaDurumu>('sakin')
  const sayac = useRef(0)
  const kalpler = useRef<number[]>([])
  const hocaZamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sevincBitisi = useRef(0)
  const tepkiBitisi = useRef(0)
  // Hocaya varan son kalp: her varışta etrafa yeniden kalp saçılır
  const [patlama, setPatlama] = useState(0)
  // Dersteki toplam kalp; sayfa yenilense de kaybolmaz
  const [kalpSayisi, setKalpSayisi] = useState(() => Number(localStorage.getItem(`zapedu_kalp_${oturum}`)) || 0)
  const [cicek, setCicek] = useState(false)

  const hocaYap = useCallback((durum: HocaDurumu, ms: number) => {
    setHocaDurumu(durum)
    if (hocaZamanlayici.current) clearTimeout(hocaZamanlayici.current)
    hocaZamanlayici.current = setTimeout(() => setHocaDurumu('sakin'), ms)
  }, [])

  const geldi = useCallback(
    (emoji: Tepki) => {
      const id = ++sayac.current
      const sure = 4.2 + Math.random() * 1.6
      const simdi = Date.now()
      const hal = TEPKI_HALI[emoji]
      if (emoji === '❤️') {
        kalpler.current = [...kalpler.current.filter((t) => simdi - t < 4000), simdi]
        // Sevinç kalp ona varana kadar ve biraz sonrasına sürer
        sevincBitisi.current = Math.max(sevincBitisi.current, simdi + sure * 1000 + 1600)
        hocaYap(kalpler.current.length >= 3 ? 'ziplar' : 'gulumse', sevincBitisi.current - simdi)
        setTimeout(() => setPatlama(id), sure * 920)
        setKalpSayisi((n) => n + 1)
      } else if (hal && simdi >= sevincBitisi.current && simdi >= tepkiBitisi.current) {
        // Kalp sevinci önceliklidir; başlayan bir tepki bitmeden yenisi onu kesmez
        tepkiBitisi.current = simdi + 2600
        hocaYap(hal, 2600)
      }
      setUcanlar((liste) => {
        // Kalabalıkta aynı emoji birleşir: en yeni uçanın sayısı artar
        if (liste.length >= EN_COK_UCAN) {
          const i = liste.map((u) => u.emoji).lastIndexOf(emoji)
          if (i >= 0) return liste.map((u, j) => (j === i ? { ...u, adet: u.adet + 1 } : u))
          return liste
        }
        const kalp = emoji === '❤️'
        return [
          ...liste,
          { id, emoji, x: 8 + Math.random() * 70, s1: (Math.random() - 0.5) * 18, s2: (Math.random() - 0.5) * 18, sure, adet: 1, kalp },
        ]
      })
      setTimeout(() => setUcanlar((l) => l.filter((u) => u.id !== id)), 6200)
    },
    [hocaYap],
  )

  useEffect(() => {
    if (kalpSayisi > 0) localStorage.setItem(`zapedu_kalp_${oturum}`, String(kalpSayisi))
  }, [kalpSayisi, oturum])

  const cicekHakki = kalpSayisi >= CICEK_KALBI
  useEffect(() => {
    if (!cicekHakki || !etkin || beklet || localStorage.getItem(`zapedu_cicek_${oturum}`)) return
    // Elli kalp hocaya ulaşsın, sonra sahne açılsın
    const t = setTimeout(() => {
      localStorage.setItem(`zapedu_cicek_${oturum}`, '1')
      setCicek(true)
    }, 4500)
    return () => clearTimeout(t)
  }, [cicekHakki, etkin, beklet, oturum])
  useEffect(() => {
    if (!cicek) return
    const t = setTimeout(() => setCicek(false), 11000)
    return () => clearTimeout(t)
  }, [cicek])

  // Kanal her zaman dinlenir ki kumandadan "aç" komutu kapalıyken de alınsın; kapalıyken gelen emojiler yok sayılır
  const etkinRef = useRef(etkin)
  etkinRef.current = etkin
  useTepkiDinle(oturum, true, (t) => etkinRef.current && geldi(t), ayar)
  useEffect(
    () => () => {
      if (hocaZamanlayici.current) clearTimeout(hocaZamanlayici.current)
    },
    [],
  )
  if (!etkin) return null
  const poz = HOCA_POZU[hocaDurumu]
  const balon = HOCA_BALONU[hocaDurumu]
  const seviniyor = hocaDurumu === 'gulumse' || hocaDurumu === 'ziplar'
  return (
    <>
      <div className="fixed inset-0 z-30 pointer-events-none overflow-hidden" aria-hidden>
        {ucanlar.map((u) => (
          <span
            key={u.id}
            className={u.kalp ? 'tepki-kalp' : 'tepki-yol'}
            style={{ left: `${u.x}%`, animationDuration: `${u.sure}s`, ['--s1' as string]: `${u.s1}vw`, ['--s2' as string]: `${u.s2}vw`, ['--x0' as string]: `${u.x}vw` }}
          >
            <UiGorsel ad={TEPKI_GORSELI[u.emoji]} boyut="1.35em" />
            {u.adet > 1 && <b className="text-sm align-top text-white bg-black/50 rounded-full px-1.5 ml-0.5">×{u.adet}</b>}
          </span>
        ))}
      </div>
      {/* Telefon ekranında şıkların üstüne binerdi; dar ve kısa ekranda çizilmez.
          Sakinken oyun panellerinin arkasında bekler; tepki verirken öne çıkar ki görünsün */}
      {!cicek && (
          <div aria-hidden className={`fixed max-sm:hidden kisa-ekranda-gizle bottom-28 w-24 h-24 text-5xl select-none pointer-events-none ${hocaDurumu === 'sakin' ? 'z-30' : 'z-[46]'} hoca hoca-${hocaDurumu}`} style={{ right: 'calc(var(--perde-sag, 0px) - 10px)' }} title="Hoca" data-hoca={hocaDurumu}>
            <span className="hoca-golge" />
            {/* Üç poz üst üste yüklü durur: zıplarken yerde "mutlu", havada "zıplar" gecikmesiz değişir */}
            <div className="hoca-govde">
              {HOCA_POZLARI.map(([ad, emoji]) => (
                <span key={ad} className={`hoca-poz hoca-poz-${ad} ${ad === poz ? 'hoca-poz-acik' : ''}`}>
                  <HocaGorseli poz={ad} emoji={emoji} className="w-full h-full" emojiClass="text-5xl" />
                </span>
              ))}
            </div>
            {balon && <span className="hoca-balon">{balon}</span>}
            {seviniyor && patlama > 0 && (
              <span key={patlama} className="hoca-kalpler">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} style={{ ['--a' as string]: `${-100 + i * 25}deg`, animationDelay: `${(i % 3) * 0.07}s` }}>
                    ❤️
                  </span>
                ))}
              </span>
            )}
          </div>
      )}
      {cicek && <HocaCicek kalp={CICEK_KALBI} />}
    </>
  )
}
