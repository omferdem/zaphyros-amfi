import { describe, expect, it } from 'vitest'
import { bagsizDersler } from './haftaBaglama'

const o = (id: string, ay: number, gun: number, hafta_no: number | null = null, katilan = 20) => ({ id, basladi: new Date(2026, ay - 1, gun, 14, 4).toISOString(), hafta_no, katilan })
const ayar = { donemBaslangici: '2026-10-18', yoklamaSayisi: 15, birim: 'hafta' as const }
const oneriler = (l: ReturnType<typeof bagsizDersler>) => l.map((x) => [x.id, x.oneri])

describe('haftasız derslere hafta önerisi', () => {
  it('dersin tarihinden takvim haftasını önerir; katılımsız ve bağlı dersleri atlar', () => {
    expect(oneriler(bagsizDersler([o('a', 12, 16), o('bos', 12, 9, null, 0), o('bagli', 12, 2, 7)], ayar))).toEqual([['a', 9]])
  })
  it('hafta doluysa, aynı haftada ikinci dersse ya da dönem dışındaysa öneri boş kalır', () => {
    expect(oneriler(bagsizDersler([o('dolu', 12, 16), o('b', 12, 15, 9)], ayar))).toEqual([['dolu', null]])
    expect(oneriler(bagsizDersler([o('iki', 12, 17), o('bir', 12, 15)], ayar))).toEqual([['bir', 9], ['iki', null]])
    expect(oneriler(bagsizDersler([o('once', 10, 1)], ayar))).toEqual([['once', null]])
    expect(oneriler(bagsizDersler([o('a', 12, 16)], { ...ayar, yoklamaSayisi: 8 }))).toEqual([['a', null]])
  })
  it('birim ders ise tarih sırasıyla numara verir', () => {
    expect(oneriler(bagsizDersler([o('c', 12, 17), o('b', 12, 15), o('a', 12, 8, 3)], { ...ayar, birim: 'ders' }))).toEqual([['b', 4], ['c', 5]])
  })
})
