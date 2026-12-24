import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { etkinlikOzeti, type KatkiSatiri, type OzetAdimi } from '../lib/anket'

type Adim = OzetAdimi & { id: string; sira: number }

export function csvIndir(csv: string, ad: string) {
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = ad.replace(/["*/:<>?|\\]+/g, '').trim().slice(0, 60) + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Oturum özetinde etkinlik sonuçları: kelime bulutu, açık uçlu soru, oylama ve görselli anket; her biri CSV olarak indirilir. */
export default function EtkinlikSonuclari({ oturum }: { oturum: string }) {
  const [liste, setListe] = useState<{ adim: Adim; katkilar: KatkiSatiri[] }[]>([])

  useEffect(() => {
    let iptal = false
    ;(async () => {
      const { data } = await supabase.from('contributions').select('step_id, taraf, metin, gizli').eq('session_id', oturum).limit(5000)
      const katkilar = (data ?? []) as (KatkiSatiri & { step_id: string })[]
      const idler = [...new Set(katkilar.map((k) => k.step_id))]
      if (idler.length === 0) return setListe([])
      const { data: adimlar } = await supabase.from('lesson_steps').select('id, sira, tur, ayar').in('id', idler)
      // Bulmacanın kendi karnesi vardır (BulmacaKarnesi)
      const sonuc = ((adimlar ?? []) as Adim[]).filter((a) => !a.ayar.bulmaca).sort((a, b) => a.sira - b.sira).map((adim) => ({ adim, katkilar: katkilar.filter((k) => k.step_id === adim.id) }))
      if (!iptal) setListe(sonuc)
    })().catch(() => setListe([]))
    return () => {
      iptal = true
    }
  }, [oturum])

  if (liste.length === 0) return null
  return (
    <section className="cam-panel rounded-2xl p-5 space-y-4" data-denetim="etkinlik-sonuclari">
      <h2 className="text-lg font-extrabold">Etkinlik sonuçları</h2>
      {liste.map(({ adim, katkilar }) => {
        const o = etkinlikOzeti(adim, katkilar)
        const enCok = Math.max(1, ...o.satirlar.map((s) => s.deger))
        return (
          <div key={adim.id} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold flex-1 min-w-0">{o.baslik}</p>
              <span className="text-xs text-slate-400">{o.kisi} katkı</span>
              <button className="ikincil-buton !py-1 text-xs" onClick={() => csvIndir(o.csv, o.baslik || 'etkinlik')}>CSV indir</button>
            </div>
            <ul className="space-y-1">
              {o.satirlar.map((s, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-40 max-w-[40%] truncate">{s.etiket}</span>
                  <span className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden"><span className="block h-full bg-violet-400" style={{ width: `${(s.deger / enCok) * 100}%` }} /></span>
                  <span className="tabular-nums w-8 text-right">{s.deger}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}
