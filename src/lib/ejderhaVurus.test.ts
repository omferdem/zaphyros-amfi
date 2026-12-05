import { describe, expect, it } from 'vitest'
import { bolgeNoktasi, ejderhaBolgesi, ejderhaCarpani, ejderhaNisani, turboDerecesi, turboGucu, turboKonumu } from './ejderhaVurus'
import { ejderhaHesapla } from './ejderha'
import { roketHesapla } from './roket'
import type { ZombiSorusu } from './zombi'

function sorular(toplam: number, acilan: number): ZombiSorusu[] {
  return Array.from({ length: toplam }, (_, i) => ({ adim: `s${i}`, sira: i + 1, acildi: i < acilan }))
}

describe('ejderha ok atışı ve bölge çarpanları', () => {
  it('zayıf noktaları öncelik sırasıyla tanır (göz > kalp > kafa > gövde/kanat/kuyruk > ıska)', () => {
    expect(ejderhaBolgesi(0.2, 0.345)).toBe('goz')
    expect(ejderhaBolgesi(0.31, 0.62)).toBe('kalp')
    expect(ejderhaBolgesi(0.23, 0.45)).toBe('kafa')
    expect(ejderhaBolgesi(0.69, 0.33)).toBe('kanat')
    expect(ejderhaBolgesi(0.83, 0.68)).toBe('kuyruk')
    expect(ejderhaBolgesi(0.48, 0.7)).toBe('govde')
    expect(ejderhaBolgesi(0.02, 0.02)).toBe('iska')
  })

  it('bölge çarpanları ve otomatik atış tavanı doğru hesaplanır', () => {
    expect(ejderhaCarpani(null)).toBe(1)
    expect(ejderhaCarpani({ b: 'goz', g: 99, o: false })).toBe(3)
    expect(ejderhaCarpani({ b: 'kalp', g: 82, o: false })).toBe(2.5)
    expect(ejderhaCarpani({ b: 'iska', g: 13, o: false })).toBe(0.4)
    expect(ejderhaCarpani({ b: 'goz', g: 99, o: true })).toBe(0.8)
    const p = ejderhaNisani(500)
    expect(p.x).toBeGreaterThan(0)
    expect(p.x).toBeLessThan(1)
    const n = bolgeNoktasi('goz', 1)
    expect(n.x).toBeGreaterThan(0.1)
    expect(n.y).toBeGreaterThan(0.2)
  })

  it('ejderhaHesapla göz vuruşunu ×3 hasar olarak işler', () => {
    const goz = ejderhaHesapla(sorular(10, 1), [{ ad: 'A', sonuc: [1, ...Array(9).fill(null)], atis: [{ b: 'goz', g: 99, o: false }] }])!
    const normal = ejderhaHesapla(sorular(10, 1), [{ ad: 'A', sonuc: [1, ...Array(9).fill(null)] }])!
    expect(goz.hasarlar[0]).toBe(3)
    expect(normal.hasarlar[0]).toBe(1)
    expect(goz.kahramanlar[0].sonBolge).toBe('goz')
    expect(goz.kahramanlar[0].sonCarpan).toBe(3)
  })
})

describe('roket turbo zamanlaması', () => {
  it('merkezde 100 güç ve +0,75 ek itki verir, otomatik atış bonus vermez', () => {
    expect(turboKonumu(0)).toBe(0)
    expect(turboKonumu(750)).toBe(100)
    expect(turboGucu(50)).toBe(100)
    expect(turboGucu(0)).toBe(15)
    expect(turboDerecesi(100)).toEqual({ etiket: '🔥 MÜKEMMEL TURBO!', bonus: 0.75, mukemmel: true })
    expect(turboDerecesi(100, true).bonus).toBe(0)
  })

  it('roketHesapla turbo ek itkisini ilerlemeye ekler', () => {
    const d = roketHesapla(sorular(10, 1), [
      { ad: 'Turbo', sonuc: [1, ...Array(9).fill(null)], atis: [{ b: null, g: 100, o: false }] },
      { ad: 'Normal', sonuc: [1, ...Array(9).fill(null)] },
    ])!
    expect(d.oyuncular[0].ilerleme).toBe(1.75)
    expect(d.oyuncular[0].turbo?.mukemmel).toBe(true)
    expect(d.oyuncular[1].ilerleme).toBe(1)
  })
})
