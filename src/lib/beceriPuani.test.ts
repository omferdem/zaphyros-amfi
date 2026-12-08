import { describe, expect, it } from 'vitest'
import { atisPuani, atisTakimlari, beceriToplami, ejderhaPuani, turboPuani, zombiPuani } from './beceriPuani'
import type { VurusKaydi } from './ejderhaVurus'

const v = (b: string | null, g = 0, o = false) => ({ b, g, o }) as VurusKaydi

describe('beceri puanı (en çok 500)', () => {
  it('ejderha: göz tam puan, ıska ve otomatik 0', () => {
    expect(ejderhaPuani(v('goz'))).toBe(500)
    expect(ejderhaPuani(v('kafa'))).toBe(333)
    expect(ejderhaPuani(v('iska'))).toBe(0)
    expect(ejderhaPuani(v('goz', 0, true))).toBe(0)
  })
  it('roket ve zombi', () => {
    expect([turboPuani(v(null, 100)), turboPuani(v(null, 75)), turboPuani(v(null, 50)), turboPuani(v(null, 10))]).toEqual([500, 333, 167, 0])
    expect(zombiPuani(v('barikat', 100))).toBe(500)
    expect(zombiPuani(v('barikat', 0))).toBe(0)
  })
  it('yalnız açılmış ve doğru cevaplanmış sorular sayılır', () => {
    const sorular = [{ acildi: true }, { acildi: true }, { acildi: false }] as never
    const o = { ad: 'Ali', sonuc: [1, 0, 1], atis: [v('goz'), v('goz'), v('goz')] } as never
    expect(beceriToplami(sorular, o, ejderhaPuani)).toBe(500)
  })
  it('atışlı oyunlar', () => {
    expect(atisPuani(100, 1, 100)).toBe(500)
    expect(atisPuani(150, 1, 100)).toBe(500)
    expect(atisPuani(60, 2, 150)).toBe(200)
    expect(atisPuani(0, 0, 100)).toBe(0)
  })
  it('atışlı takım: üye başı yetenek + soru; atış toplamı yüksek olan takım soruyla geçilebilir', () => {
    const soru = [{ takim: 1, puan: 800, uye: 2 }, { takim: 2, puan: 3000, uye: 2 }, { takim: 3, puan: 0, uye: 0 }]
    // 1. takım iki tam isabet (500 + 500), 2. takım hiç isabet edemedi
    const atanlar = [{ takim: 1, puan: 100, atis: 1 }, { takim: 1, puan: 100, atis: 1 }, { takim: 2, puan: 0, atis: 1 }, { takim: null, puan: 100, atis: 1 }]
    expect(atisTakimlari(soru, atanlar, 100)).toEqual([{ takim: 2, puan: 1500, sira: 1 }, { takim: 1, puan: 900, sira: 2 }, { takim: 3, puan: 0, sira: 3 }])
  })
  it('atışlı takım: toplam eşitse soru ortalaması öne geçirir, ikisi de eşitse sıra paylaşılır', () => {
    const soru = [{ takim: 1, puan: 500, uye: 1 }, { takim: 2, puan: 1000, uye: 1 }, { takim: 3, puan: 1000, uye: 1 }]
    expect(atisTakimlari(soru, [{ takim: 1, puan: 100, atis: 1 }], 100).map((t) => [t.takim, t.sira])).toEqual([[2, 1], [3, 1], [1, 3]])
  })
})
