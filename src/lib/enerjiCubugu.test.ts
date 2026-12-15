import { describe, expect, it } from 'vitest'
import { enerjiRengi, enerjiYuzdesi } from './enerjiCubugu'

describe('enerji çubuğu', () => {
  it('değer 0 ile 100 arasına sınırlanır', () => {
    expect(enerjiYuzdesi(0)).toBe(0)
    expect(enerjiYuzdesi(50)).toBe(50)
    expect(enerjiYuzdesi(100)).toBe(100)
    expect(enerjiYuzdesi(-20)).toBe(0)
    expect(enerjiYuzdesi(140)).toBe(100)
    expect(enerjiYuzdesi(Number.NaN)).toBe(0)
    expect(enerjiYuzdesi(64.6)).toBe(65)
  })
  it('renk yeşilden kırmızıya akar', () => {
    expect(enerjiRengi(100)).toBe('hsl(120, 80%, 50%)')
    expect(enerjiRengi(50)).toBe('hsl(60, 80%, 50%)')
    expect(enerjiRengi(0)).toBe('hsl(0, 80%, 50%)')
    expect(enerjiRengi(500)).toBe('hsl(120, 80%, 50%)')
  })
})
