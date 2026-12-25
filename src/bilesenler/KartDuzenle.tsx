import { useMemo, useState } from 'react'
import { EN_AZ_KELIME, haftaninKelimeleri } from '../lib/bulmaca'
import { kartSorulari } from '../lib/etkinlikKarti'
import { paketAdi } from '../lib/paket'
import type { Adim, KartEtkinligi, Soru } from '../lib/tipler'
import AdimDuzenle, { type SoruDegisikligi } from './AdimDuzenle'
import KartAyarlari from './KartAyarlari'
import SoruFormu from './SoruFormu'

/** Akıştaki etkinlik kartının içi: türü ve ayarları, altında soruları. İşareti kalkan soru sorulmaz; soruya dokununca düzenlenir. */
export default function KartDuzenle({
  e,
  sorular,
  kaydet,
  soruKaydet,
  soruEkle,
  kapat,
}: {
  e: KartEtkinligi
  sorular: Soru[]
  kaydet: (e: KartEtkinligi) => Promise<void>
  soruKaydet: (soruId: string, d: SoruDegisikligi) => Promise<void>
  /** Yeni soruyu kartın paketine yazar, kimliğini döndürür */
  soruEkle: (paket: string, d: SoruDegisikligi) => Promise<string>
  kapat: () => void
}) {
  const [yeni, setYeni] = useState(e)
  const [secili, setSecili] = useState(() => new Set(kartSorulari(e, sorular).map((s) => s.id)))
  const [acik, setAcik] = useState<string | null>(null)
  const [yeniAcik, setYeniAcik] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  // Kartın soruları kendi sırasıyla, ardından aynı paketin kartta olmayan soruları
  const liste = useMemo(() => {
    const benim = kartSorulari(e, sorular)
    const idler = new Set(benim.map((s) => s.id))
    return [...benim, ...sorular.filter((s) => paketAdi(s) === e.paket && !idler.has(s.id))]
  }, [e, sorular])
  const secilen = liste.filter((s) => secili.has(s.id))
  const kelime = yeni.tur === 'bulmaca' ? haftaninKelimeleri(secilen, null).length : null

  async function bitir() {
    if (secilen.length === 0) return setHata('En az bir soru işaretli olmalı.')
    if (kelime !== null && kelime < EN_AZ_KELIME) return setHata(`Bulmaca için tek kelimelik cevabı olan en az ${EN_AZ_KELIME} soru gerekir (${kelime} var).`)
    setMesgul(true)
    setHata(null)
    try {
      await kaydet({ ...yeni, sorular: secilen.map((s) => s.id) })
      kapat()
    } catch {
      setHata('Kaydedilemedi. Bağlantını kontrol edip tekrar dene.')
      setMesgul(false)
    }
  }

  return (
    <div className="basis-full rounded-xl bg-slate-950/60 border border-indigo-400/30 p-4 space-y-4 cursor-auto" data-denetim="kart-duzenle">
      <KartAyarlari deger={yeni} degistir={(d) => setYeni((x) => ({ ...x, ...d }))} />
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-bold flex-1">
            Sorular ({secilen.length} / {liste.length})
            {kelime !== null && <span className="font-normal text-slate-300"> · {kelime} tanesinin cevabı bulmacaya uygun</span>}
          </p>
          <button type="button" className="ikincil-buton !py-1 text-xs" onClick={() => setSecili(secilen.length === liste.length ? new Set() : new Set(liste.map((s) => s.id)))}>
            {secilen.length === liste.length ? 'İşaretleri kaldır' : 'Hepsini işaretle'}
          </button>
        </div>
        <ol className="max-h-[60vh] overflow-y-auto divide-y divide-white/10 rounded-lg border border-white/10">
          {liste.map((s, i) => (
            <li key={s.id} className="p-2 space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-indigo-500 mt-1"
                  checked={secili.has(s.id)}
                  aria-label={`${i + 1}. soru sorulsun`}
                  onChange={(o) =>
                    setSecili((k) => {
                      const y = new Set(k)
                      if (o.target.checked) y.add(s.id)
                      else y.delete(s.id)
                      return y
                    })
                  }
                />
                <button type="button" className="min-w-0 flex-1 text-left hover:text-indigo-200" aria-expanded={acik === s.id} onClick={() => setAcik(acik === s.id ? null : s.id)}>
                  <span className="block">
                    {i + 1}. {s.soru}
                  </span>
                  <span className="block text-xs text-emerald-300">
                    {s.dogru} <span className="text-slate-400">· {s.sure_sn} sn</span>
                  </span>
                </button>
                <button type="button" className="ikincil-buton !px-2 !py-0.5 text-xs" onClick={() => setAcik(acik === s.id ? null : s.id)}>
                  ✏️ Düzenle
                </button>
              </div>
              {acik === s.id && <AdimDuzenle adim={{ id: s.id, tur: 'soru', ayar: {} } as Adim} soru={s} ayarKaydet={async () => {}} soruKaydet={(d) => soruKaydet(s.id, d)} kapat={() => setAcik(null)} />}
            </li>
          ))}
        </ol>
        {yeniAcik ? (
          <SoruFormu
            soru={{ id: '', soru: '', dogru: '', yanlislar: [], sure_sn: 20, ek: {} } as unknown as Soru}
            paket={e.paket}
            paketAdlari={[e.paket]}
            kaydet={async (d) => {
              const id = await soruEkle(d.paket || e.paket, d)
              setSecili((k) => new Set([...k, id]))
              setYeniAcik(false)
            }}
            vazgec={() => setYeniAcik(false)}
          />
        ) : (
          <button type="button" className="ikincil-buton text-sm" onClick={() => setYeniAcik(true)}>
            + Yeni soru yaz
          </button>
        )}
      </div>
      {hata && <p role="alert" className="text-sm text-rose-300">{hata}</p>}
      <div className="flex gap-2">
        <button type="button" className="parlak-buton rounded-xl px-4 py-1.5 text-sm font-bold disabled:opacity-60" disabled={mesgul} onClick={() => void bitir()}>
          {mesgul ? 'Kaydediliyor…' : 'Kartı kaydet'}
        </button>
        <button type="button" className="ikincil-buton !py-1.5 text-sm" onClick={kapat}>
          Kapat
        </button>
      </div>
    </div>
  )
}
