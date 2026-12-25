// Ders sırasında "Zapoot'a git" / "Quize git" geçişleri için yardımcılar (Supabase'e bağımlı değil, birim testlenir).
import type { PaketGrubu } from './paket'

/** Zapoot geçişi için açılan gizli akışların adı bu işaretle başlar; akış listelerinde görünmez. */
export const KAHOOT_ISARETI = '⚡'

export function kahootAkisAdi(paketAdi: string): string {
  return `${KAHOOT_ISARETI} ${paketAdi}`.slice(0, 200)
}

export function kahootAkisiMi(ad: string | null | undefined): boolean {
  return !!ad && ad.startsWith(KAHOOT_ISARETI)
}

/** Yerine yenisi gelen akışın adına eklenir: geçmiş dersler ona bağlı kalır, yeni derste önerilmez. */
export const ARSIV_EKI = '(Arşiv)'

export function arsivMi(ad: string | null | undefined): boolean {
  return !!ad && ad.trimEnd().endsWith(ARSIV_EKI)
}

/** "3. hafta: ..." gibi bir addan hafta numarasını alır. */
export function adaGoreHafta(ad: string | null | undefined): number | null {
  const m = /^\s*(\d{1,2})\s*\.\s*hafta/i.exec(ad ?? '')
  return m ? Number(m[1]) : null
}

/** Yalnız kare bulmaca için yazılmış kelimeler; Zapoot ve quiz listelerinde görünmez */
export const bulmacaPaketiMi = (ad: string): boolean => /bulmaca/i.test(ad)

/** Paket türü: adında "quiz" geçenler ciddi quiz, diğerleri Zapoot (hızlı yarışma) sayılır. */
export function paketTuru(ad: string): 'quiz' | 'kahoot' {
  return /quiz/i.test(ad) ? 'quiz' : 'kahoot'
}

/**
 * Seçiciye gidecek paket listesi: istenen türdekiler, o anki haftanın paketi başta ("önerilen");
 * paketsiz sorular listelenmez. Haftada birden çok paket varsa eskisinin yerine getirilen (`ek.oncelik`) öne geçer.
 */
export function paketleriSirala(gruplar: PaketGrubu[], tur: 'kahoot' | 'quiz', hafta: number | null): (PaketGrubu & { onerilen: boolean })[] {
  const uygun = gruplar.filter((g) => g.ad && !bulmacaPaketiMi(g.ad) && (tur === 'quiz' ? true : paketTuru(g.ad) === 'kahoot'))
  const liste = uygun.map((g) => ({ ...g, onerilen: hafta !== null && adaGoreHafta(g.ad) === hafta && paketTuru(g.ad) === tur }))
  const sira = (g: PaketGrubu & { onerilen: boolean }) => (g.onerilen ? (g.sorular.some((s) => s.ek?.oncelik) ? 0 : 1) : paketTuru(g.ad) === tur ? 2 : 3)
  return liste
    .map((g, i) => ({ g, i }))
    .sort((a, b) => sira(a.g) - sira(b.g) || (adaGoreHafta(a.g.ad) ?? 99) - (adaGoreHafta(b.g.ad) ?? 99) || a.i - b.i)
    .map((x) => x.g)
}

/** Quiz süresi için öneri: soru başına 45 saniye, en az 3 dakika, 5 dakikaya yuvarlanır. */
export function onerilenQuizSuresi(soruSayisi: number): number {
  const dk = Math.ceil((soruSayisi * 45) / 60)
  return Math.max(3, Math.ceil(dk / 5) * 5)
}
