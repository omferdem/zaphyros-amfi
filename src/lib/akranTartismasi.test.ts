import { describe, expect, it } from 'vitest'
import { akranKarsilastir, dagilimHesapla } from './akranTartismasi'

describe('akranTartismasi', () => {
  it('1. tur ve 2. tur oy dağılımlarını ve yüzdelik değişimi hesaplar', () => {
    const ilk = dagilimHesapla([0, 1, 1, 2, 0, 1, 3, 1, 0, 2], 4) // [3, 4, 2, 1], toplam 10 -> %30, %40, %20, %10
    expect(ilk).toEqual([3, 4, 2, 1])

    const son = [8, 1, 1, 0] // toplam 10 -> %80, %10, %10, %0
    const k = akranKarsilastir(['A', 'B', 'C', 'D'], ilk, son, 0)
    expect(k.ilkToplam).toBe(10)
    expect(k.sonToplam).toBe(10)
    expect(k.satirlar[0]).toEqual({
      etiket: 'A',
      ilkSayi: 3,
      sonSayi: 8,
      ilkYuzde: 30,
      sonYuzde: 80,
      farkYuzde: 50,
      dogru: true,
    })
    expect(k.satirlar[1].farkYuzde).toBe(-30)
  })
})
