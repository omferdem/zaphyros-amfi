/** "Sıkıldım" düğmesinin görünmediği ilk süre */
export const DERS_BASI_MS = 10 * 60_000

/** "Sıkıldım" ne zaman görünür: yoklama ekranında, oyunda ve dersin ilk 10 dakikasında görünmez */
export function sikildimGorunsunMu(d: { yoklamada: boolean; oyunda: boolean; dersBasi: boolean }): boolean {
  return !d.yoklamada && !d.oyunda && !d.dersBasi
}
