import { describe, expect, it } from 'vitest'
import { subeSirala } from './subeSirasi'

const s = (sube: string | null, sira: number | null = null) => ({ ad: 'D', sube, sira })

describe('şube sırası', () => {
  it('sıra yoksa adlar doğal sırada: A, B, 1, 2, 10', () => {
    expect(subeSirala([s('10'), s('2'), s('B'), s('A'), s('1')]).map((x) => x.sube)).toEqual(['1', '2', '10', 'A', 'B'])
  })
  it('elle verilen sıra önce gelir, sırasızlar sonra', () => {
    expect(subeSirala([s('A'), s('B', 1), s('C', 2)]).map((x) => x.sube)).toEqual(['B', 'C', 'A'])
  })
})
