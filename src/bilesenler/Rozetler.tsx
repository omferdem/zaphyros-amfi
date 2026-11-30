// Rozet gösterimleri: öğrencinin bitiş ekranı ve birikmiş rozetleri, hocanın "Bugünün rozetleri" şeridi.
// Rozet yoksa hiçbir şey çizilmez.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi } from '../lib/cihaz'
import { ROZETLER, rozetGruplari, rozetMi, type RozetAnahtari } from '../lib/rozet'
import UiGorsel from './UiGorsel'

const NOT_DEGIL = <p className="text-[11px] text-slate-400">Rozetler not değildir.</p>

interface Benim {
  oturum: string[]
  birikmis: { rozet: string; sayi: number }[]
}

/** Öğrencinin telefonu: bu oturumda kazandıkları ve (derste) bu şubede birikenler. `bitti` değişince yeniden sorulur. */
export function Rozetlerim({ oturum, bitti }: { oturum: string; bitti: boolean }) {
  const [d, setD] = useState<Benim | null>(null)
  useEffect(() => {
    let iptal = false
    void supabase.rpc('rozetlerim', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      const v = data as (Benim & { hata?: string }) | null
      if (!iptal && v && !v.hata && v.oturum) setD(v)
    })
    return () => {
      iptal = true
    }
  }, [oturum, bitti])
  if (!d) return null
  const yeni = bitti ? d.oturum.filter(rozetMi) : []
  const birikmis = d.birikmis.filter((b) => rozetMi(b.rozet))
  if (yeni.length === 0 && birikmis.length === 0) return null
  return (
    <div className="glass-panel p-4 space-y-3 text-left" data-denetim="rozetlerim">
      {yeni.length > 0 && (
        <>
          <p className="font-display font-bold text-sm text-ze-yellow">Kazandığın rozetler</p>
          <ul className="space-y-2">
            {yeni.map((r) => (
              <li key={r} className="flex items-center gap-3" data-rozet={r}>
                <UiGorsel ad={`rozet-${r}`} boyut={48} />
                <span className="min-w-0">
                  <b className="block text-sm">{ROZETLER[r].ad}</b>
                  <span className="block text-xs text-slate-300">{ROZETLER[r].neden}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {birikmis.length > 0 && (
        <>
          <p className="text-xs font-bold text-slate-300">Bu derste biriken rozetlerin</p>
          <ul className="grid grid-cols-4 gap-2" data-denetim="rozet-birikmis">
            {birikmis.map((b) => (
              <li key={b.rozet} className="flex flex-col items-center gap-0.5 text-center" title={ROZETLER[b.rozet as RozetAnahtari].neden}>
                <UiGorsel ad={`rozet-${b.rozet as RozetAnahtari}`} boyut={40} />
                <span className="text-[10px] leading-tight text-slate-200">
                  {ROZETLER[b.rozet as RozetAnahtari].ad}
                  {b.sayi > 1 && ` ×${b.sayi}`}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {NOT_DEGIL}
    </div>
  )
}

/** Hocanın finali ve kapanış ekranı. `hesapla` true ise önce sunucudan ara hesap istenir (oyun finali). */
export function RozetSeridi({ oturum, hesapla = false }: { oturum: string; hesapla?: boolean }) {
  const [liste, setListe] = useState<{ ad: string; rozet: string }[]>([])
  useEffect(() => {
    let iptal = false
    void (async () => {
      if (hesapla) await supabase.rpc('rozetleri_hesapla', { p_session: oturum })
      const { data } = await supabase.rpc('rozetler_goster', { p_session: oturum })
      const v = data as { rozetler?: { ad: string; rozet: string }[] } | null
      if (!iptal && v?.rozetler) setListe(v.rozetler)
    })()
    return () => {
      iptal = true
    }
  }, [oturum, hesapla])
  const gruplar = rozetGruplari(liste)
  if (gruplar.length === 0) return null
  return (
    <div className="glass-panel p-4 space-y-3 max-w-4xl mx-auto" data-denetim="rozet-seridi">
      <p className="font-display font-extrabold text-lg text-ze-yellow">Bugünün rozetleri</p>
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-3">
        {gruplar.map((g) => (
          <li key={g.rozet} className="flex items-center gap-2 text-left" data-rozet={g.rozet}>
            <UiGorsel ad={`rozet-${g.rozet}`} boyut={48} />
            <span className="max-w-[14rem]">
              <b className="block text-sm">{ROZETLER[g.rozet].ad}</b>
              <span className="block text-xs text-slate-300">
                {g.adlar.slice(0, 4).join(', ')}
                {g.adlar.length > 4 && ` +${g.adlar.length - 4} kişi`}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {NOT_DEGIL}
    </div>
  )
}
