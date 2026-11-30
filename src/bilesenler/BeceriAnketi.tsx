import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi } from '../lib/cihaz'

const SORULAR = [
  { k: 'aciklik', metin: 'Beceri aşaması yeterince açıktı' },
  { k: 'sure', metin: 'Süre yeterliydi' },
  { k: 'haksizlik', metin: 'Haksızlık hissettim' },
] as const

/** Etkinlik bitince, beceri aşaması oynayan telefonda isteğe bağlı üç soru (0064). Atlanabilir; takma adla bağlanmaz. */
export default function BeceriAnketi({ oturum }: { oturum: string }) {
  const [durum, setDurum] = useState<'yok' | 'sor' | 'tamam'>('yok')
  const [cevap, setCevap] = useState<Partial<Record<(typeof SORULAR)[number]['k'], number>>>({})
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState(false)

  useEffect(() => {
    let iptal = false
    void supabase.rpc('beceri_anketi_durumu', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      if (!iptal && (data as { goster?: boolean } | null)?.goster) setDurum('sor')
    })
    return () => {
      iptal = true
    }
  }, [oturum])

  if (durum === 'yok') return null
  if (durum === 'tamam') return <p className="glass-panel p-3 text-sm text-center text-ze-lime">Teşekkürler.</p>
  const hazir = SORULAR.every((s) => cevap[s.k])

  async function gonder() {
    setMesgul(true)
    setHata(false)
    const { data, error } = await supabase.rpc('beceri_anketi_yaz', { p_session: oturum, p_cihaz: cihazKimligi(), p_aciklik: cevap.aciklik, p_sure: cevap.sure, p_haksizlik: cevap.haksizlik })
    setMesgul(false)
    if (error || (data as { hata?: string } | null)?.hata) return setHata(true)
    setDurum('tamam')
  }

  return (
    <section className="glass-panel p-4 space-y-3 text-left" data-denetim="beceri-anketi">
      <p className="font-display font-bold text-sm">Üç kısa soru (istersen atla)</p>
      {SORULAR.map((s) => (
        <fieldset key={s.k} className="space-y-1">
          <legend className="text-sm">{s.metin}</legend>
          <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={s.metin}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={cevap[s.k] === n} className={`min-h-11 rounded-xl border font-bold ${cevap[s.k] === n ? 'bg-ze-cyan/30 border-ze-cyan' : 'bg-white/5 border-white/10'}`} onClick={() => setCevap((c) => ({ ...c, [s.k]: n }))}>
                {n}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <p className="text-[11px] text-slate-400">1 hiç katılmıyorum, 5 tamamen katılıyorum.</p>
      {hata && <p className="text-sm text-ze-danger">Gönderilemedi, tekrar dene.</p>}
      <div className="flex gap-2">
        <button type="button" className="ikincil-buton min-h-11 flex-1" onClick={() => setDurum('yok')}>
          Atla
        </button>
        <button type="button" className="parlak-buton min-h-11 flex-1 rounded-xl font-bold disabled:opacity-40" disabled={!hazir || mesgul} onClick={() => void gonder()}>
          Gönder
        </button>
      </div>
    </section>
  )
}
