import { describe, expect, it } from 'vitest'
import { EN_KUCUK_PUNTO, isimBicimi, isimYaz, kisaAd, sabitSira, sayfaSayisi, sayfadakiler } from './isimKurali'

describe('isim kuralı', () => {
  it('40 kişiye kadar tam ad 12 px, sonrası ilk ad 8 karakter 11 px', () => {
    expect(isimBicimi(1)).toEqual({ kip: 'tam', enCok: 14, punto: 12 })
    expect(isimBicimi(40).kip).toBe('tam')
    expect(isimBicimi(41)).toEqual({ kip: 'ilk', enCok: 8, punto: 11 })
    expect(isimBicimi(250).punto).toBeGreaterThanOrEqual(EN_KUCUK_PUNTO)
  })

  it('kısa ad aynen, uzun ad "Ayşe K." ya da kısaltılmış ilk ad olur; hiçbir ad boş kalmaz', () => {
    expect(kisaAd('Ayşe Kaya', 14)).toBe('Ayşe Kaya')
    expect(kisaAd('Muhammed Ali Yıldırım', 14)).toBe('Muhammed Y.')
    expect(kisaAd('Muhammedcan Karaçoban', 8)).toBe('Muhamme…')
    expect(isimYaz('Zeynep Nur Aydın', 30)).toBe('Zeynep A.')
    expect(isimYaz('Zeynep Nur Aydın', 60)).toBe('Zeynep')
    for (const ad of ['Ö', 'Ayşe', 'İbrahim Halil Özkaya', 'X Y Z']) for (const n of [1, 41, 100]) expect(isimYaz(ad, n).length).toBeGreaterThan(0)
  })

  it('73 ve üstünde 36\'şar kişilik sayfalar, sabit sıra ve eksiksiz kapsama', () => {
    const l = sabitSira(Array.from({ length: 100 }, (_, i) => ({ ad: `Öğrenci ${String(i).padStart(3, '0')}`, k: `k${i}` })))
    expect(sayfaSayisi(72)).toBe(1)
    expect(sayfaSayisi(73)).toBe(3)
    expect(sayfadakiler(l, 0)).toHaveLength(36)
    const gorulen = new Set([0, 1, 2].flatMap((s) => sayfadakiler(l, s).map((x) => x.k)))
    expect(gorulen.size).toBe(100)
    expect(sayfadakiler(l, 3)).toEqual(sayfadakiler(l, 0))
    expect(sayfadakiler(l.slice(0, 60), 5)).toHaveLength(60)
  })

  it('sıra puandan bağımsız ve tekrarlanabilir (Türkçe alfabetik)', () => {
    expect(sabitSira([{ ad: 'Zeynep' }, { ad: 'Çağla' }, { ad: 'Ali' }, { ad: 'Işık' }]).map((x) => x.ad)).toEqual(['Ali', 'Çağla', 'Işık', 'Zeynep'])
  })
})
