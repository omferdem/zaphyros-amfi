import { describe, expect, it } from 'vitest'
import { oyunaGoreSirala, skorBulucu, skorYazi } from './oyunSkoru'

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
  it('oyun puanına göre sıralar, eşitlikte soru puanı belirler', () => {
    const liste = [{ ad: 'Ali', puan: 900 }, { ad: 'Ece', puan: 100 }, { ad: 'Can', puan: 500 }]
    const s = { baslik: 'İtki', kisiler: [{ ad: 'Ali', deger: 2, yazi: '2' }, { ad: 'Ece', deger: 8, sira: 999, yazi: '8' }, { ad: 'Can', deger: 2, yazi: '2' }] }
    expect(oyunaGoreSirala(liste, s, (o) => o.puan).map((o) => [o.ad, (o as { sira?: number }).sira])).toEqual([['Ece', 1], ['Ali', 2], ['Can', 3]])
    expect(oyunaGoreSirala(liste, null, (o) => o.puan)).toBe(liste)
  })
  it('küsuratı virgülle yazar', () => {
    expect(skorYazi(4.5)).toBe('4,5')
    expect(skorYazi(3)).toBe('3')
  })
})
