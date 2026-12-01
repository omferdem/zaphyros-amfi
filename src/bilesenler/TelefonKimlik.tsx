// Telefonun üstünde duran kimlik şeridi: solda öğrencinin avatarı, adı, sırası ve puanı; ortada enerjisi; sağda takımı ve
// takımının toplam, ortalama enerjisi. Perdedeki kadro şeridiyle aynı avatar ve aynı enerji kuralı kullanılır.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi } from '../lib/cihaz'
import { enerjiHesapla, type OyuncuSonucu } from '../lib/oyunMotoru'
import { takimBilgisi } from '../lib/takim'
import { PUANIM_OLAYI, aralik } from '../lib/yoklamaAraligi'
import { periyodik } from '../lib/yukKalkani'
import { ENERJIM_OLAYI } from '../lib/telefonSonucu'
import AvatarSimgesi from './Avatar'
import { TakimAmblemi } from './UiGorsel'

interface Dizi {
  sonuc: OyuncuSonucu[]
  hizli?: (1 | 0)[]
}
interface Enerjim {
  ben: Dizi | null
  takim: number | null
  /** Görünen ad (0065); yoksa girişte kullanılan ad gösterilir */
  ad?: string | null
  uyeler: Dizi[] | null
}
interface Puanim {
  toplam: number
  sira: number | null
}

const renk = (e: number) => (e >= 60 ? 'bg-emerald-400' : e >= 30 ? 'bg-amber-400' : 'bg-rose-500')

export default function TelefonKimlik({ oturum, adYedek }: { oturum: string; adYedek: string | null }) {
  const [d, setD] = useState<Enerjim | null>(null)
  const [puan, setPuan] = useState<Puanim | null>(null)
  // Yük: enerji ve puan ilk açılışta sorulur (enerji arada seyrek yinelenir). Sonuç açılınca ikisi de soru ekranının
  // tek isteğinden gelir.
  useEffect(() => {
    let iptal = false
    // Yanıt gelmezse son bilinen değerler ekranda kalır
    const yaz = (v: (Enerjim & { hata?: string }) | null | undefined) => !iptal && v && !v.hata && setD(v)
    async function cek() {
      const { data } = await supabase.rpc('benim_enerjim', { p_session: oturum, p_cihaz: cihazKimligi() })
      yaz(data as Enerjim | null)
    }
    const dinle = (e: Event) => yaz((e as CustomEvent<Enerjim>).detail)
    window.addEventListener(ENERJIM_OLAYI, dinle)
    // Bütün sınıf aynı anda sormasın
    const ilk = setTimeout(() => void cek(), 500 + Math.random() * 4500)
    const durdur = periyodik(cek, aralik('kimlik'))
    return () => {
      iptal = true
      clearTimeout(ilk)
      durdur()
      window.removeEventListener(ENERJIM_OLAYI, dinle)
    }
  }, [oturum])
  useEffect(() => {
    let iptal = false
    const yaz = (x: Puanim | null | undefined) => !iptal && x && typeof x.toplam === 'number' && setPuan(x)
    const dinle = (e: Event) => yaz((e as CustomEvent<Puanim>).detail)
    window.addEventListener(PUANIM_OLAYI, dinle)
    const ilk = setTimeout(() => void supabase.rpc('benim_sonucum', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => yaz(data as Puanim | null)), Math.random() * 4000)
    return () => {
      iptal = true
      clearTimeout(ilk)
      window.removeEventListener(PUANIM_OLAYI, dinle)
    }
  }, [oturum])

  const ad = d?.ad ?? adYedek
  if (!d?.ben || !ad) return null
  const ben = enerjiHesapla(d.ben.sonuc, d.ben.hizli).enerji
  const takim = d.takim && d.uyeler?.length ? { no: d.takim, uye: d.uyeler.length, toplam: d.uyeler.reduce((a, u) => a + enerjiHesapla(u.sonuc, u.hizli).enerji, 0) } : null
  const b = takim ? takimBilgisi(takim.no) : null
  const dusuk = ben < 30
  return (
    <div className="sticky top-0 z-30 -mx-1 rounded-b-2xl bg-slate-950/95 border border-white/10" data-denetim="telefon-enerji" data-enerji={ben} data-takim={takim?.no}>
      <div className="h-14 flex items-center gap-2 px-2">
        <AvatarSimgesi ad={ad} className="w-8 h-8 text-lg" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-sm font-bold text-white truncate" data-telefon-ad>
            {ad}
          </p>
          <p className="text-[11px] text-amber-200 tabular-nums whitespace-nowrap" data-puan={puan?.toplam ?? 0} data-sira={puan?.sira ?? ''}>
            {puan?.sira ? `${puan.sira}. sıra · ` : ''}
            {puan?.toplam ?? 0} puan
          </p>
        </div>
        <div className="w-[4.5rem] shrink-0 space-y-1" aria-label={`Enerjin ${ben}`}>
          <p className={`text-center text-sm font-extrabold tabular-nums leading-none ${dusuk ? 'text-rose-300' : 'text-white'}`}>⚡ {ben}</p>
          <span className="block h-1.5 rounded-full bg-white/10 overflow-hidden" aria-hidden>
            <span className={`block h-full ${renk(ben)} transition-[width] duration-700`} style={{ width: `${ben}%` }} />
          </span>
        </div>
        {takim && b && (
          <div className="shrink-0 flex items-center gap-1 leading-tight" data-telefon-takim data-toplam={takim.toplam} data-ort={Math.round(takim.toplam / takim.uye)}>
            <TakimAmblemi no={takim.no} boyut={24} />
            <div className="text-right">
              <p className={`text-xs font-bold ${b.yazi}`}>{b.ad}</p>
              <p className="text-[10px] text-slate-300 tabular-nums whitespace-nowrap">toplam {takim.toplam}</p>
              <p className="text-[10px] text-slate-300 tabular-nums whitespace-nowrap">
                ort. {Math.round(takim.toplam / takim.uye)}, {takim.uye} kişi
              </p>
            </div>
          </div>
        )}
      </div>
      {dusuk && (
        <p className="border-t border-rose-400/30 px-2 py-1 text-center text-xs font-bold text-rose-300" role="status" data-denetim="enerji-dusuk">
          Enerjin düşük: bir soru bil, dolsun
        </p>
      )}
    </div>
  )
}
