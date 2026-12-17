// Ana sayfadaki "Demo / prova": ders başlatmadan, içeriklerdeki bir akış seçilip akış düzenlemedeki önizleme açılır
// (perde ve öğrenci telefonu yan yana, "Hızlı prova" ve "Bu adımı dene").
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { KAHOOT_ISARETI } from '../lib/gecis'
import { haftayaGoreSirala } from '../lib/haftaSirasi'
import type { Akis, Icerik } from '../lib/tipler'

export default function DemoSecici({ icerikler }: { icerikler: Icerik[] }) {
  const [acik, setAcik] = useState(false)
  const [akislar, setAkislar] = useState<Akis[] | null>(null)
  const [hata, setHata] = useState(false)

  // Her açılışta yeniden okunur: yeni eklenen akış listede görünsün
  async function degistir() {
    if (acik) return setAcik(false)
    setAcik(true)
    setHata(false)
    setAkislar(null)
    const { data, error } = await supabase
      .from('lessons')
      .select('id, subject_id, ad, sira, olusturuldu')
      .in('subject_id', icerikler.map((i) => i.id))
      .not('ad', 'like', `${KAHOOT_ISARETI}%`)
      .order('sira')
      .order('olusturuldu')
    if (error) setHata(true)
    else setAkislar(haftayaGoreSirala(data as Akis[], (a) => a.ad))
  }

  const gruplar = icerikler.map((i) => ({ icerik: i, akislar: (akislar ?? []).filter((a) => a.subject_id === i.id) })).filter((g) => g.akislar.length > 0)

  return (
    <div className={acik ? 'w-full space-y-2' : 'ml-auto'}>
      <div className={acik ? 'flex justify-end' : ''}>
        <button type="button" className="ikincil-buton" aria-expanded={acik} onClick={() => void degistir()} title="Ders başlatmadan bir akışı perde ve öğrenci telefonuyla dene">
          🧪 Demo / prova
        </button>
      </div>
      {acik && (
        <section className="cam-panel rounded-2xl p-4 space-y-3 max-h-96 overflow-y-auto" data-denetim="demo-secici">
          <p className="text-sm text-slate-300">Denemek istediğin akışı seç. Gerçek derslere, yoklamaya ve öğrenci listesine dokunmaz.</p>
          {hata && <p className="text-sm text-rose-300">Akışlar yüklenemedi. Düğmeye yeniden bas.</p>}
          {!hata && akislar === null && <p className="text-sm text-slate-400">Yükleniyor…</p>}
          {akislar !== null && gruplar.length === 0 && <p className="text-sm text-slate-400">İçeriklerde henüz akış yok.</p>}
          {gruplar.map((g) => (
            <div key={g.icerik.id}>
              <h2 className="font-bold mb-1">{g.icerik.ad}</h2>
              <ul className="grid gap-1 sm:grid-cols-2">
                {g.akislar.map((a) => (
                  <li key={a.id}>
                    <Link to={`/panel/akis/${a.id}/onizle?ana=1`} className="block truncate rounded-lg bg-white/5 hover:bg-indigo-500/30 px-3 py-2 text-sm" title={a.ad}>
                      ▶ {a.ad}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
