// Ses laboratuvarı (gizli sayfa, #/ses-lab): her efekt ve müzik tarzının eskisi ile yenisi yan yana dinlenir, hoca seçer.
// Yeni sesler seçim yapılana kadar oyunlarda kullanılmaz. "Sesleri ölç" her yeni sesi çevrimdışı çizip denetler.
import { useEffect, useRef, useState } from 'react'
import { oku, sakla } from '../lib/cihaz'
import { type Ses, sesAcikMi, sesAyarla, sesCal, muzikAcikMi, muzikAyarla, useMuzik, useSesDuzeyi } from '../lib/ses'
import type { OyunAnahtari } from '../lib/oyun'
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
/** Eski müzik oyun adıyla seçilir; boş olan tarzlarda eskiden varsayılan döngü çalıyordu */
const ESKI_OYUN: Partial<Record<TarzAdi, OyunAnahtari>> = { yaris: 'halat', orman: 'orman', gerilim: 'zombi', savas: 'kale', zirve: 'merdiven', odak: 'nisan', macera: 'ejderha' }
const SECIM_ANAHTARI = 'amfi_ses_secim'

type Secim = Record<string, 'eski' | 'yeni'>
interface Olcum {
  ad: string
  doruk: number
  sure: number
}

function EskiMuzik({ oyun }: { oyun?: OyunAnahtari }) {
  useMuzik(true, oyun)
  return null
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

function Satir({ anahtar, etiket, secili, sec, eskiCal, yeniCal, calanEski, calanYeni }: { anahtar: string; etiket: string; secili?: 'eski' | 'yeni'; sec: (ad: string, v: 'eski' | 'yeni') => void; eskiCal: () => void; yeniCal: () => void; calanEski?: boolean; calanYeni?: boolean }) {
  return (
    <li className="glass-panel rounded-2xl p-3 flex flex-wrap items-center gap-2" data-ses={anahtar}>
      <span className="flex-1 min-w-[9rem] font-bold text-sm">{etiket}</span>
      <button className={calanEski ? 'parlak-buton rounded-xl px-3 py-2 text-sm font-bold' : 'ikincil-buton'} onClick={eskiCal}>
        {calanEski ? '⏹ Eski' : '▶ Eski'}
      </button>
      <button className={calanYeni ? 'parlak-buton rounded-xl px-3 py-2 text-sm font-bold' : 'ikincil-buton'} onClick={yeniCal}>
        {calanYeni ? '⏹ Yeni' : '▶ Yeni'}
      </button>
      <span className="flex items-center gap-2 text-xs" role="radiogroup" aria-label={`${etiket} seçimi`}>
        {(['eski', 'yeni'] as const).map((v) => (
          <label key={v} className="flex items-center gap-1 min-h-10 px-1">
            <input type="radio" name={anahtar} checked={secili === v} onChange={() => sec(anahtar, v)} />
            {v === 'eski' ? 'Eski kalsın' : 'Yeni olsun'}
          </label>
        ))}
      </span>
    </li>
  )
}

export default function SesLab() {
  const [duzey, setDuzey] = useSesDuzeyi()
  const [eski, setEski] = useState<TarzAdi | null>(null)
  const [yeni, setYeni] = useState<TarzAdi | null>(null)
  const [geriSayim, setGeriSayim] = useState<number | null>(null)
  const [secim, setSecim] = useState<Secim>(() => {
    try {
      return JSON.parse(oku(SECIM_ANAHTARI) ?? '{}') as Secim
    } catch {
      return {}
    }
  })
  const [kopyalandi, setKopyalandi] = useState(false)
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
  // Eski sesler ayardan kapalıysa dinlenemez
  useEffect(() => {
    if (!sesAcikMi()) sesAyarla(true)
    if (!muzikAcikMi()) muzikAyarla(true)
  }, [])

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

  function muzik(tarz: TarzAdi, hangisi: 'eski' | 'yeni') {
    const calisiyor = hangisi === 'eski' ? eski === tarz : yeni === tarz
    yeniDurdur()
    setEski(null)
    if (calisiyor) return
    if (hangisi === 'eski') setEski(tarz)
    else {
      calan.current = muzikCal(m(), TARZLAR[tarz])
      setYeni(tarz)
    }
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

  function sec(ad: string, v: 'eski' | 'yeni') {
    const s = { ...secim, [ad]: v }
    setSecim(s)
    setKopyalandi(false)
    sakla(SECIM_ANAHTARI, JSON.stringify(s))
  }

  const secimMetni = () => {
    const l = [...EFEKT_ADLARI.map(([a, e]) => [a, e] as [string, string]), ...Object.values(TARZLAR).map((t) => [`muzik:${t.ad}`, `Müzik, ${t.etiket}`] as [string, string])]
    return 'Ses seçimlerim:\n' + l.map(([a, e]) => `- ${e}: ${secim[a] ?? 'seçmedim'}`).join('\n')
  }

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
      {eski && <EskiMuzik key={eski} oyun={ESKI_OYUN[eski]} />}
      <header className="space-y-2">
        <h1 className="font-display font-extrabold text-2xl">Ses laboratuvarı</h1>
        <p className="text-sm text-slate-300">Her sesin eskisini ve yenisini dinle, hangisini istediğini işaretle. Sonra “Seçimleri kopyala” de ve metni gönder. Yeni sesler oyunlara henüz bağlı değil.</p>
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
            <Satir key={ad} anahtar={ad} etiket={etiket} secili={secim[ad]} sec={sec} eskiCal={() => sesCal(ad)} yeniCal={() => void yeniEfekt(m(), ad)} />
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">Müzik</h2>
        <div className="flex flex-wrap gap-2">
          <button className="ikincil-buton" disabled={!yeni || geriSayim !== null} onClick={() => setGeriSayim(5)}>
            {geriSayim !== null ? `Son ${geriSayim} saniye` : '⏱ Yeni müzikte son 5 saniyeyi dene'}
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
            <Satir key={t.ad} anahtar={`muzik:${t.ad}`} etiket={t.etiket} secili={secim[`muzik:${t.ad}`]} sec={sec} calanEski={eski === t.ad} calanYeni={yeni === t.ad} eskiCal={() => muzik(t.ad, 'eski')} yeniCal={() => muzik(t.ad, 'yeni')} />
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <button
          className="parlak-buton rounded-2xl px-5 py-3 font-bold w-full"
          onClick={() => void navigator.clipboard?.writeText(secimMetni()).then(() => setKopyalandi(true), () => {})}
        >
          {kopyalandi ? '✓ Kopyalandı' : 'Seçimleri kopyala'}
        </button>
        <textarea readOnly aria-label="Seçimlerin metni" className="ze-input w-full h-32 p-3 text-xs font-mono" value={secimMetni()} />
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
