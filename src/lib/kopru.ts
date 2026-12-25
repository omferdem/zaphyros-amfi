// Kumanda ile bilgisayar arasındaki köprü. Telefonun hoca girişi yoktur; ders değiştirmek, sınıf listesine öğrenci eklemek ya da
// perdedeki pencereyi kapatmak gibi işleri bilgisayarda açık olan ZAPEDU sayfası telefon adına yapar.
//
// Mesajlar Realtime Broadcast ile gider, veritabanına yazılmaz. Kanal adı gizlidir: ders açıkken kumanda anahtarından, ders
// yokken Panel'deki eşleşme kodundan türer; ikisini de yalnız hocanın telefonu ve bilgisayarı bilir.
// Telefon önce "kim var" diye sorar, en uygun sayfayı (perde, sonra panel) seçer ve sonraki istekleri yalnız ona yollar.
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { yayinGonder } from './yayin'
import { provaCercevesiMi } from './provaYalitim'
import { karsiSec, type KopruKarsisi } from './kopruKurali'
import type { AcmaIstegi, AcmaSonucu, KopruListesi } from './kopruIsleri'
import type { GirisDenemesi, OgrenciEkleIstegi, OgrenciEkleSonucu } from './ogrenciEkle'

/** Perdenin kumandada düğme olarak görünen durumu */
export interface PerdeDurumu {
  /** Oyun ya da quiz lobisi açık: başlatılacak etkinliğin adı */
  lobi: string | null
  /** Süren oyunun adı */
  oyun: string | null
  final: boolean
  /** Quiz penceresi açık */
  quiz: boolean
  /** Yarım bırakılan oyun */
  yarim: string | null
  puan: boolean
  puanVar: boolean
  kod: boolean
  sade: boolean
  /** Yoklama karekodu: slaytın üstünde gösterilebilir; yoklama kapalıysa null */
  karekod: boolean | null
  /** Ekrandaki adım oynatılabilen video */
  video: boolean
  slayt: boolean
  tahta: boolean
  akislar: { id: string; ad: string }[]
  akis: string | null
  /** Ders sayacının biteceği an (ms); çalışmıyorsa null */
  bitis: number | null
}
export type PerdeIsi = 'basla' | 'vazgec' | 'final_ac' | 'final_kapat' | 'quiz_ac' | 'quiz_bitir' | 'quiz_kapat' | 'oyuna_don' | 'puan' | 'kod' | 'sade' | 'karekod' | 'akis' | 'video' | 'temizle' | 'tahta'

/** İstek türü, giden veri ve gelen cevap */
interface Isler {
  dersler: [Record<string, never>, KopruListesi]
  ac: [AcmaIstegi, AcmaSonucu]
  denemeler: [{ oturum: string }, GirisDenemesi[]]
  ekle: [OgrenciEkleIstegi, OgrenciEkleSonucu]
  perde: [{ is: PerdeIsi; deger?: string }, { tamam: boolean }]
}
export type KopruIsi = keyof Isler
export type KopruIsleyici = { [K in KopruIsi]?: (veri: Isler[K][0]) => Promise<Isler[K][1]> }

export const dersKopusu = (anahtar: string) => `kopru:${anahtar.slice(0, 40)}`
export const esKopusu = (es: string) => `kopru-es:${es}`

const kimlik = () => crypto.randomUUID()

// ---------------------------------------------------------------------------
// Bilgisayar

/**
 * Köprünün bilgisayar ucu. `perde` değiştikçe telefona bildirilir. Aynı istek yeniden gelirse (telefon cevabı kaçırdı) iş bir
 * daha yapılmaz, ilk cevap yinelenir.
 */
export function useKopruBilgisayar({ anahtar, es, yer, oturum, isler, perde }: { anahtar: string | null; es: string | null | undefined; yer: 'sahne' | 'panel'; oturum: string | null; isler: KopruIsleyici; perde: PerdeDurumu | null }): void {
  const [pc] = useState(kimlik)
  const guncel = useRef({ isler, perde, yer, oturum })
  guncel.current = { isler, perde, yer, oturum }
  const yapilan = useRef(new Map<string, Promise<unknown>>())
  const dersKonusu = anahtar ? dersKopusu(anahtar) : null
  const esKonusu = es ? esKopusu(es) : null
  useEffect(() => {
    if (provaCercevesiMi()) return
    const konular = [dersKonusu, esKonusu].filter((k): k is string => !!k)
    const kanallar = konular.map((konu) =>
      supabase
        .channel(konu)
        .on('broadcast', { event: 'kim' }, ({ payload }) => {
          const { n } = (payload ?? {}) as { n?: string }
          const g = guncel.current
          // Telefonda açık kalmış panel sayfası bilgisayar yerine geçmez
          if (!n || (g.yer === 'panel' && window.innerWidth < 768)) return
          void yayinGonder(konu, 'burada', { n, pc, yer: g.yer, gorunur: !document.hidden, oturum: g.oturum, perde: g.perde })
        })
        .on('broadcast', { event: 'iste' }, ({ payload }) => {
          const { n, hedef, is, veri } = (payload ?? {}) as { n?: string; hedef?: string; is?: KopruIsi; veri?: unknown }
          if (!n || hedef !== pc || !is) return
          let sonuc = yapilan.current.get(n)
          if (!sonuc) {
            const isleyici = guncel.current.isler[is] as ((v: unknown) => Promise<unknown>) | undefined
            sonuc = isleyici ? isleyici(veri) : Promise.reject(new Error('is_yok'))
            yapilan.current.set(n, sonuc)
            if (yapilan.current.size > 40) yapilan.current.delete(yapilan.current.keys().next().value as string)
          }
          void sonuc.then(
            (veri2) => yayinGonder(konu, 'yanit', { n, veri: veri2 }),
            () => yayinGonder(konu, 'yanit', { n, hata: true }),
          )
        })
        .subscribe(),
    )
    return () => kanallar.forEach((k) => void supabase.removeChannel(k))
  }, [dersKonusu, esKonusu, pc])
  // Perdenin durumu yalnız dersin kanalından bildirilir
  const metin = perde ? JSON.stringify(perde) : null
  useEffect(() => {
    if (!dersKonusu || !metin || provaCercevesiMi()) return
    const t = setTimeout(() => void yayinGonder(dersKonusu, 'perde', { pc, perde: JSON.parse(metin) }), 150)
    return () => clearTimeout(t)
  }, [dersKonusu, metin, pc])
}

// ---------------------------------------------------------------------------
// Telefon

export class KopruHatasi extends Error {}

export interface Kopru {
  /** undefined: aranıyor, null: bilgisayarda ZAPEDU açık değil */
  karsi: KopruKarsisi | null | undefined
  perde: PerdeDurumu | null
  iste: <K extends KopruIsi>(is: K, veri: Isler[K][0]) => Promise<Isler[K][1]>
  ara: () => Promise<KopruKarsisi | null>
}

const YENIDEN_MS = 3000
const DENEME = 4
/** Bilgisayar kapanırsa kumanda bunu bu aralıkla fark eder */
const NABIZ_MS = 20_000

export function useKopruTelefon({ oturum, anahtar, es }: { oturum: string; anahtar: string | null; es: string | null }): Kopru {
  const [karsi, setKarsi] = useState<KopruKarsisi | null | undefined>(undefined)
  const [perde, setPerde] = useState<PerdeDurumu | null>(null)
  const secili = useRef<{ k: KopruKarsisi; konu: string } | null>(null)
  const bekleyen = useRef(new Map<string, (y: { veri?: unknown; hata?: boolean }) => void>())
  const gelenler = useRef<{ n: string; l: { k: KopruKarsisi; konu: string; perde: PerdeDurumu | null }[] }>({ n: '', l: [] })
  const konular = useRef<string[]>([])
  const suren = useRef<Promise<KopruKarsisi | null> | null>(null)

  const ara = useCallback((): Promise<KopruKarsisi | null> => {
    suren.current ??= (async () => {
      for (let deneme = 0; deneme < 2; deneme++) {
        const n = kimlik()
        gelenler.current = { n, l: [] }
        konular.current.forEach((k) => void yayinGonder(k, 'kim', { n }))
        // Perde cevap verdiyse beklemeye gerek yoktur
        for (let i = 0; i < 12 && !gelenler.current.l.some((g) => g.k.yer === 'sahne' && g.k.oturum === oturum && oturum); i++) await new Promise((r) => setTimeout(r, 120))
        const l = gelenler.current.l
        const k = karsiSec(l.map((g) => g.k), oturum)
        if (!k) continue
        const g = l.find((x) => x.k.pc === k.pc)!
        secili.current = { k, konu: g.konu }
        setKarsi((e) => (e && e.pc === k.pc && e.yer === k.yer && e.oturum === k.oturum ? e : k))
        setPerde(k.yer === 'sahne' && k.oturum === oturum ? g.perde : null)
        return k
      }
      secili.current = null
      setKarsi(null)
      setPerde(null)
      return null
    })().finally(() => (suren.current = null))
    return suren.current
  }, [oturum])

  const dersKonusu = anahtar ? dersKopusu(anahtar) : null
  const esKonusu = es ? esKopusu(es) : null
  useEffect(() => {
    konular.current = [dersKonusu, esKonusu].filter((k): k is string => !!k)
    if (konular.current.length === 0) return setKarsi(null)
    const kanallar = konular.current.map((konu) =>
      supabase
        .channel(konu)
        .on('broadcast', { event: 'burada' }, ({ payload }) => {
          const { n, perde: p, ...k } = payload as KopruKarsisi & { n: string; perde: PerdeDurumu | null }
          if (n === gelenler.current.n && !gelenler.current.l.some((g) => g.k.pc === k.pc)) gelenler.current.l.push({ k, konu, perde: p })
        })
        .on('broadcast', { event: 'yanit' }, ({ payload }) => {
          const y = payload as { n: string; veri?: unknown; hata?: boolean }
          bekleyen.current.get(y.n)?.(y)
        })
        .on('broadcast', { event: 'perde' }, ({ payload }) => {
          const y = payload as { pc: string; perde: PerdeDurumu }
          if (secili.current?.k.pc === y.pc) setPerde(y.perde)
          else void ara()
        })
        .subscribe((d) => {
          if (d === 'SUBSCRIBED') void ara()
        }),
    )
    const t = setInterval(() => !document.hidden && void ara(), NABIZ_MS)
    const uyan = () => !document.hidden && void ara()
    document.addEventListener('visibilitychange', uyan)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', uyan)
      kanallar.forEach((k) => void supabase.removeChannel(k))
    }
  }, [dersKonusu, esKonusu, ara])

  const iste = useCallback(
    async <K extends KopruIsi>(is: K, veri: Isler[K][0]): Promise<Isler[K][1]> => {
      if (!secili.current) await ara()
      const s = secili.current
      if (!s) throw new KopruHatasi('bilgisayar_yok')
      const n = kimlik()
      return await new Promise<Isler[K][1]>((tamam, olmadi) => {
        let kalan = DENEME
        const yolla = () => void yayinGonder(s.konu, 'iste', { n, hedef: s.k.pc, is, veri })
        const t = setInterval(() => {
          if (--kalan > 0) return yolla()
          bitir()
          secili.current = null
          void ara()
          olmadi(new KopruHatasi('cevap_yok'))
        }, YENIDEN_MS)
        const bitir = () => {
          clearInterval(t)
          bekleyen.current.delete(n)
        }
        bekleyen.current.set(n, (y) => {
          bitir()
          if (y.hata) olmadi(new KopruHatasi('yapilamadi'))
          else tamam(y.veri as Isler[K][1])
        })
        yolla()
      })
    },
    [ara],
  )
  return { karsi, perde, iste, ara }
}
