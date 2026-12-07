// Yarım bırakılan oyunun kaydı: "Derse dön" denince tutulur, "Oyuna dön" aynı turu kaldığı sorudan açar. Cevaplar ve puanlar
// zaten veritabanında o tura bağlıdır; burada yalnızca perdenin hangi turu hangi ayarla açacağı saklanır.
import type { OyunAnahtari } from './oyun'
import type { Zorluk } from './zorluk'

export interface YarimOyun {
  tur: string
  akis: string
  adim: string
  /** Çıkarken sorunun sonucu açıktı: dönüşte yine açık gelir */
  sonucta: boolean
  mod: OyunAnahtari | null
  /** Perdede kilitli grafik oyun (düz Zapoot'ta null) */
  oyun: OyunAnahtari | null
  /** Takım sayısı (0 = bireysel) */
  takim: number
  takimli: boolean
  zorluk: Zorluk
  beceriKapali: boolean
  /** Süreli oyunda kalan süre */
  kalanMs: number | null
  ad: string
  soru: number
  toplam: number
}

const anahtar = (oturum: string) => `amfi_devam_oyun_${oturum}`

export function yarimOku(oturum: string): YarimOyun | null {
  try {
    const k = JSON.parse(localStorage.getItem(anahtar(oturum)) ?? 'null') as YarimOyun | null
    return k && k.tur && k.akis && k.adim ? k : null
  } catch {
    return null
  }
}

export function yarimYaz(oturum: string, k: YarimOyun | null): void {
  try {
    if (k) localStorage.setItem(anahtar(oturum), JSON.stringify(k))
    else localStorage.removeItem(anahtar(oturum))
  } catch {
    /* saklanamazsa yalnızca sayfa açıkken dönülebilir */
  }
}

/** Dönmeye değer mi: oyun başlamış, finali görülmemiş ve son sorunun sonucu açıklanmamış olmalı. */
export function yarimMi(d: { tur: string | null; adim: string | null; sira: number; toplam: number; sonucta: boolean; finalGoruldu: boolean }): boolean {
  if (!d.tur || !d.adim || d.finalGoruldu || d.sira < 0) return false
  return !(d.sonucta && d.sira >= d.toplam - 1)
}
