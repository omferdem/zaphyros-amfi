import { describe, expect, it } from 'vitest'
import { skorBulucu, skorYazi, toplamaGoreSirala } from './oyunSkoru'

describe('oyun skoru', () => {
  it('anahtarla, yoksa adla eşler', () => {
    const bul = skorBulucu({ baslik: '', kisiler: [{ k: 'a', ad: 'Ali', deger: 200 }, { ad: 'Ece', deger: 100 }] })
    expect(bul({ ad: 'başka', k: 'a' })?.deger).toBe(200)
    expect(bul({ ad: 'Ece' })?.deger).toBe(100)
    expect(bul({ ad: 'Yok' })).toBeUndefined()
  })
  it('aynı adlı iki kişide adla puan yazmaz', () => {
    const bul = skorBulucu({ baslik: 'Atış', kisiler: [{ ad: 'Ali', deger: 30 }, { ad: 'Ali', deger: 60 }] })
    expect(bul({ ad: 'Ali' })).toBeUndefined()
  })
  it('soru + beceri toplamına göre sıralar, eşit toplamda soru puanı belirler', () => {
    const liste = [{ ad: 'Ali', puan: 900 }, { ad: 'Ece', puan: 700 }, { ad: 'Can', puan: 500 }]
    const s = { baslik: '', kisiler: [{ ad: 'Ece', deger: 500 }, { ad: 'Can', deger: 400 }] }
    expect(toplamaGoreSirala(liste, s, (o) => o.puan).map((o) => [o.ad, o.toplam, o.sira])).toEqual([['Ece', 1200, 1], ['Ali', 900, 2], ['Can', 900, 3]])
    expect(toplamaGoreSirala(liste, null, (o) => o.puan).map((o) => o.toplam)).toEqual([900, 700, 500])
  })
  it('küsuratı virgülle yazar', () => {
    expect(skorYazi(4.5)).toBe('4,5')
    expect(skorYazi(3)).toBe('3')
  })
})
