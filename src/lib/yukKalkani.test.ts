import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saglikOlcer } from './kanalSagligi'
import { TAVAN, kalkanOlustur, periyodik, yukKalkani } from './yukKalkani'

describe('yük kalkanı', () => {
  it('iki hatada aralık iki katına, en çok dört katına çıkar; üç başarıda bir kademe döner', () => {
    const k = kalkanOlustur()
    k.sonuc(false)
    expect(k.kat()).toBe(1)
    k.sonuc(false)
    expect(k.kat()).toBe(2)
    for (let i = 0; i < 8; i++) k.sonuc(false)
    expect(k.kat()).toBe(4)
    k.sonuc(true)
    k.sonuc(true)
    expect(k.kat()).toBe(4)
    k.sonuc(true)
    expect(k.kat()).toBe(2)
    for (let i = 0; i < 3; i++) k.sonuc(true)
    expect(k.kat()).toBe(1)
  })

  it('hata sonrasında 1-4 saniye eklenir, tavan aşılmaz', () => {
    const k = kalkanOlustur()
    expect(k.aralik(15_000, () => 0)).toBe(15_000)
    k.sonuc(false)
    expect(k.aralik(15_000, () => 0)).toBe(16_000)
    expect(k.aralik(15_000, () => 1)).toBe(19_000)
    for (let i = 0; i < 6; i++) k.sonuc(false)
    expect(k.aralik(60_000, () => 0)).toBe(TAVAN + 1000)
    expect(k.aralik(120_000, () => 0)).toBe(121_000)
  })
})

describe('yinelenen sorgu', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('aralığı her turda yeniden hesaplar ve durdurulunca zamanlayıcı kalmaz', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    for (let i = 0; i < 3; i++) yukKalkani.sonuc(true)
    let ms = 1000
    const is = vi.fn()
    const durdur = periyodik(is, () => ms)
    await vi.advanceTimersByTimeAsync(1000)
    expect(is).toHaveBeenCalledTimes(1)
    ms = 5000
    await vi.advanceTimersByTimeAsync(1000)
    expect(is).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(4000)
    expect(is).toHaveBeenCalledTimes(2)
    durdur()
    expect(vi.getTimerCount()).toBe(0)
    vi.restoreAllMocks()
  })
})

describe('kanal sağlığı', () => {
  it('son haberden 25 saniye sonra sağlıksız sayılır', () => {
    let t = 0
    const o = saglikOlcer(() => t)
    expect(o.saglikli()).toBe(false)
    o.haber()
    t = 25_000
    expect(o.saglikli()).toBe(true)
    t = 25_001
    expect(o.saglikli()).toBe(false)
    o.haber()
    expect(o.saglikli()).toBe(true)
    o.sifirla()
    expect(o.saglikli()).toBe(false)
  })
})
