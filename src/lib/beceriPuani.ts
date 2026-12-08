// Beceri (yetenek) puanı: soru puanına eklenen kısım. En iyi vuruş / turbo 500 puandır (bir soru en çok 1000).
// "Yetenek + Soru" toplamı perdedeki skor tablosunda ve finalde bundan hesaplanır; veritabanındaki soru puanı değişmez.
import { bolgeBilgisi, EJDERHA_BOLGELERI, turboDerecesi, type VurusKaydi } from './ejderhaVurus'
import type { ZombiOyuncusu, ZombiSorusu } from './zombi'

export const BECERI_EN_COK = 500
/** Okçuluk ve dartta tam isabet 100, nişancıda altın hedef 150 atış puanıdır */
export const HEDEF_EN_IYI = 100
export const NISAN_EN_IYI = 150

/** Ejderha oku: göz 500, diğer bölgeler çarpanıyla orantılı; ıska ve süre dolunca giden ok 0 */
export function ejderhaPuani(a: VurusKaydi): number {
  if (a.o || !EJDERHA_BOLGELERI.some((b) => b.anahtar === a.b)) return 0
  return Math.round((BECERI_EN_COK * bolgeBilgisi(a.b).carpan) / 3)
}

/** Roket turbosu: mükemmel 500, iyi 333, hafif 167 */
export function turboPuani(a: VurusKaydi): number {
  return Math.round((BECERI_EN_COK * turboDerecesi(a.g, a.o).bonus) / 0.75)
}

/** Zombi barikat / kurtarma: tuttuysa 500 */
export function zombiPuani(a: VurusKaydi): number {
  return !a.o && a.g >= 100 ? BECERI_EN_COK : 0
}

/** Sonucu açılmış ve doğru cevaplanmış sorulardaki beceri puanlarının toplamı */
export function beceriToplami(sorular: ZombiSorusu[], o: ZombiOyuncusu | undefined, puan: (a: VurusKaydi) => number): number {
  return (o?.atis ?? []).reduce((t, a, i) => (a && sorular[i]?.acildi && o!.sonuc[i] === 1 ? t + puan(a) : t), 0)
}

/** Atışlı oyunlar: atış puanı 500'lük ölçeğe çevrilir; atış başına 500'ü geçmez */
export function atisPuani(puan: number, atis: number, enIyi: number): number {
  return Math.min(atis * BECERI_EN_COK, Math.round((puan * BECERI_EN_COK) / enIyi))
}

export interface AtisTakimi {
  takim: number
  /** Takım puanı: üye başına yetenek + soru (yuvarlanmış) */
  puan: number
  sira: number
}

/**
 * Okçuluk, dart ve nişancıda takım sıralaması. Soru puanı ve üye sayısı takim_goster'den, atışlar oyunun kendi
 * verisinden gelir; atış yapmayan üye de bölene girer. Eşitlikte soru ortalaması öne geçirir, ikisi de eşitse sıra paylaşılır.
 */
export function atisTakimlari(soru: { takim: number; puan: number; uye: number }[], atanlar: { takim?: number | null; puan: number; atis: number }[], enIyi: number): AtisTakimi[] {
  const satirlar = soru.map((t) => {
    const yetenek = atanlar.filter((o) => o.takim === t.takim).reduce((a, o) => a + atisPuani(o.puan, o.atis, enIyi), 0)
    const bol = (n: number) => (t.uye > 0 ? Math.round(n / t.uye) : 0)
    return { takim: t.takim, puan: bol(t.puan + yetenek), soruOrt: bol(t.puan) }
  })
  satirlar.sort((a, b) => b.puan - a.puan || b.soruOrt - a.soruOrt || a.takim - b.takim)
  return satirlar.map((t) => ({ takim: t.takim, puan: t.puan, sira: satirlar.findIndex((u) => u.puan === t.puan && u.soruOrt === t.soruOrt) + 1 }))
}
