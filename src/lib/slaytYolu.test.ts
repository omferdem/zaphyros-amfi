import { describe, expect, it } from 'vitest'
import { slaytGosterimi, sonrakiSlaytYolu, sunumYazisiz } from './slaytYolu'

describe('sonrakiSlaytYolu', () => {
  it('sonraki sayfanın yolunu verir', () => {
    expect(sonrakiSlaytYolu('a/b/3', 3, 20)).toBe('a/b/4')
  })
  it('son sayfada ve biçimsiz girdide null', () => {
    expect(sonrakiSlaytYolu('a/b/20', 20, 20)).toBeNull()
    expect(sonrakiSlaytYolu('a/b/3', 4, 20)).toBeNull()
    expect(sonrakiSlaytYolu('a/b', 3, 20)).toBeNull()
    expect(sonrakiSlaytYolu(null, 3, 20)).toBeNull()
    expect(sonrakiSlaytYolu('a/b/3', 3, null)).toBeNull()
  })
})

describe('sunumYazisiz', () => {
  it('hiçbir sayfada yazı yoksa true', () => {
    expect(sunumYazisiz(['', '  ', ''])).toBe(true)
  })
  it('bir sayfada bile yazı varsa ya da liste boşsa false', () => {
    expect(sunumYazisiz(['', 'Merhaba'])).toBe(false)
    expect(sunumYazisiz([])).toBe(false)
    expect(sunumYazisiz(null)).toBe(false)
  })
})

describe('slaytGosterimi', () => {
  it('yazısız sunumda resim görünür: tasarruf kapalı ve açık', () => {
    expect(slaytGosterimi({ gorselVar: true, yaziVar: false, tasarruf: false })).toEqual({ resim: true, yaziNotu: false })
    expect(slaytGosterimi({ gorselVar: true, yaziVar: false, tasarruf: true })).toEqual({ resim: true, yaziNotu: true })
  })
  it('yazılı sunumda varsayılan resim, tasarrufta yazı', () => {
    expect(slaytGosterimi({ gorselVar: true, yaziVar: true, tasarruf: false }).resim).toBe(true)
    expect(slaytGosterimi({ gorselVar: true, yaziVar: true, tasarruf: true })).toEqual({ resim: false, yaziNotu: false })
  })
  it('görsel yoksa resim yok', () => {
    expect(slaytGosterimi({ gorselVar: false, yaziVar: true, tasarruf: false }).resim).toBe(false)
    expect(slaytGosterimi({ gorselVar: false, yaziVar: false, tasarruf: false }).resim).toBe(false)
  })
})
