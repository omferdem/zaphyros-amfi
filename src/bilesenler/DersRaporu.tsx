import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { adimlarEkle, adimlariGetir, akislariGetir, sorulariGetirIdIle } from '../lib/akis'
import { etkinlikOzeti, type KatkiSatiri, type OzetAdimi } from '../lib/anket'
import { raporHtml, soruOzetleri, zorSorular, type RaporSorusu } from '../lib/dersRaporu'
import { oturumCevaplari } from '../lib/veri'
import { sahneNotuOku } from '../lib/sahneNotu'
import type { KarisikSlayt } from '../lib/sahneNotuMantik'
import type { Akis, Ogrenci, PuanSatiri, Yoklama } from '../lib/tipler'

interface Props {
  oturumId: string
  icerikId: string
  ders: string
  oturumAdi: string
  tarih: string
  ogrenciler: Ogrenci[]
  yoklamalar: Yoklama[]
  puanlar: PuanSatiri[]
}

async function etkinlikleriGetir(oturumId: string) {
  const { data, error } = await supabase.from('contributions').select('step_id, taraf, metin, gizli').eq('session_id', oturumId).limit(5000)
  if (error) throw error
  // Hocanın gizlediği katkılar rapora girmez
  const katkilar = ((data ?? []) as (KatkiSatiri & { step_id: string })[]).filter((k) => !k.gizli)
  const idler = [...new Set(katkilar.map((k) => k.step_id))]
  if (idler.length === 0) return []
  const { data: adimlar, error: hata } = await supabase.from('lesson_steps').select('id, sira, tur, ayar').in('id', idler)
  if (hata) throw hata
  return ((adimlar ?? []) as (OzetAdimi & { id: string; sira: number })[]).sort((a, b) => a.sira - b.sira).map((a) => etkinlikOzeti(a, katkilar.filter((k) => k.step_id === a.id)))
}

/** Oturum sayfası: yazdırılabilir ders raporu ve zor soruları bir akışa tekrar sorusu olarak ekleme. */
export default function DersRaporu({ oturumId, icerikId, ders, oturumAdi, tarih, ogrenciler, yoklamalar, puanlar }: Props) {
  const [sorular, setSorular] = useState<RaporSorusu[]>([])
  const [karisikSlaytlar, setKarisikSlaytlar] = useState<KarisikSlayt[]>([])
  const [akislar, setAkislar] = useState<Akis[]>([])
  const [akis, setAkis] = useState('')
  const [secili, setSecili] = useState<Set<string>>(new Set())
  const [mesaj, setMesaj] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)

  useEffect(() => {
    let iptal = false
    ;(async () => {
      const [cevaplar, a, not] = await Promise.all([oturumCevaplari([oturumId]), akislariGetir(icerikId), sahneNotuOku(oturumId)])
      const liste = soruOzetleri(cevaplar, await sorulariGetirIdIle([...new Set(cevaplar.map((c) => c.question_id))]))
      if (iptal) return
      setSorular(liste)
      setKarisikSlaytlar(not.karisik ?? [])
      setSecili(new Set(zorSorular(liste).map((s) => s.id)))
      setAkislar(a)
    })().catch(() => !iptal && setHata('Soru sonuçları yüklenemedi.'))
    return () => {
      iptal = true
    }
  }, [oturumId, icerikId])

  async function indir() {
    setHata(null)
    try {
      const gelen = new Map(yoklamalar.map((y) => [y.student_id, y]))
      const html = raporHtml({
        ders,
        oturum: oturumAdi,
        tarih,
        gelenler: ogrenciler.filter((o) => gelen.has(o.id)).map((o) => ({ no: o.ogrenci_no, ad: o.ad_soyad, yontem: gelen.get(o.id)!.yontem })),
        gelmeyenler: ogrenciler.filter((o) => !gelen.has(o.id)).map((o) => ({ no: o.ogrenci_no, ad: o.ad_soyad })),
        siralama: puanlar,
        sorular,
        etkinlikler: await etkinlikleriGetir(oturumId),
        karisikSlaytlar,
      })
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `ders-raporu-${oturumId.slice(0, 8)}.html`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setHata('Rapor hazırlanamadı.')
    }
  }

  async function ekle() {
    setMesgul(true)
    setHata(null)
    setMesaj(null)
    try {
      // Akışta zaten bulunan soru ikinci kez eklenmez
      const var_ = new Set((await adimlariGetir(akis)).map((a) => a.question_id))
      const yeni = zorSorular(sorular).filter((s) => secili.has(s.id) && !var_.has(s.id))
      await adimlarEkle(akis, 0, yeni.map((s) => ({ tur: 'soru' as const, question_id: s.id })))
      const ad = akislar.find((a) => a.id === akis)?.ad ?? ''
      setMesaj(yeni.length ? `${yeni.length} soru "${ad}" akışının sonuna eklendi.` : `Seçilen sorular "${ad}" akışında zaten var.`)
    } catch {
      setHata('Sorular akışa eklenemedi.')
    }
    setMesgul(false)
  }

  const zor = zorSorular(sorular)
  return (
    <section className="cam-panel rounded-2xl p-5 space-y-3" data-denetim="ders-raporu">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-bold flex-1">Ders raporu</h2>
        <button className="ikincil-buton" onClick={indir} title="Yoklama, sıralama, soru sonuçları ve anketler tek dosyada; tarayıcıda açıp yazdırılabilir">
          📄 Raporu indir
        </button>
      </div>
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
      {zor.length > 0 && (
        <div className="space-y-2" data-denetim="zor-sorular">
          <p className="text-sm text-slate-300">Zor çıkan sorular (yarıdan azı doğru). Bir sonraki derste tekrar sormak için seç:</p>
          <ul className="space-y-1">
            {zor.map((s) => (
              <li key={s.id}>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-violet-500"
                    checked={secili.has(s.id)}
                    onChange={() =>
                      setSecili((m) => {
                        const y = new Set(m)
                        if (!y.delete(s.id)) y.add(s.id)
                        return y
                      })
                    }
                  />
                  <span className="min-w-0 flex-1">{s.metin}</span>
                  <span className="whitespace-nowrap text-rose-300">
                    %{s.oran} ({s.n})
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Tekrar soruları için akış" className="giris-kutusu !w-auto !py-1.5 text-sm max-w-full min-w-0" value={akis} onChange={(e) => setAkis(e.target.value)}>
              <option value="">Akış seç…</option>
              {akislar.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.ad}
                </option>
              ))}
            </select>
            <button className="ikincil-buton disabled:opacity-50" disabled={!akis || secili.size === 0 || mesgul} onClick={ekle}>
              Akışa tekrar sorusu olarak ekle
            </button>
          </div>
          {mesaj && <p className="text-sm text-emerald-300">{mesaj}</p>}
        </div>
      )}
      {karisikSlaytlar.length > 0 && (
        <div className="space-y-1.5" data-denetim="karisik-slaytlar">
          <p className="text-sm text-amber-200 font-bold">😕 Öğrencilerin en çok zorlandığı slaytlar:</p>
          <ul className="space-y-1 text-sm">
            {karisikSlaytlar.map((k, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-1.5">
                <span className="truncate">{k.e}</span>
                <span className="font-mono font-bold text-amber-300 shrink-0">{k.n} kişi</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
