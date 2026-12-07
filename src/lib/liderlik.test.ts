import { describe, expect, it } from 'vitest'
import { liderDegisimi } from './liderlik'

const a = (ad: string, deger: number) => ({ ad, deger })

describe('lider değişimi', () => {
  it('ilk lider duyurulmaz, sonraki değişim duyurulur', () => {
    const ilk = liderDegisimi(null, [a('Ali', 2), a('Zeynep', 1)])
    expect(ilk).toEqual({ lider: 'Ali', yorum: null })
    const sonra = liderDegisimi(ilk.lider, [a('Ali', 2), a('Zeynep', 3)])
    expect(sonra.lider).toBe('Zeynep')
    expect(sonra.yorum?.metin).toContain('Zeynep oyunda öne geçti')
    expect(sonra.yorum?.oncelikli).toBe(true)
  })
  it('eşitlik, sıfır puan ve boş liste lideri değiştirmez', () => {
    expect(liderDegisimi('Ali', [a('Ali', 3), a('Zeynep', 3)])).toEqual({ lider: 'Ali', yorum: null })
    expect(liderDegisimi('Ali', [a('Zeynep', 0)])).toEqual({ lider: 'Ali', yorum: null })
    expect(liderDegisimi(null, [])).toEqual({ lider: null, yorum: null })
  })
  it('aynı lider yeniden duyurulmaz', () => {
    expect(liderDegisimi('Ali', [a('Ali', 5), a('Zeynep', 3)]).yorum).toBeNull()
  })
})
