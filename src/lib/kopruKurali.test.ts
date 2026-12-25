import { describe, expect, it } from 'vitest'
import { karsiSec, kopruSirala, type KopruKarsisi } from './kopruKurali'

const k = (pc: string, yer: 'sahne' | 'panel', oturum: string | null, gorunur = true): KopruKarsisi => ({ pc, yer, oturum, gorunur })

describe('karsiSec', () => {
  it('telefondaki dersin perdesini öbür sayfalara yeğler, gizli sekmede olsa bile', () => {
    expect(karsiSec([k('a', 'panel', null), k('b', 'sahne', 'x'), k('c', 'sahne', 'y', false)], 'y')?.pc).toBe('c')
  })
  it('perde yoksa görünen paneli seçer, kimse yoksa null', () => {
    expect(karsiSec([k('a', 'panel', null, false), k('b', 'panel', null)], '')?.pc).toBe('b')
    expect(karsiSec([], 'y')).toBeNull()
  })
})

describe('kopruSirala', () => {
  const s = (id: string, mevcut: number, acik: unknown = null) => ({ id, mevcut, acik })
  it('süren ders, bugünün dersleri, sonra öbür şubeler; boş hazırlık şubesi gizli', () => {
    expect(kopruSirala([s('1', 50), s('2', 60), s('3', 0), s('4', 40), s('5', 0, {})], ['4', '2']).map((x) => x.id)).toEqual(['5', '4', '2', '1'])
  })
  it('hiç öğrencili şube yoksa hepsini gösterir', () => {
    expect(kopruSirala([s('1', 0), s('2', 0)], []).map((x) => x.id)).toEqual(['1', '2'])
  })
})
