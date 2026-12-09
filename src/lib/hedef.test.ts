import { describe, expect, it } from 'vitest'
import { hedefHalkasi, hedefKonumu, hedefPuani } from './hedef'

describe('hedef', () => {
  // Beklenen değerler canlı veritabanındaki ozel.hedef_konumu / ozel.hedef_halkasi çıktısıdır
  it.each([
    ['okculuk', 12345, 1000, -0.845942623146656, 0.226768689374283, 2],
    ['dart', 999999, 4321, 0.8216303586367715, 0.40528214303420806, 1],
    ['dart', 12345, 1000, 0.5930090779231425, 0.1863480241035035, 4],
    ['okculuk', 0, 0, -0.3, -0.09, 7],
  ] as const)('nişan yeri sunucuyla aynıdır (%s, %i, %i)', (bicim, tohum, ms, x, y, halka) => {
    const k = hedefKonumu(bicim, tohum, ms)
    expect(k.x).toBeCloseTo(x, 9)
    expect(k.y).toBeCloseTo(y, 9)
    expect(hedefHalkasi(k.x, k.y)).toBe(halka)
  })

  it('puan: okçuluk doğrusal, dart halkanın karesi', () => {
    expect([1, 5, 10, 11].map((h) => hedefPuani('okculuk', h))).toEqual([10, 50, 100, 110])
    expect([1, 5, 10, 11].map((h) => hedefPuani('dart', h))).toEqual([1, 25, 100, 121])
  })

  it('halkalar', () => {
    expect(hedefHalkasi(0, 0)).toBe(11)
    expect(hedefHalkasi(0.05, 0)).toBe(10)
    expect(hedefHalkasi(0.95, 0)).toBe(1)
    expect(hedefHalkasi(1.2, 0)).toBe(0)
  })
})
