// Telefonların sunucuya sorma aralıkları. Her aralık bütün sınıfla çarpılır (40 telefon, 5 saniyede bir soran tek bir
// çağrı saniyede 8 istektir); ücretsiz veritabanı 1 Aralık 2026'da bu yükün altında yanıt veremez oldu.
export const ARALIK = {
  /** Ders durumu: değişiklik yayınla anında gelir, bu yalnız yedektir */
  durumYayinVar: 15_000,
  durumYayinYok: 5_000,
  oturumBilgisi: 15_000,
  /** Yoklaması henüz yazılmamış telefon: kodla yoklama açıldığını yayın bildirmez, bu yüzden daha sık sorar */
  oturumBilgisiBekleyen: 6_500,
  sinif: 18_000,
  sinifHizli: 3_000,
  quiz: 20_000,
  kimlik: 50_000,
} as const

/** Bütün telefonlar aynı anda sormasın diye aralığa en çok dörtte bir rastgele ek */
export const dagit = (ms: number, r = Math.random()) => Math.round(ms * (1 + r * 0.25))

/** Soru ekranının aldığı kendi sonucunu kimlik şeridine ileten tarayıcı olayı */
export const PUANIM_OLAYI = 'amfi-puanim'
