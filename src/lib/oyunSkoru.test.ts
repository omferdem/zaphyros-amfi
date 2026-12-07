import { describe, expect, it } from 'vitest'
import { skorBulucu, skorYazi } from './oyunSkoru'

describe('oyun skoru', () => {
  it('anahtarla, yoksa adla eşler', () => {
    const bul = skorBulucu({ baslik: 'İtki', kisiler: [{ k: 'a', ad: 'Ali', deger: 2, yazi: '2' }, { ad: 'Ece', deger: 1, yazi: '1' }] })
    expect(bul({ ad: 'başka', k: 'a' })?.yazi).toBe('2')
    expect(bul({ ad: 'Ece' })?.yazi).toBe('1')
    expect(bul({ ad: 'Yok' })).toBeUndefined()
  })
  it('aynı adlı iki kişide adla puan yazmaz', () => {
    const bul = skorBulucu({ baslik: 'Atış', kisiler: [{ ad: 'Ali', deger: 30, yazi: '30' }, { ad: 'Ali', deger: 60, yazi: '60' }] })
    expect(bul({ ad: 'Ali' })).toBeUndefined()
  })
  it('küsuratı virgülle yazar', () => {
    expect(skorYazi(4.5)).toBe('4,5')
    expect(skorYazi(3)).toBe('3')
  })
})
