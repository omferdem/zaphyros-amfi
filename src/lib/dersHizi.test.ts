import { describe, expect, it } from 'vitest'
import { cikisAdayi, dersAdimlari, dersHizi, dersSonlari, kalanMetni, type HizOturumu } from './dersHizi'

const ders = (gun: number, sira: number | null, ek: Partial<HizOturumu> & { dk?: number } = {}): HizOturumu => {
  const { dk = 75, ...d } = ek
  const bas = Date.UTC(2026, 10, gun, 10)
  return { basladi: new Date(bas).toISOString(), bitti: new Date(bas + dk * 60_000).toISOString(), lesson_id: 'a', sira, toplam: 40, katilan: 30, ...d }
}

describe('ders hızı', () => {
  it('yarım kalan akışta ders kaldığı adımdan başlar', () => {
    expect(dersAdimlari([ders(1, 16), ders(8, 30)])).toEqual([15, 14])
    // Sıra tarihe göredir, listenin sırasına göre değil
    expect(dersAdimlari([ders(8, 30), ders(1, 16)])).toEqual([15, 14])
  })
  it('başka akış ve bitmiş akış 1. adımdan başlar', () => {
    expect(dersAdimlari([ders(1, 16), ders(8, 11, { lesson_id: 'b' })])).toEqual([15, 10])
    expect(dersAdimlari([ders(1, 40), ders(8, 11)])).toEqual([39, 10])
  })
  it('baştan alınan akış 1. adımdan sayılır', () => {
    expect(dersAdimlari([ders(1, 30), ders(8, 15)])).toEqual([29, 14])
  })
  it('kısa, süren ve ilerlenmeyen ders sayılmaz ama kaldığı yer bilinir', () => {
    expect(dersAdimlari([ders(1, 10, { dk: 29 }), ders(8, 20)])).toEqual([10])
    // Kimsenin katılmadığı deneme kaldığı yeri belirlemez: sonraki ders 1. adımdan sayılır
    expect(dersAdimlari([ders(1, 10, { katilan: 0 }), ders(8, 20)])).toEqual([19])
    expect(dersAdimlari([ders(1, 15), ders(3, 38, { katilan: 0 }), ders(8, 20)])).toEqual([14, 5])
    expect(dersAdimlari([ders(1, 16), ders(8, 16), ders(9, 20, { bitti: null }), ders(10, null)])).toEqual([15])
  })
  it('ortanca; iki dersten azsa yok', () => {
    expect(dersHizi([15])).toBeNull()
    expect(dersHizi([15, 14])).toBe(14.5)
    expect(dersHizi([30, 10, 14])).toBe(14)
  })
  it('kalan metni', () => {
    expect(kalanMetni(38, 15)).toBe('Kalan 38 adım, senin hızınla yaklaşık 2-3 ders')
    expect(kalanMetni(30, 15)).toBe('Kalan 30 adım, senin hızınla yaklaşık 2 ders')
    expect(kalanMetni(20, 15)).toBe('Kalan 20 adım, senin hızınla yaklaşık 1-2 ders')
    expect(kalanMetni(15, 15)).toBeNull()
    expect(kalanMetni(38, null)).toBeNull()
  })
  it('ders sonları', () => {
    expect(dersSonlari(40, 15)).toEqual([16, 31])
    expect(dersSonlari(31, 15)).toEqual([16])
    expect(dersSonlari(15, 15)).toEqual([])
    expect(dersSonlari(40, null)).toEqual([])
  })
  it('çıkış sorusu: önce çıkış bileti, yoksa son soru', () => {
    const slayt = { tur: 'slayt' as const, ayar: {} }
    const bilet = { tur: 'fikir' as const, ayar: { soru: '🎟 Çıkış bileti: Bugünden ne kaldı?' } }
    const oy = { tur: 'oylama' as const, ayar: { soru: 'Katılıyor musun?' } }
    expect(cikisAdayi([slayt, bilet, oy, slayt])).toBe(bilet)
    expect(cikisAdayi([slayt, oy, slayt])).toBe(oy)
    expect(cikisAdayi([slayt])).toBeNull()
  })
})
