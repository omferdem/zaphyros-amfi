import { expect, it } from 'vitest'
import { sessizDakika } from './sessizlik'

const g = { sessizSn: 12 * 60, adimTuru: 'slayt', engel: false, sustu: null, simdi: 10_000_000 }
it('12 dakika sessizlikte ve slaytta uyarır', () => {
  expect(sessizDakika(g)).toBe(12)
  expect(sessizDakika({ ...g, sessizSn: 719 })).toBeNull()
  expect(sessizDakika({ ...g, sessizSn: null })).toBeNull()
  expect(sessizDakika({ ...g, adimTuru: 'fikir' })).toBeNull()
  expect(sessizDakika({ ...g, engel: true })).toBeNull()
})
it('"Şimdi değil" 12 dakika susturur', () => {
  expect(sessizDakika({ ...g, sessizSn: 1400, sustu: g.simdi - 719_000 })).toBeNull()
  expect(sessizDakika({ ...g, sessizSn: 1440, sustu: g.simdi - 720_000 })).toBe(24)
})
it('günler sonra yeniden açılan derste çıkmaz', () => {
  expect(sessizDakika({ ...g, sessizSn: 7 * 86400 })).toBeNull()
})
