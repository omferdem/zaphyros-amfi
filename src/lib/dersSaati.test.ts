import { describe, expect, it } from 'vitest'
import { dersBitisi, gecmistenSaat, gununDersleri, saatleriCoz, saatleriYaz, saatMetni } from './dersSaati'

// 23 Aralık 2026 Çarşamba
const an = (s: number, d = 0) => new Date(2026, 11, 23, s, d)
const ders = (s: number, d = 0, katilan = 30, gun = 23) => ({ basladi: new Date(2026, 11, gun, s, d).toISOString(), katilan })

describe('ders saati', () => {
  it('metni çözer ve sıralı, yinelenmeden yazar', () => {
    expect(saatleriCoz('2 10:00,4 14:30')).toEqual([{ gun: 2, saat: '10:00' }, { gun: 4, saat: '14:30' }])
    expect(saatleriCoz(null)).toEqual([])
    expect(saatleriCoz('9 10:00,bozuk')).toEqual([])
    expect(saatleriYaz([{ gun: 4, saat: '14:30' }, { gun: 2, saat: '10:00' }, { gun: 2, saat: '10:00' }, { gun: 1, saat: '' }])).toBe('2 10:00,4 14:30')
    expect(saatleriYaz([])).toBeNull()
    expect(saatMetni(saatleriCoz('2 10:00,7 14:30'))).toBe('Sal 10:00, Paz 14:30')
  })

  it('geçen dersten gün ve saat önerir, kimsenin katılmadığı oturuma bakmaz', () => {
    expect(gecmistenSaat([ders(14, 4, 33, 16), ders(22, 5, 0, 17)])).toEqual({ gun: 3, saat: '14:00' })
    expect(gecmistenSaat([ders(9, 20, 5, 15)])).toEqual({ gun: 2, saat: '09:30' })
    expect(gecmistenSaat([ders(23, 55)])).toEqual({ gun: 3, saat: '23:30' })
    expect(gecmistenSaat([ders(10, 0, 0)])).toBeNull()
  })

  it('bugün dersi olan şubeleri saat sırasıyla verir', () => {
    const s = (id: string, m: string, oturumlar: ReturnType<typeof ders>[] = []) => ({ id, saatler: saatleriCoz(m), oturumlar })
    const r = gununDersleri([s('b', '3 16:00'), s('sali', '2 10:00'), s('a', '3 14:00'), s('yok', '')], an(9))
    expect(r.dersler).toEqual([{ id: 'a', saat: '14:00' }, { id: 'b', saat: '16:00' }])
  })

  it('yapılan ders düşer, kimsenin katılmadığı deneme düşürmez, saati geçen sona iner', () => {
    const s = (id: string, m: string, oturumlar: ReturnType<typeof ders>[] = []) => ({ id, saatler: saatleriCoz(m), oturumlar })
    const r = gununDersleri([s('yapildi', '3 10:00', [ders(10, 5)]), s('kacti', '3 08:00'), s('deneme', '3 14:00', [ders(0, 34, 0)]), s('suruyor', '3 13:00')], an(13, 30))
    expect(r.dersler.map((d) => d.id)).toEqual(['suruyor', 'deneme', 'kacti'])
    expect([...r.yapilan]).toEqual(['yapildi'])
  })

  it('aynı gün iki dersi olan şubede sıradaki ders kalır', () => {
    const r = gununDersleri([{ id: 'a', saatler: saatleriCoz('3 10:00,3 14:00'), oturumlar: [ders(10, 3)] }], an(12))
    expect(r.dersler).toEqual([{ id: 'a', saat: '14:00' }])
  })
})

describe('dersBitisi', () => {
  const l = saatleriCoz('3 10:00,3 14:00')
  const saat = (b: number | null) => b && new Date(b).toTimeString().slice(0, 5)
  it('geç ya da erken açılan ders kendi saatine göre biter', () => {
    expect(saat(dersBitisi(l, an(10, 7).toISOString(), 90, an(10, 7)))).toBe('11:30')
    expect(saat(dersBitisi(l, an(13, 50).toISOString(), 80, an(13, 50)))).toBe('15:20')
  })
  it('ders saatine uymayan, başka gün açılmış ya da süresi dolmuş oturumda yoktur', () => {
    expect(dersBitisi(l, an(19).toISOString(), 90, an(19))).toBeNull()
    expect(dersBitisi(l, new Date(2026, 11, 16, 10).toISOString(), 90, an(10, 5))).toBeNull()
    expect(dersBitisi(l, an(10).toISOString(), 90, an(12))).toBeNull()
    expect(dersBitisi([], an(10).toISOString(), 90, an(10))).toBeNull()
    expect(dersBitisi(saatleriCoz('2 10:00'), an(10).toISOString(), 90, an(10))).toBeNull()
  })
})
