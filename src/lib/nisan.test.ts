import { describe, expect, it } from 'vitest'
import { NISAN_ZORLUK, etiketYerleri, nisanHedefleri, nisanIsabeti, nisanSallantisi, nisanSuresi } from './nisan'

describe('nisan', () => {
  // Beklenen değerler veritabanındaki ozel.nisan_hedefleri (0060, 0071) çıktısıdır; 'zor' eski (çarpansız) değerlerdir
  it.each([
    [12345, 1000, [[0, 57.1, 15.607010574], [3, 70.2, 50.056939111], [4, 87.9, 8.472161985]]],
    [999999, 4321, [[2, -8.732, 78.889975402], [3, 17.694, 56.617096121], [5, 82.152, 70.000028217]]],
    [4, 8000, [[0, 1.92, 22.25407595], [1, 164.56, 28.764756664], [6, 109.76, 63.842374272]]],
  ] as const)('hedef yerleri sunucuyla aynıdır (%i, %i)', (tohum, ms, beklenen) => {
    const h = nisanHedefleri(tohum, ms, 'zor')
    for (const [no, x, y] of beklenen) {
      const k = h.find((a) => a.no === no)
      expect(k?.x).toBeCloseTo(x, 8)
      expect(k?.y).toBeCloseTo(y, 8)
    }
  })

  it.each([
    [12345, 1000, 'orta', [[0, 53.6, 15.607011, 11.7], [3, 76.7, 50.056939, 7.15]]],
    [999999, 4321, 'kolay', [[0, 6.3164, 22.825311, 13.5], [3, 62.6324, 56.617096, 8.25]]],
    [4, 8000, 'orta', [[0, 153.92, 22.254076, 11.7], [6, 49.76, 63.842374, 5.85]]],
  ] as const)('zorluk çarpanları sunucuyla aynıdır: yarıçap ve hız (%i, %i, %s)', (tohum, ms, z, beklenen) => {
    const h = nisanHedefleri(tohum, ms, z)
    for (const [no, x, y, r] of beklenen) {
      const k = h.find((a) => a.no === no)
      expect(k?.x).toBeCloseTo(x, 4)
      expect(k?.y).toBeCloseTo(y, 4)
      expect(k?.r).toBeCloseTo(r, 4)
    }
  })

  it('zorluk tablosu: kolay en büyük ve en yavaş hedef, en uzun süre', () => {
    expect(NISAN_ZORLUK.kolay.r).toBeGreaterThan(NISAN_ZORLUK.orta.r)
    expect(NISAN_ZORLUK.orta.r).toBeGreaterThan(NISAN_ZORLUK.zor.r)
    expect(NISAN_ZORLUK.kolay.hiz).toBeLessThan(NISAN_ZORLUK.orta.hiz)
    expect([nisanSuresi('kolay'), nisanSuresi('orta'), nisanSuresi('zor'), nisanSuresi(null), nisanSuresi('?')]).toEqual([12000, 10000, 8000, 10000, 10000])
  })

  it('altın hedef yalnız tohum 4 ile bölününce çıkar', () => {
    expect(nisanHedefleri(4, 0)).toHaveLength(7)
    expect(nisanHedefleri(5, 0)).toHaveLength(6)
  })

  it('isabet yarıçapla ölçülür ve vurulan hedef yeniden sayılmaz', () => {
    const [h] = nisanHedefleri(12345, 1000, 'zor')
    expect(nisanIsabeti(12345, 1000, h.x, h.y, [], 'zor')?.no).toBe(0)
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

  it('kolay zorlukta sallantı zora göre küçüktür', () => {
    const en = (z: 'kolay' | 'zor') => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(nisanSallantisi(i * 20, 0, z).x)))
    expect(en('kolay')).toBeCloseTo(en('zor') * 0.4, 1)
  })
})
