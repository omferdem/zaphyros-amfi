// Sahne notunun saf kısmı (testlenir; veritabanına dokunmaz).

export interface DonusNotu {
  lesson_id: string | null
  aktif_adim: string | null
  ad: string | null
  /** Hızlı duraktan önceki toplu süre ayarı (sn); dönünce geri konur */
  sure_ezme?: number | null
}
export interface KarisikSlayt {
  /** Slayt etiketi (ör. "Slayt 7 · Ontolojik kanıt") */
  e: string
  /** Anlamadım diyen tekil öğrenci sayısı */
  n: number
}

export interface SahneNotu {
  final?: string | null
  donus?: DonusNotu | null
  /** Ders sonu kartında hocanın işaretlediği "anlamadım" cevapları: sonraki derste perdede yalnız bunlar görünür */
  anlamadim?: string[] | null
  /** "Geçen ders" ekranı bu oturumda bir kez çıkar */
  gecen?: boolean | null
  /** Öğrenci sorularının görünüm kipi: kapalı zarf ya da beğenili açık pano */
  soruKipi?: 'zarf' | 'pano' | null
  /** Oturumda öğrencilerin en çok "anlamadım" işaretlediği slaytlar (en çok 8 kayıt) */
  karisik?: KarisikSlayt[] | null
  /** İki turlu akran tartışmasında 1. turun saklanan oy dağılımı */
  tur1?: { a: string; d: number[] } | null
}

export function notuBirlestir(mevcut: SahneNotu, parca: SahneNotu): SahneNotu {
  const yeni: SahneNotu = { ...mevcut, ...parca }
  // Boş değerler anahtarı da kaldırır (not küçük kalır)
  if (!yeni.final) delete yeni.final
  if (!yeni.donus) delete yeni.donus
  if (!yeni.anlamadim?.length) delete yeni.anlamadim
  if (!yeni.gecen) delete yeni.gecen
  if (!yeni.soruKipi || yeni.soruKipi === 'zarf') delete yeni.soruKipi
  if (!yeni.karisik?.length) delete yeni.karisik
  if (!yeni.tur1) delete yeni.tur1
  return yeni
}
