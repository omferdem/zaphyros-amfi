import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Icerik } from '../lib/tipler'
import SoruBankasi from './SoruBankasi'

/** Ana sayfadan açılan soru arşivi: ders içeriklerinin Quiz ve Zapoot paketleri tek yerden açılır; paket adı ve sorular değiştirilir. */
export default function SoruArsivi() {
  const [icerikler, setIcerikler] = useState<(Icerik & { sayi: number })[] | null>(null)
  const [secili, setSecili] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)

  useEffect(() => {
    supabase
      .from('subjects')
      .select('id, ad, questions(count)')
      .order('ad')
      .then(({ data, error }) => {
        if (error) return setHata('Soru arşivi yüklenemedi.')
        const l = ((data ?? []) as unknown as { id: string; ad: string; questions: { count: number }[] }[]).map((s) => ({ id: s.id, ad: s.ad, sayi: s.questions[0]?.count ?? 0 }))
        setIcerikler(l)
        setSecili((onceki) => onceki ?? l.find((x) => x.sayi > 0)?.id ?? l[0]?.id ?? null)
      })
  }, [])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/panel" className="ikincil-buton">← Derslerim</Link>
        <h1 className="text-2xl font-extrabold">🗂️ Soru arşivi</h1>
        {icerikler && icerikler.length > 0 && (
          <select className="giris-kutusu !w-auto max-w-full min-w-0" aria-label="Ders içeriği" value={secili ?? ''} onChange={(e) => setSecili(e.target.value)} data-denetim="arsiv-icerik">
            {icerikler.map((i) => (
              <option key={i.id} value={i.id}>
                {i.ad} ({i.sayi} soru)
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="text-sm text-slate-400">Quiz ve Zapoot paketlerinin hepsi burada. Bir ders içeriği seç, paketin adını değiştir, soruları düzenle, sil ya da başka dersten paket çek.</p>
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
      {icerikler?.length === 0 && <p className="text-sm text-slate-400">Henüz ders içeriği yok.</p>}
      {secili && <SoruBankasi key={secili} icerikId={secili} />}
    </div>
  )
}
