// Aynı veriyi isteyen bileşenler tek yoklama döngüsünü paylaşır: perdede panel, kadro şeridi ve sahne aynı anda
// sorduğunda sunucuya bir istek gider. Son abone ayrılınca döngü durur.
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

const kaynaklar = new Map<string, Kaynak<unknown>>()

export function ortakKaynak<T>(anahtar: string, cek: Cekim<T>, dinle: (d: KaynakDurumu<T>) => void): () => void {
  let k = kaynaklar.get(anahtar) as Kaynak<T> | undefined
  if (!k) {
    const yeni: Kaynak<T> = { aboneler: new Set(), durum: { veri: null, sorun: false }, durdur: () => {} }
    let kapali = false
    let hata = 0
    let zamanlayici: ReturnType<typeof setTimeout> | undefined
    const tur = async () => {
      let sonuc: CekimSonucu<T>
      try {
        sonuc = await cek(yeni.durum.veri)
      } catch {
        sonuc = { veri: null, tamam: false }
      }
      if (kapali) return
      hata = sonuc.tamam ? 0 : hata + 1
      yeni.durum = { veri: sonuc.veri ?? yeni.durum.veri, sorun: uyariVar(hata) }
      yeni.aboneler.forEach((f) => f(yeni.durum))
      // İstek bitmeden yenisi başlamaz (yavaş ağda istekler üst üste binmez)
      zamanlayici = setTimeout(() => void tur(), sonrakiAralik(hata))
    }
    yeni.durdur = () => {
      kapali = true
      clearTimeout(zamanlayici)
    }
    kaynaklar.set(anahtar, yeni as Kaynak<unknown>)
    k = yeni
    // İlk abone eklendikten sonra başlar
    queueMicrotask(() => !kapali && void tur())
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
