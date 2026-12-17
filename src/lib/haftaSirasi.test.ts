import { describe, expect, it } from 'vitest'
import { haftayaGoreSirala } from './haftaSirasi'

const ad = (s: string) => s
describe('haftayaGoreSirala', () => {
  it('10. hafta 9. haftadan sonra gelir', () => {
    expect(haftayaGoreSirala(['10. hafta: x', '1. hafta: y', '2. hafta: z', '9. hafta'], ad)).toEqual(['1. hafta: y', '2. hafta: z', '9. hafta', '10. hafta: x'])
  })
  it('numarasız öğeler yerinde kalır', () => {
    expect(haftayaGoreSirala(['Giriş', '10. hafta', '2. hafta', 'Ek'], ad)).toEqual(['Giriş', '2. hafta', '10. hafta', 'Ek'])
  })
  it('aynı hafta numarasında eski sıra korunur; boş liste boş döner', () => {
    expect(haftayaGoreSirala(['3. hafta: a', '3. hafta: b'], ad)).toEqual(['3. hafta: a', '3. hafta: b'])
    expect(haftayaGoreSirala([], ad)).toEqual([])
  })
})
