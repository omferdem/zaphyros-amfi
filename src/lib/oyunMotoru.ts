// Ortak oyun motoru: bütün oyunların kullandığı enerji, seri ve kalabalık kuralları (saf fonksiyonlar, birim testli).
// Oyuncu sonucu: 1 doğru, 0 yanlış, -1 cevapsız, null henüz açılmamış soru.
export type OyuncuSonucu = 1 | 0 | -1 | null
import { ilkAdi, isimYaz } from './isimKurali'

export const ENERJI_BASLANGIC = 50
export const ENERJI_DOGRU = 15
export const ENERJI_YANLIS = -15
export const ENERJI_CEVAPSIZ = -10
export const ENERJI_SERI = 10
/** Sürenin ilk üçte birinde verilen doğru cevaba ek enerji */
export const ENERJI_HIZLI = 5
export const SERI_UZUNLUGU = 3

export interface EnerjiDurumu {
  /** 0 ile 100 arası */
  enerji: number
  /** Şu an süren doğru serisi */
  seri: number
  /** Şimdiye kadarki en uzun doğru serisi */
  enSeri: number
  /** En son açılan sorunun etkisi */
  son: 'arti' | 'eksi' | 'bos' | null
  /** En son sorudan gelen enerji değişimi (seri bonusu dahil) */
  sonDegisim: number
}

const sinirla = (n: number) => Math.max(0, Math.min(100, n))

/**
 * Oyuncunun enerjisi: başlangıç 50; doğru +15, yanlış −15, cevapsız −10, her 3'lü doğru seride ek +10.
 * Açılmamış sorular (null) sayılmaz.
 */
export function enerjiHesapla(girdi: OyuncuSonucu[] | null, hizli: (1 | 0)[] | null = []): EnerjiDurumu {
  // Henüz soru yokken sunucu null döndürebilir
  const sonuclar = girdi ?? []
  let enerji = ENERJI_BASLANGIC
  let seri = 0
  let enSeri = 0
  let son: EnerjiDurumu['son'] = null
  let sonDegisim = 0
  // Derse geç katılan taban enerjiyle girer: ilk cevabından önceki cevapsız sorular sayılmaz
  const ilkCevap = sonuclar.findIndex((s) => s === 1 || s === 0)
  for (const [i, s] of sonuclar.entries()) {
    if (s === null || (s === -1 && i < ilkCevap)) continue
    let d = 0
    if (s === 1) {
      d = ENERJI_DOGRU + (hizli?.[i] === 1 ? ENERJI_HIZLI : 0)
      seri += 1
      if (seri % SERI_UZUNLUGU === 0) d += ENERJI_SERI
      son = 'arti'
    } else {
      d = s === 0 ? ENERJI_YANLIS : ENERJI_CEVAPSIZ
      seri = 0
      son = s === 0 ? 'eksi' : 'bos'
    }
    enSeri = Math.max(enSeri, seri)
    enerji = sinirla(enerji + d)
    sonDegisim = d
  }
  return { enerji, seri, enSeri, son, sonDegisim }
}

export interface KalabalikAyari {
  /** Karakter ölçeği: 1 normal, küçüldükçe sığar */
  olcek: number
  /** Oyuncu sayısı: ad biçimini isimKurali belirler (herkesin adı her zaman yazılır) */
  kisi: number
}

/** 100 oyuncuya kadar perdede okunur kalması için karakter ölçeği; adlar isimKurali ile her zaman görünür. */
export function kalabalikAyari(oyuncu: number): KalabalikAyari {
  if (oyuncu <= 20) return { olcek: 1, kisi: oyuncu }
  if (oyuncu <= 40) return { olcek: 0.75, kisi: oyuncu }
  if (oyuncu <= 60) return { olcek: 0.6, kisi: oyuncu }
  return { olcek: 0.5, kisi: oyuncu }
}

export const ilkAd = ilkAdi

/** Perdede gösterilecek ad: 40'a kadar tam ad, sonrası ilk ad. Hiçbir oyuncunun adı gizlenmez (`ozel` eski imzadan kalır). */
export function gorunenAd(ad: string, ayar: KalabalikAyari, _ozel?: boolean): string {
  return isimYaz(ad, ayar.kisi)
}

/** Prova için tekrarlanabilir sahte rastgelelik. */
export function tohumluRastgele(n: number): () => number {
  let s = n >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Prova oyuncuları: verilen sayıda öğrenci, verilen ortalama başarı (0-1) çevresinde; her oyuncunun başarısı biraz farklıdır. */
export function sahteOyuncular(sayi: number, basari: number, soru: number, tohum = 42): { ad: string; sonuc: (1 | 0 | -1)[] }[] {
  const r = tohumluRastgele(tohum)
  const isimler = ['Ayşe', 'Mehmet', 'Zeynep', 'Ali', 'Elif', 'Can', 'Selin', 'Burak', 'Deniz', 'Ece', 'Emre', 'Hira', 'Kaan', 'Mina', 'Ozan', 'Pınar', 'Yusuf', 'Rabia', 'Tuğba', 'Eren', 'Muhammed Ali Yıldırım', 'Zeynep Nur Aydın', 'İbrahim Halil Özkaya', 'Büşra Kaya', 'Ömer Faruk Demir', 'Şeyma Nur Çelik']
  return Array.from({ length: sayi }, (_, i) => {
    const kisi = Math.min(0.98, Math.max(0.05, basari + (r() - 0.5) * 0.3))
    return {
      ad: `${isimler[i % isimler.length]}${i >= isimler.length ? ` ${Math.floor(i / isimler.length) + 1}` : ''}`,
      sonuc: Array.from({ length: soru }, () => {
        const x = r()
        return x < kisi ? 1 : x < kisi + (1 - kisi) * 0.7 ? 0 : -1
      }) as (1 | 0 | -1)[],
    }
  })
}
