// Aynı anda en çok bu kadar ses kaynağı çalar (zayıf cihazlarda cızırtı ve ısınma olmasın). Müzik daha düşük bir sınırla
// yer ister; böylece efektlere her zaman yer kalır.
export const SES_SINIRI = 12
export const MUZIK_SINIRI = 8

export function sesNobeti(sinir = SES_SINIRI) {
  let calanlar: { bas: number; bit: number }[] = []
  /** Verilen aralıkta aynı anda çalan en çok kaynak sayısı */
  const doruk = (bas: number, bit: number) => {
    const ortusen = calanlar.filter((s) => s.bas < bit && s.bit > bas)
    return Math.max(0, ...[bas, ...ortusen.map((s) => s.bas).filter((a) => a > bas)].map((an) => ortusen.filter((s) => s.bas <= an && s.bit > an).length))
  }
  return {
    /** Yer varsa ayırır. `simdi`den önce bitenler unutulur */
    al(bas: number, bit: number, simdi: number, enCok = sinir): boolean {
      calanlar = calanlar.filter((s) => s.bit > simdi)
      if (doruk(bas, bit) >= Math.min(enCok, sinir)) return false
      calanlar.push({ bas, bit })
      return true
    },
    sayi: () => calanlar.length,
  }
}
