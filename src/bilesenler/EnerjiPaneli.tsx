import { zombiGoster } from '../lib/zombiGoster'
import { useEffect, useMemo, useRef, useState } from 'react'
import { oyunSonuOzeti, takimEnerjileri, type EnerjiliOyuncu, type TakimEnerjisi } from '../lib/takimEnerjisi'
import { ortakKaynak, type KaynakDurumu } from '../lib/ortakKaynak'
import { kaleHaritaVerisi } from './KaleHaritasi'
import { usePerdeDegiskeni } from './PerdeKabugu'
import type { OyuncuSonucu } from '../lib/oyunMotoru'
import { KATMAN, useUstKatman } from '../lib/katmanlar'
import SiralamaKutusu from './SiralamaKutusu'
import { useKadroPuanlari } from '../lib/kadroPuanlari'
import { useOyunSkoru } from '../lib/oyunSkoru'


export interface Enerjiler {
  oyuncular: EnerjiliOyuncu[]
  takimlar: TakimEnerjisi[]
  takimsiz: EnerjiliOyuncu[]
  /** Art arda istekler başarısız: ekrandaki değerler son bilinen değerlerdir */
  baglantiSorunu: boolean
}

interface EnerjiVerisi {
  sayi: number
  uyeler: { ad: string; k?: string; takim: number }[]
  sonuclar: { ad: string; k?: string; sonuc: OyuncuSonucu[]; hizli?: (1 | 0)[] }[]
}

/** Oyun sürerken bütün oyuncuların enerjisini (ve takım toplamlarını) getirir. */
export function useEnerjiler(oturum: string, anahtar: string | null, etkin = true): Enerjiler {
  const [durum, setDurum] = useState<KaynakDurumu<EnerjiVerisi>>({ veri: null, sorun: false })
  useEffect(() => {
    setDurum({ veri: null, sorun: false })
    // Oyun oynanmıyorken (kapalı panel) sunucuya sorulmaz
    if (!etkin) return
    return ortakKaynak<EnerjiVerisi>(
      `enerji|${oturum}|${anahtar ?? ''}`,
      async (onceki) => {
        const [takim, { data }] = await Promise.all([kaleHaritaVerisi(oturum, anahtar, true), zombiGoster(oturum, anahtar)])
        const sonuclar = (data as { oyuncular?: EnerjiVerisi['sonuclar'] } | null)?.oyuncular
        // Takım bilgisi gelmediyse önceki takımlar korunur; yoksa panel bir anlığına bireysel görünüme düşer
        const veri = sonuclar ? { sayi: takim ? takim.takimSayisi : (onceki?.sayi ?? 0), uyeler: takim ? takim.oyuncular : (onceki?.uyeler ?? []), sonuclar } : null
        return { veri, tamam: !!takim && !!sonuclar }
      },
      setDurum,
    )
  }, [oturum, anahtar, etkin])
  const enerjiler = useMemo(() => takimEnerjileri(durum.veri?.sonuclar ?? [], durum.veri?.uyeler ?? [], durum.veri?.sayi ?? 0), [durum.veri])
  return { ...enerjiler, baglantiSorunu: durum.sorun }
}

/**
 * Oyun sahnesinin sağındaki skor tablosu: takım puanları, öğrencinin cevapları, soru puanı ve yetenek + soru toplamı.
 */
export default function EnerjiPaneli({ oturum, soruAcik = false }: { oturum: string; /** Soru açıkken puanlar dondurulur: tablo kimin doğru bildiğini sonuçtan önce ele vermesin */ soruAcik?: boolean }) {
  const { oyuncular, takimlar, takimsiz, baglantiSorunu } = useEnerjiler(oturum, null)
  const canliPuanlar = useKadroPuanlari(oturum)
  const sonKapali = useRef<typeof canliPuanlar>([])
  if (!soruAcik) sonKapali.current = canliPuanlar
  const puanlar = sonKapali.current
  const skor = useOyunSkoru()
  const [genis, setGenis] = useState(() => window.innerWidth >= 900)
  useEffect(() => {
    const f = () => setGenis(window.innerWidth >= 900)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  const ortulu = useUstKatman() >= KATMAN.menu
  const panel = genis && !ortulu && oyuncular.length > 0
  usePerdeDegiskeni('--enerji-sag', panel ? 'clamp(16rem, 21vw, 23rem)' : '0px')
  // Tablo görünürken sahnelerin kendi lider listeleri gizlenir (aynı bilgi iki kez durmasın)
  useEffect(() => {
    if (!panel) return
    document.body.classList.add('skor-paneli')
    return () => document.body.classList.remove('skor-paneli')
  }, [panel])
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
  if (!panel) return uyari || null
  return (
    <>
      {uyari}
      <aside
        data-denetim="enerji"
        aria-label="Skor tablosu"
        className="fixed z-[41] overflow-hidden bg-slate-950/95 border-l border-white/10 p-2 space-y-1"
        style={{ top: 'var(--perde-ust, 0px)', right: 'var(--perde-sag, 0px)', bottom: 'calc(var(--perde-alt, 0px) + var(--kadro-alt, 0px))', width: 'var(--enerji-sag, 0px)' }}
      >
        <SiralamaKutusu oyuncular={oyuncular} takimlar={takimlar} takimsiz={takimsiz} puanlar={puanlar} skor={skor} />
      </aside>
    </>
  )
}

/** Telefon kumandası: yardım gereken, en çok gelişen ve en hızlı üçer öğrenci ile katılmayanlar (yalnız hoca görür, perdede gösterilmez). */
export function EnerjiOzeti({ oturum, anahtar }: { oturum: string; anahtar: string }) {
  const { oyuncular } = useEnerjiler(oturum, anahtar)
  const oynayan = oyuncular.filter((o) => o.oynadi)
  const katilmayan = oyuncular.length - oynayan.length
  if (oynayan.length === 0) return null
  const dusuk = [...oynayan].sort((a, b) => a.dogru - b.dogru || a.ad.localeCompare(b.ad, 'tr')).slice(0, 3)
  const { gelisen, hizli } = oyunSonuOzeti(oyuncular)
  const liste = (baslik: string, renk: string, kayitlar: EnerjiliOyuncu[], deger: (o: EnerjiliOyuncu) => string, denetim: string) =>
    kayitlar.length > 0 && (
      <div className="space-y-1" data-denetim={denetim}>
        <p className={`text-xs font-bold ${renk}`}>{baslik}</p>
        {kayitlar.map((o, i) => (
          <p key={`${o.ad}-${i}`} className="flex justify-between gap-2 text-sm">
            <span className="truncate">{o.ad}</span>
            <span className="font-mono whitespace-nowrap">{deger(o)}</span>
          </p>
        ))}
      </div>
    )
  return (
    <section className="cam-panel rounded-2xl p-3 space-y-2" data-denetim="enerji-ozeti">
      <p className="text-xs font-bold text-amber-200">Yardım gereken</p>
      {dusuk.map((o, i) => (
        <p key={`${o.ad}-${i}`} className="flex justify-between text-sm">
          <span className="truncate">{o.ad}</span>
          <span className="font-mono">{o.dogru} doğru</span>
        </p>
      ))}
      {liste('En çok gelişen', 'text-emerald-300', gelisen, (o) => `+${o.gelisim} doğru`, 'ozet-gelisen')}
      {liste('En hızlı', 'text-cyan-300', hizli, (o) => `${o.hizliSay} hızlı`, 'ozet-hizli')}
      {katilmayan > 0 && (
        <p className="text-sm text-slate-300" data-katilmayan={katilmayan}>
          Katılmayan {katilmayan} kişi
        </p>
      )}
    </section>
  )
}
