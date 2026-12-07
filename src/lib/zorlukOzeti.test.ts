import { describe, expect, it } from 'vitest'
import { baslatmaOzeti, roketIlkBitis, zorlukOzeti } from './zorlukOzeti'

describe('zorluk özeti', () => {
  it('roket için pist ve ilk bitiş tahmini', () => {
    expect(zorlukOzeti('roket', 'orta', 20)).toBe('Pist: 20 itki · tahmini ilk bitiş: soru 12')
    expect(roketIlkBitis(10, 'zor')).toBe(7)
    expect(zorlukOzeti('zombi', 'orta', 20)).toBeNull()
  })
  it('başlatma özeti hız ve pist içerir', () => {
    expect(baslatmaOzeti('Roket', 'roket', 'orta', null, 20)).toBe('Roket, Orta, Normal hız, 20 soru, Pist 20')
    expect(baslatmaOzeti('Roket', 'roket', 'zor', 'yavas', 20)).toBe('Roket, Zor, Yavaş hız, 20 soru, Pist 24')
    expect(baslatmaOzeti('Zombi', 'zombi', 'kolay', null, 10)).toBe('Zombi, Kolay, 10 soru')
  })
})
