import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { md5, oyuncuAnahtari } from './md5'

describe('md5', () => {
  it('sunucununkiyle aynı sonucu verir (kısa, uzun, Türkçe)', () => {
    for (const m of ['', 'abc', 'a'.repeat(55), 'b'.repeat(56), 'c'.repeat(200), 'Şule Öztürk:ığüş']) expect(md5(m)).toBe(createHash('md5').update(m, 'utf8').digest('hex'))
  })
  it('oyuncu anahtarı ilk 12 karakterdir', () => {
    expect(oyuncuAnahtari('o', 'c')).toBe(createHash('md5').update('o:c').digest('hex').slice(0, 12))
  })
})
