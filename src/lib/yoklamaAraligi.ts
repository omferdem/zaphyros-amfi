// Telefonların sunucuya sorma aralıkları. Her aralık bütün sınıfla çarpılır; ücretsiz veritabanı 1 Aralık 2026'da bu
// yükün altında yanıt veremez oldu. Bu yüzden telefonlar sormayı beklemez: değişiklik yayınla (durum, tazele) haber
// verilir, aşağıdaki aralıklar yalnız haber kaçarsa diye yedektir.
export const ARALIK = {
  /** Ders durumu: değişiklik yayınla anında gelir */
  durumYayinVar: 45_000,
  durumYayinYok: 5_000,
  oturumBilgisi: 45_000,
  /** Derste adı henüz bilinmeyen telefon: kodla yoklama açıldı haberi kaçarsa */
  oturumBilgisiBekleyen: 20_000,
  sinif: 60_000,
  sinifHizli: 4_000,
  quiz: 60_000,
  kimlik: 120_000,
  /** Oyun bilgisi en çok bu kadar eski kalabilir (adım değişince denetlenir) */
  oyun: 90_000,
} as const

/** Bütün telefonlar aynı anda sormasın diye aralığa en çok dörtte bir rastgele ek */
export const dagit = (ms: number, r = Math.random()) => Math.round(ms * (1 + r * 0.25))

/** Soru ekranının aldığı kendi sonucunu kimlik şeridine ileten tarayıcı olayı */
export const PUANIM_OLAYI = 'amfi-puanim'
