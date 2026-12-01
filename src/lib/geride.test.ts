import { describe, expect, it } from 'vitest'
import { geridekiVar, yenidenSorulsunMu } from './geride'

describe('geride kalan telefon uyarısı', () => {
  it('yalnız sürenin ikinci yarısında ve cevaplar yüzde 60ın altındayken çıkar', () => {
    expect(geridekiVar(10, 40, 10_000, 20)).toBe(true)
    expect(geridekiVar(10, 40, 10_001, 20)).toBe(false)
    expect(geridekiVar(24, 40, 5_000, 20)).toBe(false)
    expect(geridekiVar(23, 40, 5_000, 20)).toBe(true)
    expect(geridekiVar(0, 40, 0, 20)).toBe(false)
    expect(geridekiVar(0, 40, null, 20)).toBe(false)
  })
  it('az telefonla çıkmaz', () => {
    expect(geridekiVar(0, 4, 1_000, 20)).toBe(false)
    expect(geridekiVar(0, 5, 1_000, 20)).toBe(true)
  })
  it('soruyu gösteren telefon yeniden sormaz, almamış olan sorar', () => {
    expect(yenidenSorulsunMu('a', { id: 'a', soru_durum: 'acik' })).toBe(false)
    expect(yenidenSorulsunMu('a', { id: 'b', soru_durum: 'acik' })).toBe(true)
    expect(yenidenSorulsunMu('a', { id: 'a', soru_durum: 'sonuc' })).toBe(true)
    expect(yenidenSorulsunMu('a', null)).toBe(true)
  })
})
