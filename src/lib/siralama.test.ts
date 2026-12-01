import { describe, expect, it } from 'vitest'
import type { KadroOyuncusu } from './kadro'
import { ILK_SAYISI, SERIT_EN_AZ, SERIT_EN_COK, SON_SAYISI, seritYerlesimi, siralamaBolumleri, tumKadro } from './siralama'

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
  it('az kişide hücre en geniş, çok kişide 2 satıra sığacak kadar dar olur', () => {
    expect(seritYerlesimi(10, 1000)).toMatchObject({ en: SERIT_EN_COK, satir: 1 })
    const y = seritYerlesimi(100, 1000)
    expect(y.satir).toBeLessThanOrEqual(2)
    expect(y.en).toBeGreaterThanOrEqual(SERIT_EN_AZ)
    expect(y.sutun * y.satir).toBeGreaterThanOrEqual(100)
    const k = seritYerlesimi(250, 1000)
    expect(k.en).toBe(SERIT_EN_AZ)
    expect(k.sutun * k.satir).toBeGreaterThanOrEqual(250)
  })
  it('boş ya da genişliksiz durumda bozulmaz', () => {
    expect(seritYerlesimi(0, 800).satir).toBe(0)
    expect(seritYerlesimi(5, 0).satir).toBe(0)
  })
})
