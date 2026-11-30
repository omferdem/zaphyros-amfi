import { describe, expect, it } from 'vitest'
import { etiketYerleri, nisanHedefleri, nisanIsabeti, nisanSallantisi } from './nisan'

describe('nisan', () => {
  // Beklenen değerler veritabanındaki ozel.nisan_hedefleri (0060) çıktısıdır
  it.each([
    [12345, 1000, [[0, 57.1, 15.607010574], [3, 70.2, 50.056939111], [4, 87.9, 8.472161985]]],
    [999999, 4321, [[2, -8.732, 78.889975402], [3, 17.694, 56.617096121], [5, 82.152, 70.000028217]]],
    [4, 8000, [[0, 1.92, 22.25407595], [1, 164.56, 28.764756664], [6, 25.76, 63.842374272]]],
  ] as const)('hedef yerleri sunucuyla aynıdır (%i, %i)', (tohum, ms, beklenen) => {
    const h = nisanHedefleri(tohum, ms)
    for (const [no, x, y] of beklenen) {
      const k = h.find((a) => a.no === no)
      expect(k?.x).toBeCloseTo(x, 8)
      expect(k?.y).toBeCloseTo(y, 8)
    }
  })

  it('altın hedef yalnız tohum 4 ile bölününce çıkar', () => {
    expect(nisanHedefleri(4, 0)).toHaveLength(7)
    expect(nisanHedefleri(5, 0)).toHaveLength(6)
  })

  it('isabet yarıçapla ölçülür ve vurulan hedef yeniden sayılmaz', () => {
    const [h] = nisanHedefleri(12345, 1000)
    expect(nisanIsabeti(12345, 1000, h.x, h.y)?.no).toBe(0)
    expect(nisanIsabeti(12345, 1000, h.x, h.y, [0])?.no).not.toBe(0)
    expect(nisanIsabeti(12345, 1000, h.x, h.y + 40, [1, 2, 3, 4, 5])).toBeNull()
  })

  it('aynı yere düşen atışların etiketleri üst üste binmez', () => {
    const y = etiketYerleri([{ x: 50, y: 50 }, { x: 52, y: 50 }, { x: 51, y: 49 }, { x: 3, y: 5 }])
    for (let i = 0; i < y.length; i++) for (let j = i + 1; j < y.length; j++) expect(Math.abs(y[i].x - y[j].x) >= 28.5 || Math.abs(y[i].y - y[j].y) >= 5.5).toBe(true)
    expect(y[3]).toEqual({ x: 14, y: 16 })
  })

  it('nefes tutmak sallantıyı azaltır, uzun tutmak yorar', () => {
    const buyukluk = (tutus: number) => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(nisanSallantisi(i * 20, tutus).x)))
    expect(buyukluk(1000)).toBeLessThan(buyukluk(0) / 3)
    expect(buyukluk(2800)).toBeGreaterThan(buyukluk(0))
  })
})
