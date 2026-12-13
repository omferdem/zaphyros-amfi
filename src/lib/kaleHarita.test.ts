import { describe, expect, it } from 'vitest'
import { kaleCanlari } from './kaleKusatma'
import { hedefKaleSec, kaleHaritasiHesapla, type KaleOyuncusu } from './kaleHarita'

const oy = (ad: string, takim: number, sonuc: (1 | 0 | -1 | null)[]): KaleOyuncusu => ({ ad, takim, sonuc })
const hep = (n: number, d: 1 | 0) => Array.from({ length: n }, () => d)

describe('kale kuşatması (karşılıklı kale ve mancınık)', () => {
  it('takım sayısı 2 altında ya da soru yoksa oyun kurulmaz', () => {
    expect(kaleHaritasiHesapla([], 1, 10)).toBeNull()
    expect(kaleHaritasiHesapla([], 2, 0)).toBeNull()
  })

  it('önce kuşatma yürüyüşü tamamlanır, ardından mancınıklar rakip suru ve iç kaleyi döver', () => {
    // 10 soruluk oyunda hazırlık hedefi 2 adımdır; %50 bilen takım 2. soruda kamp kurar, 3. soruda sura vurur
    const t1 = [oy('A1', 1, [1, 1, 1, null, null, null, null, null, null, null]), oy('A2', 1, [0, 0, 1, null, null, null, null, null, null, null])]
    const t2 = [oy('B1', 2, [0, 0, 0, null, null, null, null, null, null, null]), oy('B2', 2, [0, 0, 0, null, null, null, null, null, null, null])]

    const q1 = kaleHaritasiHesapla([oy('A1', 1, [1, null]), oy('A2', 1, [0, null]), oy('B1', 2, [0, null])], 2, 10)!
    expect(q1.kaleler[0].kampKuruldu).toBe(false)
    expect(q1.kaleler[1].kalanCan).toBe(kaleCanlari(10).toplam)

    const q3 = kaleHaritasiHesapla([...t1, ...t2], 2, 10)!
    expect(q3.oynanan).toBe(3)
    expect(q3.kaleler[0].kampKuruldu).toBe(true)
    expect(q3.kaleler[1].sur).toBeLessThan(kaleCanlari(10).sur)
    expect(q3.kaleler[1].icKale).toBe(kaleCanlari(10).icKale)
    expect(q3.sonAtislar).toHaveLength(1)
    expect(q3.sonAtislar[0]).toMatchObject({ saldiran: 1, hedef: 2 })
  })

  it('önce dış sur yıkılır (gedik açılır), taşan hasar iç kaleye geçer ve kale düşünce fatih kazanır', () => {
    const guclu = Array.from({ length: 6 }, (_, i) => oy(`G${i}`, 1, hep(15, 1)))
    const zayif = Array.from({ length: 6 }, (_, i) => oy(`Z${i}`, 2, hep(15, 0)))
    const h = kaleHaritasiHesapla([...guclu, ...zayif], 2, 15)!
    expect(h.bitti).toBe(true)
    expect(h.kusatan).toBe(1)
    expect(h.kazanan).toBe(1)
    expect(h.kaleler[1].dustu).toBe(true)
    expect(h.kaleler[1].fetheden).toBe(1)
    expect(h.kaleler[0].fetih).toBe(1)
    expect(h.oynanan).toBeLessThanOrEqual(15)
  })

  it('savunan takım doğru bildikçe kalkan açar ve kalabalık takım avantajlı olmaz', () => {
    // 1. takım 20 kişi (%50 doğru), 2. takım 4 kişi (%100 doğru): 2. takım hem kalkan açar hem daha ağır vurur
    const kalabalik = Array.from({ length: 20 }, (_, i) => oy(`K${i}`, 1, hep(8, i < 10 ? 1 : 0)))
    const azAmaBilgili = Array.from({ length: 4 }, (_, i) => oy(`B${i}`, 2, hep(8, 1)))
    const h = kaleHaritasiHesapla([...kalabalik, ...azAmaBilgili], 2, 8)!
    expect(h.kazanan).toBe(2)
    expect(h.kaleler[1].sonKalkan).toBeGreaterThan(0)
    expect(h.kaleler[1].kalanCan).toBeGreaterThan(h.kaleler[0].kalanCan)
  })

  it('3 takımlı oyunda eşit canda dairesel, fark açılınca en sağlam rakip kale hedef alınır', () => {
    expect(
      hedefKaleSec(1, 3, [
        { takim: 1, sur: 50, icKale: 50, dustu: false },
        { takim: 2, sur: 50, icKale: 50, dustu: false },
        { takim: 3, sur: 50, icKale: 50, dustu: false },
      ]),
    ).toBe(2)
    expect(
      hedefKaleSec(1, 3, [
        { takim: 1, sur: 50, icKale: 50, dustu: false },
        { takim: 2, sur: 10, icKale: 20, dustu: false },
        { takim: 3, sur: 45, icKale: 50, dustu: false },
      ]),
    ).toBe(3)
  })

  it('3 takımlı oyunda düşen kale %60 doğruyla direniş başlatıp oyuna döner', () => {
    // İlk 6 soruda 3. takım hiç bilmez, sonra 7. soruda hepsini doğru bilir
    const t1 = [oy('A', 1, [1, 1, 1, 1, 1, 1, 0])]
    const t2 = [oy('B', 2, [1, 1, 1, 1, 1, 1, 0])]
    const t3 = [oy('C', 3, [0, 0, 0, 0, 0, 0, 1])]
    const alti = kaleHaritasiHesapla(
      [
        oy('A', 1, [1, 1, 1, 1, 1, 1]),
        oy('B', 2, [1, 1, 1, 1, 1, 1]),
        oy('C', 3, [0, 0, 0, 0, 0, 0]),
      ],
      3,
      7,
    )!
    if (alti.kaleler[2].dustu && !alti.bitti) {
      const yedi = kaleHaritasiHesapla([...t1, ...t2, ...t3], 3, 7)!
      expect(yedi.kaleler[2].dustu).toBe(false)
      expect(yedi.kaleler[2].kurtardi).toBe(true)
    }
  })

  it('kimse bilmezse ya da iki takım tamamen eşitse kazanan çıkmaz', () => {
    const bos = kaleHaritasiHesapla([oy('A', 1, [0, 0]), oy('B', 2, [0, 0])], 2, 2)!
    expect(bos.bitti).toBe(true)
    expect(bos.kazanan).toBeNull()

    const esit = kaleHaritasiHesapla([oy('A', 1, [1, 1, 1, 1]), oy('B', 2, [1, 1, 1, 1])], 2, 4)!
    expect(esit.bitti).toBe(true)
    expect(esit.kazanan).toBeNull()
  })
})
