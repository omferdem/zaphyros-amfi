import { describe, expect, it } from 'vitest'
import { yedekYasi } from './yedekYasi'

describe('hesap yedeği yaşı', () => {
  it('gün hesaplar, kayıt yoksa null verir', () => {
    const simdi = Date.parse('2026-12-14T12:00:00Z')
    expect(yedekYasi(null, simdi)).toBeNull()
    expect(yedekYasi('2026-12-14T01:00:00Z', simdi)).toBe(0)
    expect(yedekYasi('2026-11-04T12:00:00Z', simdi)).toBe(40)
  })
})
