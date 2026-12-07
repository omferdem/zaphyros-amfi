import { describe, expect, it } from 'vitest'
import { genelRenk, hazirlikSatirlari, type HazirlikBilgisi } from './hazirlik'

const iyi: HazirlikBilgisi = { subeler: [{ ad: 'A', ogrenci: 40, paket: 3 }], realtime: true, sesEfekti: true, muzik: false, tamEkran: true }

describe('hazırlık kontrolü', () => {
  it('her şey yerindeyse yeşil', () => {
    expect(genelRenk(hazirlikSatirlari(iyi))).toBe('yesil')
  })
  it('boş liste, paketsiz içerik ve kapalı ses sarıdır', () => {
    expect(genelRenk(hazirlikSatirlari({ ...iyi, sesEfekti: false }))).toBe('sari')
    const s = hazirlikSatirlari({ ...iyi, subeler: [{ ad: 'B', ogrenci: 0, paket: 0 }] })
    expect(genelRenk(s)).toBe('sari')
    expect(s.at(-1)?.not).toContain('öğrenci listesi boş, soru paketi yok')
  })
  it('sunucu ya da canlı bağlantı yoksa kırmızı', () => {
    expect(genelRenk(hazirlikSatirlari({ ...iyi, subeler: null }))).toBe('kirmizi')
    expect(genelRenk(hazirlikSatirlari({ ...iyi, realtime: false }))).toBe('kirmizi')
  })
  it('açık dersin kodunu gösterir', () => {
    expect(hazirlikSatirlari({ ...iyi, subeler: [{ ad: 'A', ogrenci: 1, paket: 1, kod: '123456' }] }).at(-1)?.not).toContain('123456')
  })
})
