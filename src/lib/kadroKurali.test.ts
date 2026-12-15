import { describe, expect, it } from 'vitest'
import { KENDI_KADROSU, seritGorunsunMu } from './kadroKurali'

describe('seritGorunsunMu', () => {
  it('kendi satırı olan oyunlarda otomatik kapalı', () => {
    for (const o of KENDI_KADROSU) expect(seritGorunsunMu(o, 'oto')).toBe(false)
  })
  it('kendi satırı olmayan oyunlarda ve oyunsuzken otomatik açık', () => {
    for (const o of ['takim', 'hoca', 'merdiven', 'orman', 'okculuk', 'dart', 'nisan', 'kavga'] as const) expect(seritGorunsunMu(o, 'oto')).toBe(true)
    expect(seritGorunsunMu(null, 'oto')).toBe(true)
  })
  it('hoca tercihi sahneyi ezer', () => {
    expect(seritGorunsunMu('kale', 'ac')).toBe(true)
    expect(seritGorunsunMu('takim', 'kapat')).toBe(false)
  })
})
