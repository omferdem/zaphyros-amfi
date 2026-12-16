import { describe, expect, it } from 'vitest'
import { raporHtml, soruOzetleri, zorSorular } from './dersRaporu'

const cevap = (id: string, dogru: number, yanlis: number) => [
  ...Array.from({ length: dogru }, () => ({ question_id: id, dogru: true })),
  ...Array.from({ length: yanlis }, () => ({ question_id: id, dogru: false })),
]

describe('ders raporu', () => {
  const sorular = [
    { id: 'a', soru: 'Kolay <b>', dogru: 'Evet' },
    { id: 'b', soru: 'Zor', dogru: 'Hayır' },
    { id: 'c', soru: 'Sorulmadı', dogru: 'x' },
    { id: 'd', soru: 'Az cevaplı', dogru: 'y' },
  ]
  const ozet = soruOzetleri([...cevap('a', 5, 0), ...cevap('b', 1, 4), ...cevap('d', 0, 2)], sorular)
  it('zordan kolaya; sorulmayan atlanır; zor sorular en az 3 cevap ve %50 altı', () => {
    expect(ozet.map((s) => s.id)).toEqual(['d', 'b', 'a'])
    expect(zorSorular(ozet).map((s) => s.id)).toEqual(['b'])
  })
  it('HTML kaçışlı ve bölümlü', () => {
    const h = raporHtml({ ders: 'Din Felsefesi', oturum: '1. hafta', tarih: 't', gelenler: [{ no: '1', ad: 'A & B', yontem: 'qr' }], gelmeyenler: [], siralama: [], sorular: ozet, etkinlikler: [] })
    expect(h).toContain('Kolay &#60;b&#62;')
    expect(h).toContain('A &#38; B')
    expect(h).toContain('Tekrar edilmeye değer sorular')
    expect(h).not.toContain('Yarışma sıralaması')
  })
})
