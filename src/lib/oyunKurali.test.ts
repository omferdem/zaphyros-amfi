import { describe, expect, it } from 'vitest'
import { OYUNLAR } from './oyun'

describe('oyun kuralı', () => {
  it('her oyunun tek cümlelik bir kuralı vardır', () => {
    for (const [anahtar, o] of Object.entries(OYUNLAR)) {
      expect(o.kural, anahtar).toMatch(/\.$/)
      // Cümle sonu yalnız bir kez, en sonda (yüzde ve kesme işaretleri cümle bölmez)
      expect(o.kural.match(/[.!?](\s|$)/g), anahtar).toHaveLength(1)
      expect(o.kural.length, anahtar).toBeLessThanOrEqual(100)
    }
  })
  it('atış ya da hamle aşaması yedi oyundadır ve öğrenciye "beceri" ya da "hak" denmez', () => {
    expect(Object.entries(OYUNLAR).filter(([, o]) => o.beceri).map(([a]) => a).sort()).toEqual(['dart', 'ejderha', 'kale', 'kavga', 'nisan', 'okculuk', 'roket'])
    for (const o of Object.values(OYUNLAR)) expect(`${o.kural} ${o.nasil}`).not.toMatch(/beceri/i)
    // Arenada "yanlış hakkı" atış değil can anlamındadır; yasak yalnız atış aşamalı oyunlardadır
    for (const o of Object.values(OYUNLAR).filter((x) => x.beceri)) expect(`${o.kural} ${o.nasil}`).not.toMatch(/\shak(kı)?[\s.,]/i)
  })
})
