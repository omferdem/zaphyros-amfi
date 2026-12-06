import { describe, expect, it } from 'vitest'
import uyum from './zombiBeceriUyum.json'
import { barikatEsigi, barikatTuttu, becerideBasari, kurtarmaTuttu, sorudakiBeceri } from './zombiBeceri'

describe('zombi becerisi formülleri', () => {
  it('TS ve SQL aynı sonucu verir: 251 ortak vektör (supabase/test/0077 ile aynı dosyadan)', () => {
    expect(uyum.length).toBeGreaterThanOrEqual(200)
    for (const v of uyum) {
      expect(barikatTuttu(v.ms)).toBe(v.barikat)
      expect(kurtarmaTuttu(v.ms)).toBe(v.kurtarma)
    }
    expect(uyum.some((v) => v.barikat)).toBe(true)
    expect(uyum.some((v) => !v.kurtarma)).toBe(true)
  })

  it('sınır değerleri: barikat 532-868 ms, kurtarma ilk vuruştan önce tutmaz', () => {
    expect(barikatTuttu(531)).toBe(false)
    expect(barikatTuttu(532)).toBe(true)
    expect(barikatTuttu(868)).toBe(true)
    expect(barikatTuttu(869)).toBe(false)
    expect(kurtarmaTuttu(0)).toBe(false)
    expect(kurtarmaTuttu(900)).toBe(true)
    expect(kurtarmaTuttu(1051)).toBe(false)
  })

  it('beceri dönüşümlü gelir, başarı otomatik atışı saymaz, barikat eşiği oyuncunun %10 u (en az 2)', () => {
    expect([1, 2, 3, 4].map(sorudakiBeceri)).toEqual(['barikat', 'kurtarma', 'barikat', 'kurtarma'])
    expect(becerideBasari({ b: 'barikat', g: 100, o: false }, 'barikat')).toBe(true)
    expect(becerideBasari({ b: 'barikat', g: 100, o: true }, 'barikat')).toBe(false)
    expect(becerideBasari({ b: 'kurtarma', g: 100, o: false }, 'barikat')).toBe(false)
    expect(barikatEsigi(5)).toBe(2)
    expect(barikatEsigi(100)).toBe(10)
  })
})
