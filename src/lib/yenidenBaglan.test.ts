import { describe, expect, it } from 'vitest'
import { biletHatasindaDonus } from './yenidenBaglan'

const yeni = { katildi: false, derste: false }

describe('düşen öğrencinin dönüşü', () => {
  it('yoklamaya girmiş telefon hiçbir kod hatasında dışarıda kalmaz', () => {
    for (const h of ['yoklama_kapali', 'kod_eski', 'baglanti']) {
      expect(biletHatasindaDonus(h, { katildi: true, derste: false })).toBe('derse')
      expect(biletHatasindaDonus(h, { katildi: false, derste: true })).toBe('derse')
    }
  })
  it('ilk kez gelen: kapalı yoklamada derse girer, eski kodda yeniden okutması istenir', () => {
    expect(biletHatasindaDonus('yoklama_kapali', yeni)).toBe('derse')
    expect(biletHatasindaDonus('kod_eski', yeni)).toBe('hata')
    expect(biletHatasindaDonus('baglanti', yeni)).toBe('hata')
  })
  it('oturum yoksa her durumda hata', () => {
    expect(biletHatasindaDonus('oturum_yok', { katildi: true, derste: true })).toBe('hata')
  })
})
