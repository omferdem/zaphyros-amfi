// Süren oyunun kendi puanı (sorular ve beceri birlikte): oyun sahnesi yayınlar, perdedeki skor tablosu ve final okur.
// Soru puanı ayrıdır ve puan_tablosu'ndan gelir.
import { useSyncExternalStore } from 'react'

export interface KisiSkoru {
  /** Sunucunun oyuncu anahtarı (varsa); yoksa adla eşlenir */
  k?: string
  ad: string
  deger: number
  /** Tabloda görünen hâli (ör. "4,5", "🏁", "🧟") */
  yazi: string
}

export interface OyunSkoru {
  /** Sütun başlığı: İtki, Hasar, Kat, Can, Atış */
  baslik: string
  kisiler?: KisiSkoru[]
  takimlar?: { takim: number; yazi: string }[]
  /** Tablo soru puanı yerine bu puana göre sıralanır (atışlı oyunlar) */
  sirala?: boolean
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

/** Bir öğrencinin oyun puanını bulur: önce anahtarla, yoksa adla. Aynı ad iki kişideyse yanlış puan yazmaktansa boş döner. */
export function skorBulucu(s: OyunSkoru | null): (o: { ad: string; k?: string }) => KisiSkoru | undefined {
  const anahtarla = new Map<string, KisiSkoru>()
  const adla = new Map<string, KisiSkoru | null>()
  for (const x of s?.kisiler ?? []) {
    if (x.k) anahtarla.set(x.k, x)
    adla.set(x.ad, adla.has(x.ad) ? null : x)
  }
  return (o) => (o.k ? anahtarla.get(o.k) : undefined) ?? adla.get(o.ad) ?? undefined
}

/** Küsuratlı oyun puanı Türkçe virgülle */
export const skorYazi = (n: number): string => (Math.round(n * 100) / 100).toString().replace('.', ',')
