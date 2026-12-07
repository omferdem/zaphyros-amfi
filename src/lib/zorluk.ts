// Oyun zorluğu: hoca oyunu başlatırken seçer. Zorlaştıkça sınıf rakibe (ejderha, zombiler, yol, çığ) karşı zayıflar.
// Saf tablo + oturuma bağlı küçük saklama (oturum içinde kalır, veritabanına yazılmaz).
import type { OyunAnahtari } from './oyun'

export type Zorluk = 'kolay' | 'orta' | 'zor'

export const ZORLUKLAR: { anahtar: Zorluk; ad: string }[] = [
  { anahtar: 'kolay', ad: '🌱 Kolay' },
  { anahtar: 'orta', ad: '⚖ Orta' },
  { anahtar: 'zor', ad: '🔥 Zor' },
]

/** Zorluk seçilebilen oyunlar (rakibi ya da engeli olanlar). */
export const ZORLUK_OYUNLARI: OyunAnahtari[] = ['zombi', 'roket', 'arena', 'ejderha', 'orman', 'merdiven', 'nisan']

export const ZORLUK_ACIKLAMASI: Partial<Record<OyunAnahtari, Record<Zorluk, string>>> = {
  zombi: { kolay: 'Zombiler her 4 soruda bir kat çıkar', orta: 'Zombiler her 3 soruda bir kat çıkar', zor: 'Zombiler her 2 soruda bir kat çıkar' },
  roket: { kolay: 'Pist kısa: soru başına 0,85 itki', orta: 'Pist orta: soru başına 1 itki', zor: 'Pist uzun: soru başına 1,2 itki' },
  arena: { kolay: "Yanlış hakkı soruların %50'si", orta: "Yanlış hakkı soruların %40'ı", zor: "Yanlış hakkı soruların %30'u" },
  ejderha: { kolay: 'Ejderha daha az canlı', orta: 'Ejderhanın canı orta', zor: 'Ejderha çok daha dayanıklı' },
  orman: { kolay: 'Kısa patika', orta: 'Orta patika', zor: 'Uzun patika' },
  merdiven: { kolay: 'Kamp çıkmak için %50 gerekir', orta: 'Kamp çıkmak için %60 gerekir', zor: 'Kamp çıkmak için %70 gerekir' },
  nisan: { kolay: 'Büyük ve yavaş hedefler, 12 sn süre', orta: 'Dengeli hedefler, 10 sn süre', zor: 'Küçük ve hızlı hedefler, 8 sn süre' },
}

export const ZORLUK = {
  /** Ejderhanın canı: oyuncu × soru × oran */
  ejderhaOrani: { kolay: 0.35, orta: 0.45, zor: 0.6 },
  /** Zombi sürüsü her bu kadar soruda bir kat çıkar */
  zombiAdimi: { kolay: 4, orta: 3, zor: 2 },
  /** Roket pisti: soru sayısı × oran itki (doğru +1, hızlı +1, turbo en çok +0,75, seri +0,5 / +1; 0081) */
  roketOrani: { kolay: 0.85, orta: 1, zor: 1.2 },
  /** Arena yanlış hakkı: soru sayısı × oran */
  arenaOrani: { kolay: 0.5, orta: 0.4, zor: 0.3 },
  /** Orman patikası: soru sayısı × oran */
  ormanOrani: { kolay: 0.5, orta: 0.6, zor: 0.75 },
  /** Merdiven: bir kamp için sınıfın doğru yüzdesi */
  merdivenEsigi: { kolay: 50, orta: 60, zor: 70 },
} as const

/** Ejderha nişanı ve roket turbosunun hızı (0082): hocanın seçtiği çarpan; sunucu ve telefon aynı yüzdeyi kullanır */
export type Hiz = 'yavas' | 'normal' | 'hizli'
export const HIZLAR: { anahtar: Hiz; ad: string; yuzde: number }[] = [
  { anahtar: 'yavas', ad: 'Yavaş', yuzde: 70 },
  { anahtar: 'normal', ad: 'Normal', yuzde: 100 },
  { anahtar: 'hizli', ad: 'Hızlı', yuzde: 130 },
]
/** Hız ayarı olan oyunlar */
export const HIZ_OYUNLARI: OyunAnahtari[] = ['ejderha', 'roket']
export const hizYuzdesi = (h: Hiz | string | null | undefined): number => HIZLAR.find((x) => x.anahtar === h)?.yuzde ?? 100
/** Hız seçilmediyse zorluğa göre önerilir: kolay yavaş, orta normal, zor hızlı */
export function onerilenHiz(z: Zorluk): Hiz {
  return z === 'kolay' ? 'yavas' : z === 'zor' ? 'hizli' : 'normal'
}

const anahtar = (oturum: string) => `amfi_zorluk_${oturum}`

export function zorlukOku(oturum: string): Zorluk {
  try {
    const v = localStorage.getItem(anahtar(oturum))
    return v === 'kolay' || v === 'zor' ? v : 'orta'
  } catch {
    return 'orta'
  }
}

export function zorlukYaz(oturum: string, z: Zorluk): void {
  try {
    if (z === 'orta') localStorage.removeItem(anahtar(oturum))
    else localStorage.setItem(anahtar(oturum), z)
  } catch {
    /* saklanamazsa orta kalır */
  }
}

let bekleyenHiz: Hiz | null = null
/** Zorlukla aynı desen: sihirbazsız başlatmalarda seçilen hız bir sonraki başlatma tarafından alınır. */
export function hizBekleyenAyarla(h: Hiz | null): void {
  bekleyenHiz = h
}
export function hizBekleyenAl(): Hiz | null {
  const h = bekleyenHiz
  bekleyenHiz = null
  return h
}

let bekleyen: Zorluk | null = null
/** Akıştaki oyun kartı gibi sihirbazsız başlatmalarda seçilen zorluk, bir sonraki başlatma tarafından alınır. */
export function zorlukBekleyenAyarla(z: Zorluk | null): void {
  bekleyen = z
}
export function zorlukBekleyenAl(): Zorluk | null {
  const z = bekleyen
  bekleyen = null
  return z
}
