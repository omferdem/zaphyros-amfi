// Telefonun yayın kanalı çalışıyor mu? Kanalın "abone" görünmesi yetmez: hoca ekranı 10 saniyede bir nabız yollar;
// son 25 saniyede nabız, durum ya da yenile haberi alan telefon kanalı sağlıklı sayar ve yedek sorgularını seyreltir.
export const NABIZ_ARALIGI = 10_000
export const NABIZ_ESIGI = 25_000

export function saglikOlcer(simdi: () => number = Date.now) {
  let son: number | null = null
  return {
    haber() {
      son = simdi()
    },
    saglikli: () => son !== null && simdi() - son <= NABIZ_ESIGI,
    /** Başka derse geçince eski haber sayılmaz */
    sifirla() {
      son = null
    },
  }
}

export const kanalSagligi = saglikOlcer()

export type NabizRolu = 'perde' | 'kumanda'

/** Kumanda, perdenin nabzını bu süre içinde duyduysa kendi yollamaz */
export const SUSMA_SURESI = NABIZ_ARALIGI * 1.6

export const nabizGonderilsinMi = (rol: NabizRolu, sonPerdeNabzi: number | null, simdi: number) => rol === 'perde' || sonPerdeNabzi === null || simdi - sonPerdeNabzi > SUSMA_SURESI
