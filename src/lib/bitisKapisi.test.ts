import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BitisKapisi } from './bitisKapisi'

function depo() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('BitisKapisi', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('aynı bitiş haberi 5 kez gelse de final bir kez açılır', () => {
    const ac = vi.fn()
    const k = new BitisKapisi(depo(), ac)
    for (let i = 0; i < 5; i++) k.bildir('zapedu_final_t1')
    vi.advanceTimersByTime(9000)
    expect(ac).toHaveBeenCalledTimes(1)
    for (let i = 0; i < 5; i++) k.bildir('zapedu_final_t1')
    vi.advanceTimersByTime(20000)
    expect(ac).toHaveBeenCalledTimes(1)
  })

  it('bekleyen haber zamanlayıcıyı uzatmaz', () => {
    const ac = vi.fn()
    const k = new BitisKapisi(depo(), ac)
    k.bildir('a')
    vi.advanceTimersByTime(5000)
    k.bildir('a')
    vi.advanceTimersByTime(4000)
    expect(ac).toHaveBeenCalledTimes(1)
  })

  it('Derse dön anında bekleyen finali iptal eder ve 20 sn içinde açılmaz', () => {
    const ac = vi.fn()
    const k = new BitisKapisi(depo(), ac)
    k.bildir('a')
    vi.advanceTimersByTime(3000)
    k.don()
    vi.advanceTimersByTime(20000)
    k.bildir('a')
    k.hemenAc('a')
    vi.advanceTimersByTime(20000)
    expect(ac).not.toHaveBeenCalled()
  })

  it('yeni oyun başlayınca kapı yeniden açılır', () => {
    const ac = vi.fn()
    const k = new BitisKapisi(depo(), ac)
    k.don()
    k.yeniOyun()
    k.bildir('b')
    vi.advanceTimersByTime(9000)
    expect(ac).toHaveBeenCalledTimes(1)
  })

  it('hoca kapattıysa yenilemeden sonra geri gelmez', () => {
    const d = depo()
    const ac = vi.fn()
    const k = new BitisKapisi(d, ac)
    k.hemenAc('a')
    expect(k.acikMi('a')).toBe(true)
    k.kapandi('a')
    expect(k.acikMi('a')).toBe(false)
    const yeniSayfa = new BitisKapisi(d, ac)
    yeniSayfa.bildir('a')
    vi.advanceTimersByTime(30000)
    expect(ac).toHaveBeenCalledTimes(1)
  })

  it('açık final yenilenen sayfada geri gelir', () => {
    const d = depo()
    new BitisKapisi(d, vi.fn()).hemenAc('a')
    expect(new BitisKapisi(d, vi.fn()).acikMi('a')).toBe(true)
  })
})
