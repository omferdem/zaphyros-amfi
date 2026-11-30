import { describe, expect, it } from 'vitest'
import { oyunOzeti } from './oyunOzeti'

describe('oyun özeti', () => {
  it('doğru oranı, ortalama enerji ve en çok gelişen', () => {
    const o = oyunOzeti([
      { ad: 'A', sonuc: [0, 0, 1, 1] },
      { ad: 'B', sonuc: [1, 1, 1, 1] },
      { ad: 'C', sonuc: [null, null, null, null] },
    ])!
    expect(o.oyuncu).toBe(2)
    expect(o.dogruOrani).toBe(75)
    expect(o.gelisen).toEqual({ ad: 'A', once: 0, sonra: 100 })
  })
  it('açılmış soru yoksa özet yoktur; az soruda gelişen seçilmez', () => {
    expect(oyunOzeti([{ ad: 'A', sonuc: [null] }])).toBeNull()
    expect(oyunOzeti([{ ad: 'A', sonuc: [0, 1] }])!.gelisen).toBeNull()
  })
})
