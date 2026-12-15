import { describe, expect, it } from 'vitest'
import { icTiklamaKapatir } from './disTikKapat'

// DOM yerine yalnız closest ve contains kullanıldığı için sahte düğümlerle denenir
type Dugum = { etiketler: string[] ; closest(s: string): unknown }
const dugum = (...etiketler: string[]): Dugum => ({ etiketler, closest: (s) => (s.split(',').map((x) => x.trim()).some((x) => etiketler.includes(x)) ? true : null) })
const menu = (ici: Dugum[]) => ({ contains: (d: Dugum) => ici.includes(d) })

describe('icTiklamaKapatir', () => {
  it('menü içindeki düğme kapatır', () => {
    const b = dugum('button')
    expect(icTiklamaKapatir(b, menu([b]))).toBe(true)
  })
  it('özet satırı kapatmaz (menüyü açıp kapatan o)', () => {
    const s = dugum('summary', 'button')
    expect(icTiklamaKapatir(s, menu([s]))).toBe(false)
  })
  it('data-menu-acik kabındaki düğme açık bırakır', () => {
    const b = dugum('[data-menu-acik]', 'button')
    expect(icTiklamaKapatir(b, menu([b]))).toBe(false)
  })
  it('düğme olmayan boşluk ve girdi kapatmaz', () => {
    const d = dugum('div')
    const i = dugum('input')
    expect(icTiklamaKapatir(d, menu([d, i]))).toBe(false)
    expect(icTiklamaKapatir(i, menu([d, i]))).toBe(false)
  })
  it('menü dışındaki düğme ve boş hedef kapatmaz', () => {
    const d = dugum('button')
    expect(icTiklamaKapatir(d, menu([]))).toBe(false)
    expect(icTiklamaKapatir(null, menu([]))).toBe(false)
  })
  it('bağlantı kapatır', () => {
    const a = dugum('a')
    expect(icTiklamaKapatir(a, menu([a]))).toBe(true)
  })
})
