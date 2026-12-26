// Serbest çengel bulmaca (saf fonksiyonlar, testli): tüm tahta baştan açıktır, öğrenciler telefonlarından istedikleri
// numaralı kelimeyi seçip çözer; bir kelimenin açtığı harfler kesişen bütün kelimelerde herkese anında görünür.
import { hucreleri, ozetle, sadelestir, type Izgara } from './bulmaca'

export const CENGEL_SURELERI = [180, 300, 480, 600]
export const CENGEL_BASLIK = '🗂️ Çengel bulmaca'
export const CENGEL_KANALI = (oturumId: string) => `cengel:${oturumId}`

export const cengelModuMu = (mod: string | null | undefined): boolean => !!mod && mod.startsWith('cengel:')
export const cengelModSuresi = (mod: string): number => {
  const n = Number(mod.slice('cengel:'.length))
  return Number.isFinite(n) && n >= 60 ? n : 300
}
export const cengelAdimMetni = (izgara: Izgara, sureSn: number): string =>
  `${CENGEL_BASLIK}\n${izgara.kelimeler.length} kelime · ${Math.max(1, Math.round(sureSn / 60))} dakika`

export const cengelMi = (adim: { tur: string; soru?: string | null } | null | undefined): boolean =>
  adim?.tur === 'fikir' && !!adim.soru?.startsWith(`${CENGEL_BASLIK}\n`)

export interface CengelKelimeBilgisi {
  idx: number
  no: number
  yatay: boolean
  x: number
  y: number
  uzunluk: number
  ipucu: string
  ozet: string
  cozuldu: boolean
  cozen: string | null
}

export interface CengelDurumu {
  adimId: string
  en: number
  boy: number
  bitti: boolean
  kalanSn: number | null
  acikHarfler: Record<string, string>
  kelimeler: CengelKelimeBilgisi[]
}

export interface CengelCozum {
  kisi: string
  cihaz: string
  z: number
}

/** Telefona gönderilen temiz tahta durumu: cevap kelimeleri asla gönderilmez, yalnız özet ve açılmış harfler gider. */
export function cengelDurumuKur(
  adimId: string,
  izgara: Izgara,
  cozulenler: Map<number, CengelCozum>,
  ipucuHarfleri: Map<string, string>,
  bitti: boolean,
  kalanSn: number | null,
): CengelDurumu {
  const acikHarfler: Record<string, string> = {}
  for (const [a, h] of ipucuHarfleri) acikHarfler[a] = h
  izgara.kelimeler.forEach((w, idx) => {
    if (!cozulenler.has(idx) && !bitti) return
    for (const h of hucreleri(w)) acikHarfler[`${h.x},${h.y}`] = h.harf
  })
  const kelimeler: CengelKelimeBilgisi[] = izgara.kelimeler.map((w, idx) => ({
    idx,
    no: w.no,
    yatay: w.yatay,
    x: w.x,
    y: w.y,
    uzunluk: w.kelime.length,
    ipucu: w.ipucu,
    ozet: ozetle(w.kelime),
    cozuldu: cozulenler.has(idx),
    cozen: cozulenler.get(idx)?.kisi ?? null,
  }))
  return { adimId, en: izgara.en, boy: izgara.boy, bitti, kalanSn, acikHarfler, kelimeler }
}

/** Telefonda bir kelimenin o an açık olan harfleri ("A·I·" gibi) */
export function cengelDesen(k: Pick<CengelKelimeBilgisi, 'x' | 'y' | 'yatay' | 'uzunluk'>, acikHarfler: Record<string, string>): string {
  return Array.from({ length: k.uzunluk }, (_, i) => {
    const a = `${k.x + (k.yatay ? i : 0)},${k.y + (k.yatay ? 0 : i)}`
    return acikHarfler[a] ?? '·'
  }).join('')
}

/** Çengel bulmaca canlı sıralaması: en çok kelime çözen önde, eşitlikte son kelimeyi daha erken çözen önde */
export function cengelSiralama(cozulenler: Map<number, CengelCozum>): { cihaz: string; ad: string; sayi: number; sonZaman: number }[] {
  const m = new Map<string, { cihaz: string; ad: string; sayi: number; sonZaman: number }>()
  for (const c of cozulenler.values()) {
    const mevcut = m.get(c.cihaz)
    if (mevcut) {
      mevcut.sayi++
      if (c.z > mevcut.sonZaman) mevcut.sonZaman = c.z
      if (c.kisi) mevcut.ad = c.kisi
    } else {
      m.set(c.cihaz, { cihaz: c.cihaz, ad: c.kisi || 'Öğrenci', sayi: 1, sonZaman: c.z })
    }
  }
  return [...m.values()].sort((a, b) => b.sayi - a.sayi || a.sonZaman - b.sonZaman || a.ad.localeCompare(b.ad, 'tr'))
}

/** Hoca "Harf aç" dediğinde tahtadaki henüz açılmamış hücrelerden birini seçer */
export function rastgeleKapaliHucre(
  izgara: Izgara,
  acikHarfler: Record<string, string>,
  rastgele: () => number = Math.random,
): { anahtar: string; harf: string } | null {
  const kapali = new Map<string, string>()
  for (const w of izgara.kelimeler) {
    for (const h of hucreleri(w)) {
      const a = `${h.x},${h.y}`
      if (!(a in acikHarfler) && !kapali.has(a)) kapali.set(a, h.harf)
    }
  }
  const liste = [...kapali.entries()]
  if (liste.length === 0) return null
  const [anahtar, harf] = liste[Math.floor(rastgele() * liste.length)]
  return { anahtar, harf }
}

/** Gelen cevabın hedef kelimeyle eşleşip eşleşmediğini doğrular */
export const cengelDogruMu = (hedefKelime: string, cevap: string): boolean => sadelestir(hedefKelime) === sadelestir(cevap)
