// Sunucu zorlanınca telefon geri çekilir: art arda iki hata (zaman aşımı, ağ, 5xx) bütün yoklama aralıklarını iki katına
// çıkarır (en çok dört kat, en çok 90 saniye); art arda üç başarılı istek bir kademe geri döndürür. Hata anında hemen
// yeniden denenmez; sonraki sorguya rastgele 1-4 saniye eklenir. Böylece yüz telefon aynı anda yüklenip durumu
// ağırlaştırmaz.
export const TAVAN = 90_000
const EN_COK_KAT = 4

export function kalkanOlustur() {
  let kat = 1
  let hata = 0
  let basari = 0
  let sonHata = false
  return {
    sonuc(tamam: boolean) {
      sonHata = !tamam
      if (tamam) {
        hata = 0
        if (++basari >= 3 && kat > 1) {
          kat /= 2
          basari = 0
        }
      } else {
        basari = 0
        if (++hata >= 2) {
          kat = Math.min(EN_COK_KAT, kat * 2)
          hata = 0
        }
      }
    },
    kat: () => kat,
    /** Bir sonraki sorguya kadar beklenecek süre */
    aralik(ms: number, r: () => number = Math.random) {
      const ek = sonHata ? 1000 + r() * 3000 : 0
      return Math.min(Math.max(TAVAN, ms), ms * kat) + ek
    },
  }
}

export const yukKalkani = kalkanOlustur()

/**
 * Telefonun bütün yinelenen sorguları buradan geçer. Aralık her turda yeniden hesaplanır (kanal sağlığı ve geri çekilme),
 * rastgele dağıtılır; sekme gizliyken sorulmaz, görünür olunca bir kez hemen sorulur. Durdurma işlevi döner.
 */
export function periyodik(is: () => unknown, aralik: () => number): () => void {
  let durdu = false
  let zamanlayici: ReturnType<typeof setTimeout>
  const sirala = () => {
    zamanlayici = setTimeout(async () => {
      if (typeof document === 'undefined' || !document.hidden) await Promise.resolve(is()).catch(() => {})
      if (!durdu) sirala()
    }, yukKalkani.aralik(aralik()) * (1 + Math.random() * 0.25))
  }
  const gorunur = () => {
    if (document.hidden || durdu) return
    void Promise.resolve(is()).catch(() => {})
    clearTimeout(zamanlayici)
    sirala()
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', gorunur)
  sirala()
  return () => {
    durdu = true
    clearTimeout(zamanlayici)
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', gorunur)
  }
}
