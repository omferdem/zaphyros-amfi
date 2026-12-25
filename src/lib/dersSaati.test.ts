import { describe, expect, it } from 'vitest'
import { dersBitisi, dersDakikasi, gecmistenSaat, gununDersleri, saatleriCoz, saatleriYaz, saatMetni } from './dersSaati'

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
  const l = saatleriCoz('3 10:00-11:30,3 14:00-15:20,3 17:00')
  const saat = (b: number | null) => b && new Date(b).toTimeString().slice(0, 5)
  it('bitişi okur, yazar ve gösterir; bitişsiz eski biçim de geçerlidir', () => {
    expect(l).toEqual([{ gun: 3, saat: '10:00', bitis: '11:30' }, { gun: 3, saat: '14:00', bitis: '15:20' }, { gun: 3, saat: '17:00' }])
    expect(saatleriYaz(l)).toBe('3 10:00-11:30,3 14:00-15:20,3 17:00')
    expect(saatMetni(l.slice(1))).toBe('Çar 14:00-15:20, Çar 17:00')
    expect(l.map(dersDakikasi)).toEqual([90, 80, null])
  })
  it('geç ya da erken açılan ders yazılan saatte biter', () => {
    expect(saat(dersBitisi(l, an(10, 7).toISOString(), an(10, 7)))).toBe('11:30')
    expect(saat(dersBitisi(l, an(13, 50).toISOString(), an(13, 50)))).toBe('15:20')
  })
  it('bitiş yazılmamışsa tahmin etmez; başka saatte, başka gün ya da süresi dolmuş derste de yoktur', () => {
    expect(dersBitisi(l, an(17, 5).toISOString(), an(17, 5))).toBeNull()
    expect(dersBitisi(l, an(12, 30).toISOString(), an(12, 30))).toBeNull()
    expect(dersBitisi(l, new Date(2026, 11, 16, 10).toISOString(), an(10, 5))).toBeNull()
    expect(dersBitisi(l, an(10).toISOString(), an(12))).toBeNull()
    expect(dersBitisi(saatleriCoz('3 10:00-09:00'), an(10).toISOString(), an(10))).toBeNull()
  })
})
