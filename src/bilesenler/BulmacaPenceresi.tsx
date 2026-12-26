import { useEffect, useMemo, useState } from 'react'
import { sorulariGetir } from '../lib/akis'
import { EN_AZ_KELIME, EN_COK_KELIME, KELIME_SAYILARI, KELIME_SURELERI, haftaninKelimeleri, izgaraKur, satirlardanKelimeler, type Izgara } from '../lib/bulmaca'
import { CENGEL_SURELERI, CENGEL_TAKIMLARI } from '../lib/cengel'
import { adaGoreHafta } from '../lib/gecis'
import { useSahne } from '../lib/katmanlar'
import { paketAdi } from '../lib/paket'
import type { Soru } from '../lib/tipler'

const secili = 'border-emerald-300 bg-emerald-500/25 font-bold'
const bos = 'border-white/10 bg-white/5 hover:bg-white/10'

/** "Kare bulmaca" ayarı: hangi haftanın kelimeleri, kaç kelime, kelime başına süre. Kelimeler listelenmez: pencere perdede açılır. */
export default function BulmacaPenceresi({ icerikId, hafta, baslat, kapat }: { icerikId: string; hafta: number | null; baslat: (z: Izgara, sureSn: number, cengel?: boolean, takimSayisi?: number) => Promise<void>; kapat: () => void }) {
  const katman = useSahne('menu')
  const [sorular, setSorular] = useState<Soru[] | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [secim, setSecim] = useState<string>(hafta === null ? 'hepsi' : String(hafta))
  const [cengel, setCengel] = useState(false)
  const [adet, setAdet] = useState(8)
  const [sure, setSure] = useState(45)
  const [cengelSure, setCengelSure] = useState(300)
  const [takim, setTakim] = useState(0)
  const [benim, setBenim] = useState('')
  const [mesgul, setMesgul] = useState(false)
  useEffect(() => {
    sorulariGetir(icerikId)
      .then(setSorular)
      .catch(() => {
        setSorular([])
        setHata('Soru paketleri okunamadı. Kendi kelimelerini yazarak başlatabilirsin.')
      })
  }, [icerikId])

  const haftalar = useMemo(() => {
    const no = [...new Set((sorular ?? []).map((s) => adaGoreHafta(paketAdi(s))))].filter((h): h is number => h !== null)
    return no.sort((a, b) => a - b).map((h) => ({ h, sayi: haftaninKelimeleri(sorular!, h).length })).filter((x) => x.sayi >= EN_AZ_KELIME)
  }, [sorular])
  // Bu haftanın yeterli kelimesi yoksa bütün dönem seçilir
  const gecerli = secim === 'benim' || secim === 'hepsi' || haftalar.some((x) => String(x.h) === secim) ? secim : 'hepsi'
  const kelimeler = useMemo(() => (gecerli === 'benim' ? satirlardanKelimeler(benim) : haftaninKelimeleri(sorular ?? [], gecerli === 'hepsi' ? null : Number(gecerli))), [gecerli, benim, sorular])
  const enCok = Math.min(EN_COK_KELIME, Math.max(EN_AZ_KELIME, kelimeler.length))
  const sayiSecenekleri = useMemo(() => {
    const ekstra = [16, 20, 25, 30].filter((n) => n < enCok)
    const liste = [...KELIME_SAYILARI.filter((n) => n <= enCok || n <= 12), ...ekstra]
    if (enCok > 12) liste.push(enCok)
    return [...new Set(liste)].sort((a, b) => a - b)
  }, [enCok])

  async function basla() {
    const z = izgaraKur(kelimeler, adet)
    if (!z) return setHata(`Bu kelimeler birbirine bağlanamadı. Ortak harfi olan en az ${EN_AZ_KELIME} kelime gerekir.`)
    setMesgul(true)
    setHata(null)
    try {
      await baslat(z, cengel ? cengelSure : sure, cengel, cengel ? takim : 0)
    } catch {
      setHata('Bulmaca açılamadı. Bağlantını kontrol edip tekrar dene.')
      setMesgul(false)
    }
  }

  return (
    <div {...katman} className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur flex items-center justify-center p-4" data-denetim="bulmaca-penceresi">
      <section className="cam-panel rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-5 girdi">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-display font-extrabold flex-1">🧩 Kare bulmaca</h2>
          <button className="ikincil-buton !py-1" onClick={kapat}>
            Kapat
          </button>
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Bulmaca türü">
          <button type="button" role="radio" aria-checked={!cengel} onClick={() => setCengel(false)} className={`rounded-full border px-4 py-1.5 text-sm ${!cengel ? secili : bos}`}>
            🧩 Sıralı kare bulmaca
          </button>
          <button type="button" role="radio" aria-checked={cengel} onClick={() => setCengel(true)} className={`rounded-full border px-4 py-1.5 text-sm ${cengel ? secili : bos}`}>
            🗂️ Serbest çengel bulmaca
          </button>
        </div>
        <p className="text-sm text-slate-300">
          {cengel
            ? 'Bütün tahta ve numaralı ipuçları baştan açılır. Öğrenciler telefonlarından istedikleri kelimeyi seçip çözer; açılan harfler kesişen kelimelerde herkese görünür.'
            : 'İpucu perdede ve telefonda çıkar, herkes kelimeyi telefonundan yazar. Telefonların yarısı bilince kelime açılır.'}
        </p>
        <label className="block space-y-1.5 text-sm">
          <span className="font-bold">Kelimeler</span>
          <select className="giris-kutusu" value={gecerli} onChange={(e) => setSecim(e.target.value)} disabled={!sorular} aria-label="Bulmaca kelimeleri">
            {haftalar.map((x) => (
              <option key={x.h} value={x.h}>
                {x.h}. hafta ({x.sayi} kelime){x.h === hafta ? ' · bu hafta' : ''}
              </option>
            ))}
            <option value="hepsi">Bütün dönem, karışık</option>
            <option value="benim">Kendi kelimelerimi yazacağım</option>
          </select>
        </label>
        {gecerli === 'benim' && (
          <label className="block space-y-1.5 text-sm">
            <span className="font-bold">Her satıra bir kelime ve ipucu (perdede görünür, projeksiyonu kapatıp yaz)</span>
            <textarea className="giris-kutusu font-mono" rows={6} value={benim} onChange={(e) => setBenim(e.target.value)} placeholder={'arkhe: İlkçağ felsefesinde âlemin ana maddesi\nseptisizm: Bilginin imkânsız olduğunu savunan görüş'} />
          </label>
        )}
        <div className="space-y-1.5" role="group" aria-label="Kaç kelime?">
          <p className="text-sm font-bold">Kaç kelime?</p>
          <div className="flex flex-wrap items-center gap-2">
            {sayiSecenekleri.map((n) => (
              <button key={n} aria-pressed={adet === n} onClick={() => setAdet(n)} className={`rounded-full border px-4 py-1.5 text-sm ${adet === n ? secili : bos}`}>
                {n === enCok && n > 12 ? `Tümü (${n})` : `${n} kelime`}
              </button>
            ))}
            <input
              type="number"
              min={EN_AZ_KELIME}
              max={enCok}
              value={adet}
              aria-label="Özel kelime sayısı"
              onChange={(e) => {
                const v = Math.round(Number(e.target.value))
                if (v >= 1) setAdet(Math.min(EN_COK_KELIME, v))
              }}
              onBlur={() => setAdet((n) => Math.min(enCok, Math.max(EN_AZ_KELIME, n)))}
              className="giris-kutusu !w-20 !px-3 !py-1.5 text-sm"
            />
          </div>
        </div>
        {cengel ? (
          <>
            <Dugmeler ad="Toplam süre" secenekler={CENGEL_SURELERI.map((s) => Math.round(s / 60))} deger={Math.round(cengelSure / 60)} sec={(dk) => setCengelSure(dk * 60)} birim="dk" />
            <div className="space-y-1.5" role="group" aria-label="Takım düzeni">
              <p className="text-sm font-bold">Takım</p>
              <div className="flex flex-wrap gap-2">
                {CENGEL_TAKIMLARI.map((n) => (
                  <button key={n} type="button" aria-pressed={takim === n} onClick={() => setTakim(n)} className={`rounded-full border px-4 py-1.5 text-sm ${takim === n ? secili : bos}`}>
                    {n === 0 ? 'Bireysel' : `${n} takım`}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <Dugmeler ad="Kelime başına süre" secenekler={KELIME_SURELERI} deger={sure} sec={setSure} birim="sn" />
        )}
        {hata && <p role="alert" className="text-rose-300 text-sm">{hata}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <button className="parlak-buton rounded-xl px-6 py-2.5 font-bold" disabled={mesgul || kelimeler.length < EN_AZ_KELIME} onClick={() => void basla()}>
            {mesgul ? 'Hazırlanıyor…' : cengel ? 'Çengel bulmacayı başlat' : 'Bulmacayı başlat'}
          </button>
          <p className="text-sm text-slate-300" role="status">
            {!sorular
              ? 'Kelimeler okunuyor…'
              : kelimeler.length < EN_AZ_KELIME
                ? `En az ${EN_AZ_KELIME} kelime gerekir (${kelimeler.length} var)`
                : cengel
                  ? `${Math.min(adet, kelimeler.length)} kelime · ${Math.round(cengelSure / 60)} dakika`
                  : `Yaklaşık ${Math.max(1, Math.round((Math.min(adet, kelimeler.length) * (sure + 10)) / 60))} dakika`}
          </p>
        </div>
      </section>
    </div>
  )
}

function Dugmeler({ ad, secenekler, deger, sec, birim }: { ad: string; secenekler: number[]; deger: number; sec: (n: number) => void; birim: string }) {
  return (
    <div className="space-y-1.5" role="group" aria-label={ad}>
      <p className="text-sm font-bold">{ad}</p>
      <div className="flex flex-wrap gap-2">
        {secenekler.map((n) => (
          <button key={n} aria-pressed={deger === n} onClick={() => sec(n)} className={`rounded-full border px-4 py-1.5 text-sm ${deger === n ? secili : bos}`}>
            {n} {birim}
          </button>
        ))}
      </div>
    </div>
  )
}
