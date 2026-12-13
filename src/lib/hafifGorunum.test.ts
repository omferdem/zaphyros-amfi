import { describe, expect, it } from 'vitest'
import { fpsHesapla, hafifGerekli } from './hafifGorunum'

describe('hafif görünüm kararı', () => {
  it('60 ve üzeri oyuncuda açılır', () => {
    expect(hafifGerekli(59, null)).toBe(false)
    expect(hafifGerekli(60, null)).toBe(true)
  })
  it('düşük FPS açar, yüksek FPS açmaz', () => {
    expect(hafifGerekli(10, 20)).toBe(true)
    expect(hafifGerekli(10, 30)).toBe(false)
    expect(fpsHesapla(50)).toBe(20)
  })
})
