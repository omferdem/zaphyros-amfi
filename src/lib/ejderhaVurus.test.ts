import { describe, expect, it } from 'vitest'
import uyum from './ejderhaUyum.json'
import { ejderhaBolgesi, ejderhaCarpani, ejderhaNisani, turboDerecesi, turboGucu, turboKonumu } from './ejderhaVurus'
import { ejderhaHesapla } from './ejderha'
import { roketHesapla } from './roket'
import type { ZombiSorusu } from './zombi'

function sorular(toplam: number, acilan: number): ZombiSorusu[] {
  return Array.from({ length: toplam }, (_, i) => ({ adim: `s${i}`, sira: i + 1, acildi: i < acilan }))
}

describe('ejderha ok atışı ve bölge çarpanları', () => {
  it('zayıf noktaları öncelik sırasıyla tanır (göz > kalp > kafa > gövde/kanat/kuyruk > ıska)', () => {
    // Noktalar yeni görselin (1313x1092, ortak kırpma) 0-1 koordinatlarıdır
    expect(ejderhaBolgesi(0.1835, 0.1676)).toBe('goz')
    expect(ejderhaBolgesi(0.2064, 0.4606)).toBe('kalp')
    expect(ejderhaBolgesi(0.1188, 0.2271)).toBe('kafa')
    expect(ejderhaBolgesi(0.652, 0.2271)).toBe('kanat')
    expect(ejderhaBolgesi(0.8614, 0.5934)).toBe('kuyruk')
    expect(ejderhaBolgesi(0.3473, 0.685)).toBe('govde')
    expect(ejderhaBolgesi(0.02, 0.02)).toBe('iska')
  })

  it('bölge çarpanları ve otomatik atış tavanı doğru hesaplanır', () => {
    expect(ejderhaCarpani(null)).toBe(1)
    expect(ejderhaCarpani({ b: 'goz', g: 99, o: false })).toBe(3)
    expect(ejderhaCarpani({ b: 'kalp', g: 82, o: false })).toBe(2.5)
    expect(ejderhaCarpani({ b: 'iska', g: 7, o: false })).toBe(0.2)
    expect(ejderhaCarpani({ b: 'goz', g: 99, o: true })).toBe(0.8)
    const p = ejderhaNisani(500)
    expect(p.x).toBeGreaterThan(0)
    expect(p.x).toBeLessThan(1)
  })

  it('TS ve SQL aynı bölgeyi hesaplar: 240 ortak vektör (supabase/test/0074 ile aynı dosyadan)', () => {
    expect(uyum.length).toBeGreaterThanOrEqual(200)
    for (const v of uyum) {
      const p = ejderhaNisani(v.ms, v.tohum)
      expect(p.x).toBeCloseTo(v.x, 12)
      expect(ejderhaBolgesi(p.x, p.y)).toBe(v.bolge)
      expect(turboKonumu(v.ms, v.tohum)).toBe(v.konum)
      expect(turboGucu(v.konum)).toBe(v.guc)
    }
    // Her bölge en az bir örnekte görülür (çokgenler gerçekten kullanılıyor)
    const gorulen = new Set(uyum.map((v) => v.bolge))
    for (const b of ['goz', 'kafa', 'kanat', 'kuyruk', 'govde', 'iska']) expect(gorulen.has(b)).toBe(true)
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
    // tohum 0: tur 1000 ms, 248. ms'de ibre w = 250 ile tam ortada
    expect(turboKonumu(248)).toBe(50)
    expect(turboKonumu(0, 4)).toBe(0)
    // farklı tohumlar farklı tur: aynı anda farklı konum
    expect(new Set([0, 1, 2, 3, 4].map((s) => turboKonumu(3000, s))).size).toBeGreaterThanOrEqual(4)
    expect(turboGucu(43)).toBe(100)
    expect(turboGucu(42)).toBe(75)
    expect(turboGucu(33)).toBe(50)
    expect(turboGucu(21)).toBe(15)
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

  it('bitiş kuralı: ilk 3 bitirince podyum hazır olur ama oyun kendiliğinden bitmez; herkes ve sorular kuralları', () => {
    // 10 soru, orta zorluk: pist 14 itki. Üç oyuncu ilk 9 soruyu doğru bilir (1, 2, 3,5, 5, 7, 9, 11, 13, 15: 9. soruda biter), biri hiç bilmez
    const tam = [1, 1, 1, 1, 1, 1, 1, 1, 1, null] as (1 | 0 | -1 | null)[]
    const oyuncular = [
      { ad: 'A', sonuc: tam },
      { ad: 'B', sonuc: tam },
      { ad: 'C', sonuc: tam },
      { ad: 'D', sonuc: [0, 0, 0, 0, 0, 0, 0, 0, 0, null] as (1 | 0 | -1 | null)[] },
    ]
    const ilk3 = roketHesapla(sorular(10, 9), oyuncular, 'orta', 'ilk3')!
    expect(ilk3.bitirenler).toBe(3)
    expect(ilk3.podyumTamam).toBe(true)
    expect(ilk3.bitti).toBe(false)
    expect(roketHesapla(sorular(10, 9), oyuncular, 'orta', 'herkes')!.podyumTamam).toBe(false)
    expect(roketHesapla(sorular(10, 9), oyuncular, 'orta', 'sorular')!.podyumTamam).toBe(false)
    // Hiç bitiren yokken podyum hazır sayılmaz
    expect(roketHesapla(sorular(10, 2), oyuncular, 'orta', 'ilk3')!.podyumTamam).toBe(false)
  })
})
