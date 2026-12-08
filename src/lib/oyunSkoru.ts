// Süren oyunun puanları: oyun sahnesi yayınlar, perdedeki skor tablosu ve final okur.
// Kişilerde beceri (yetenek) puanı taşınır; soru puanı puan_tablosu'ndan gelir, "Yetenek + Soru" ikisinin toplamıdır.
import { useSyncExternalStore } from 'react'

export interface KisiSkoru {
  /** Sunucunun oyuncu anahtarı (varsa); yoksa adla eşlenir */
  k?: string
  ad: string
  /** Beceri puanı (lib/beceriPuani) */
  deger: number
}

export interface OyunSkoru {
  /** Takım sütununun başlığı: Halat, Can, Blok, Kale, Atış */
  baslik: string
  /** Yalnız bireysel beceri aşaması olan oyunlarda */
  kisiler?: KisiSkoru[]
  takimlar?: { takim: number; deger: number; yazi: string }[]
}

let sahip: string | null = null
let skor: OyunSkoru | null = null
const dinleyiciler = new Set<() => void>()
const duyur = () => dinleyiciler.forEach((f) => f())

export function oyunSkoruYayinla(oyun: string, s: OyunSkoru): void {
  sahip = oyun
  skor = s
  duyur()
}

/** Yalnız kendi yayınladığını siler: kapanan bir oyun, sonradan açılanın puanını götürmez */
export function oyunSkoruSil(oyun: string): void {
  if (sahip !== oyun) return
  sahip = null
  skor = null
  duyur()
}

const abone = (f: () => void) => {
  dinleyiciler.add(f)
  return () => {
    dinleyiciler.delete(f)
  }
}

export const useOyunSkoru = (): OyunSkoru | null => useSyncExternalStore(abone, () => skor)

/** Bir öğrencinin beceri puanını bulur: önce anahtarla, yoksa adla. Aynı ad iki kişideyse yanlış puan yazmaktansa boş döner. */
export function skorBulucu(s: OyunSkoru | null): (o: { ad: string; k?: string }) => KisiSkoru | undefined {
  const anahtarla = new Map<string, KisiSkoru>()
  const adla = new Map<string, KisiSkoru | null>()
  for (const x of s?.kisiler ?? []) {
    if (x.k) anahtarla.set(x.k, x)
    adla.set(x.ad, adla.has(x.ad) ? null : x)
  }
  return (o) => (o.k ? anahtarla.get(o.k) : undefined) ?? adla.get(o.ad) ?? undefined
}

/**
 * "Yetenek + Soru" sıralaması: her satıra toplam ve sıra yazılır. Toplam eşitse soru puanı öne geçirir; ikisi de eşit
 * olanlar aynı sırayı paylaşır. Beceri puanı olmayan oyunda toplam soru puanıdır.
 */
export function toplamaGoreSirala<T extends { ad: string; k?: string }>(liste: T[], s: OyunSkoru | null, soru: (t: T) => number): (T & { sira: number; toplam: number })[] {
  const bul = skorBulucu(s)
  const yeni = liste.map((t) => ({ ...t, toplam: soru(t) + (bul(t)?.deger ?? 0) }))
  yeni.sort((a, b) => b.toplam - a.toplam || soru(b) - soru(a) || a.ad.localeCompare(b.ad, 'tr'))
  return yeni.map((t) => ({ ...t, sira: yeni.findIndex((u) => u.toplam === t.toplam && soru(u) === soru(t)) + 1 }))
}

/** Küsuratlı takım puanı Türkçe virgülle */
export const skorYazi = (n: number): string => (Math.round(n * 100) / 100).toString().replace('.', ',')
