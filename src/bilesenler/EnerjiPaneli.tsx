import { zombiGoster } from '../lib/zombiGoster'
import { useEffect, useMemo, useState } from 'react'
import { oku, sakla } from '../lib/cihaz'
import { takimEnerjileri, type EnerjiliOyuncu, type TakimEnerjisi } from '../lib/takimEnerjisi'
import { sonrakiAralik, uyariVar } from '../lib/yenidenDene'
import { takimBilgisi } from '../lib/takim'
import { kaleHaritaVerisi } from './KaleHaritasi'
import { usePerdeDegiskeni } from './PerdeKabugu'
import Gorsel, { adIndeksi } from './Gorsel'
import type { OyuncuSonucu } from '../lib/oyunMotoru'
import { KATMAN, useUstKatman } from '../lib/katmanlar'
import AvatarSimgesi from './Avatar'
import UiGorsel, { TakimAmblemi } from './UiGorsel'

/** Karakterlerinin üstünde zaten enerji barı olan sahneler: bireysel modda yalnız sınıf ortalaması gösterilir */
const KENDI_BARI_OLAN = ['zombi', 'roket', 'ejderha', 'arena', 'orman']
const KALABALIK = 40

export interface Enerjiler {
  oyuncular: EnerjiliOyuncu[]
  takimlar: TakimEnerjisi[]
  takimsiz: EnerjiliOyuncu[]
  /** Art arda istekler başarısız: ekrandaki değerler son bilinen değerlerdir */
  baglantiSorunu: boolean
}

/** Oyun sürerken bütün oyuncuların enerjisini (ve takım toplamlarını) getirir. */
export function useEnerjiler(oturum: string, anahtar: string | null): Enerjiler {
  const [veri, setVeri] = useState<{ sayi: number; uyeler: { ad: string; takim: number }[]; sonuclar: { ad: string; sonuc: OyuncuSonucu[]; hizli?: (1 | 0)[] }[] }>({ sayi: 0, uyeler: [], sonuclar: [] })
  const [sorun, setSorun] = useState(false)
  useEffect(() => {
    let iptal = false
    let t: number | undefined
    let hata = 0
    async function cek() {
      let tamam = false
      try {
        const [takim, { data }] = await Promise.all([kaleHaritaVerisi(oturum, anahtar), zombiGoster(oturum, anahtar)])
        if (iptal) return
        const sonuclar = (data as { oyuncular?: { ad: string; sonuc: OyuncuSonucu[]; hizli?: (1 | 0)[] }[] } | null)?.oyuncular
        // Takım bilgisi gelmediyse önceki takımlar korunur; yoksa panel bir anlığına bireysel görünüme düşer
        if (sonuclar) setVeri((v) => ({ sayi: takim ? takim.takimSayisi : v.sayi, uyeler: takim ? takim.oyuncular : v.uyeler, sonuclar }))
        tamam = !!takim && !!sonuclar
      } catch {
        if (iptal) return
      }
      hata = tamam ? 0 : hata + 1
      setSorun(uyariVar(hata))
      // İstek bitmeden yenisi başlamaz (yavaş ağda istekler üst üste binmez)
      t = window.setTimeout(() => void cek(), sonrakiAralik(hata))
    }
    void cek()
    return () => {
      iptal = true
      clearTimeout(t)
    }
  }, [oturum, anahtar])
  const enerjiler = useMemo(() => takimEnerjileri(veri.sonuclar, veri.uyeler, veri.sayi), [veri])
  return { ...enerjiler, baglantiSorunu: sorun }
}

const renk = (e: number) => (e >= 60 ? 'bg-emerald-400' : e >= 30 ? 'bg-amber-400' : 'bg-rose-500')

function Uye({ o, ince, etkinlik }: { o: EnerjiliOyuncu; ince: boolean; etkinlik: boolean }) {
  return (
    <li className="flex items-center gap-1.5 min-w-0" data-enerji={o.enerji}>
      {etkinlik ? (
        <AvatarSimgesi ad={o.ad} className={ince ? 'w-4 h-4 text-[9px]' : 'w-6 h-6 text-sm'} />
      ) : (
        <Gorsel ad={`ogrenci-${adIndeksi(o.ad, 8)}.webp`} emoji="🧑" className={ince ? 'w-4 h-4 shrink-0' : 'w-6 h-6 shrink-0'} />
      )}
      <span className="truncate flex-1 text-xs font-semibold">{o.ad}</span>
      <span className={`w-14 shrink-0 rounded-full bg-black/60 overflow-hidden ${ince ? 'h-1' : 'h-1.5'}`}>
        <span className={`block h-full ${renk(o.enerji)} transition-[width] duration-700`} style={{ width: `${o.enerji}%` }} />
      </span>
      <span className="w-6 shrink-0 text-right font-mono text-[10px] tabular-nums text-slate-300">{o.enerji}</span>
    </li>
  )
}

function Uyeler({ liste, sirala, etkinlik }: { liste: EnerjiliOyuncu[]; sirala: 'enerji' | 'ad'; etkinlik: boolean }) {
  const [hepsi, setHepsi] = useState(false)
  const kalabalik = liste.length > 11
  const enerjiye = [...liste].sort((a, b) => b.enerji - a.enerji || a.ad.localeCompare(b.ad, 'tr'))
  // Kalabalıkta en yüksek 8 ve en düşük 3 görünür
  const secilen = !kalabalik || hepsi ? enerjiye : [...enerjiye.slice(0, 8), ...enerjiye.slice(-3)]
  const sirali = sirala === 'ad' ? [...secilen].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')) : secilen
  const ince = liste.length >= KALABALIK || kalabalik
  return (
    <>
      <ul className={ince ? 'space-y-0.5' : 'space-y-1'}>
        {sirali.map((o, i) => (
          <Uye key={`${o.ad}-${i}`} o={o} ince={ince} etkinlik={etkinlik} />
        ))}
      </ul>
      {kalabalik && (
        <button className="text-xs text-slate-300 underline py-1" onClick={() => setHepsi((h) => !h)} aria-expanded={hepsi}>
          {hepsi ? 'Daha az göster' : `+${liste.length - secilen.length} kişi`}
        </button>
      )}
    </>
  )
}

/**
 * Oyun sahnesinin sağındaki enerji paneli. Takım modunda takım enerjisi üyelerin enerjilerinin toplamıdır (kapasite: üye × 100),
 * yanında üye başına ortalama yazar. Enerji yalnız göstergedir; kazanan hesabını değiştirmez.
 */
export default function EnerjiPaneli({ oturum, oyun, etkinlik = false }: { oturum: string; oyun: string; etkinlik?: boolean }) {
  const { oyuncular, takimlar, takimsiz, baglantiSorunu } = useEnerjiler(oturum, null)
  const [sirala, setSirala] = useState<'enerji' | 'ad'>(() => (oku('amfi_enerji_sira') === 'ad' ? 'ad' : 'enerji'))
  const [genis, setGenis] = useState(() => window.innerWidth >= 900)
  useEffect(() => {
    const f = () => setGenis(window.innerWidth >= 900)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  const ortulu = useUstKatman() >= KATMAN.menu
  const takimli = takimlar.length > 0
  const satirModu = !takimli && KENDI_BARI_OLAN.includes(oyun)
  const panel = genis && !ortulu && oyuncular.length > 0 && !satirModu
  usePerdeDegiskeni('--enerji-sag', panel ? 'clamp(13rem, 19vw, 21rem)' : '0px')
  const uyari = baglantiSorunu && !ortulu && (
    <p
      role="status"
      data-denetim="etiket"
      data-baglanti-sorunu
      className="fixed z-[45] left-1/2 -translate-x-1/2 rounded-full bg-slate-950/90 border border-amber-400/40 px-3 py-1 text-xs font-bold text-amber-200 pointer-events-none whitespace-nowrap"
      style={{ top: 'calc(var(--perde-ust, 0px) + 6px)' }}
    >
      Bağlantı sorunu, son bilinen değerler gösteriliyor
    </p>
  )
  if (!genis || ortulu || oyuncular.length === 0) return uyari || null
  const ortalama = Math.round(oyuncular.reduce((a, o) => a + o.enerji, 0) / oyuncular.length)
  if (satirModu)
    return (
      <>
      {uyari}
      <p
        data-denetim="etiket"
        data-sinif-ortalamasi={ortalama}
        className="fixed z-[45] rounded-full bg-slate-950/85 border border-white/15 px-3 py-1 text-xs font-bold pointer-events-none"
        style={{ right: 'calc(var(--perde-sag, 0px) + 12px)', bottom: 'calc(var(--perde-alt, 0px) + 8px)' }}
      >
        ⚡ Sınıf ortalaması {ortalama}
      </p>
      </>
    )
  return (
    <>
    {uyari}
    <aside
      data-denetim="enerji"
      aria-label="Enerji paneli"
      className="fixed z-[41] overflow-y-auto bg-slate-950/95 border-l border-white/10 p-2 space-y-2"
      style={{ top: 'var(--perde-ust, 0px)', right: 'var(--perde-sag, 0px)', bottom: 'var(--perde-alt, 0px)', width: 'var(--enerji-sag, 0px)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-300">
        <UiGorsel ad="enerji-pil" boyut={18} /> Enerji
      </p>
        <button
          className="text-[11px] underline text-slate-400 py-1"
          onClick={() => {
            const yeni = sirala === 'enerji' ? 'ad' : 'enerji'
            sakla('amfi_enerji_sira', yeni)
            setSirala(yeni)
          }}
        >
          {sirala === 'enerji' ? 'Ada göre sırala' : 'Enerjiye göre sırala'}
        </button>
      </div>
      {takimsiz.length > 0 && (
        <p data-takimsiz={takimsiz.length} className="rounded-full bg-white/10 px-2 py-1 text-center text-xs font-semibold text-slate-200">
          {takimsiz.length} kişi takımsız
        </p>
      )}
      {takimli ? (
        takimlar.map((t) => {
          const b = takimBilgisi(t.takim)
          return (
            <section key={t.takim} className="rounded-xl bg-white/[0.04] p-2 space-y-1" data-takim={t.takim} data-enerji={t.toplam} data-takim-enerji={t.toplam} style={{ borderLeft: `4px solid ${b.hex}` }}>
              <p className="flex items-baseline gap-2">
                <span className={`font-display font-extrabold text-sm ${b.yazi}`}>
                  <TakimAmblemi no={t.takim} boyut={22} /> {b.ad}
                </span>
                <span className="ml-auto font-display font-extrabold text-2xl tabular-nums">{t.toplam}</span>
              </p>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full transition-[width] duration-700" style={{ width: `${t.uyeler.length ? t.toplam / t.uyeler.length : 0}%`, background: b.hex }} />
              </div>
              <p className="text-[10px] text-slate-400">
                {t.uyeler.length} kişi · toplam enerji {t.toplam} · ort. {t.ortalama}
              </p>
              <Uyeler liste={t.uyeler} sirala={sirala} etkinlik={etkinlik} />
            </section>
          )
        })
      ) : (
        <section className="space-y-1">
          <p className="text-xs text-slate-300" data-sinif-ortalamasi={ortalama}>
            Sınıf ortalaması <b className="text-white">{ortalama}</b>
          </p>
          <Uyeler liste={oyuncular} sirala={sirala} etkinlik={etkinlik} />
        </section>
      )}
    </aside>
    </>
  )
}

/** Telefon kumandası: takım toplamları ve en düşük enerjili üç öğrenci (yalnız hoca görür). */
export function EnerjiOzeti({ oturum, anahtar }: { oturum: string; anahtar: string }) {
  const { oyuncular, takimlar } = useEnerjiler(oturum, anahtar)
  const oynayan = oyuncular.filter((o) => o.oynadi)
  if (oynayan.length === 0) return null
  const dusuk = [...oynayan].sort((a, b) => a.enerji - b.enerji).slice(0, 3)
  return (
    <section className="cam-panel rounded-2xl p-3 space-y-2" data-denetim="enerji-ozeti">
      <p className="text-xs font-bold text-slate-300">
        <UiGorsel ad="enerji-pil" boyut={18} /> Enerji
      </p>
      {takimlar.map((t) => (
        <p key={t.takim} className="flex justify-between gap-2 text-sm" data-takim={t.takim} data-enerji={t.toplam}>
          <span className={takimBilgisi(t.takim).yazi}>
            <TakimAmblemi no={t.takim} /> {takimBilgisi(t.takim).ad}
          </span>
          <span className="font-mono">
            <span className="text-slate-400 text-xs">{t.uyeler.length} kişi · toplam enerji </span>
            {t.toplam} <span className="text-slate-500">· ort. {t.ortalama}</span>
          </span>
        </p>
      ))}
      <p className="text-xs font-bold text-amber-200">Yardım gereken</p>
      {dusuk.map((o, i) => (
        <p key={`${o.ad}-${i}`} className="flex justify-between text-sm">
          <span className="truncate">{o.ad}</span>
          <span className="font-mono">{o.enerji}</span>
        </p>
      ))}
    </section>
  )
}
