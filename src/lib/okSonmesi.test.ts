import { describe, expect, it } from 'vitest'
import { EN_COK_OK, gorunenOklar, ilkAcilisGorulmesi, okOpakligi } from './okSonmesi'

describe('ok sönmesi', () => {
  it('8 saniyede: ilk 5 sn tam, sonraki 3 sn sönerek kaybolur', () => {
    expect(okOpakligi(0, 8000)).toBe(1)
    expect(okOpakligi(5000, 8000)).toBe(1)
    expect(okOpakligi(6500, 8000)).toBeCloseTo(0.5)
    expect(okOpakligi(8000, 8000)).toBe(0)
    expect(okOpakligi(9000, 8000)).toBe(0)
    expect(okOpakligi(60_000, Infinity)).toBe(1)
  })

  it('aynı anda en çok 12 ok çizilir (en yeniler kalır) ve 9. saniyede hiçbiri kalmaz', () => {
    const atislar = Array.from({ length: 30 }, (_, i) => ({ anahtar: `a${i}` }))
    const gorulme = new Map(atislar.map((a, i) => [a.anahtar, 1000 + i * 100]))
    for (let t = 1000; t < 12_000; t += 100) expect(gorunenOklar(atislar, gorulme, t, 8000).length).toBeLessThanOrEqual(EN_COK_OK)
    const en = gorunenOklar(atislar, gorulme, 4000, 8000)
    expect(en).toHaveLength(EN_COK_OK)
    expect(en.at(-1)?.anahtar).toBe('a29')
    // Son atış 3900 ms'de görüldü: 3900 + 8000 = 11 900 ms sonra tahta boş
    expect(gorunenOklar(atislar, gorulme, 3901 + 8000, 8000)).toHaveLength(0)
  })

  it('sayfa yeni açılınca yalnız son 3 atış görünür ve 3 sn içinde söner', () => {
    const k = Array.from({ length: 30 }, (_, i) => `a${i}`)
    const g = ilkAcilisGorulmesi(k, 100_000, 8000)
    const atislar = k.map((anahtar) => ({ anahtar }))
    expect(gorunenOklar(atislar, g, 100_000, 8000).map((x) => x.anahtar)).toEqual(['a27', 'a28', 'a29'])
    expect(gorunenOklar(atislar, g, 103_001, 8000)).toHaveLength(0)
  })

  it('kayıtsız yeni atış hemen tam görünür', () => {
    expect(gorunenOklar([{ anahtar: 'x' }], new Map(), 5, 8000)).toEqual([{ anahtar: 'x', soluk: 1 }])
  })
})
