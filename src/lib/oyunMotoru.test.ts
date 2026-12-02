import { describe, expect, it } from 'vitest'
import { enerjiHesapla, gorunenAd, kalabalikAyari, sahteOyuncular } from './oyunMotoru'

describe('enerjiHesapla', () => {
  it('başlangıç 50, açılmamış sorular sayılmaz', () => {
    expect(enerjiHesapla([]).enerji).toBe(50)
    expect(enerjiHesapla([null, null]).enerji).toBe(50)
  })
  it('doğru +15, yanlış −15, cevapsız −10', () => {
    expect(enerjiHesapla([1]).enerji).toBe(65)
    expect(enerjiHesapla([0]).enerji).toBe(35)
    expect(enerjiHesapla([-1]).enerji).toBe(40)
  })
  it('üçüncü ardışık doğruda +10 ek', () => {
    const d = enerjiHesapla([1, 1, 1])
    expect(d.enerji).toBe(100)
    expect(d.seri).toBe(3)
    expect(d.sonDegisim).toBe(25)
  })
  it('0 ile 100 arasında kalır', () => {
    expect(enerjiHesapla([0, 0, 0, 0, 0]).enerji).toBe(0)
    expect(enerjiHesapla([1, 1, 1, 1, 1, 1]).enerji).toBe(100)
  })
  it('yanlış seriyi bozar, en uzun seri tutulur', () => {
    const d = enerjiHesapla([1, 1, 1, 0, 1])
    expect(d.seri).toBe(1)
    expect(d.enSeri).toBe(3)
    expect(d.son).toBe('arti')
  })
})

describe('hızlı doğru', () => {
  it('sürenin ilk üçte birindeki doğru +5 ek enerji verir', () => {
    expect(enerjiHesapla([1], [1]).enerji).toBe(70)
    expect(enerjiHesapla([1], [0]).enerji).toBe(65)
    expect(enerjiHesapla([0], [1]).enerji).toBe(35)
  })
})

describe('kalabalık', () => {
  it('ölçek kalabalıkta küçülür; adlar HİÇBİR kalabalıkta gizlenmez', () => {
    expect(kalabalikAyari(10).olcek).toBe(1)
    expect(kalabalikAyari(80)).toEqual({ olcek: 0.5, kisi: 80 })
    expect(gorunenAd('Ayşe Yılmaz', kalabalikAyari(30), false)).toBe('Ayşe Yılmaz')
    expect(gorunenAd('Ayşe Yılmaz', kalabalikAyari(80), false)).toBe('Ayşe')
    for (const n of [5, 30, 60, 100]) expect(gorunenAd('Ayşe Yılmaz', kalabalikAyari(n), false)).not.toBe('')
  })
})

describe('sahte oyuncular', () => {
  it('istenen sayıda ve başarı düzeyinde üretir', () => {
    for (const basari of [0.3, 0.6, 0.9]) {
      const o = sahteOyuncular(80, basari, 20)
      expect(o).toHaveLength(80)
      const dogru = o.flatMap((x) => x.sonuc).filter((s) => s === 1).length / (80 * 20)
      expect(Math.abs(dogru - basari)).toBeLessThan(0.08)
    }
  })
})

describe('henüz soru yokken', () => {
  it('sonuç listesi null gelirse taban enerji döner', () => {
    expect(enerjiHesapla(null, null).enerji).toBe(50)
  })
})
