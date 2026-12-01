// Telefonların sunucuya sorma aralıkları. Her aralık bütün sınıfla çarpılır; ücretsiz veritabanı 1 Aralık 2026'da bu
// yükün altında yanıt veremez oldu. Değişiklik yayınla haber verilir; aralıklar yalnız yedektir. Yayın kanalı sağlıklıysa
// (hoca nabzı geliyorsa) seyrek, değilse sık sorulur. Geri çekilme ve rastgele dağıtım yukKalkani.periyodik içindedir.
import { kanalSagligi } from './kanalSagligi'

export type Sorgu = 'durum' | 'oturumBilgisi' | 'oturumBilgisiBekleyen' | 'sinif' | 'quiz' | 'kimlik'

export const SAGLIKLI: Record<Sorgu, number> = {
  durum: 60_000,
  oturumBilgisi: 45_000,
  /** Derste adı henüz bilinmeyen telefon: kodla yoklama açıldı haberi kaçarsa */
  oturumBilgisiBekleyen: 20_000,
  sinif: 60_000,
  quiz: 60_000,
  kimlik: 120_000,
}

/** Hoca nabzı yoksa (haber alınamıyorsa) güvenlik ağı: 1 Aralık'tan sonraki sık aralıklar */
export const SAGLIKSIZ: Record<Sorgu, number> = {
  durum: 12_000,
  oturumBilgisi: 15_000,
  oturumBilgisiBekleyen: 8_000,
  sinif: 18_000,
  quiz: 20_000,
  kimlik: 60_000,
}

/** Mola ve takım beklerken kısa süre sık sorulur */
export const SINIF_HIZLI = 4_000
/** Oyun bilgisi en çok bu kadar eski kalabilir (adım değişince denetlenir) */
export const OYUN_ESKIME = 90_000

export const aralik = (s: Sorgu) => () => (kanalSagligi.saglikli() ? SAGLIKLI : SAGLIKSIZ)[s]

/** Soru ekranının aldığı kendi sonucunu kimlik şeridine ileten tarayıcı olayı */
export const PUANIM_OLAYI = 'amfi-puanim'
