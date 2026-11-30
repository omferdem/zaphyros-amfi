import { describe, expect, it } from 'vitest'
import { sonrakiAralik, uyariVar } from './yenidenDene'

describe('yeniden deneme', () => {
  it('aralık 3, 6, 10 saniye diye açılır ve 10 saniyede kalır', () => {
    expect([0, 1, 2, 3, 50].map(sonrakiAralik)).toEqual([3000, 6000, 10000, 10000, 10000])
  })
  it('uyarı ikinci art arda hatada çıkar, başarıda kalkar', () => {
    expect([0, 1, 2, 3].map(uyariVar)).toEqual([false, false, true, true])
  })
})
