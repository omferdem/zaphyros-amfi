import { describe, expect, it } from 'vitest'
import { karisikSlaytOzeti, karistiEsigi, karistiUyarisiMi, sorulariSirala } from './sinifNabziMantik'
import type { SinifOlayi } from './sinif'

describe('sinifNabzi', () => {
  it('açık soru panosunda soruları beğeni sayısına göre sıralar, eşitlikte geliş sırasını korur', () => {
    const sorular: SinifOlayi[] = [
      { id: 's1', tur: 'soru', ad: 'Ali Y.', metin: 'İlk soru', durum: 'bekliyor', zaman: '1' },
      { id: 's2', tur: 'soru', ad: 'Ayşe K.', metin: 'Çok merak edilen soru', durum: 'bekliyor', zaman: '2' },
      { id: 's3', tur: 'soru', ad: 'Mehmet T.', metin: 'Üçüncü soru', durum: 'bekliyor', zaman: '3' },
    ]
    const sirali = sorulariSirala(sorular, { s1: new Set(['a']), s2: new Set(['a', 'b', 'c']), s3: new Set(['x']) })
    expect(sirali.map((s) => s.id)).toEqual(['s2', 's1', 's3'])
    expect(sirali[0].oy).toBe(3)
  })

  it('slayt kafam karıştı eşiğini (%20, en az 3 kişi) ve ders sonu özetini hesaplar', () => {
    expect(karistiEsigi(10)).toBe(3)
    expect(karistiEsigi(40)).toBe(8)
    expect(karistiUyarisiMi(2, 10)).toBe(false)
    expect(karistiUyarisiMi(3, 10)).toBe(true)

    const harita = new Map<string, { etiket: string; kisiler: Set<string> }>([
      ['a1', { etiket: 'Slayt 4 · Ontolojik kanıt', kisiler: new Set(['c1', 'c2']) }],
      ['a2', { etiket: 'Slayt 9 · Kötülük problemi', kisiler: new Set(['c1', 'c2', 'c3', 'c4', 'c5']) }],
      ['a3', { etiket: 'Slayt 12 · Boş', kisiler: new Set() }],
    ])
    expect(karisikSlaytOzeti(harita)).toEqual([
      { e: 'Slayt 9 · Kötülük problemi', n: 5 },
      { e: 'Slayt 4 · Ontolojik kanıt', n: 2 },
    ])
  })
})
