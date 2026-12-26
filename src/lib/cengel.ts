// Serbest çengel bulmaca (saf fonksiyonlar, testli): tüm tahta baştan açıktır, öğrenciler telefonlarından istedikleri
// numaralı kelimeyi seçip çözer; bir kelimenin açtığı harfler kesişen bütün kelimelerde herkese anında görünür.
// İstenirse 2-4 takımlı olarak oynanır: çözülen kelimeler takımın rengiyle boyanır ve takım sıralaması canlı tutulur.
import { hucreleri, ozetle, sadelestir, type Izgara } from './bulmaca'

export const CENGEL_SURELERI = [180, 300, 480, 600]
export const CENGEL_TAKIMLARI = [0, 2, 3, 4] as const
export const CENGEL_BASLIK = '🗂️ Çengel bulmaca'
export const CENGEL_KANALI = (oturumId: string) => `cengel:${oturumId}`

export const cengelModuMu = (mod: string | null | undefined): boolean => !!mod && mod.startsWith('cengel:')
export const cengelModSuresi = (mod: string): number => {
  const n = Number(mod.split(':')[1])
  return Number.isFinite(n) && n >= 60 ? n : 300
}
export const cengelModTakimi = (mod: string | null | undefined): number => {
  if (!mod || !mod.startsWith('cengel:')) return 0
  const n = Number(mod.split(':')[2])
  return Number.isInteger(n) && n >= 2 && n <= 4 ? n : 0
}
export const cengelAdimMetni = (izgara: Izgara, sureSn: number, takimSayisi = 0): string =>
  `${CENGEL_BASLIK}\n${izgara.kelimeler.length} kelime · ${Math.max(1, Math.round(sureSn / 60))} dakika${takimSayisi >= 2 ? ` · ${takimSayisi} takım` : ''}`

export const cengelMi = (adim: { tur: string; soru?: string | null } | null | undefined): boolean =>
  adim?.tur === 'fikir' && !!adim.soru?.startsWith(`${CENGEL_BASLIK}\n`)

/** Cihaz kimliğinden kararlı takım numarası (1..takimSayisi): sayfa yenilense de öğrenci aynı takımda kalır */
export function cengelTakimi(cihaz: string, takimSayisi: number): number {
  if (takimSayisi < 2) return 0
  let h = 2166136261
  for (let i = 0; i < cihaz.length; i++) h = Math.imul(h ^ cihaz.charCodeAt(i), 16777619)
  return ((h >>> 0) % takimSayisi) + 1
}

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
  takim: number | null
}

export interface CengelDurumu {
  adimId: string
  en: number
  boy: number
  bitti: boolean
  kalanSn: number | null
  takimSayisi: number
  acikHarfler: Record<string, string>
  kelimeler: CengelKelimeBilgisi[]
}

export interface CengelCozum {
  kisi: string
  cihaz: string
  z: number
  takim?: number | null
}

/** Telefona gönderilen temiz tahta durumu: cevap kelimeleri asla gönderilmez, yalnız özet ve açılmış harfler gider. */
export function cengelDurumuKur(
  adimId: string,
  izgara: Izgara,
  cozulenler: Map<number, CengelCozum>,
  ipucuHarfleri: Map<string, string>,
  bitti: boolean,
  kalanSn: number | null,
  takimSayisi = 0,
): CengelDurumu {
  const acikHarfler: Record<string, string> = {}
  for (const [a, h] of ipucuHarfleri) acikHarfler[a] = h
  izgara.kelimeler.forEach((w, idx) => {
    if (!cozulenler.has(idx) && !bitti) return
    for (const h of hucreleri(w)) acikHarfler[`${h.x},${h.y}`] = h.harf
  })
  const kelimeler: CengelKelimeBilgisi[] = izgara.kelimeler.map((w, idx) => {
    const c = cozulenler.get(idx)
    return {
      idx,
      no: w.no,
      yatay: w.yatay,
      x: w.x,
      y: w.y,
      uzunluk: w.kelime.length,
      ipucu: w.ipucu,
      ozet: ozetle(w.kelime),
      cozuldu: !!c,
      cozen: c?.kisi ?? null,
      takim: c?.takim ?? null,
    }
  })
  return { adimId, en: izgara.en, boy: izgara.boy, bitti, kalanSn, takimSayisi, acikHarfler, kelimeler }
}

/** Telefonda bir kelimenin o an açık olan harfleri ("A·I·" gibi) */
export function cengelDesen(k: Pick<CengelKelimeBilgisi, 'x' | 'y' | 'yatay' | 'uzunluk'>, acikHarfler: Record<string, string>): string {
  return Array.from({ length: k.uzunluk }, (_, i) => {
    const a = `${k.x + (k.yatay ? i : 0)},${k.y + (k.yatay ? 0 : i)}`
    return acikHarfler[a] ?? '·'
  }).join('')
}

/** Çengel bulmaca canlı bireysel sıralaması: en çok kelime çözen önde, eşitlikte son kelimeyi daha erken çözen önde */
export function cengelSiralama(cozulenler: Map<number, CengelCozum>): { cihaz: string; ad: string; sayi: number; sonZaman: number; takim: number | null }[] {
  const m = new Map<string, { cihaz: string; ad: string; sayi: number; sonZaman: number; takim: number | null }>()
  for (const c of cozulenler.values()) {
    const mevcut = m.get(c.cihaz)
    if (mevcut) {
      mevcut.sayi++
      if (c.z > mevcut.sonZaman) mevcut.sonZaman = c.z
      if (c.kisi) mevcut.ad = c.kisi
      if (c.takim) mevcut.takim = c.takim
    } else {
      m.set(c.cihaz, { cihaz: c.cihaz, ad: c.kisi || 'Öğrenci', sayi: 1, sonZaman: c.z, takim: c.takim ?? null })
    }
  }
  return [...m.values()].sort((a, b) => b.sayi - a.sayi || a.sonZaman - b.sonZaman || a.ad.localeCompare(b.ad, 'tr'))
}

/** Çengel bulmaca canlı takım sıralaması: 1..takimSayisi takımları en çok kelime çözenden aza sıralar */
export function cengelTakimSiralamasi(
  cozulenler: Map<number, CengelCozum>,
  takimSayisi: number,
): { takim: number; sayi: number; sonZaman: number; katilan: number }[] {
  if (takimSayisi < 2) return []
  const liste = Array.from({ length: takimSayisi }, (_, i) => ({
    takim: i + 1,
    sayi: 0,
    sonZaman: 0,
    uyeler: new Set<string>(),
  }))
  for (const c of cozulenler.values()) {
    const t = c.takim
    if (!t || t < 1 || t > takimSayisi) continue
    const satir = liste[t - 1]
    satir.sayi++
    if (c.z > satir.sonZaman) satir.sonZaman = c.z
    satir.uyeler.add(c.cihaz)
  }
  return liste
    .map((x) => ({ takim: x.takim, sayi: x.sayi, sonZaman: x.sonZaman, katilan: x.uyeler.size }))
    .sort((a, b) => b.sayi - a.sayi || a.sonZaman - b.sonZaman || a.takim - b.takim)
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
