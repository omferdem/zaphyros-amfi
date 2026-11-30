import { describe, expect, it } from 'vitest'
import { beceriCsv, beceriUyarilari, tarayiciAilesi, yuzde, type BeceriOturumu } from './beceriOzeti'

const oyun = (otomatik: number, hak: number) => ({ oyun: 'nisan' as const, hak, otomatik, soru: 5, kisi: 8, ort_ms: 3000, ort_ilk_ms: 900, hizli: 1, orta: 2, sinirda: 3 })
const oturum = (o: Partial<BeceriOturumu>): BeceriOturumu => ({ id: '1', baslik: null, basladi: '', bitti: null, oyunlar: [], cihazlar: null, anket: null, ...o })

describe('beceri özeti', () => {
  it('eşik tam sınırdaysa uyarmaz, aşınca uyarır', () => {
    expect(beceriUyarilari(oturum({ oyunlar: [oyun(10, 40)] }))).toEqual([])
    expect(beceriUyarilari(oturum({ oyunlar: [oyun(11, 40)] }))[0]).toMatch(/Keskin Nişancı: otomatik atış %28/)
  })
  it('süre ortalaması 3 altındaysa uyarır', () => {
    const anket = { sayi: 4, aciklik: 4, haksizlik: 2, sure: 2.8 }
    expect(beceriUyarilari(oturum({ anket }))).toHaveLength(1)
    expect(beceriUyarilari(oturum({ anket: { ...anket, sure: 3 } }))).toEqual([])
  })
  it('dosya çıktısı sayıları virgüllü yazar, ayırıcı ve formül içeren adı korur', () => {
    const csv = beceriCsv([oturum({ baslik: '=1+1; "deneme"', oyunlar: [oyun(11, 40)], anket: { sayi: 2, aciklik: 4.5, sure: 2.5, haksizlik: 1 } })])
    expect(csv).toContain(`Etkinlik;"'=1+1; ""deneme""${'"'}`)
    expect(csv).toContain('Keskin Nişancı;8;5;40;11;28;3,0;0,9;1;2;3')
    expect(csv).toContain(';2;4,5;2,5;1')
    expect(csv).toContain('Uyarı;')
  })
  it('hak yoksa yüzde sıfırdır; tarayıcı ailesi kaba ayrılır', () => {
    expect(yuzde(0, 0)).toBe(0)
    expect(tarayiciAilesi('Mozilla/5.0 (Linux; Android 14) Chrome')).toBe('android')
    expect(tarayiciAilesi('Mozilla/5.0 (iPhone; CPU iPhone OS 18)')).toBe('iphone')
    expect(tarayiciAilesi('Mozilla/5.0 (Windows NT 10.0)')).toBe('diger')
  })
})
