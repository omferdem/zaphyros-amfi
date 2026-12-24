// Sahne notunun saf kısmı (testlenir; veritabanına dokunmaz).

export interface DonusNotu {
  lesson_id: string | null
  aktif_adim: string | null
  ad: string | null
  /** Hızlı duraktan önceki toplu süre ayarı (sn); dönünce geri konur */
  sure_ezme?: number | null
}
export interface SahneNotu {
  final?: string | null
  donus?: DonusNotu | null
  /** Ders sonu kartında hocanın işaretlediği "anlamadım" cevapları: sonraki derste perdede yalnız bunlar görünür */
  anlamadim?: string[] | null
  /** "Geçen ders" ekranı bu oturumda bir kez çıkar */
  gecen?: boolean | null
}

export function notuBirlestir(mevcut: SahneNotu, parca: SahneNotu): SahneNotu {
  const yeni: SahneNotu = { ...mevcut, ...parca }
  // Boş değerler anahtarı da kaldırır (not küçük kalır)
  if (!yeni.final) delete yeni.final
  if (!yeni.donus) delete yeni.donus
  if (!yeni.anlamadim?.length) delete yeni.anlamadim
  if (!yeni.gecen) delete yeni.gecen
  return yeni
}
