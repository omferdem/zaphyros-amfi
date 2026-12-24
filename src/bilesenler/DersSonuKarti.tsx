import { useEffect, useState } from 'react'
import type { DersSonu } from '../lib/cikisSorusu'
import { dersSonuGetir } from '../lib/dersSonu'
import { sahneNotuOku, sahneNotuYaz } from '../lib/sahneNotu'
import { supabase } from '../lib/supabase'
import { oturumCevaplari } from '../lib/veri'
import { OylamaCubuklari } from './CikisSahnesi'

interface Veri extends DersSonu {
  cevaplayan: number
  kalinan: string | null
}

async function getir(oturumId: string, lessonId: string | null, adimId: string | null): Promise<Veri> {
  const [ozet, cevaplar, akis, adimlar] = await Promise.all([
    dersSonuGetir(oturumId),
    oturumCevaplari([oturumId]),
    lessonId ? supabase.from('lessons').select('ad').eq('id', lessonId).maybeSingle() : null,
    lessonId ? supabase.from('lesson_steps').select('id').eq('lesson_id', lessonId).is('tur_id', null).order('sira').order('id') : null,
  ])
  const idler = (adimlar?.data ?? []).map((a) => a.id as string)
  const sira = adimId ? idler.indexOf(adimId) + 1 : 0
  return { ...ozet, cevaplayan: new Set(cevaplar.map((c) => c.cihaz_id)).size, kalinan: sira > 0 ? `${akis?.data?.ad ?? 'Akış'}, ${sira} / ${idler.length}. adım` : null }
}

/** Biten dersin özeti, yalnız hocaya. İşaretlenen "anlamadım" cevapları sonraki derste perdede görünür; başta hiçbiri işaretli değildir. */
export default function DersSonuKarti({ oturumId, lessonId, adimId, yoklama, mevcut }: { oturumId: string; lessonId: string | null; adimId: string | null; yoklama: number; mevcut: number }) {
  const [v, setV] = useState<Veri | null>(null)
  const [isaretli, setIsaretli] = useState<string[]>([])
  const [hata, setHata] = useState<string | null>(null)
  useEffect(() => {
    let iptal = false
    Promise.all([getir(oturumId, lessonId, adimId), sahneNotuOku(oturumId)])
      .then(([veri, not]) => {
        if (iptal) return
        setV(veri)
        setIsaretli((not.anlamadim ?? []).filter((m) => veri.anlamadim.some((a) => a.metin === m)))
      })
      .catch(() => !iptal && setHata('Ders sonu bilgisi yüklenemedi.'))
    return () => {
      iptal = true
    }
  }, [oturumId, lessonId, adimId])

  async function isaretle(metin: string) {
    const once = isaretli
    const yeni = once.includes(metin) ? once.filter((m) => m !== metin) : [...once, metin]
    setIsaretli(yeni)
    setHata(null)
    await sahneNotuYaz(oturumId, { anlamadim: yeni })
    // Yazılamadıysa kutu gerçeği göstersin
    const kayit = (await sahneNotuOku(oturumId)).anlamadim ?? []
    if (kayit.length !== yeni.length) {
      setIsaretli(once)
      setHata('İşaret kaydedilemedi. Bağlantını kontrol edip tekrar dene.')
    }
  }

  if (!v) return hata ? <p className="text-sm text-rose-300">{hata}</p> : null
  return (
    <section className="cam-panel rounded-2xl p-5 space-y-4" data-denetim="ders-sonu-karti">
      <h2 className="font-bold">Ders sonu</h2>
      <dl className="grid gap-3 sm:grid-cols-3 text-sm">
        <div>
          <dt className="text-slate-400">Yoklama</dt>
          <dd className="text-xl font-extrabold">
            {yoklama} / {mevcut}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Fikir ya da oy veren telefon</dt>
          <dd className="text-xl font-extrabold">
            {v.katkiVeren}
            {v.cevaplayan > 0 && <span className="block text-xs font-normal text-slate-400">{v.cevaplayan} telefon da soru cevapladı</span>}
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Kalınan adım</dt>
          <dd className="font-bold">{v.kalinan ?? 'Akış açılmadı'}</dd>
        </div>
      </dl>
      {v.bolunen && (
        <div className="space-y-2">
          <h3 className="text-sm text-slate-400">En çok bölünen oylama</h3>
          <p className="font-bold">{v.bolunen.soru}</p>
          <OylamaCubuklari oylama={v.bolunen} />
        </div>
      )}
      {v.cikisSoruldu && (
        <div className="space-y-2">
          <h3 className="text-sm text-slate-400">En sık yazılan "anlamadım" cevapları ({v.cikisCevabi} kişi çıkış sorusunu yazdı)</h3>
          {v.anlamadim.length > 0 ? (
            <>
              <p className="text-sm">Sonraki derste perdede görünmesini istediklerini işaretle. İşaretlemediğin hiçbir cevap perdeye gitmez.</p>
              <ul className="space-y-1">
                {v.anlamadim.map((a) => (
                  <li key={a.metin}>
                    <label className="flex items-start gap-3 py-1.5 cursor-pointer">
                      <input type="checkbox" className="mt-1 size-4 accent-violet-500" checked={isaretli.includes(a.metin)} onChange={() => void isaretle(a.metin)} />
                      <span className="flex-1 min-w-0 break-words">{a.metin}</span>
                      <span className="text-sm text-slate-400 whitespace-nowrap">{a.sayi} kişi</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm">Anlamadığı yeri yazan olmadı.</p>
          )}
        </div>
      )}
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
    </section>
  )
}
