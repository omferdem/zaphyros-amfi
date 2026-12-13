import { describe, expect, it } from 'vitest'
import { anketCsv, bordaMatrisi, secenekleriOku, siralamaOku } from './anket'

describe('görselli anket', () => {
  it('seçenekler satırlardan okunur, görsel yalnız https', () => {
    const r = secenekleriOku('Kedi | https://x.org/k.jpg\nKöpek\n')
    expect(r.hata).toBeNull()
    expect(r.secenekler).toEqual([{ ad: 'Kedi', gorsel: 'https://x.org/k.jpg' }, { ad: 'Köpek' }])
    expect(secenekleriOku('A\nB | http://x').hata).toContain('https')
    expect(secenekleriOku('A').hata).toContain('En az 2')
    expect(secenekleriOku('1\n2\n3\n4\n5\n6\n7').hata).toContain('En çok 6')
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
