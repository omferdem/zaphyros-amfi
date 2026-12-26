// İki turlu akran tartışması (Eric Mazur Peer Instruction):
// 1. turda öğrenciler bireysel oy verir -> sonuç gösterilmeden hoca "Tartıştır ve yeniden oylat" başlatır ->
// 2. tur sonunda 1. tur ve 2. tur yüzdeleri ile fikir değişimi karşılaştırmalı gösterilir.

export interface AkranSatiri {
  etiket: string
  ilkSayi: number
  sonSayi: number
  ilkYuzde: number
  sonYuzde: number
  farkYuzde: number
  dogru?: boolean
}

export function dagilimHesapla(secimler: (number | null | undefined)[], secenekSayisi: number): number[] {
  const d = Array<number>(Math.max(2, secenekSayisi)).fill(0)
  for (const s of secimler) {
    if (typeof s === 'number' && Number.isInteger(s) && s >= 0 && s < d.length) d[s]++
  }
  return d
}

export function akranKarsilastir(
  etiketler: string[],
  ilkDagilim: number[],
  sonDagilim: number[],
  dogruIndex?: number | null,
): { ilkToplam: number; sonToplam: number; satirlar: AkranSatiri[] } {
  const n = etiketler.length
  const ilkToplam = ilkDagilim.slice(0, n).reduce((a, b) => a + (b ?? 0), 0)
  const sonToplam = sonDagilim.slice(0, n).reduce((a, b) => a + (b ?? 0), 0)
  const satirlar: AkranSatiri[] = etiketler.map((etiket, i) => {
    const ilkSayi = ilkDagilim[i] ?? 0
    const sonSayi = sonDagilim[i] ?? 0
    const ilkYuzde = ilkToplam > 0 ? Math.round((ilkSayi / ilkToplam) * 100) : 0
    const sonYuzde = sonToplam > 0 ? Math.round((sonSayi / sonToplam) * 100) : 0
    return {
      etiket,
      ilkSayi,
      sonSayi,
      ilkYuzde,
      sonYuzde,
      farkYuzde: sonYuzde - ilkYuzde,
      ...(typeof dogruIndex === 'number' ? { dogru: i === dogruIndex } : {}),
    }
  })
  return { ilkToplam, sonToplam, satirlar }
}
