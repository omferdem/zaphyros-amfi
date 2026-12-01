import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ortakKaynak, ortakKaynakOlustur, type SekmeOrtami } from './ortakKaynak'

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

// Aynı tarayıcının sekmeleri: ortak kilit sırası ve ortak kanal (iletiler hemen ulaşır)
function tarayici() {
  const sira = new Map<string, Promise<void>>()
  const kanallar = new Map<string, Set<(m: unknown) => void>>()
  return function sekme() {
    let gizli = false
    const izleyen = new Set<() => void>()
    const ortam: SekmeOrtami = {
      gizli: () => gizli,
      gorunurluk: (f) => (izleyen.add(f), () => void izleyen.delete(f)),
      kilit: (ad, iptal, is) => {
        sira.set(ad, (sira.get(ad) ?? Promise.resolve()).then(() => (iptal.aborted ? undefined : is())))
      },
      kanal: (ad, al) => {
        const hepsi = kanallar.get(ad) ?? new Set()
        kanallar.set(ad, hepsi.add(al))
        return { yolla: (m) => hepsi.forEach((f) => f !== al && f(m)), kapat: () => void hepsi.delete(al) }
      },
    }
    return {
      kaynak: ortakKaynakOlustur(ortam),
      gizle(g: boolean) {
        gizli = g
        izleyen.forEach((f) => f())
      },
    }
  }
}

describe('sekmeler arası önder seçimi', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('iki sekmeden yalnız önder sorar, öteki sonucu alır; önder kapanınca sıradaki devralır', async () => {
    const sekme = tarayici()
    const a = sekme()
    const b = sekme()
    const cekA = vi.fn(async () => ({ veri: 'a', tamam: true }))
    const cekB = vi.fn(async () => ({ veri: 'b', tamam: true }))
    const gelenB: string[] = []
    const kapatA = a.kaynak<string>('k', cekA, () => {})
    await vi.advanceTimersByTimeAsync(0)
    const kapatB = b.kaynak<string>('k', cekB, (d) => gelenB.push(d.veri!))
    expect(gelenB).toEqual(['a'])
    await vi.advanceTimersByTimeAsync(6000)
    expect(cekA).toHaveBeenCalledTimes(3)
    expect(cekB).not.toHaveBeenCalled()
    expect(gelenB.at(-1)).toBe('a')
    kapatA()
    await vi.advanceTimersByTimeAsync(3000)
    expect(cekB.mock.calls.length).toBeGreaterThan(0)
    expect(cekA).toHaveBeenCalledTimes(3)
    expect(gelenB.at(-1)).toBe('b')
    kapatB()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('sonradan açılan sekme eldeki veriyi hemen alır', async () => {
    const sekme = tarayici()
    const kapatA = sekme().kaynak<number>('s', async () => ({ veri: 7, tamam: true }), () => {})
    await vi.advanceTimersByTimeAsync(0)
    const gelen: number[] = []
    const kapatB = sekme().kaynak<number>('s', async () => ({ veri: 8, tamam: true }), (d) => gelen.push(d.veri!))
    expect(gelen).toEqual([7])
    kapatA()
    kapatB()
  })

  it('gizli sekme önder olmaz; gizlenen önder bırakır, görünür sekme devralır', async () => {
    const sekme = tarayici()
    const a = sekme()
    const b = sekme()
    const cekA = vi.fn(async () => ({ veri: 1, tamam: true }))
    const cekB = vi.fn(async () => ({ veri: 2, tamam: true }))
    b.gizle(true)
    const kapatA = a.kaynak<number>('g', cekA, () => {})
    const kapatB = b.kaynak<number>('g', cekB, () => {})
    await vi.advanceTimersByTimeAsync(3000)
    expect(cekB).not.toHaveBeenCalled()
    b.gizle(false)
    a.gizle(true)
    await vi.advanceTimersByTimeAsync(0)
    const onceA = cekA.mock.calls.length
    await vi.advanceTimersByTimeAsync(9000)
    expect(cekA).toHaveBeenCalledTimes(onceA)
    expect(cekB.mock.calls.length).toBeGreaterThanOrEqual(3)
    kapatA()
    kapatB()
    expect(vi.getTimerCount()).toBe(0)
  })
})
