import { describe, expect, it } from 'vitest'
import { avatar, avatarGorseli } from './avatar'
import { kimlik, kimlikSirasi } from './kimlik'

describe('kimlik', () => {
  const adlar = Array.from({ length: 200 }, (_, i) => `Öğrenci ${i}`)

  it('aynı ad her zaman aynı kimliği verir; büyük küçük harf ve kenar boşluğu fark etmez', () => {
    expect(kimlik('Ayşe Y.')).toEqual(kimlik(' AYŞE Y. '))
    expect(kimlik('İrem')).toEqual(kimlik('irem'))
  })

  it('avatar, avatar görseli ve sahne sırası aynı özetten okunur', () => {
    for (const ad of adlar) {
      const k = kimlik(ad)
      expect(avatar(ad)).toEqual({ hayvan: k.hayvan, renk: k.renk, sekil: k.sekil })
      expect(avatarGorseli(ad)).toBe(k.gorsel)
      expect(kimlikSirasi(ad, 8)).toBe(k.sahneKarakteri)
    }
  })

  it('aynı hayvan aynı sahne karakterini ve aynı görseli alır; karakterler 1 ile 8 arasındadır', () => {
    const gorulen = new Map<number, string>()
    for (const ad of adlar) {
      const k = kimlik(ad)
      const imza = `${k.sahneKarakteri} ${k.gorsel}`
      expect(gorulen.get(k.hayvanNo) ?? imza).toBe(imza)
      gorulen.set(k.hayvanNo, imza)
      expect(k.sahneKarakteri).toBeGreaterThanOrEqual(1)
      expect(k.sahneKarakteri).toBeLessThanOrEqual(8)
    }
    expect(gorulen.size).toBeGreaterThan(20)
  })
})
