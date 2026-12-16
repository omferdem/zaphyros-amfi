import { describe, expect, it } from 'vitest'
import { zorlukEtiketi, zorlukOzeti } from './soruZorlugu'

const cevap = (id: string, dogru: number, yanlis: number) => [
  ...Array.from({ length: dogru }, () => ({ question_id: id, dogru: true })),
  ...Array.from({ length: yanlis }, () => ({ question_id: id, dogru: false })),
]

describe('zorluk', () => {
  it('soru başına cevap sayısı ve doğru oranı', () => {
    const o = zorlukOzeti([...cevap('a', 2, 1), ...cevap('b', 0, 4)])
    expect(o.get('a')).toEqual({ n: 3, oran: 67 })
    expect(o.get('b')).toEqual({ n: 4, oran: 0 })
    expect(zorlukOzeti([]).size).toBe(0)
  })
  it('az cevapta işaret yok; %90 ve üstü kolay, %30 ve altı zor', () => {
    expect(zorlukEtiketi({ n: 4, oran: 0 })).toBeNull()
    expect(zorlukEtiketi({ n: 5, oran: 90 })).toBe('kolay')
    expect(zorlukEtiketi({ n: 5, oran: 30 })).toBe('zor')
    expect(zorlukEtiketi({ n: 50, oran: 31 })).toBeNull()
    expect(zorlukEtiketi({ n: 50, oran: 89 })).toBeNull()
  })
})
