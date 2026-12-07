import { describe, expect, it } from 'vitest'
import { yarimMi } from './oyunDevam'

const orta = { tur: 't', adim: 'a', sira: 2, toplam: 6, sonucta: false, finalGoruldu: false }

describe('yarimMi', () => {
  it('ortada bırakılan oyuna dönülür', () => {
    expect(yarimMi(orta)).toBe(true)
    expect(yarimMi({ ...orta, sonucta: true })).toBe(true)
    expect(yarimMi({ ...orta, sira: 5 })).toBe(true)
  })
  it('biten ya da başlamamış oyun saklanmaz', () => {
    expect(yarimMi({ ...orta, sira: 5, sonucta: true })).toBe(false)
    expect(yarimMi({ ...orta, finalGoruldu: true })).toBe(false)
    expect(yarimMi({ ...orta, adim: null })).toBe(false)
    expect(yarimMi({ ...orta, tur: null })).toBe(false)
  })
})
