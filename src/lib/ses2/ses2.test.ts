import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OYUNLAR, type OyunAnahtari } from '../oyun'
import { MUZIK_SINIRI, SES_SINIRI, sesNobeti } from './nobet'
import { OYUN_MUZIGI, TARZLAR, akor, davulVuruslari, olcuEzgisi, tempo } from './muzik'
import { MUZIK_KAZANCI, type Motor, rastgelePerde } from './motor'
import { YENI_EFEKTLER, yeniEfekt } from './efektler'
import { muzikCal } from './calar'

const tarzlar = Object.values(TARZLAR)

describe('müzik tarzları', () => {
  it('her tarzda 8 ölçülük A ve B ilerlemesi, geçerli akorlar ve 16 adımlık davul desenleri var', () => {
    for (const t of tarzlar) {
      expect(t.a.length + t.b.length, t.ad).toBe(8)
      expect(t.a).not.toEqual(t.b)
      for (const k of [...t.a, ...t.b]) {
        expect(k).toHaveLength(3)
        expect(k.every((n) => Number.isInteger(n) && n > 30 && n < 90)).toBe(true)
      }
      for (const d of Object.values(t.davul)) expect(d, t.ad).toMatch(/^[x.]{16}$/)
      expect(t.bpm).toBeGreaterThan(60)
      expect(akor(t, 8)).toEqual(t.a[0])
    }
  })

  it('her oyunun bir tarzı var', () => {
    for (const o of Object.keys(OYUNLAR) as OyunAnahtari[]) expect(TARZLAR[OYUN_MUZIGI[o]], o).toBeDefined()
  })

  it('son 5 saniyede tempo yüzde 12 artar ve davul yoğunlaşır', () => {
    const t = TARZLAR.soru
    expect(tempo(t, null)).toBe(t.bpm)
    expect(tempo(t, 6)).toBe(t.bpm)
    expect(tempo(t, 0)).toBe(t.bpm)
    expect(tempo(t, 5)).toBeCloseTo(t.bpm * 1.12)
    const say = (yogun: boolean) => Array.from({ length: 16 }, (_, a) => davulVuruslari(t, a, yogun).length).reduce((x, y) => x + y)
    expect(say(true)).toBeGreaterThan(say(false))
  })

  it('ezgi pentatonik diziden, seyrek ve ölçüden ölçüye değişir; aynı ölçü aynı sonucu verir', () => {
    for (const t of tarzlar) {
      const olculer = Array.from({ length: 24 }, (_, i) => olcuEzgisi(t, i))
      expect(olculer.flat().every((n) => t.dizi.includes(n.midi) && n.adim < 16)).toBe(true)
      expect(new Set(olculer.map((o) => JSON.stringify(o))).size, t.ad).toBeGreaterThan(4)
      expect(olcuEzgisi(t, 3)).toEqual(olculer[3])
    }
  })
})

describe('ses motoru kuralları', () => {
  it('aynı anda en çok 12 kaynak; müzik 8 ile sınırlıdır, biten kaynağın yeri açılır', () => {
    const n = sesNobeti()
    let muzik = 0
    for (let i = 0; i < 20; i++) if (n.al(0, 1, 0, MUZIK_SINIRI)) muzik++
    expect(muzik).toBe(MUZIK_SINIRI)
    let efekt = 0
    for (let i = 0; i < 20; i++) if (n.al(0, 1, 0)) efekt++
    expect(muzik + efekt).toBe(SES_SINIRI)
    expect(n.al(1.5, 2, 1.2)).toBe(true)
    expect(n.sayi()).toBe(1)
  })
  it('üst üste gelmeyen sesler sınırı doldurmaz', () => {
    const n = sesNobeti(2)
    expect([0, 1, 2, 3, 4].every((i) => n.al(i, i + 0.9, 0))).toBe(true)
  })
  it('müzik efektten 12 dB kısıktır; perde en çok 3 sent kayar', () => {
    expect(20 * Math.log10(MUZIK_KAZANCI)).toBeCloseTo(-12)
    expect(1200 * Math.log2(rastgelePerde(() => 1))).toBeCloseTo(3)
    expect(1200 * Math.log2(rastgelePerde(() => 0))).toBeCloseTo(-3)
  })
})

describe('müzik zamanlayıcısı', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('60 saniye çalar, durdurulunca zamanlayıcı kalmaz', async () => {
    let an = 0
    const ton = vi.fn()
    const motor = {
      ctx: {
        get currentTime() {
          return an
        },
      },
      ton,
      gurultu: vi.fn(),
      muzikYolu: {},
    } as unknown as Motor
    const c = muzikCal(motor, TARZLAR.yaris)
    for (let i = 0; i < 1000; i++) {
      an += 0.06
      await vi.advanceTimersByTimeAsync(60)
    }
    expect(vi.getTimerCount()).toBe(1)
    expect(ton.mock.calls.length).toBeGreaterThan(500)
    c.durdur()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('ses efektleri (gedik ve fetih dahil)', () => {
  it('tüm efektler 3 saniyeyi aşmaz ve ses katmanlarını tetikler', () => {
    for (const ad of Object.keys(YENI_EFEKTLER) as (keyof typeof YENI_EFEKTLER)[]) {
      const ton = vi.fn()
      const gurultu = vi.fn()
      const kis = vi.fn()
      const motor = { ctx: { currentTime: 0 }, ton, gurultu, kis, muzikYolu: {} } as unknown as Motor
      const sure = yeniEfekt(motor, ad)
      expect(sure, ad).toBeGreaterThan(0)
      expect(sure, ad).toBeLessThanOrEqual(3)
      expect(ton.mock.calls.length + gurultu.mock.calls.length, ad).toBeGreaterThan(0)
      expect(kis).toHaveBeenCalledWith(0.02, sure)
    }
  })
})
