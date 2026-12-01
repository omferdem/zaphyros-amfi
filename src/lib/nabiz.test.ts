import { describe, expect, it } from 'vitest'
import { SUSMA_SURESI, nabizGonderilsinMi } from './kanalSagligi'

describe('hoca nabzı', () => {
  it('perde her zaman yollar; kumanda perdeyi duyuyorsa susar, duymayınca devralır', () => {
    expect(nabizGonderilsinMi('perde', 1000, 1000)).toBe(true)
    expect(nabizGonderilsinMi('kumanda', null, 1000)).toBe(true)
    expect(nabizGonderilsinMi('kumanda', 1000, 1000 + SUSMA_SURESI)).toBe(false)
    expect(nabizGonderilsinMi('kumanda', 1000, 1001 + SUSMA_SURESI)).toBe(true)
  })
})
