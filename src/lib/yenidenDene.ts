// Sunucuyu yoklayan döngüler için bekleme kuralı: hata sürdükçe aralık açılır, ilk başarıda eski hâline döner.
const ARALIKLAR = [3000, 6000, 10000]

/** Art arda hata sayısına göre bir sonraki isteğe kadar beklenecek süre (ms) */
export const sonrakiAralik = (ardisikHata: number) => ARALIKLAR[Math.max(0, Math.min(ARALIKLAR.length - 1, ardisikHata))]

/** Tek bir aksama sessizce geçilir; ikinci hatada perdede uyarı gösterilir */
export const uyariVar = (ardisikHata: number) => ardisikHata >= 2
