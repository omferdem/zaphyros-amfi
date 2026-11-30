import { describe, expect, it } from 'vitest'
import { rozetGruplari, rozetMi } from './rozet'

describe('rozet', () => {
  it('adları rozet sırasıyla gruplar, bilinmeyeni ve boş türü atlar', () => {
    const g = rozetGruplari([
      { ad: 'Ali', rozet: 'seri' },
      { ad: 'Veli', rozet: 'ilk-dogru' },
      { ad: 'Ece', rozet: 'seri' },
      { ad: 'Can', rozet: 'baska' },
    ])
    expect(g).toEqual([
      { rozet: 'ilk-dogru', adlar: ['Veli'] },
      { rozet: 'seri', adlar: ['Ali', 'Ece'] },
    ])
    expect(rozetMi('baska')).toBe(false)
  })
  it('rozet yoksa liste boştur', () => {
    expect(rozetGruplari([])).toEqual([])
  })
})
