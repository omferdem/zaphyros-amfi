import { describe, expect, it } from 'vitest'
import type { KadroOyuncusu } from './kadro'
import { ILK_SAYISI, SON_SAYISI, seritYerlesimi, siralamaBolumleri, tumKadro } from './siralama'

const oyuncu = (i: number): KadroOyuncusu => ({ ad: `Öğrenci ${i}`, k: `k${i}`, enerji: 50, oynadi: true, puan: 1000 - i, sira: i + 1 }) as KadroOyuncusu

describe('canlı sıralama', () => {
  it('15 kişiye kadar herkes görünür; fazlasında ilk 10 ve son 5', () => {
    expect(siralamaBolumleri(Array.from({ length: 12 }, (_, i) => oyuncu(i)))).toMatchObject({ gizli: 0, son: [] })
    const b = siralamaBolumleri(Array.from({ length: 40 }, (_, i) => oyuncu(i)))
    expect(b.ilk).toHaveLength(ILK_SAYISI)
    expect(b.son).toHaveLength(SON_SAYISI)
    expect(b.gizli).toBe(25)
    expect(b.ilk[0].ad).toBe('Öğrenci 0')
    expect(b.son.at(-1)?.ad).toBe('Öğrenci 39')
    expect(siralamaBolumleri(Array.from({ length: 15 }, (_, i) => oyuncu(i))).gizli).toBe(0)
  })

  it('takımlar tek sıralamada puana göre birleşir', () => {
    const e = (ad: string) => ({ ad, k: ad, enerji: 40, oynadi: true })
    const l = tumKadro({ oyuncular: [e('a'), e('b'), e('c')], takimlar: [{ takim: 1, toplam: 80, ortalama: 40, uyeler: [e('a'), e('b')] }, { takim: 2, toplam: 40, ortalama: 40, uyeler: [e('c')] }], takimsiz: [] } as never, [{ ad: 'a', k: 'a', puan: 100, sira: 2 }, { ad: 'b', k: 'b', puan: 50, sira: 3 }, { ad: 'c', k: 'c', puan: 300, sira: 1 }])
    expect(l.map((x) => x.ad)).toEqual(['c', 'a', 'b'])
  })
})

describe('avatar şeridi yerleşimi', () => {
  it('40 kişiye kadar tam ad hücresi, sonrası ilk ad hücresi; hepsi görünür', () => {
    const a = seritYerlesimi(10, 1000)
    expect(a).toMatchObject({ en: 76, sayfali: false, gorunen: 10, satir: 1 })
    expect(a.isim.punto).toBe(12)
    const b = seritYerlesimi(40, 1000)
    expect(b.sutun * b.satir).toBeGreaterThanOrEqual(40)
    const c = seritYerlesimi(72, 1000)
    expect(c).toMatchObject({ en: 56, sayfali: false, gorunen: 72 })
    expect(c.isim.punto).toBe(11)
    expect(c.sutun * c.satir).toBeGreaterThanOrEqual(72)
  })
  it('73 ve üstünde sayfalanır: 36 kişi, sayfa sayısı yukarı yuvarlanır, yükseklik sınırlı kalır', () => {
    const y = seritYerlesimi(100, 1100)
    expect(y).toMatchObject({ sayfali: true, gorunen: 36, sayfa: 3 })
    expect(y.satir).toBeLessThanOrEqual(2)
    expect(seritYerlesimi(250, 1000).sayfa).toBe(7)
  })
  it('boş ya da genişliksiz durumda bozulmaz', () => {
    expect(seritYerlesimi(0, 800).satir).toBe(0)
    expect(seritYerlesimi(5, 0).satir).toBe(0)
  })
})
