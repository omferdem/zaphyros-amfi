import { describe, expect, it } from 'vitest'
import { ciftMi, dokunusYeri, kaydirma } from './dokunus'

describe('slayt dokunuşları', () => {
  it('sola kaydırma ileri, sağa kaydırma geri; dikey ve kısa hareket sayılmaz', () => {
    expect(kaydirma(-120, 10)).toBe('ileri')
    expect(kaydirma(120, -10)).toBe('geri')
    expect(kaydirma(-60, 90)).toBeNull()
    expect(kaydirma(-20, 0)).toBeNull()
  })
  it('sağ yan ileri, sol yan geri, orta boş', () => {
    expect(dokunusYeri(350, 390)).toBe('ileri')
    expect(dokunusYeri(30, 390)).toBe('geri')
    expect(dokunusYeri(195, 390)).toBeNull()
  })
  it('çift dokunma kısa sürede ve aynı yerde olur', () => {
    expect(ciftMi({ t: 1000, x: 100, y: 100 }, 1200, 110, 105)).toBe(true)
    expect(ciftMi({ t: 1000, x: 100, y: 100 }, 1600, 110, 105)).toBe(false)
    expect(ciftMi({ t: 1000, x: 30, y: 100 }, 1200, 350, 100)).toBe(false)
    expect(ciftMi(null, 1200, 1, 1)).toBe(false)
  })
})
