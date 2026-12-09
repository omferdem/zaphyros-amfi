import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { atisSaatiDurdur, atisZamani } from './atisSaati'

describe('atisSaati', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    atisSaatiDurdur(false)
    vi.useRealTimers()
  })

  it('duraklama süresi sayılmaz, devam edince kaldığı yerden sürer', () => {
    const t0 = atisZamani()
    vi.advanceTimersByTime(1000)
    expect(atisZamani() - t0).toBe(1000)
    atisSaatiDurdur(true)
    const durakta = atisZamani()
    vi.advanceTimersByTime(5000)
    expect(atisZamani()).toBe(durakta)
    atisSaatiDurdur(true)
    vi.advanceTimersByTime(1000)
    expect(atisZamani()).toBe(durakta)
    atisSaatiDurdur(false)
    vi.advanceTimersByTime(500)
    expect(atisZamani() - durakta).toBe(500)
  })
})
