// Zombi Kaçışı becerisi: barikat ve kurtarma. Sunucudaki ozel.zombi_barikat_tuttu / ozel.zombi_kurtarma_tuttu (0077) ile
// aynı tam sayı formülleri; telefon yalnız ekranı çizer, başarıyı sunucu hesaplar.

export type ZombiBeceri = 'barikat' | 'kurtarma'

/** Beceri aşamasının süresi (ms); ejderha ve roketle aynı */
export const BECERI_SURESI_MS = 12000

/** Barikat çıtası turu (ms) ve açık kalma yarı genişliği: çıta merkezde (turun ortasında) +-168 ms açıktır */
export const BARIKAT_TURU = 1400
export const BARIKAT_YARI = 168
/** Kurtarma temposu: her 900 ms'de bir vuruş; vuruşa +-150 ms yakın dokunuş tutar, ilk vuruş 900. ms'dedir */
export const KURTARMA_TEMPOSU = 900
export const KURTARMA_YARI = 150

export function barikatTuttu(ms: number): boolean {
  return Math.abs((ms % BARIKAT_TURU) - BARIKAT_TURU / 2) <= BARIKAT_YARI
}

export function kurtarmaTuttu(ms: number): boolean {
  const m = ms % KURTARMA_TEMPOSU
  return ms >= KURTARMA_TEMPOSU && Math.min(m, KURTARMA_TEMPOSU - m) <= KURTARMA_YARI
}

/** Beceri aşaması kaydı başarılı mı (sunucu guc = 100 yazar, otomatik atış hep 0) */
export function becerideBasari(k: { b?: string | null; g: number; o: boolean } | null | undefined, beceri: ZombiBeceri): boolean {
  return !!k && k.b === beceri && k.g >= 100 && !k.o
}

/** Telefonun sahip olduğu beceri bilgisi: sunucunun soru sırasına göre verdiği dönüşüm (1. soru barikat, 2. kurtarma, ...) */
export function sorudakiBeceri(soruSirasi: number): ZombiBeceri {
  return soruSirasi % 2 === 1 ? 'barikat' : 'kurtarma'
}

/** Bir barikat sorusunun tutması için gereken başarılı oyuncu sayısı: oyuncuların %10'u, en az 2 */
export function barikatEsigi(oyuncuSayisi: number): number {
  return Math.max(2, Math.ceil(oyuncuSayisi * 0.1))
}
