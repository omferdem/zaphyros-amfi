import { describe, expect, it } from 'vitest'
import { notuBirlestir } from './sahneNotuMantik'

describe('sahne notu', () => {
  it('parçaları birleştirir, boş değer anahtarı kaldırır', () => {
    const a = notuBirlestir({}, { final: 'tur-1', donus: { lesson_id: 'a', aktif_adim: 'b', ad: '3. hafta' } })
    expect(a.final).toBe('tur-1')
    const b = notuBirlestir(a, { final: null })
    expect('final' in b).toBe(false)
    expect(b.donus?.ad).toBe('3. hafta')
  })
})
