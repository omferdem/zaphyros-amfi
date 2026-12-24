import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { muzikAcikMi, sesAcikMi } from '../lib/ses'
import { genelRenk, hazirlikSatirlari, type HazirlikSatiri, type Renk, type SubeBilgisi } from '../lib/hazirlik'

const NOKTA: Record<Renk, string> = { yesil: 'bg-emerald-400', sari: 'bg-amber-400', kirmizi: 'bg-rose-500' }
const OZET: Record<Renk, string> = { yesil: 'Derse hazırsın.', sari: 'Ders yapılabilir; sarı satırlara bak.', kirmizi: 'Dersten önce kırmızı satırı çöz.' }

/** Canlı kanal 8 saniyede açılabiliyor mu */
function canliBaglanti(): Promise<boolean> {
  return new Promise((bitti) => {
    const kanal = supabase.channel(`hazirlik-${Math.random().toString(36).slice(2)}`)
    const son = (tamam: boolean) => {
      clearTimeout(zaman)
      void supabase.removeChannel(kanal)
      bitti(tamam)
    }
    const zaman = setTimeout(() => son(false), 8000)
    kanal.subscribe((durum) => {
      if (durum === 'SUBSCRIBED') son(true)
      else if (durum === 'CHANNEL_ERROR' || durum === 'TIMED_OUT') son(false)
    })
  })
}

interface Satir {
  id: string
  students: { count: number }[]
  subjects: { questions: { paket: string | null }[] } | null
  sessions: { id: string }[]
}

/** Dönemin şubeleri tek sorguda gelir; kod yalnız açık dersi olan şube için ayrıca sorulur. */
async function subeBilgileri(dersler: { id: string; ad: string }[]): Promise<SubeBilgisi[] | null> {
  const { data, error } = await supabase
    .from('courses')
    .select('id, students(count), subjects(questions(paket:ek->>paket)), sessions(id)')
    .in('id', dersler.map((d) => d.id))
    .is('sessions.bitti', null)
  if (error || !data) return null
  const satirlar = data as unknown as Satir[]
  return Promise.all(
    dersler.map(async (d) => {
      const s = satirlar.find((x) => x.id === d.id)
      const acik = s?.sessions[0]?.id
      const kod = acik ? (((await supabase.rpc('ders_kodu', { p_session: acik })).data as { kod?: string } | null)?.kod ?? null) : undefined
      return { ad: d.ad, ogrenci: s?.students[0]?.count ?? 0, paket: new Set((s?.subjects?.questions ?? []).map((q) => q.paket).filter(Boolean)).size, kod }
    }),
  )
}

/** Hoca panelinde ders günü öncesi tek tıklık kontrol. */
export default function HazirlikKontrolu({ dersler }: { dersler: { id: string; ad: string }[] }) {
  const [satirlar, setSatirlar] = useState<HazirlikSatiri[] | null>(null)
  const [mesgul, setMesgul] = useState(false)

  async function kontrol() {
    setMesgul(true)
    const [subeler, realtime] = await Promise.all([subeBilgileri(dersler).catch(() => null), canliBaglanti()])
    setSatirlar(hazirlikSatirlari({ subeler, realtime, sesEfekti: sesAcikMi(), muzik: muzikAcikMi(), tamEkran: document.fullscreenEnabled }))
    setMesgul(false)
  }

  // Ana sayfadaki karta basılınca açılır ve hemen denetler
  useEffect(() => {
    void kontrol()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-2" data-denetim="hazirlik">
      <div className="flex flex-wrap items-center gap-3">
        <button className="ikincil-buton" onClick={kontrol} disabled={mesgul}>
          {mesgul ? 'Kontrol ediliyor…' : 'Yeniden kontrol et'}
        </button>
        {satirlar && !mesgul && (
          <span className="flex items-center gap-2 text-sm font-bold" role="status" data-genel={genelRenk(satirlar)}>
              <span className={`w-3 h-3 rounded-full ${NOKTA[genelRenk(satirlar)]}`} aria-hidden />
              {OZET[genelRenk(satirlar)]}
            </span>
        )}
      </div>
      {satirlar && (
        <ul className="cam-panel rounded-2xl p-3 space-y-1.5 text-sm">
          {satirlar.map((s, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className={`mt-1.5 w-2.5 h-2.5 shrink-0 rounded-full ${NOKTA[s.renk]}`} aria-label={s.renk === 'yesil' ? 'tamam' : s.renk === 'sari' ? 'dikkat' : 'sorun'} role="img" />
              <span>
                <b>{s.baslik}:</b> <span className="text-slate-300">{s.not}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
