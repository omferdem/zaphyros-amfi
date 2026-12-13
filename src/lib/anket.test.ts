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
