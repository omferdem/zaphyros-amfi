// "Buradayım" yayınlarından çevrimiçi telefon sayısı. Süresi içinde yeniden ses vermeyen telefon sayılmaz.
export const BURADA_ARALIGI = 25_000
/** İki yayın kaçsa bile sayıdan düşmesin */
export const BURADA_SURESI = 60_000
/** Kumandadaki "24 / 37 telefon" sayısının paydası: son 2 dakikada görünen telefonlar */
export const GENIS_SURE = 120_000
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
    say(sure = BURADA_SURESI) {
      const an = simdi()
      let n = 0
      for (const [k, z] of son) {
        if (z < an - GENIS_SURE) son.delete(k)
        else if (z >= an - sure) n++
      }
      return n
    },
  }
}
