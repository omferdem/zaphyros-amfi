// "Buradayım" yayınlarından çevrimiçi telefon sayısı. Süresi içinde yeniden ses vermeyen telefon sayılmaz.
export const BURADA_ARALIGI = 25_000
/** İki yayın kaçsa bile sayıdan düşmesin */
export const BURADA_SURESI = 60_000
/** Perde yeni bağlandığında sayı bu süre 0 görünür: eksik sayıyla "herkes cevapladı" sanılıp sonuç erken açılmasın */
export const ISINMA_SURESI = 5_000

export function buradaSayaci(simdi: () => number = Date.now) {
  const son = new Map<string, number>()
  return {
    duy(kimlik: unknown, gitti = false) {
      if (typeof kimlik !== 'string' || !kimlik || kimlik.length > 64) return
      if (gitti) son.delete(kimlik)
      else son.set(kimlik, simdi())
    },
    say() {
      const sinir = simdi() - BURADA_SURESI
      for (const [k, an] of son) if (an < sinir) son.delete(k)
      return son.size
    },
  }
}
