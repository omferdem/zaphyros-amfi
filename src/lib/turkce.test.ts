import { describe, expect, it } from 'vitest'
import { yuzdeIyelik } from './turkce'

describe('yüzde iyelik eki', () => {
  it('birler basamağına göre', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => yuzdeIyelik(n))).toEqual(["%1'i", "%2'si", "%3'ü", "%4'ü", "%5'i", "%6'sı", "%7'si", "%8'i", "%9'u"])
    expect(yuzdeIyelik(73)).toBe("%73'ü")
  })
  it('tam onluklar, sıfır ve yüz', () => {
    expect([0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => yuzdeIyelik(n))).toEqual(["%0'ı", "%10'u", "%20'si", "%30'u", "%40'ı", "%50'si", "%60'ı", "%70'i", "%80'i", "%90'ı", "%100'ü"])
  })
})
