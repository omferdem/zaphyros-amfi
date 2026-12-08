import Gorsel from './Gorsel'
import { useCallback, useEffect, useRef, useState } from 'react'
import { EN_COK_UCAN, useTepkiDinle, type Tepki } from '../lib/tepki'
import UiGorsel from './UiGorsel'
import { TEPKI_GORSELI } from '../lib/uiGorsel'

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

const HOCA_POZLARI = [
  ['normal', '🧑‍🏫'],
  ['mutlu', '😊'],
  ['ziplar', '🥳'],
] as const

/**
 * Perde: öğrencilerin emojileri alttan yukarı kıvrımlı bir yolda yükselip solar. ❤️ sağ alttaki hoca karakterine uçar;
 * hoca büyüyüp sevinçle hoplar, kalpler üst üste gelirse havada dönerek zıplar; kalp ona varınca etrafa kalp saçılır.
 * Aynı anda en çok 25 emoji uçar, fazlası "×N" olarak birleşir.
 */
export default function TepkiKatmani({ oturum, etkin, ayar }: { oturum: string; etkin: boolean; ayar?: (acik: boolean) => void }) {
  const [ucanlar, setUcanlar] = useState<Ucan[]>([])
  const [hocaDurumu, setHocaDurumu] = useState<'sakin' | 'gulumse' | 'ziplar'>('sakin')
  const sayac = useRef(0)
  const kalpler = useRef<number[]>([])
  const hocaZamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sevincBitisi = useRef(0)
  // Hocaya varan son kalp: her varışta etrafa yeniden kalp saçılır
  const [patlama, setPatlama] = useState(0)

  const geldi = useCallback((emoji: Tepki) => {
    const id = ++sayac.current
    const sure = 4.2 + Math.random() * 1.6
    if (emoji === '❤️') {
      const simdi = Date.now()
      kalpler.current = [...kalpler.current.filter((t) => simdi - t < 4000), simdi]
      setHocaDurumu(kalpler.current.length >= 3 ? 'ziplar' : 'gulumse')
      // Sevinç kalp ona varana kadar ve biraz sonrasına sürer
      sevincBitisi.current = Math.max(sevincBitisi.current, simdi + sure * 1000 + 1600)
      if (hocaZamanlayici.current) clearTimeout(hocaZamanlayici.current)
      hocaZamanlayici.current = setTimeout(() => setHocaDurumu('sakin'), sevincBitisi.current - simdi)
      setTimeout(() => setPatlama(id), sure * 920)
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
  }, [])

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
  return (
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
      <div className={`fixed bottom-28 w-16 h-16 text-4xl select-none hoca hoca-${hocaDurumu}`} style={{ right: 'calc(var(--perde-sag, 0px) + 12px)' }} title="Hoca" data-hoca={hocaDurumu}>
        <span className="hoca-golge" />
        {/* Üç poz üst üste yüklü durur: zıplarken yerde "mutlu", havada "zıplar" gecikmesiz değişir */}
        <div className="hoca-govde">
          {HOCA_POZLARI.map(([poz, emoji]) => (
            <span key={poz} className={`hoca-poz hoca-poz-${poz}`}>
              <Gorsel ad="hoca.webp" poz={poz} emoji={emoji} className="w-full h-full" emojiClass="text-4xl" />
            </span>
          ))}
        </div>
        {hocaDurumu !== 'sakin' && patlama > 0 && (
          <span key={patlama} className="hoca-kalpler">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ ['--a' as string]: `${-100 + i * 25}deg`, animationDelay: `${(i % 3) * 0.07}s` }}>
                ❤️
              </span>
            ))}
          </span>
        )}
      </div>
    </div>
  )
}
