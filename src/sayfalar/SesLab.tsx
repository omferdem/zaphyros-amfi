// Ses laboratuvarı (gizli sayfa, #/ses-lab): oyunlarda çalan efektler ve müzik tarzları tek tek dinlenir. "Sesleri ölç" her
// sesi çevrimdışı çizip denetler (sessiz mi, patlıyor mu, efekt kaç saniye).
import { useEffect, useRef, useState } from 'react'
import { type Ses, useSesDuzeyi } from '../lib/ses'
import { type Motor, motorKur } from '../lib/ses2/motor'
import { yeniEfekt } from '../lib/ses2/efektler'
import { type Calan, muzikAdimiCal, muzikCal, stinger } from '../lib/ses2/calar'
import { TARZLAR, type TarzAdi } from '../lib/ses2/muzik'

const EFEKT_ADLARI: [Ses, string][] = [
  ['dogru', 'Doğru cevap'],
  ['yanlis', 'Yanlış cevap'],
  ['geri', 'Geri sayım'],
  ['sure_bitti', 'Süre bitti'],
  ['baslat', 'Soru başlıyor'],
  ['zafer', 'Zafer'],
  ['yenilgi', 'Yenilgi'],
  ['alkis', 'Alkış'],
  ['tik', 'Tık'],
  ['whoosh', 'Süpürme'],
  ['vurus', 'Vuruş'],
  ['kukreme', 'Ejderha kükremesi'],
  ['kurt', 'Kurt uluması'],
  ['roket', 'Roket'],
  ['dusus', 'Düşüş'],
]
interface Olcum {
  ad: string
  doruk: number
  sure: number
}

/** Sesi çevrimdışı çizer; en yüksek genliği ve duyulan son anı döndürür */
async function olc(ad: string, saniye: number, ciz: (m: Motor) => void): Promise<Olcum> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * saniye), 44100)
  ciz(motorKur(ctx, 0.8))
  const b = await ctx.startRendering()
  let doruk = 0
  let son = 0
  for (let k = 0; k < b.numberOfChannels; k++) {
    const v = b.getChannelData(k)
    for (let i = 0; i < v.length; i++) {
      const x = Math.abs(v[i])
      if (x > doruk) doruk = x
      if (x > 0.004 && i > son) son = i
    }
  }
  return { ad, doruk: Math.round(doruk * 1000) / 1000, sure: Math.round((son / 44100) * 100) / 100 }
}

function Satir({ anahtar, etiket, cal, calan }: { anahtar: string; etiket: string; cal: () => void; calan?: boolean }) {
  return (
    <li className="glass-panel rounded-2xl p-3 flex items-center gap-2" data-ses={anahtar}>
      <span className="flex-1 min-w-0 font-bold text-sm">{etiket}</span>
      <button className={calan ? 'parlak-buton rounded-xl px-3 py-2 text-sm font-bold' : 'ikincil-buton'} onClick={cal}>
        {calan ? '⏹ Durdur' : '▶ Çal'}
      </button>
    </li>
  )
}

export default function SesLab() {
  const [duzey, setDuzey] = useSesDuzeyi()
  const [yeni, setYeni] = useState<TarzAdi | null>(null)
  const [geriSayim, setGeriSayim] = useState<number | null>(null)
  const [olcumler, setOlcumler] = useState<Olcum[] | null>(null)
  const [olculuyor, setOlculuyor] = useState(false)
  const motor = useRef<Motor | null>(null)
  const calan = useRef<Calan | null>(null)

  const m = () => {
    if (!motor.current) motor.current = motorKur(new AudioContext(), duzey / 100)
    void (motor.current.ctx as AudioContext).resume()
    return motor.current
  }
  useEffect(() => motor.current?.anaDuzey(duzey / 100), [duzey])
  function yeniDurdur() {
    calan.current?.durdur()
    calan.current = null
    // Planlanmış notalar da sussun diye bağlam kapatılır
    if (motor.current) void (motor.current.ctx as AudioContext).close()
    motor.current = null
    setYeni(null)
    setGeriSayim(null)
  }
  useEffect(() => () => yeniDurdur(), [])

  function muzik(tarz: TarzAdi) {
    const calisiyor = yeni === tarz
    yeniDurdur()
    if (calisiyor) return
    calan.current = muzikCal(m(), TARZLAR[tarz])
    setYeni(tarz)
  }

  // Son 5 saniye: tempo artar, geri sayım çalar, ardından zil ve sonuç vurgusu
  useEffect(() => {
    if (geriSayim === null) return
    calan.current?.kalanAyarla(geriSayim)
    if (geriSayim > 0) {
      yeniEfekt(m(), 'geri')
      const t = setTimeout(() => setGeriSayim(geriSayim - 1), 1000)
      return () => clearTimeout(t)
    }
    yeniEfekt(m(), 'sure_bitti')
    const t = setTimeout(() => {
      stinger(m(), true)
      setGeriSayim(null)
      calan.current?.kalanAyarla(null)
    }, 1200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geriSayim])

  async function olcumYap() {
    setOlculuyor(true)
    const l: Olcum[] = []
    for (const [ad] of EFEKT_ADLARI) l.push(await olc(ad, 4, (mm) => void yeniEfekt(mm, ad, 0.02)))
    for (const t of Object.values(TARZLAR))
      l.push(
        await olc(`muzik:${t.ad}`, 12, (mm) => {
          const adimSn = 60 / t.bpm / 4
          for (let i = 0; i * adimSn < 11; i++) muzikAdimiCal(mm, t, i, 0.02 + i * adimSn, adimSn, false)
        }),
      )
    l.push(await olc('stinger:dogru', 3, (mm) => void stinger(mm, true, 0.02)))
    l.push(await olc('stinger:yanlis', 3, (mm) => void stinger(mm, false, 0.02)))
    setOlcumler(l)
    setOlculuyor(false)
  }

  return (
    <main className="min-h-screen p-4 max-w-3xl mx-auto space-y-5">
      <header className="space-y-2">
        <h1 className="font-display font-extrabold text-2xl">Ses laboratuvarı</h1>
        <p className="text-sm text-slate-300">Oyunlarda çalan sesler ve müzikler. Beğenmediğin sesi not al.</p>
        <label className="flex items-center gap-3 text-sm">
          Ses düzeyi
          <input type="range" min={0} max={100} value={duzey} onChange={(e) => setDuzey(Number(e.target.value))} className="flex-1" />
          <span className="w-10 text-right tabular-nums">{duzey}</span>
        </label>
      </header>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">Efektler</h2>
        <ul className="space-y-2">
          {EFEKT_ADLARI.map(([ad, etiket]) => (
            <Satir key={ad} anahtar={ad} etiket={etiket} cal={() => void yeniEfekt(m(), ad)} />
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">Müzik</h2>
        <div className="flex flex-wrap gap-2">
          <button className="ikincil-buton" disabled={!yeni || geriSayim !== null} onClick={() => setGeriSayim(5)}>
            {geriSayim !== null ? `Son ${geriSayim} saniye` : '⏱ Müzikte son 5 saniyeyi dene'}
          </button>
          <button className="ikincil-buton" onClick={() => stinger(m(), true)}>
            Sonuç vurgusu: çoğu bildi
          </button>
          <button className="ikincil-buton" onClick={() => stinger(m(), false)}>
            Sonuç vurgusu: çoğu bilemedi
          </button>
        </div>
        <ul className="space-y-2">
          {Object.values(TARZLAR).map((t) => (
            <Satir key={t.ad} anahtar={`muzik:${t.ad}`} etiket={t.etiket} calan={yeni === t.ad} cal={() => muzik(t.ad)} />
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <button className="ikincil-buton" disabled={olculuyor} onClick={() => void olcumYap()}>
          {olculuyor ? 'Ölçülüyor…' : 'Sesleri ölç (denetim)'}
        </button>
        {olcumler && (
          <table className="text-xs w-full" data-denetim="olcum">
            <tbody>
              {olcumler.map((o) => (
                <tr key={o.ad} data-olcum={o.ad} data-doruk={o.doruk} data-sure={o.sure}>
                  <td>{o.ad}</td>
                  <td className="text-right">doruk {o.doruk}</td>
                  <td className="text-right">{o.sure} sn</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  )
}
