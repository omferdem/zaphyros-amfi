import { describe, expect, it } from 'vitest'
import { ARALIK, dagit } from './yoklamaAraligi'

describe('telefon yoklama aralıkları', () => {
  it('rastgele ek aralığı kısaltmaz ve en çok dörtte bir uzatır', () => {
    expect(dagit(10_000, 0)).toBe(10_000)
    expect(dagit(10_000, 1)).toBe(12_500)
  })

  it('beklemedeki bir telefon dakikada en çok 20 istek yollar', () => {
    const dakikada = (ms: number) => 60_000 / ms
    const istek = dakikada(ARALIK.durumYayinVar) + dakikada(ARALIK.oturumBilgisi) + 2 * dakikada(ARALIK.sinif) + dakikada(ARALIK.quiz) + dakikada(ARALIK.kimlik)
    expect(istek).toBeLessThanOrEqual(20)
  })
})
