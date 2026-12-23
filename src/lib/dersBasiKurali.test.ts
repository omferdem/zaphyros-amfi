import { expect, it } from 'vitest'
import { sikildimGorunsunMu } from './dersBasiKurali'

it('Sıkıldım yalnız yoklama, oyun ve ders başı dışında görünür', () => {
  expect(sikildimGorunsunMu({ yoklamada: false, oyunda: false, dersBasi: false })).toBe(true)
  expect(sikildimGorunsunMu({ yoklamada: true, oyunda: false, dersBasi: false })).toBe(false)
  expect(sikildimGorunsunMu({ yoklamada: false, oyunda: true, dersBasi: false })).toBe(false)
  expect(sikildimGorunsunMu({ yoklamada: false, oyunda: false, dersBasi: true })).toBe(false)
})
