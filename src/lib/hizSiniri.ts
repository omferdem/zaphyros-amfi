// İstekleri sıraya koyar: iki istek arasında en az `arali` ms geçer. Prova botlarının ücretsiz plandaki sunucuyu
// yormaması için (saniyede en çok 5 istek).
export function hizSiniri(aralik: number) {
  let sonraki = 0
  let durdu = false
  const bekleyen = new Set<ReturnType<typeof setTimeout>>()
  return {
    /** Sırası gelince `is` çalışır; durdurulduysa hiç çalışmaz ve söz yerine gelmez */
    sirayla<T>(is: () => PromiseLike<T>): Promise<T> {
      return new Promise<T>((coz, reddet) => {
        if (durdu) return
        const an = Math.max(Date.now(), sonraki)
        sonraki = an + aralik
        const t = setTimeout(() => {
          bekleyen.delete(t)
          is().then(coz, reddet)
        }, an - Date.now())
        bekleyen.add(t)
      })
    },
    durdur() {
      durdu = true
      bekleyen.forEach(clearTimeout)
      bekleyen.clear()
    },
  }
}
