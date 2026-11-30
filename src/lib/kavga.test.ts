import { describe, expect, it } from 'vitest'
import { KALKIS_CANI, kavgaHesapla, type Hamle, type KavgaHamleOzeti, type KavgaOzeti } from './kavga'

const h = (takim: number, hamle: Hamle, hedef: number, sayi = 2, ek: Partial<KavgaHamleOzeti> = {}): KavgaHamleOzeti => ({ takim, hamle, hedef, sayi, otomatik: false, teselli: false, ...ek })
const ozet = (sorular: KavgaHamleOzeti[][], takim_sayisi = 2, dogru: Record<string, number> = {}): KavgaOzeti => ({
  takim_sayisi,
  uyeler: { 1: 2, 2: 2, 3: 2 },
  bekleyen: 0,
  aktif: null,
  sorular: sorular.map((hamleler, i) => ({ adim: `s${i}`, dogru, hamleler })),
})
const can = (o: KavgaOzeti) => kavgaHesapla(o).dovusculer.map((d) => d.can)

describe('kavga', () => {
  it('bütün takım vurunca hamlenin gücü kadar can gider, rakip boştaysa çarpan yok', () => {
    expect(can(ozet([[h(1, 'salto', 2)]]))).toEqual([100, 82])
    expect(can(ozet([[h(1, 'yumruk', 2, 1)]]))).toEqual([100, 95])
  })

  it('salto yumruğu boşa çıkarır, yumruk uçan tekmeyi keser, uçan tekme saltoyu yakalar', () => {
    // Yumruk saltoya boşa gider; salto yumruğa karşı 1,5 katıdır
    expect(can(ozet([[h(1, 'yumruk', 2), h(2, 'salto', 1)]]))).toEqual([73, 100])
    expect(can(ozet([[h(1, 'tekme', 2), h(2, 'yumruk', 1)]]))).toEqual([85, 100])
    expect(can(ozet([[h(1, 'salto', 2), h(2, 'tekme', 1)]]))).toEqual([79, 100])
  })

  it('boşa gitti yalnız hiçbir hamle hasar vermediğinde yazılır', () => {
    const d = kavgaHesapla(ozet([[h(1, 'yumruk', 2), h(2, 'salto', 1)]])).dovusculer
    expect([d[0].bosa, d[1].bosa]).toEqual([true, false])
    // Hamlelerin bir kısmı geçtiyse boşa sayılmaz
    expect(kavgaHesapla(ozet([[h(1, 'yumruk', 2, 1), h(1, 'tekme', 2, 1), h(2, 'salto', 1)]])).dovusculer[0].bosa).toBe(false)
  })

  it('otomatik hamle yarım, teselli çeyrek güçtedir', () => {
    expect(can(ozet([[h(1, 'salto', 2, 2, { otomatik: true })]]))).toEqual([100, 91])
    expect(can(ozet([[h(1, 'salto', 2, 2, { teselli: true })]]))).toEqual([100, 95])
  })

  it('art arda iyi bilen takım kombo ile daha çok vurur', () => {
    const o = ozet([[h(1, 'yumruk', 2)], [h(1, 'yumruk', 2)]], 2, { 1: 2 })
    expect(can(o)[1]).toBe(100 - Math.round(10 * 1.1) - Math.round(10 * 1.2))
    expect(kavgaHesapla(o).dovusculer[0].kombo).toBe(2)
  })

  it('kimse elenmez: canı biten yere serilir, doğru bilen üyesiyle yarım canla kalkar', () => {
    const vur = [h(1, 'salto', 2)]
    const alti = [vur, vur, vur, vur, vur, vur]
    const yerde = kavgaHesapla(ozet(alti))
    expect(yerde.dovusculer[1]).toMatchObject({ can: 0, yerde: true })
    expect(yerde.siralama[0].takim).toBe(1)
    const kalkan = kavgaHesapla(ozet([...alti, [h(2, 'yumruk', 1, 1)]]))
    expect(kalkan.dovusculer[1]).toMatchObject({ can: KALKIS_CANI, yerde: false, kalkti: true })
    // Kalkış hamlesi saldırı sayılmaz
    expect(kalkan.dovusculer[0].can).toBe(100)
  })

  it('üç takımda yerdeki hedefe gönderilen hamle ayaktaki öteki rakibe gider', () => {
    const vur = [h(1, 'salto', 2)]
    const d = kavgaHesapla(ozet([vur, vur, vur, vur, vur, vur, vur], 3))
    expect(d.dovusculer[1].yerde).toBe(true)
    expect(d.dovusculer[2].can).toBe(82)
  })

  it('dokuz hamle ikilisinin her birinde iki tarafın aldığı hasar kurala uyar', () => {
    // [1. takım, 2. takım, 1'in canı, 2'nin canı]; güçler: yumruk 10, tekme 14, salto 18
    const tablo: [Hamle, Hamle, number, number][] = [
      ['yumruk', 'yumruk', 90, 90],
      ['yumruk', 'tekme', 100, 85],
      ['yumruk', 'salto', 73, 100],
      ['tekme', 'yumruk', 85, 100],
      ['tekme', 'tekme', 86, 86],
      ['tekme', 'salto', 100, 79],
      ['salto', 'yumruk', 100, 73],
      ['salto', 'tekme', 79, 100],
      ['salto', 'salto', 82, 82],
    ]
    for (const [a, b, c1, c2] of tablo) expect([a, b, ...can(ozet([[h(1, a, 2), h(2, b, 1)]]))]).toEqual([a, b, c1, c2])
  })

  it('canlar ve verilen hasar eşitse sıralama takım numarasına göredir', () => {
    const o = kavgaHesapla(ozet([[h(1, 'salto', 2), h(2, 'salto', 1)]]))
    expect(o.siralama.map((d) => [d.takim, d.can, d.verilen])).toEqual([
      [1, 82, 18],
      [2, 82, 18],
    ])
  })
})

