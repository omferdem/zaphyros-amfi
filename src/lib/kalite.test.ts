import { describe, expect, it } from 'vitest'
import { etiketSiniri, kaliteSeviyesi } from './kalite'

describe('sahne kalitesi', () => {
  it('oyuncu sayısına göre basamaklanır', () => {
    expect(kaliteSeviyesi(0)).toBe('tam')
    expect(kaliteSeviyesi(30)).toBe('tam')
    expect(kaliteSeviyesi(31)).toBe('orta')
    expect(kaliteSeviyesi(60)).toBe('orta')
    expect(kaliteSeviyesi(61)).toBe('dusuk')
    expect(kaliteSeviyesi(250)).toBe('dusuk')
  })
  it('etiket sınırı yalnız düşük kalitede daralır', () => {
    expect(etiketSiniri('tam')).toBeGreaterThan(250)
    expect(etiketSiniri('dusuk')).toBe(12)
  })
})
