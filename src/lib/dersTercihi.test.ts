import { describe, expect, it } from 'vitest'
import { tercihCoz, uygulanacakTercih } from './dersTercihi'

describe('ders tercihi', () => {
  it('bozuk ve sınır dışı kayıt yok sayılır', () => {
    expect(tercihCoz(null)).toEqual({})
    expect(tercihCoz('bozuk{')).toEqual({})
    expect(tercihCoz('{"sure":4,"ekranGoruntusu":"evet"}')).toEqual({})
    expect(tercihCoz('{"sure":null,"ekranGoruntusu":false}')).toEqual({ sure: null, ekranGoruntusu: false })
  })
  it('yalnız varsayılanda duran ayar değişir', () => {
    expect(uygulanacakTercih({ sure: 45, ekranGoruntusu: false }, {})).toEqual({ sure: 45, ekranGoruntusu: false })
    expect(uygulanacakTercih({ sure: 45, ekranGoruntusu: false }, { sure_ezme: 30, ekran_goruntusu: false })).toEqual({})
    expect(uygulanacakTercih({}, { sure_ezme: null })).toEqual({})
    expect(uygulanacakTercih({ sure: null, ekranGoruntusu: true }, { ekran_goruntusu: true })).toEqual({})
  })
})
