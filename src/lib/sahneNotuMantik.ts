// Sahne notunun saf kısmı (testlenir; veritabanına dokunmaz).

export interface DonusNotu {
  lesson_id: string | null
  aktif_adim: string | null
  ad: string | null
}
export interface SahneNotu {
  final?: string | null
  donus?: DonusNotu | null
}

export function notuBirlestir(mevcut: SahneNotu, parca: SahneNotu): SahneNotu {
  const yeni: SahneNotu = { ...mevcut, ...parca }
  // Boş değerler anahtarı da kaldırır (not küçük kalır)
  if (!yeni.final) delete yeni.final
  if (!yeni.donus) delete yeni.donus
  return yeni
}
