import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi } from '../lib/cihaz'
import { enerjiHesapla, type OyuncuSonucu } from '../lib/oyunMotoru'
import { takimBilgisi } from '../lib/takim'
import UiGorsel, { TakimAmblemi } from './UiGorsel'

interface Dizi {
  sonuc: OyuncuSonucu[]
  hizli?: (1 | 0)[]
}
interface Enerjim {
  soru: number
  ben: Dizi | null
  takim: number | null
  uyeler: Dizi[] | null
}

const renk = (e: number) => (e >= 60 ? 'bg-emerald-400' : e >= 30 ? 'bg-amber-400' : 'bg-rose-500')

/** Telefonda küçük enerji satırı: kendi enerjin ve takımının toplamı. İlk soru açılana kadar ve soru yoksa görünmez. */
export default function TelefonEnerjisi({ oturum, anahtar }: { oturum: string; /** Soru ya da sonuç değiştikçe yeniden sorulur */ anahtar: string }) {
  const [d, setD] = useState<Enerjim | null>(null)
  useEffect(() => {
    let iptal = false
    void supabase.rpc('benim_enerjim', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      const v = data as (Enerjim & { hata?: string }) | null
      if (!iptal && v && !v.hata) setD(v)
    })
    return () => {
      iptal = true
    }
  }, [oturum, anahtar])
  if (!d?.ben || d.soru === 0) return null
  const ben = enerjiHesapla(d.ben.sonuc, d.ben.hizli).enerji
  const toplam = d.uyeler?.reduce((a, u) => a + enerjiHesapla(u.sonuc, u.hizli).enerji, 0)
  const b = d.takim ? takimBilgisi(d.takim) : null
  return (
    <p className="flex items-center gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-3 py-1.5 text-xs" data-denetim="telefon-enerji" data-enerji={ben} data-takim={d.takim ?? undefined}>
      <span className="font-bold whitespace-nowrap">
        <UiGorsel ad={ben > 0 ? 'enerji-pil' : 'enerji-bos'} boyut={18} /> {ben}
      </span>
      <span className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <span className={`block h-full ${renk(ben)} transition-[width] duration-700`} style={{ width: `${ben}%` }} />
      </span>
      {b && toplam !== undefined && (
        <span className={`font-bold whitespace-nowrap ${b.yazi}`}>
          <TakimAmblemi no={d.takim!} /> {b.ad} · {d.uyeler?.length} kişi: <span className="tabular-nums">{toplam}</span>
        </span>
      )}
    </p>
  )
}
