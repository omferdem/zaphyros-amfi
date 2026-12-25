import { beforeEach, describe, expect, it, vi } from 'vitest'

const ekle = vi.fn(async () => ({ error: null }))
vi.mock('./supabase', () => ({ supabase: { from: () => ({ insert: ekle }) } }))

import { KELIME_SAYILARI, KELIME_SURELERI } from './bulmaca'
import { BECERI_DENEMESI, BOLUMLER, BULMACA_BOLUMU, BULMACA_VARSAYILAN, BECERI_DENEMESI_SORU, beceriDenemesiKur, type EtkinlikSatiri } from './etkinlik'

const satir = (ad: string): EtkinlikSatiri => ({ id: ad, course_id: 'c', ad, paket: 'P', mod: 'dart', adet: 8, zorluk: 'orta', sira: 1, arsiv: false, akis_id: null })

describe('beceri denemesi kurulumu', () => {
  beforeEach(() => ekle.mockClear())

  it('üç atışlı oyun için üç etkinlik ekler, hepsi seçilen paketle ve sırayla', async () => {
    expect(await beceriDenemesiKur('c', 'Paket 1', [satir('başka')])).toBe(3)
    expect(ekle).toHaveBeenCalledTimes(3)
    const gelen = ekle.mock.calls as unknown as [Record<string, unknown>][]
    expect(gelen.map((c) => c[0].mod)).toEqual(['okculuk', 'nisan', 'kavga'])
    expect(gelen.every((c) => c[0].paket === 'Paket 1' && c[0].adet === BECERI_DENEMESI_SORU && c[0].course_id === 'c')).toBe(true)
    expect(gelen.map((c) => c[0].sira)).toEqual([2, 3, 4])
  })

  it('daha önce kurulanları yinelemez', async () => {
    expect(await beceriDenemesiKur('c', 'P', BECERI_DENEMESI.slice(0, 2).map((b) => satir(b.ad)))).toBe(1)
    expect(await beceriDenemesiKur('c', 'P', BECERI_DENEMESI.map((b) => satir(b.ad)))).toBe(0)
  })
})

describe('kare bulmaca bölümü', () => {
  it('etkinlik listesinde vardır; varsayılan kelime süresi ve sayısı seçilebilenlerdendir', () => {
    expect(Object.keys(BOLUMLER)).toContain('bulmaca')
    expect(BULMACA_BOLUMU).toBe('__etkinlik_bulmaca')
    expect(KELIME_SURELERI.map(String)).toContain(BULMACA_VARSAYILAN.mod)
    expect(KELIME_SAYILARI).toContain(BULMACA_VARSAYILAN.adet)
  })
})
