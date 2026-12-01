import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ortakKaynak } from './ortakKaynak'

describe('ortak yoklama kaynağı', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('üç abone tek döngüyü paylaşır; herkes ayrılınca istek durur', async () => {
    const cek = vi.fn(async () => ({ veri: 1, tamam: true }))
    const gelen: number[] = []
    const ayrilanlar = [0, 1, 2].map(() => ortakKaynak<number>('a', cek, (d) => gelen.push(d.veri!)))
    await vi.advanceTimersByTimeAsync(0)
    expect(cek).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(9000)
    expect(cek).toHaveBeenCalledTimes(4)
    expect(gelen).toHaveLength(12)
    ayrilanlar.forEach((f) => f())
    await vi.advanceTimersByTimeAsync(60000)
    expect(cek).toHaveBeenCalledTimes(4)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('sonradan gelen abone son veriyi beklemeden alır; farklı anahtar ayrı döngüdür', async () => {
    const cek = vi.fn(async () => ({ veri: 'x', tamam: true }))
    const bir = ortakKaynak<string>('b', cek, () => {})
    await vi.advanceTimersByTimeAsync(0)
    const gelen: string[] = []
    const iki = ortakKaynak<string>('b', cek, (d) => gelen.push(d.veri!))
    expect(gelen).toEqual(['x'])
    const uc = ortakKaynak<string>('c', cek, () => {})
    await vi.advanceTimersByTimeAsync(0)
    expect(cek).toHaveBeenCalledTimes(2)
    ;[bir, iki, uc].forEach((f) => f())
    expect(vi.getTimerCount()).toBe(0)
  })

  it('hata sürdükçe aralık açılır, son veri korunur', async () => {
    let n = 0
    const cek = vi.fn(async () => (++n === 1 ? { veri: 5, tamam: true } : { veri: null, tamam: false }))
    let son = { veri: null as number | null, sorun: false }
    const ayril = ortakKaynak<number>('d', cek, (d) => (son = d))
    await vi.advanceTimersByTimeAsync(3000 + 6000)
    expect(cek).toHaveBeenCalledTimes(3)
    expect(son).toEqual({ veri: 5, sorun: true })
    ayril()
  })
})
