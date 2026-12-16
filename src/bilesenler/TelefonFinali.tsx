import { useEffect, useState } from 'react'
import { cihazKimligi } from '../lib/cihaz'
import { oyuncuAnahtari } from '../lib/md5'
import { supabase } from '../lib/supabase'
import { Rozetlerim } from './Rozetler'
import UiGorsel from './UiGorsel'

interface Sonuc {
  sira: number | null
  toplam: number
  oyuncu: number
  dogru_say: number
  seri: number
}

export const finalKanali = (oturum: string) => `final:${oturum}`

/** Perdede final açılınca telefonda kendi sırasını, puanını, doğru sayısını ve en iyi serisini gösterir (kanal herkese açık, veri RPC'den gelir). */
export default function TelefonFinali({ oturum }: { oturum: string }) {
  const [sonuc, setSonuc] = useState<Sonuc | null>(null)
  // Beceri aşaması olan oyunda perde "yetenek + soru" sırasını ve toplamını yollar
  const [oyunSirasi, setOyunSirasi] = useState<{ sira: number; oyuncu: number; baslik: string; yazi: string } | null>(null)
  // Rozetleri perde final sırasında hesaplatır: kart açıldıktan kısa süre sonra sorulur
  const [rozetHazir, setRozetHazir] = useState(false)
  useEffect(() => {
    if (!sonuc) return setRozetHazir(false)
    const t = setTimeout(() => setRozetHazir(true), 2500)
    return () => clearTimeout(t)
  }, [sonuc])
  useEffect(() => {
    const kanal = supabase.channel(finalKanali(oturum), { config: { broadcast: { self: false } } })
    kanal.on('broadcast', { event: 'final' }, async () => {
      const { data } = await supabase.rpc('benim_sonucum', { p_session: oturum, p_cihaz: cihazKimligi() })
      const d = data as Partial<Sonuc> | null
      if (d && typeof d.toplam === 'number') setSonuc({ sira: d.sira ?? null, toplam: d.toplam, oyuncu: d.oyuncu ?? 0, dogru_say: d.dogru_say ?? 0, seri: d.seri ?? 0 })
    })
    kanal.on('broadcast', { event: 'sira' }, ({ payload }) => {
      const p = payload as { baslik?: string; liste?: [string, number, string][] }
      const ben = oyuncuAnahtari(oturum, cihazKimligi())
      const satir = p.liste?.find((x) => x[0] === ben)
      if (satir) setOyunSirasi({ sira: satir[1], oyuncu: p.liste!.length, baslik: p.baslik ?? '', yazi: satir[2] })
    })
    kanal.on('broadcast', { event: 'kapat' }, () => {
      setSonuc(null)
      setOyunSirasi(null)
    })
    kanal.subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum])
  if (!sonuc) return null
  const sira = oyunSirasi?.sira ?? sonuc.sira
  const oyuncu = oyunSirasi?.oyuncu ?? sonuc.oyuncu
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-6" role="dialog" aria-label="Yarışma sonucun">
      <div className="glass-panel rounded-3xl p-6 text-center space-y-3 max-w-sm w-full animate-pop max-h-[92vh] overflow-y-auto">
        <p className="flex justify-center">
          <UiGorsel ad={sira === 1 ? 'madalya-altin' : sira === 2 ? 'madalya-gumus' : sira === 3 ? 'madalya-bronz' : 'podyum'} boyut={96} />
        </p>
        <h2 className="font-display font-extrabold text-2xl">Yarışma bitti</h2>
        {sira ? (
          <p className="text-lg">
            {oyuncu} kişi arasında <b className="text-ze-cyan">{sira}. oldun</b>
          </p>
        ) : (
          <p className="text-slate-300">Bu turda cevap vermedin.</p>
        )}
        {oyunSirasi && (
          <p className="font-display font-extrabold text-xl text-cyan-200">
            {oyunSirasi.baslik}: {oyunSirasi.yazi}
            {sonuc.sira && <span className="block text-xs font-normal text-slate-300">Soru sıralamasında {sonuc.sira}. oldun</span>}
          </p>
        )}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/5 p-2">
            <p className="font-mono font-extrabold text-xl text-ze-lime">{sonuc.toplam}</p>
            <p className="text-[11px] text-slate-400">soru puanı</p>
          </div>
          <div className="rounded-xl bg-white/5 p-2">
            <p className="font-mono font-extrabold text-xl">{sonuc.dogru_say}</p>
            <p className="text-[11px] text-slate-400">doğru</p>
          </div>
          <div className="rounded-xl bg-white/5 p-2">
            <p className="font-mono font-extrabold text-xl text-ze-yellow">{sonuc.seri >= 3 ? `🔥${sonuc.seri}` : sonuc.seri}</p>
            <p className="text-[11px] text-slate-400">en iyi seri</p>
          </div>
        </div>
        {rozetHazir && <Rozetlerim oturum={oturum} bitti />}
        <button className="btn-primary w-full py-3 rounded-2xl font-display font-bold" onClick={() => setSonuc(null)}>
          Tamam
        </button>
      </div>
    </div>
  )
}
