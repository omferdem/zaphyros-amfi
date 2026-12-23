import { describe, expect, it } from 'vitest'
import { yedekHatirlat, yedekYasi, yeniOlan } from './yedekYasi'

const simdi = Date.parse('2026-12-14T12:00:00Z')

describe('hesap yedeği yaşı', () => {
  it('gün hesaplar, kayıt yoksa null verir', () => {
    expect(yedekYasi(null, simdi)).toBeNull()
    expect(yedekYasi('2026-12-14T01:00:00Z', simdi)).toBe(0)
    expect(yedekYasi('2026-11-04T12:00:00Z', simdi)).toBe(40)
  })
  it('tarayıcı ve hesap kaydının yenisini alır, bozuk kaydı atlar', () => {
    expect(yeniOlan('2026-11-04T12:00:00Z', '2026-12-01T12:00:00Z')).toBe('2026-12-01T12:00:00Z')
    expect(yeniOlan('bozuk', null)).toBeNull()
  })
  it('30 günü geçince hatırlatır; kayıt yoksa ya da ertelendiyse susar', () => {
    const g = { kayitVar: true, ertelendi: null, simdi }
    expect(yedekHatirlat({ ...g, son: null })).toBe(true)
    expect(yedekHatirlat({ ...g, son: '2026-11-13T12:00:00Z' })).toBe(true)
    expect(yedekHatirlat({ ...g, son: '2026-11-14T12:00:00Z' })).toBe(false)
    expect(yedekHatirlat({ ...g, son: null, kayitVar: false })).toBe(false)
    expect(yedekHatirlat({ ...g, son: null, ertelendi: '2026-12-10T12:00:00Z' })).toBe(false)
    expect(yedekHatirlat({ ...g, son: null, ertelendi: '2026-12-01T12:00:00Z' })).toBe(true)
  })
})
