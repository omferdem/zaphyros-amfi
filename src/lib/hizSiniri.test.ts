import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hizSiniri } from './hizSiniri'

describe('istek hız sınırı', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('saniyede en çok beş istek başlatır; sırayı korur', async () => {
    const s = hizSiniri(200)
    const anlar: number[] = []
    const t0 = Date.now()
    const sozler = Array.from({ length: 20 }, (_, i) => s.sirayla(async () => (anlar.push(Date.now() - t0), i)))
    await vi.advanceTimersByTimeAsync(999)
    expect(anlar).toHaveLength(5)
    await vi.advanceTimersByTimeAsync(5000)
    expect(await Promise.all(sozler)).toEqual([...Array(20).keys()])
    expect(anlar[19]).toBe(3800)
  })

  it('durdurulunca bekleyenler çalışmaz', async () => {
    const s = hizSiniri(200)
    const is = vi.fn(async () => 1)
    void s.sirayla(is)
    void s.sirayla(is)
    await vi.advanceTimersByTimeAsync(0)
    s.durdur()
    void s.sirayla(is)
    await vi.advanceTimersByTimeAsync(1000)
    expect(is).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})
