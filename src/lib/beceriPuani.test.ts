import { describe, expect, it } from 'vitest'
import { atisPuani, beceriToplami, ejderhaPuani, turboPuani, zombiPuani } from './beceriPuani'
import type { VurusKaydi } from './ejderhaVurus'

const v = (b: string | null, g = 0, o = false) => ({ b, g, o }) as VurusKaydi

describe('beceri puanı (en çok 500)', () => {
  it('ejderha: göz tam puan, ıska ve otomatik 0', () => {
    expect(ejderhaPuani(v('goz'))).toBe(500)
    expect(ejderhaPuani(v('kafa'))).toBe(333)
    expect(ejderhaPuani(v('iska'))).toBe(0)
    expect(ejderhaPuani(v('goz', 0, true))).toBe(0)
  })
  it('roket ve zombi', () => {
    expect([turboPuani(v(null, 100)), turboPuani(v(null, 75)), turboPuani(v(null, 50)), turboPuani(v(null, 10))]).toEqual([500, 333, 167, 0])
    expect(zombiPuani(v('barikat', 100))).toBe(500)
    expect(zombiPuani(v('barikat', 0))).toBe(0)
  })
  it('yalnız açılmış ve doğru cevaplanmış sorular sayılır', () => {
    const sorular = [{ acildi: true }, { acildi: true }, { acildi: false }] as never
    const o = { ad: 'Ali', sonuc: [1, 0, 1], atis: [v('goz'), v('goz'), v('goz')] } as never
    expect(beceriToplami(sorular, o, ejderhaPuani)).toBe(500)
  })
  it('atışlı oyunlar', () => {
    expect(atisPuani(100, 1, 100)).toBe(500)
    expect(atisPuani(150, 1, 100)).toBe(500)
    expect(atisPuani(60, 2, 150)).toBe(200)
    expect(atisPuani(0, 0, 100)).toBe(0)
  })
})
