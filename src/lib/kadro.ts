// Perdedeki kadro şeridinin yerleşim mantığı: kim hangi sütunda, kaç satır, sığmayınca hangi sayfa.
import type { EnerjiliOyuncu, TakimEnerjisi } from './takimEnerjisi'

/** Bir hücre sütununun en küçük genişliği (px) */
export const HUCRE_EN = 128
export const HUCRE_BOY = 18
export const BASLIK_BOY = 20
const AZ_SATIR = 6
const COK_SATIR = 9
/** Her sayfada sabit kalan takım lideri sayısı */
const SABIT = 3
/** Bunun altındaki genişlikte takımlar ikişer ikişer alt alta dizilir */
export const DAR_EKRAN = 900

export interface KadroOyuncusu extends EnerjiliOyuncu {
  /** Puan tablosunda yoksa 0 */
  puan: number
  /** Genel sıra; henüz puanı yoksa null */
  sira: number | null
}

export interface KadroGrubu {
  /** Takım numarası; 'sinif' bireysel oyunda herkes, 'takimsiz' takımlı oyunda takımı olmayanlar */
  anahtar: number | 'sinif' | 'takimsiz'
  oyuncular: KadroOyuncusu[]
  toplam: number
  ortalama: number
}

/** Puana, eşitse enerjiye, sonra ada göre (büyükten küçüğe) */
export const kadroSirala = (l: KadroOyuncusu[]) => [...l].sort((a, b) => b.puan - a.puan || b.enerji - a.enerji || a.ad.localeCompare(b.ad, 'tr'))

export function kadroGruplari(
  veri: { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[] },
  puanlar: { ad: string; k?: string; puan: number; sira: number }[],
): KadroGrubu[] {
  // Puan tablosu satırında oyuncu anahtarı yoksa adla eşlenir; aynı ad birden çok kişideyse yanlış puan yazmaktansa boş kalır
  const puani = new Map(puanlar.flatMap((p) => (p.k ? [[p.k, p] as const] : [])))
  const adSayisi = new Map<string, number>()
  for (const o of veri.oyuncular) adSayisi.set(o.ad, (adSayisi.get(o.ad) ?? 0) + 1)
  const adla = new Map<string, (typeof puanlar)[number] | null>()
  for (const p of puanlar) if (!p.k) adla.set(p.ad, adla.has(p.ad) ? null : p)
  const bul = (o: EnerjiliOyuncu) => (o.k ? puani.get(o.k) : undefined) ?? (adSayisi.get(o.ad) === 1 ? (adla.get(o.ad) ?? undefined) : undefined)
  const grup = (anahtar: KadroGrubu['anahtar'], l: EnerjiliOyuncu[]): KadroGrubu => {
    const toplam = l.reduce((a, o) => a + o.enerji, 0)
    return {
      anahtar,
      toplam,
      ortalama: l.length ? Math.round(toplam / l.length) : 0,
      oyuncular: kadroSirala(l.map((o) => ({ ...o, puan: bul(o)?.puan ?? 0, sira: bul(o)?.sira ?? null }))),
    }
  }
  if (veri.takimlar.length === 0) return [grup('sinif', veri.oyuncular)]
  const gruplar = veri.takimlar.map((t) => grup(t.takim, t.uyeler))
  if (veri.takimsiz.length > 0) gruplar.push(grup('takimsiz', veri.takimsiz))
  return gruplar
}

export interface KadroYerlesimi {
  /** Her grubun hücre sütunu sayısı (grup sırasıyla) */
  sutunlar: number[]
  /** Sütun başına satır */
  satir: number
  dar: boolean
}

/**
 * Sütunlar gruplara dağıtılır. Önce herkesin aynı anda görüneceği en az satır sayısı aranır (6 ile 9 arası): her takım en
 * az iki sütun (yer yetiyorsa), takımsız grubu en az bir sütun alır, kalabalık grup gerektiği kadar fazlasını. Hiçbir
 * satır sayısıyla sığmıyorsa sütunlar eşit paylaşılır ve liste sayfalanır.
 */
export function kadroYerlesimi(gruplar: { anahtar: KadroGrubu['anahtar']; oyuncular: unknown[] }[], genislik: number): KadroYerlesimi {
  const n = gruplar.length
  if (genislik < DAR_EKRAN) {
    const satir = Math.min(4, Math.max(1, ...gruplar.map((g) => g.oyuncular.length)))
    return { sutunlar: gruplar.map(() => (n === 1 ? 2 : 1)), satir, dar: true }
  }
  const toplam = Math.max(n, Math.floor(genislik / HUCRE_EN))
  const takimsizVar = gruplar.some((g) => g.anahtar === 'takimsiz')
  const takimSayisi = Math.max(1, n - (takimsizVar ? 1 : 0))
  const taban = Math.max(1, Math.min(2, Math.floor((toplam - (takimsizVar ? 1 : 0)) / takimSayisi)))
  const enAz = gruplar.map((g) => (g.anahtar === 'takimsiz' ? 1 : taban))
  const topla = (l: number[]) => l.reduce((a, s) => a + s, 0)
  /** Boşta kalan sütunlar, sütun başına en çok kişi düşen gruba birer birer verilir */
  const doldur = (l: number[]) => {
    const sonuc = [...l]
    while (topla(sonuc) < toplam) {
      let en = 0
      for (let i = 1; i < n; i++) if (gruplar[i].oyuncular.length / sonuc[i] > gruplar[en].oyuncular.length / sonuc[en]) en = i
      sonuc[en]++
    }
    return sonuc
  }
  // Çok dengesiz takımlarda az kişili takımlar tek sütuna iner
  for (const alt of [enAz, gruplar.map(() => 1)])
    for (let satir = AZ_SATIR; satir <= COK_SATIR; satir++) {
      const gereken = gruplar.map((g, i) => Math.max(alt[i], Math.ceil(g.oyuncular.length / satir)))
      if (topla(gereken) <= toplam) return { sutunlar: doldur(gereken), satir, dar: false }
    }
  return { sutunlar: doldur(enAz), satir: AZ_SATIR + 2, dar: false }
}

/** Bir grubun sayfa sayısı */
export function sayfaSayisi(kisi: number, kapasite: number): number {
  if (kisi <= kapasite) return 1
  const sabit = Math.min(SABIT, kapasite - 1)
  return Math.ceil((kisi - sabit) / (kapasite - sabit))
}

/** Sıralı listeden o sayfada gösterilecekler: ilk üç hep durur, kalanlar sırayla döner (son sayfa eksik kalmaz) */
export function sayfadakiler<T>(sirali: T[], kapasite: number, sayfa: number): T[] {
  if (sirali.length <= kapasite) return sirali
  const sabit = Math.min(SABIT, kapasite - 1)
  const pencere = kapasite - sabit
  const kalan = sirali.slice(sabit)
  const bas = Math.min((sayfa % sayfaSayisi(sirali.length, kapasite)) * pencere, kalan.length - pencere)
  return [...sirali.slice(0, sabit), ...kalan.slice(bas, bas + pencere)]
}

/** Ad hücreye sığacak kadar harfle yazılır */
export function kadroAdi(ad: string, enCok: number): { metin: string; kisaltildi: boolean } {
  const h = [...ad.trim()]
  if (h.length <= enCok) return { metin: h.join(''), kisaltildi: false }
  return { metin: `${h.slice(0, enCok - 1).join('').trimEnd()}…`, kisaltildi: true }
}
