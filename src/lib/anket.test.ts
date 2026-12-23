import { describe, expect, it } from 'vitest'
import { anketCsv, bordaMatrisi, genelSiralama, otomatikSecenekler, secenekleriOku, siralamaOku } from './anket'

describe('görselli anket', () => {
  it('seçenekler satırlardan okunur, görsel yalnız https', () => {
    const r = secenekleriOku('Kedi | https://x.org/k.jpg\nKöpek\n')
    expect(r.hata).toBeNull()
    expect(r.secenekler).toEqual([{ ad: 'Kedi', gorsel: 'https://x.org/k.jpg' }, { ad: 'Köpek' }])
    expect(secenekleriOku('A\nB | http://x').hata).toContain('https')
    expect(secenekleriOku('A').hata).toContain('En az 2')
    expect(secenekleriOku('Kant, Hume; Gazali').secenekler.map((x) => x.ad)).toEqual(['Kant', 'Hume', 'Gazali'])
    expect(secenekleriOku('Kant, filozof\nHume').secenekler.map((x) => x.ad)).toEqual(['Kant, filozof', 'Hume'])
    expect(secenekleriOku('1\n2\n3\n4\n5\n6\n7').hata).toBeNull()
    expect(secenekleriOku('1\n2\n3\n4\n5\n6\n7\n8\n9\n10').secenekler).toHaveLength(10)
    expect(secenekleriOku('1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11').hata).toContain('En çok 10')
  })
  it('10 seçenekli sıralama geçerli, 11 elemanlı değil; otomatik adlar 10 ile sınırlı', () => {
    const tam = '9,8,7,6,5,4,3,2,1,0'
    expect(siralamaOku(tam, 10)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 0])
    expect(siralamaOku('0,1,2,3,4,5,6,7,8,9,10', 10)).toBeNull()
    expect(otomatikSecenekler('siralama', 10).map((s) => s.ad)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
    expect(otomatikSecenekler('secim', 14)).toHaveLength(10)
    expect(otomatikSecenekler('secim', 1)).toHaveLength(2)
  })
  it('10 seçenekte Borda matrisinin her satır ve sütun toplamı kişi sayısına eşit', () => {
    const sira = (k: number) => Array.from({ length: 10 }, (_, i) => (i + k) % 10).join(',')
    // 10 kişi, her biri farklı dönüşümlü sıralama
    const m = bordaMatrisi(Array.from({ length: 10 }, (_, k) => ({ o: sira(k), n: 1 })), 10)
    for (let i = 0; i < 10; i++) {
      expect(m[i].reduce((a, b) => a + b, 0)).toBe(10)
      expect(m.reduce((a, s) => a + s[i], 0)).toBe(10)
    }
  })
  it('genel sıralama eşit puanda aynı sırayı verir', () => {
    expect(genelSiralama([4, 1, 4, 0])).toEqual([
      { secenek: 0, sira: 1, puan: 4 },
      { secenek: 2, sira: 1, puan: 4 },
      { secenek: 1, sira: 3, puan: 1 },
      { secenek: 3, sira: 4, puan: 0 },
    ])
  })
  it('sıralama geçerliliği', () => {
    expect(siralamaOku('2,0,1', 3)).toEqual([2, 0, 1])
    expect(siralamaOku('0,0,1', 3)).toBeNull()
    expect(siralamaOku('0,1', 3)).toBeNull()
    expect(siralamaOku('0,1,3', 3)).toBeNull()
  })
  it('Borda matrisi ve CSV', () => {
    const m = bordaMatrisi([{ o: '2,0,1', n: 2 }, { o: '0,1,2', n: 1 }], 3)
    expect(m).toEqual([[1, 2, 0], [0, 1, 2], [2, 0, 1]])
    const csv = anketCsv('siralama', [{ ad: 'A' }, { ad: 'B' }, { ad: 'C' }], [4, 1, 4], [{ o: '2,0,1', n: 2 }, { o: '0,1,2', n: 1 }])
    expect(csv.split('\n')[1]).toBe('"A",4,1,2,0')
    expect(anketCsv('secim', [{ ad: 'A' }, { ad: 'B' }], [3, 1])).toBe('Seçenek,Oy\n"A",3\n"B",1')
  })
})

describe('oturum özeti', () => {
  it('seçim, sıralama, oylama ve bulut özetleri', async () => {
    const { etkinlikOzeti } = await import('./anket')
    const sec = etkinlikOzeti({ tur: 'oylama', ayar: { soru: 'q', mod: 'gorsel_secim', secenekler: [{ ad: 'A' }, { ad: 'B' }] } }, [{ taraf: 0, metin: '' }, { taraf: 1, metin: '' }, { taraf: 1, metin: '' }])
    expect(sec.satirlar.map((s) => s.deger)).toEqual([1, 2])
    const sira = etkinlikOzeti({ tur: 'oylama', ayar: { soru: 'q', mod: 'gorsel_siralama', secenekler: [{ ad: 'A' }, { ad: 'B' }, { ad: 'C' }] } }, [{ taraf: 0, metin: '2,0,1' }, { taraf: 0, metin: '2,0,1' }, { taraf: 0, metin: '0,1,2' }])
    expect(sira.satirlar.map((s) => s.deger)).toEqual([4, 1, 4])
    const bulut = etkinlikOzeti({ tur: 'fikir', ayar: { soru: 'q' } }, [{ taraf: null, metin: 'Adalet' }, { taraf: null, metin: 'adalet' }, { taraf: null, metin: 'Aşk' }])
    expect(bulut.satirlar[0]).toEqual({ etiket: 'Adalet', deger: 2 })
    expect(etkinlikOzeti({ tur: 'oylama', ayar: { soru: 'q' } }, [{ taraf: 0, metin: '' }]).satirlar[0].deger).toBe(1)
  })
})

describe('eski açık oturum', () => {
  it('12 saati geçen bitmemiş oturum uyarılır', async () => {
    const { eskiAcikOturum } = await import('./eskiOturum')
    const simdi = Date.parse('2026-12-13T12:00:00Z')
    expect(eskiAcikOturum({ basladi: '2026-12-13T00:00:00Z', bitti: null }, simdi)).toBe(false)
    expect(eskiAcikOturum({ basladi: '2026-12-12T23:00:00Z', bitti: null }, simdi)).toBe(true)
    expect(eskiAcikOturum({ basladi: '2026-12-01T00:00:00Z', bitti: '2026-12-01T02:00:00Z' }, simdi)).toBe(false)
  })
})
