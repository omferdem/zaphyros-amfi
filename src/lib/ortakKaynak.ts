// Aynı veriyi isteyen bileşenler tek yoklama döngüsünü paylaşır: perdede panel, kadro şeridi ve sahne aynı anda
// sorduğunda sunucuya bir istek gider. Son abone ayrılınca döngü durur.
// Aynı tarayıcıdaki sekmeler (perde, kumanda, prova çerçeveleri) de tek döngüyü paylaşır: kilidi alan sekme (önder)
// sorar ve sonucu ötekilere yayınlar. Gizli sekme önder olmaz; gizlenen önder kilidi bırakır. Tarayıcı kilidi ya da
// kanalı desteklemiyorsa her sekme kendisi sorar.
import { sonrakiAralik, uyariVar } from './yenidenDene'

export interface KaynakDurumu<T> {
  veri: T | null
  /** Art arda istekler başarısız */
  sorun: boolean
}

export interface CekimSonucu<T> {
  /** null ise önceki veri korunur */
  veri: T | null
  tamam: boolean
}

type Cekim<T> = (onceki: T | null) => Promise<CekimSonucu<T>>

interface Kaynak<T> {
  aboneler: Set<(d: KaynakDurumu<T>) => void>
  durum: KaynakDurumu<T>
  durdur: () => void
}

export interface SekmeOrtami {
  gizli(): boolean
  /** Görünürlük değiştikçe çağrılır; dönen işlev aboneliği bırakır */
  gorunurluk(f: () => void): () => void
  /** Kilidi sırayla verir; `is` bitene kadar kilit tutulur. İptal edilirse sıradan çıkar */
  kilit(ad: string, iptal: AbortSignal, is: () => Promise<void>): void
  kanal(ad: string, al: (m: unknown) => void): { yolla(m: unknown): void; kapat(): void }
}

function tarayiciOrtami(): SekmeOrtami | null {
  if (typeof document === 'undefined' || typeof BroadcastChannel === 'undefined' || !navigator.locks) return null
  return {
    gizli: () => document.hidden,
    gorunurluk: (f) => {
      document.addEventListener('visibilitychange', f)
      return () => document.removeEventListener('visibilitychange', f)
    },
    kilit: (ad, signal, is) => void navigator.locks.request(ad, { signal }, is).catch(() => {}),
    kanal: (ad, al) => {
      const k = new BroadcastChannel(ad)
      k.onmessage = (e) => al(e.data)
      return { yolla: (m) => k.postMessage(m), kapat: () => k.close() }
    },
  }
}

type Mesaj<T> = { istek: true } | { durum: KaynakDurumu<T> }

export function ortakKaynakOlustur(ortam: SekmeOrtami | null) {
  const kaynaklar = new Map<string, Kaynak<unknown>>()
  /** `enAz`: iki istek arasında en az bu kadar ms (seyrek değişen veriler için) */
  return function ortakKaynak<T>(anahtar: string, cek: Cekim<T>, dinle: (d: KaynakDurumu<T>) => void, enAz = 0): () => void {
  let k = kaynaklar.get(anahtar) as Kaynak<T> | undefined
  if (!k) {
    const yeni: Kaynak<T> = { aboneler: new Set(), durum: { veri: null, sorun: false }, durdur: () => {} }
    let kapali = false
    let hata = 0
    let zamanlayici: ReturnType<typeof setTimeout> | undefined
    // Sekmeler arası paylaşım yoksa bu sekme hep önderdir
    let onder = !ortam
    // Her önderlik yeni bir döngüdür; eskisinden geç dönen istek yeni döngüye karışmaz
    let dongu = 0
    let kanal: ReturnType<SekmeOrtami['kanal']> | undefined
    const bildir = () => yeni.aboneler.forEach((f) => f(yeni.durum))
    const tur = async (benim = dongu) => {
      let sonuc: CekimSonucu<T>
      try {
        sonuc = await cek(yeni.durum.veri)
      } catch {
        sonuc = { veri: null, tamam: false }
      }
      if (kapali || benim !== dongu) return
      hata = sonuc.tamam ? 0 : hata + 1
      yeni.durum = { veri: sonuc.veri ?? yeni.durum.veri, sorun: uyariVar(hata) }
      bildir()
      kanal?.yolla({ durum: yeni.durum } satisfies Mesaj<T>)
      // İstek bitmeden yenisi başlamaz (yavaş ağda istekler üst üste binmez)
      zamanlayici = setTimeout(() => void tur(benim), Math.max(enAz, sonrakiAralik(hata)))
    }
    let bekleyen: AbortController | undefined
    let birak = () => {}
    const cekil = () => {
      bekleyen?.abort()
      bekleyen = undefined
      birak()
      birak = () => {}
      if (ortam && onder) {
        onder = false
        dongu++
        clearTimeout(zamanlayici)
      }
    }
    const adayOl = () => {
      if (!ortam || kapali || bekleyen || ortam.gizli()) return
      const iptal = (bekleyen = new AbortController())
      ortam.kilit(`amfi-ortak-${anahtar}`, iptal.signal, () => {
        if (kapali || iptal.signal.aborted || ortam.gizli()) return Promise.resolve()
        onder = true
        void tur(++dongu)
        return new Promise<void>((coz) => (birak = coz))
      })
    }
    let gorunurlukBirak = () => {}
    if (ortam) {
      kanal = ortam.kanal(`amfi-ortak-${anahtar}`, (ham) => {
        const m = ham as Mesaj<T>
        if ('istek' in m) {
          if (onder && yeni.durum.veri !== null) kanal?.yolla({ durum: yeni.durum } satisfies Mesaj<T>)
        } else if (!onder) {
          yeni.durum = m.durum
          bildir()
        }
      })
      kanal.yolla({ istek: true } satisfies Mesaj<T>)
      gorunurlukBirak = ortam.gorunurluk(() => (ortam.gizli() ? cekil() : adayOl()))
    }
    yeni.durdur = () => {
      kapali = true
      clearTimeout(zamanlayici)
      gorunurlukBirak()
      cekil()
      kanal?.kapat()
    }
    kaynaklar.set(anahtar, yeni as Kaynak<unknown>)
    k = yeni
    // İlk abone eklendikten sonra başlar
    queueMicrotask(() => !kapali && (ortam ? adayOl() : void tur()))
  }
  const kaynak = k
  kaynak.aboneler.add(dinle)
  if (kaynak.durum.veri !== null) dinle(kaynak.durum)
  return () => {
    kaynak.aboneler.delete(dinle)
    if (kaynak.aboneler.size === 0 && kaynaklar.get(anahtar) === (kaynak as Kaynak<unknown>)) {
      kaynak.durdur()
      kaynaklar.delete(anahtar)
    }
  }
  }
}

export const ortakKaynak = ortakKaynakOlustur(tarayiciOrtami())
