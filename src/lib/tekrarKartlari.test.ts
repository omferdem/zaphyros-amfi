import { describe, expect, it } from 'vitest'
import { calisilacaklar, EN_COK_KART, kartKat, type TekrarKarti } from './tekrarKartlari'

const k = (soru: string, biliyor: boolean, ders = 'D'): TekrarKarti => ({ soru, dogru: 'x', benim: null, ders, baslik: '', gun: '2026-12-25', biliyor })

describe('tekrar kartları', () => {
  it('aynı soru tek kartta durur, son cevap geçerlidir; başka dersin aynı sorusu ayrıdır', () => {
    const l = kartKat(kartKat([k('a', false), k('b', true)], k('a', true)), k('a', false, 'E'))
    expect(l.map((x) => [x.soru, x.ders, x.biliyor])).toEqual([['b', 'D', true], ['a', 'D', true], ['a', 'E', false]])
  })
  it('sınır aşılınca bilinen eski kart düşer, çalışılacak olan kalır', () => {
    const dolu = [k('zor', false), ...Array.from({ length: EN_COK_KART - 1 }, (_, i) => k(`s${i}`, true))]
    const l = kartKat(dolu, k('yeni', false))
    expect(l).toHaveLength(EN_COK_KART)
    expect(l[0].soru).toBe('zor')
    expect(l.some((x) => x.soru === 's0')).toBe(false)
  })
  it('önce bilinmeyenler sorulur', () => {
    expect(calisilacaklar([k('a', true), k('b', false)], false).map((x) => x.soru)).toEqual(['b'])
    expect(calisilacaklar([k('a', true), k('b', false)], true).map((x) => x.soru)).toEqual(['b', 'a'])
  })
})
