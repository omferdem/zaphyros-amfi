import { describe, expect, it } from 'vitest'
import { BURADA_ARALIGI, BURADA_SURESI, buradaSayaci } from './buradaSayaci'

describe('buradayım sayacı', () => {
  it('aynı telefon bir kez sayılır; ayrılan hemen, susan süresi dolunca düşer', () => {
    let t = 0
    const s = buradaSayaci(() => t)
    s.duy('a')
    s.duy('a')
    s.duy('b')
    s.duy('c')
    expect(s.say()).toBe(3)
    s.duy('c', true)
    expect(s.say()).toBe(2)
    t = BURADA_SURESI
    s.duy('b')
    expect(s.say()).toBe(2)
    t = BURADA_SURESI + 1
    expect(s.say()).toBe(1)
  })
  it('iki yayın kaçsa da telefon sayıda kalır; bozuk yük sayılmaz', () => {
    expect(BURADA_SURESI).toBeGreaterThan(BURADA_ARALIGI * 2)
    const s = buradaSayaci(() => 0)
    for (const x of [undefined, null, 5, '', 'x'.repeat(65)]) s.duy(x)
    expect(s.say()).toBe(0)
  })
})
