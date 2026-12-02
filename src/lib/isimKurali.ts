// Oyun ekranlarında her avatarın altında HER ZAMAN isim yazar; kalabalığa göre yalnız biçim değişir (tek kural, her sahne bunu kullanır):
//   1-40 kişi: tam ad, en çok 14 karakter (sığmazsa "Ayşe K."), 12 px
//   41-72 kişi: yalnız ilk ad, en çok 8 karakter, 11 px
//   73 ve üstü: şerit sayfalanır (sayfa başına 36 kişi, 11 px ilk ad); sahnelerde 11 px ilk ad
export const TAM_AD_ESIGI = 40
export const SAYFA_ESIGI = 72
export const SAYFA_KISI = 36
export const SAYFA_SURESI_MS = 8000
export const EN_KUCUK_PUNTO = 11

export interface IsimBicimi {
  kip: 'tam' | 'ilk'
  enCok: number
  punto: number
}

export function isimBicimi(kisi: number): IsimBicimi {
  return kisi <= TAM_AD_ESIGI ? { kip: 'tam', enCok: 14, punto: 12 } : { kip: 'ilk', enCok: 8, punto: EN_KUCUK_PUNTO }
}

export const ilkAdi = (ad: string): string => ad.trim().split(/\s+/)[0] ?? ad

/** Verilen yazı boyutunda bir metnin piksel genişliğini ölçer (tuval; tarayıcı yoksa karakter sayısı x 0,55 punto) */
export function genislikOlcer(punto: number): (s: string) => number {
  let cx: CanvasRenderingContext2D | null = null
  try {
    cx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
    if (cx) cx.font = `600 ${punto}px ${getComputedStyle(document.body).fontFamily}`
  } catch {
    cx = null
  }
  return (s) => (cx ? cx.measureText(s).width : [...s].length * punto * 0.55)
}

/**
 * Ad en çok `enCok` karakterle (ve verilmişse `siginca` doğru olacak biçimde) yazılır: önce tam ad, olmazsa "Ayşe K.",
 * olmazsa ilk ad, o da sığmazsa sondan kısaltılıp "…" konur. Boş dönmez.
 */
export function kisaAd(ad: string, enCok: number, siginca?: (s: string) => boolean): string {
  const temiz = ad.trim().replace(/\s+/g, ' ')
  const uygun = (s: string) => [...s].length <= enCok && (!siginca || siginca(s))
  if (uygun(temiz)) return temiz
  const parcalar = temiz.split(' ')
  if (parcalar.length > 1) {
    const baslangic = `${parcalar[0]} ${[...parcalar[parcalar.length - 1]][0]}.`
    if (uygun(baslangic)) return baslangic
  }
  const ilk = [...ilkAdi(temiz)]
  if (uygun(ilk.join(''))) return ilk.join('')
  for (let n = Math.min(ilk.length, enCok) - 1; n >= 1; n--) {
    const kisa = `${ilk.slice(0, n).join('').trimEnd()}…`
    if (uygun(kisa)) return kisa
  }
  return `${ilk[0] ?? '?'}…`
}

/** Sahnede ya da şeritte yazılacak ad (kalabalığa göre); `siginca` verilirse yazı hücreye sığana kadar kısalır */
export function isimYaz(ad: string, kisi: number, siginca?: (s: string) => boolean): string {
  const b = isimBicimi(kisi)
  return b.kip === 'tam' ? kisaAd(ad, b.enCok, siginca) : kisaAd(ilkAdi(ad), b.enCok, siginca)
}

export const sayfaSayisi = (kisi: number): number => (kisi > SAYFA_ESIGI ? Math.ceil(kisi / SAYFA_KISI) : 1)

/** Sayfadaki kişiler: sabit sırada (liste verildiği sırada) 36'şar kişi */
export function sayfadakiler<T>(sirali: T[], sayfa: number): T[] {
  if (sirali.length <= SAYFA_ESIGI) return sirali
  const n = sayfaSayisi(sirali.length)
  const s = ((sayfa % n) + n) % n
  return sirali.slice(s * SAYFA_KISI, (s + 1) * SAYFA_KISI)
}

/** Aynı ad sürekli aynı yerde kalsın: alfabetik (Türkçe) sabit sıra; eşit adlarda anahtar belirler */
export const sabitSira = <T extends { ad: string; k?: string }>(l: T[]): T[] => [...l].sort((a, b) => a.ad.localeCompare(b.ad, 'tr') || (a.k ?? '').localeCompare(b.k ?? ''))
