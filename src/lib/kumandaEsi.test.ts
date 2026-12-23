import { describe, expect, it, vi } from 'vitest'

vi.mock('./supabase', () => ({ supabase: {} }))
const { esDersiCoz, esGecerliMi, esKarari } = await import('./kumandaEsi')

const s = '11111111-2222-3333-4444-555555555555'
const k = 'ab'.repeat(32)

describe('kumanda eşleşmesi', () => {
  it('kimlik 32 onaltılık karakterdir', () => {
    expect(esGecerliMi('0123456789abcdef0123456789abcdef')).toBe(true)
    expect(esGecerliMi('kisa')).toBe(false)
    expect(esGecerliMi(null)).toBe(false)
  })
  it('bozuk duyuru alınmaz, geçersiz hedef adım boş sayılır', () => {
    expect(esDersiCoz({ s, k, h: s })).toEqual({ s, k, h: s })
    expect(esDersiCoz({ s, k, h: 'x' })).toEqual({ s, k, h: null })
    expect(esDersiCoz({ s, k: 'x' })).toBeNull()
    expect(esDersiCoz({ s: '../panel', k })).toBeNull()
    expect(esDersiCoz(null)).toBeNull()
  })
  it('süren ders varken sorar, ders yokken ya da bitince geçer', () => {
    expect(esKarari('', false, s)).toBe('gec')
    expect(esKarari('baska', false, s)).toBe('gec')
    expect(esKarari('baska', true, s)).toBe('sor')
    expect(esKarari(s, true, s)).toBe('ayni')
  })
})
