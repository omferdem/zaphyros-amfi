import { describe, expect, it } from 'vitest'
import { yedekSubeAdi } from './yedekBicimi'

describe('yedekSubeAdi', () => {
  it('var olan şube adına yedek eki koyar', () => {
    expect(yedekSubeAdi('A', 1)).toBe('A (yedek)')
    expect(yedekSubeAdi('A', 2)).toBe('A (yedek 2)')
    expect(yedekSubeAdi(null, 1)).toBe('yedek')
  })
  it('40 karakter sınırını aşmaz', () => {
    expect(yedekSubeAdi('x'.repeat(40), 9).length).toBeLessThanOrEqual(40)
  })
})
