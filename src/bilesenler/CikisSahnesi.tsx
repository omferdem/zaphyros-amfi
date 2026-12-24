import { useCallback, useEffect, useState } from 'react'
import { CIKIS_SURESI, type GecenDers, type OylamaDagilimi } from '../lib/cikisSorusu'
import { supabase } from '../lib/supabase'
import type { DersDurumu } from '../lib/tipler'
import Halka from './Halka'
import { useKalanSaniye } from './Etkinlik'

/** Perdede çıkış sorusu: yalnız kaç kişinin yazdığı görünür, cevap metni bu ekrana hiç gelmez. */
export function CikisSahnesi({ oturumId, adimId, durakladi, bitir }: { oturumId: string; adimId: string; durakladi: boolean; bitir: () => void }) {
  const [durum, setDurum] = useState<DersDurumu['adim']>(null)
  const yenile = useCallback(async () => {
    const { data } = await supabase.rpc('ders_durumu', { p_session: oturumId })
    const d = data as DersDurumu | null
    if (d?.adim?.id === adimId) setDurum(d.adim)
  }, [oturumId, adimId])
  useEffect(() => {
    void yenile()
    const t = setInterval(yenile, 3000)
    return () => clearInterval(t)
  }, [yenile])
  const kalan = useKalanSaniye(durum?.kalan_ms, adimId, durakladi)
  return (
    <main className="min-h-full flex flex-col items-center justify-center gap-8 p-5 lg:p-8 text-center" data-denetim="cikis-sahnesi">
      <p className="text-sm font-mono uppercase tracking-widest text-amber-300">Son 2 dakika</p>
      <div data-denetim="icerik" className="grid gap-5 lg:grid-cols-2 w-full max-w-5xl">
        {['Bugün aklında kalan tek şey', 'Anlamadığın yer'].map((s) => (
          <p key={s} className="cam-panel rounded-3xl p-6 lg:p-10 text-3xl lg:text-5xl font-extrabold leading-tight">
            {s}
          </p>
        ))}
      </div>
      <p className="text-lg text-slate-300">Telefonundan yaz. Adın görünmez. Anlaşılmayan yerlerden seçilenler gelecek dersin başında gösterilebilir.</p>
      <div className="flex items-center gap-8">
        <p>
          <b className="text-6xl font-extrabold tabular-nums">{durum?.cevap_sayisi ?? 0}</b>
          <span className="block text-sm text-slate-400">kişi yazdı</span>
        </p>
        {kalan !== null && <Halka oran={kalan / CIKIS_SURESI} etiket={kalan} boyut={110} />}
      </div>
      <button className="parlak-buton rounded-xl px-6 py-3 font-bold" onClick={bitir}>
        Dersi bitir
      </button>
    </main>
  )
}

export function OylamaCubuklari({ oylama, buyuk = false }: { oylama: OylamaDagilimi; buyuk?: boolean }) {
  const toplam = Math.max(1, oylama.secenekler.reduce((t, s) => t + s.sayi, 0))
  return (
    <ul className={buyuk ? 'space-y-4' : 'space-y-1.5'}>
      {oylama.secenekler.map((s, i) => (
        <li key={i} className={buyuk ? 'text-2xl lg:text-3xl font-bold' : 'text-sm'}>
          <span className="flex justify-between gap-4">
            <span className="min-w-0 break-words">{s.ad}</span>
            <span className="tabular-nums whitespace-nowrap">
              {s.sayi} oy · %{Math.round((100 * s.sayi) / toplam)}
            </span>
          </span>
          <span className={`block ${buyuk ? 'h-4 mt-2' : 'h-2 mt-1'} rounded-full bg-white/10 overflow-hidden`}>
            <span className="block h-full bg-violet-400" style={{ width: `${(100 * s.sayi) / toplam}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Dersin ilk ekranı: geçen dersin en çok bölünen oylaması ve hocanın işaretlediği "anlamadım" cevapları, isimsiz. */
export function GecenDersSahnesi({ g, ileri }: { g: GecenDers; ileri: () => void }) {
  return (
    <main className="min-h-full flex flex-col justify-center gap-6 p-5 lg:p-8 max-w-6xl mx-auto w-full" data-denetim="gecen-ders">
      <h1 className="text-4xl lg:text-6xl font-extrabold">Geçen ders</h1>
      <div data-denetim="icerik" className={`grid gap-6 ${g.oylama && g.anlamadim.length ? 'lg:grid-cols-2' : ''}`}>
        {g.oylama && (
          <section className="cam-panel rounded-3xl p-6 lg:p-8 space-y-5">
            <p className="text-sm font-bold text-amber-300">Sınıfın en çok bölündüğü oylama</p>
            <h2 className="text-2xl lg:text-4xl font-extrabold leading-snug">{g.oylama.soru}</h2>
            <OylamaCubuklari oylama={g.oylama} buyuk />
          </section>
        )}
        {g.anlamadim.length > 0 && (
          <section className="cam-panel rounded-3xl p-6 lg:p-8 space-y-4">
            <p className="text-sm font-bold text-amber-300">Anlaşılmayan yerler</p>
            <ul className="space-y-4">
              {g.anlamadim.map((a) => (
                <li key={a} className="text-2xl lg:text-4xl font-bold leading-snug break-words">
                  {a}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <button className="parlak-buton rounded-xl px-6 py-3 font-bold self-start" onClick={ileri}>
        Derse geç ▶
      </button>
    </main>
  )
}
