import { HAMLELER, kavgaHesapla, type KavgaOzeti } from '../lib/kavga'
import KavgaSahnesi from './KavgaSahnesi'
import { nisanHedefleri, type NisanDurumu } from '../lib/nisan'
import NisanSahnesi from './NisanSahnesi'
import { useEffect, useMemo, useState } from 'react'
import { zombiHesapla, type ZombiSorusu } from '../lib/zombi'
import { roketHesapla } from '../lib/roket'
import { ormanHesapla } from '../lib/orman'
import { ejderhaHesapla } from '../lib/ejderha'
import { arenaHesapla } from '../lib/arena'
import { KALE_HAMLELERI, kaleKusatmaHesapla, type KaleKusatmaOzeti } from '../lib/kaleKusatma'
import { merdivenHesapla, type MerdivenSorusu } from '../lib/merdiven'
import { halatTurHesapla, kuleTurHesapla, type TakimOzeti } from '../lib/takimOyunlari'
import type { OyunAnahtari } from '../lib/oyun'
import { sahteOyuncular, tohumluRastgele } from '../lib/oyunMotoru'
import { ZombiSahnesi } from './ZombiPaneli'
import { OrmanSahnesi } from './OrmanSahnesi'
import { ArenaSahnesi, EjderhaSahnesi, KuleSahnesi, RoketSahnesi } from './GrafikOyunlari'
import { KaleHaritaSahnesi } from './KaleHaritasi'
import { Merdiven } from './MerdivenPaneli'
import { HalatSahnesi } from './HalatSahnesi'
import { HocaYarisSahnesi } from './HocaYarisSahnesi'
import { EnerjiSaglayici } from './KarakterEnerjisi'
import HedefSahnesi from './HedefSahnesi'
import { hedefHalkasi, type HedefAtisi, type HedefBicimi, type HedefDurumu } from '../lib/hedef'
import { KATMAN, SahneIcinde, useSahne, useUstKatman } from '../lib/katmanlar'
import { takimEnerjileri } from '../lib/takimEnerjisi'
import { KadroSeridi } from './SahneKadro'

export type SonucDizisi = (1 | 0 | -1 | null)[]
export interface SahneOyuncusu {
  ad: string
  sonuc: SonucDizisi
}

/** Oyuncuları takımlara böler ve takim_soru_ozeti çıktısının aynısını üretir. */
export function takimOzetiUret(oyuncular: SahneOyuncusu[], takimSayisi: number, toplam: number, k: number): TakimOzeti {
  return {
    sayi: takimSayisi,
    sorular: Array.from({ length: toplam }, (_, i) => ({ adim: `p${i}`, sira: i + 1, acildi: i < k })),
    takimlar: Array.from({ length: takimSayisi }, (_, t) => {
      const uyeler = oyuncular.filter((_, i) => i % takimSayisi === t)
      return {
        takim: t + 1,
        uye: uyeler.length,
        sorular: Array.from({ length: toplam }, (_, i) => ({
          dogru: uyeler.filter((o) => o.sonuc[i] === 1).length,
          yanlis: uyeler.filter((o) => o.sonuc[i] === 0).length,
        })),
      }
    }),
  }
}

/** Önizlemedeki kadro: örnek oyuncular, canlı oyundakiyle aynı enerji kuralıyla */
function ornekKadro(oyuncular: SahneOyuncusu[], k: number, takimSayisi: number) {
  return takimEnerjileri(
    oyuncular.map((o) => ({ ad: o.ad, sonuc: o.sonuc.map((s, q) => (q < k ? s : null)) })),
    oyuncular.map((o, i) => ({ ad: o.ad, takim: (i % Math.max(1, takimSayisi)) + 1 })),
    takimSayisi,
  )
}

/** Prova ve önizleme için "Hedefi Vur" atışları: her doğru cevap, oyuncuya ve soruya göre sabit bir yere saplanır. */
function ornekHedef(bicim: HedefBicimi, oyuncular: SahneOyuncusu[], k: number, takimSayisi?: number): HedefDurumu {
  const atislar: HedefAtisi[] = []
  for (let q = 0; q < k; q++) {
    oyuncular.forEach((o, i) => {
      if (o.sonuc[q] !== 1) return
      const r = tohumluRastgele(q * 101 + i + 1)
      const uzaklik = r() * r() * 1.1
      const aci = r() * 2 * Math.PI
      const x = uzaklik * Math.cos(aci)
      const y = uzaklik * Math.sin(aci)
      const halka = hedefHalkasi(x, y)
      atislar.push({ ad: o.ad, takim: takimSayisi ? (i % takimSayisi) + 1 : null, halka, puan: halka * 10, x, y, otomatik: false, adim: `p${q}` })
    })
  }
  const topla = new Map<string, HedefDurumu['oyuncular'][number]>()
  for (const a of atislar) {
    const o = topla.get(a.ad) ?? { ad: a.ad, takim: a.takim, puan: 0, atis: 0, onluk: 0 }
    topla.set(a.ad, { ...o, puan: o.puan + a.puan, atis: o.atis + 1, onluk: o.onluk + (a.halka >= 10 ? 1 : 0) })
  }
  const takimlar = Array.from({ length: takimSayisi ?? 0 }, (_, t) => {
    const l = atislar.filter((a) => a.takim === t + 1)
    return { takim: t + 1, puan: l.reduce((s, a) => s + a.puan, 0), atis: l.length }
  }).sort((a, b) => b.puan - a.puan)
  return { bicim, bekleyen: 0, atislar: atislar.slice(-40), oyuncular: [...topla.values()].sort((a, b) => b.puan - a.puan), takimlar }
}

/** Keskin Nişancı önizlemesi: her doğru cevap bir atış; atışlar hedeflerin üstüne ya da yanına düşer */
function ornekNisan(oyuncular: SahneOyuncusu[], k: number, takimSayisi?: number): NisanDurumu {
  const atislar: NisanDurumu['atislar'] = []
  for (let q = 0; q < k; q++) {
    oyuncular.forEach((o, i) => {
      if (o.sonuc[q] !== 1) return
      const r = tohumluRastgele(q * 211 + i + 1)
      const hedefler = nisanHedefleri(40, 0).filter((h) => h.x > 8 && h.x < 152)
      const h = hedefler[Math.floor(r() * hedefler.length)]
      const isabet = !!h && r() > 0.35
      atislar.push({ ad: o.ad, takim: takimSayisi ? (i % takimSayisi) + 1 : null, puan: isabet ? h.puan : 0, x: isabet ? h.x : 10 + r() * 140, y: isabet ? h.y : 10 + r() * 70, hedef: isabet ? h.no : null, ilk: isabet, otomatik: false, adim: `p${q}` })
    })
  }
  const topla = new Map<string, NisanDurumu['oyuncular'][number]>()
  for (const a of atislar) {
    const o = topla.get(a.ad) ?? { ad: a.ad, takim: a.takim, puan: 0, atis: 0, isabet: 0 }
    topla.set(a.ad, { ...o, puan: o.puan + a.puan, atis: o.atis + 1, isabet: o.isabet + (a.hedef === null ? 0 : 1) })
  }
  const takimlar = Array.from({ length: takimSayisi ?? 0 }, (_, t) => {
    const l = atislar.filter((a) => a.takim === t + 1)
    return { takim: t + 1, puan: l.reduce((s, a) => s + a.puan, 0), atis: l.length }
  }).sort((a, b) => b.puan - a.puan)
  return { adim: 'p', tohum: 40, bekleyen: 0, atislar: atislar.slice(-40), oyuncular: [...topla.values()].sort((a, b) => b.puan - a.puan), takimlar }
}

/** Mahalle Kapışması önizlemesi: doğru bilen her öğrenci rastgele bir hamle yapar */
function ornekKavga(oyuncular: SahneOyuncusu[], k: number, takimSayisi?: number): KavgaOzeti {
  const ts = Math.max(2, Math.min(3, takimSayisi ?? 3))
  const takimi = (i: number) => (i % ts) + 1
  const uyeler: Record<string, number> = {}
  oyuncular.forEach((_, i) => (uyeler[takimi(i)] = (uyeler[takimi(i)] ?? 0) + 1))
  const sorular = Array.from({ length: k }, (_, q) => {
    const dogru: Record<string, number> = {}
    const hamleler: KavgaOzeti['sorular'][number]['hamleler'] = []
    for (let t = 1; t <= ts; t++) {
      const n = oyuncular.filter((o, i) => takimi(i) === t && o.sonuc[q] === 1).length
      dogru[t] = n
      const r = tohumluRastgele(q * 37 + t)
      if (n > 0) hamleler.push({ takim: t, hamle: HAMLELER[Math.floor(r() * 3)], hedef: (t % ts) + 1, otomatik: false, teselli: false, sayi: n })
    }
    return { adim: `p${q}`, dogru, hamleler }
  })
  return { takim_sayisi: ts, uyeler, bekleyen: 0, aktif: null, sorular }
}

/**
 * Bir oyunun perde sahnesini verilen oyuncu ve sonuçlarla çizer. Prova, kart önizlemesi ve oyun başlamadan önceki sahne
 * aynı çizimi kullanır; fark yalnızca verinin nereden geldiğidir.
 */
export function oyunSahnesiUret({
  oyun,
  oyuncular,
  k,
  toplam,
  kapat,
  basari = 0.6,
  cevapBekle = false,
  takimSayisi,
  kadroGoster = false,
}: {
  oyun: OyunAnahtari
  oyuncular: SahneOyuncusu[]
  k: number
  toplam: number
  kapat: () => void
  basari?: number
  cevapBekle?: boolean
  /** Takımlı oyunlarda takım sayısı (halat her zaman 2) */
  takimSayisi?: number
  /** Örnek kadro şeridi de çizilsin (oyun kartındaki canlı örnek) */
  kadroGoster?: boolean
}): React.ReactNode {
  const sorular: ZombiSorusu[] = Array.from({ length: toplam }, (_, i) => ({ adim: `p${i}`, sira: i + 1, acildi: i < k }))
  // Henüz oynanmamış sorular boş (null) görünür; sahne ilk soru açılmadan da başlangıç hâliyle çizilir
  const o = oyuncular.map((x) => ({ ad: x.ad, sonuc: x.sonuc as (1 | 0 | -1)[] }))
  const ts = takimSayisi ?? 3
  if (oyun === 'zombi') {
    const d = zombiHesapla(sorular, o)
    return d ? <ZombiSahnesi d={d} kapat={kapat} /> : null
  }
  if (oyun === 'orman') {
    const d = ormanHesapla(sorular, o)
    return d ? <OrmanSahnesi d={d} kucult={kapat} /> : null
  }
  if (oyun === 'roket') {
    const d = roketHesapla(sorular, o)
    return d ? <RoketSahnesi d={d} kucult={kapat} /> : null
  }
  if (oyun === 'ejderha') {
    const d = ejderhaHesapla(sorular, o)
    return d ? <EjderhaSahnesi d={d} kucult={kapat} /> : null
  }
  if (oyun === 'arena') {
    const d = arenaHesapla(sorular, o)
    return d ? <ArenaSahnesi d={d} kucult={kapat} /> : null
  }
  if (oyun === 'kule') {
    const d = kuleTurHesapla(takimOzetiUret(oyuncular, ts, toplam, k))
    if (!d) return null
    const kadro = ornekKadro(oyuncular, k, ts)
    return (
      <>
        <KuleSahnesi d={d} kucult={kapat} uyeler={Object.fromEntries(kadro.takimlar.map((t) => [t.takim, t.uyeler]))} />
        {kadroGoster && <KadroSeridi veri={kadro} puanlar={[]} />}
      </>
    )
  }
  if (oyun === 'kale') {
    const uyeler: Record<string, number> = {}
    oyuncular.forEach((_, i) => {
      const t = (i % ts) + 1
      uyeler[t] = (uyeler[t] ?? 0) + 1
    })
    const sorular: KaleKusatmaOzeti['sorular'] = Array.from({ length: k }, (_, q) => {
      const dogru: Record<string, number> = {}
      const hamleler: KaleKusatmaOzeti['sorular'][number]['hamleler'] = []
      for (let t = 1; t <= ts; t++) {
        const n = oyuncular.filter((o, i) => (i % ts) + 1 === t && o.sonuc[q] === 1).length
        dogru[t] = n
        if (n <= 0) continue
        const r = tohumluRastgele(q * 53 + t * 17)
        const hamle = KALE_HAMLELERI[Math.floor(r() * 3)]
        const hedef = hamle === 'savunma' ? t : (t % ts) + 1
        const guc = hamle === 'mancinik' ? Math.round(50 + r() * 50) : 100
        hamleler.push({
          takim: t,
          hamle,
          hedef,
          guc_ort: guc,
          kritik: hamle === 'mancinik' && guc >= 85 ? Math.max(1, Math.floor(n / 2)) : 0,
          otomatik: false,
          teselli: false,
          sayi: n,
        })
      }
      return { adim: `p${q}`, dogru, hamleler }
    })
    const d = kaleKusatmaHesapla({ takim_sayisi: ts, toplam_soru: toplam, uyeler, bekleyen: 0, aktif: null, sorular })
    if (!d) return null
    const kadro = ornekKadro(oyuncular, k, ts)
    return (
      <>
        <KaleHaritaSahnesi d={d} takimSayisi={ts} kucult={kapat} askerler={kadro.oyuncular} />
        {kadroGoster && <KadroSeridi veri={kadro} puanlar={[]} />}
      </>
    )
  }
  if (oyun === 'okculuk' || oyun === 'dart') {
    return <HedefSahnesi d={ornekHedef(oyun, oyuncular, k, takimSayisi)} soru={k} toplam={toplam} kucult={kapat} />
  }
  if (oyun === 'nisan') {
    return <NisanSahnesi d={ornekNisan(oyuncular, k, takimSayisi)} soru={k} toplam={toplam} kucult={kapat} />
  }
  if (oyun === 'kavga') {
    return <KavgaSahnesi d={kavgaHesapla(ornekKavga(oyuncular, k, takimSayisi))} soru={k} toplam={toplam} kucult={kapat} />
  }
  if (oyun === 'halat') {
    const h = halatTurHesapla(takimOzetiUret(oyuncular, 2, toplam, k))
    const halatOyuncular = oyuncular.map((x, i) => ({ ad: x.ad, takim: (i % 2) + 1, sonuc: x.sonuc.map((s, q) => (q < k ? s : null)) }))
    return h ? <HalatSahnesi h={{ konum: h.konum, kazanan: h.kazanan, oynanan: h.oynanan }} oyuncular={halatOyuncular} zorlaniyor={cevapBekle && !h.kazanan} kucult={kapat} /> : null
  }
  if (oyun === 'merdiven') {
    const ms: MerdivenSorusu[] = sorular.map((s, i) => {
      const cevap = oyuncular.filter((x) => x.sonuc[i] !== null && x.sonuc[i] !== undefined).length
      const dogru = oyuncular.filter((x) => x.sonuc[i] === 1).length
      return { adim: s.adim, sira: s.sira, cevap, oran: s.acildi && cevap > 0 ? Math.round((100 * dogru) / cevap) : null, acildi: s.acildi }
    })
    const d = merdivenHesapla(ms, new Set())
    const kadro = ornekKadro(oyuncular, k, 0)
    return (
      <>
        <div data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex items-center justify-center p-6">
          <Merdiven d={d} kisiler={kadro.oyuncular} sonSonuc={d.gecmis[d.gecmis.length - 1]?.sonuc ?? null} kucuk={false} joker={() => {}} kapat={kapat} tamEkran />
        </div>
        {kadroGoster && <KadroSeridi veri={kadro} puanlar={[]} />}
      </>
    )
  }
  // Hocayla yarış: hoca her soruda aynı başarı oranıyla bilir; sınıf puanı için doğru oranı en az %60 olmalı
  const hocaR = tohumluRastgele(7)
  let hoca = 0
  let sinif = 0
  let son: { hoca_dogru: boolean; sinif_orani: number | null } | null = null
  for (let i = 0; i < k; i++) {
    const hocaDogru = hocaR() < basari
    if (hocaDogru) hoca++
    const oran = oyuncular.filter((x) => x.sonuc[i] === 1).length / Math.max(1, oyuncular.length)
    if (oran >= 0.6) sinif++
    son = { hoca_dogru: hocaDogru, sinif_orani: Math.round(oran * 100) }
  }
  const hocaVeri = oyuncular.map((x) => ({ ad: x.ad, sonuc: x.sonuc.map((s, q) => (q < k ? s : null)) }))
  return <HocaYarisSahnesi hoca={hoca} sinif={sinif} son={son} oynanan={k} toplam={toplam} oyuncular={hocaVeri} bitti={k >= toplam} kapat={kapat} />
}

const ONIZLEME_TOPLAM = 12

/**
 * Oyun kartında ve oyun başladıktan sonra ilk sonuç açılana kadar perdede görünen sahne.
 * `demo` açıksa sahte oyuncularla kendi kendine oynar (örnek); kapalıysa gerçek katılımcıların adlarıyla başlangıç hâlini gösterir.
 * Tam ekran çizilir; üstüne düğmeler z-[60] ile konulur.
 */
export default function OyunOnizleme({ oyun, adlar, demo, takimSayisi }: { oyun: OyunAnahtari; adlar: string[]; demo: boolean; takimSayisi?: number }) {
  const [k, setK] = useState(demo ? 2 : 0)
  const [cevapBekle, setCevapBekle] = useState(false)

  const oyuncular: SahneOyuncusu[] = useMemo(() => {
    if (demo) {
      const sayi = adlar.length >= 6 ? Math.min(adlar.length, 24) : 14
      const sahte = sahteOyuncular(sayi, 0.62, ONIZLEME_TOPLAM)
      return sahte.map((s, i) => ({ ad: adlar[i] || s.ad, sonuc: s.sonuc }))
    }
    const liste = adlar.length > 0 ? adlar : []
    return liste.map((ad) => ({ ad, sonuc: Array.from({ length: ONIZLEME_TOPLAM }, () => null) as SonucDizisi }))
  }, [demo, adlar])

  useEffect(() => {
    if (!demo) return
    const t = setInterval(() => setK((x) => (x >= ONIZLEME_TOPLAM - 1 ? 2 : x + 1)), 4200)
    return () => clearInterval(t)
  }, [demo])

  useEffect(() => {
    if (!demo) return
    setCevapBekle(true)
    const t = setTimeout(() => setCevapBekle(false), 1600)
    return () => clearTimeout(t)
  }, [k, demo])

  useEffect(() => {
    // Önizlemede sahnenin "Küçült" düğmesi anlamsızdır
    document.body.classList.add('oyun-kilitli')
    return () => document.body.classList.remove('oyun-kilitli')
  }, [])

  const sahne = useMemo(
    () => oyunSahnesiUret({ oyun, oyuncular, k, toplam: ONIZLEME_TOPLAM, kapat: () => {}, cevapBekle, takimSayisi, kadroGoster: demo }),
    [oyun, oyuncular, k, cevapBekle, takimSayisi, demo],
  )
  const enerji = useMemo(() => oyuncular.map((o) => ({ ad: o.ad, sonuc: o.sonuc.map((s, q) => (q < k ? s : null)) })), [oyuncular, k])
  // Gerçek oyun sahnesi açılınca önizleme gizlenmekle kalmaz, hiç çizilmez: gizli kopyanın aynı adlı SVG maske ve
  // kırpmaları gerçek sahnenin görsellerini de yok ediyordu
  const yerineGelen = useUstKatman() >= KATMAN.oyun && !demo
  const katman = useSahne('onizleme', !demo && !!sahne && oyuncular.length > 0 && !yerineGelen)
  // Önizleme, gerçek veriyle çizilen sahnelerin (z-30 ve z-40 sarmalayıcılar) altında kalsın: kendi katmanı z-20'dir
  // Katılımcı adı yokken (ör. yalnızca takma adla girenler) ve veri gelmeden hiçbir şey çizilmez; gerçek sahne veriyle kendisi açılır
  if (!sahne || yerineGelen || (!demo && oyuncular.length === 0)) return null
  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-[20]">
      <SahneIcinde.Provider value>
      <EnerjiSaglayici oyuncular={enerji as unknown as { ad: string; sonuc: (1 | 0 | -1 | null)[] }[]}>{sahne}</EnerjiSaglayici>
      </SahneIcinde.Provider>
    </div>
  )
}
