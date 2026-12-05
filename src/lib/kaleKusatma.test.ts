import { describe, expect, it } from 'vitest'
import { blokGucu, kaleKusatmaHesapla, kalkanKonumu, kayaKonumu, kilicGucu, mancinikDerecesi, mancinikGucu, mancinikKonumu, type KaleKusatmaOzeti } from './kaleKusatma'

function bazOzet(sorular: KaleKusatmaOzeti['sorular'], takimSayisi = 3, toplamSoru = 6): KaleKusatmaOzeti {
  const uyeler: Record<string, number> = {}
  for (let t = 1; t <= takimSayisi; t++) uyeler[String(t)] = 10
  return { takim_sayisi: takimSayisi, toplam_soru: toplamSoru, uyeler, bekleyen: 0, aktif: null, sorular }
}

describe('kale kuşatması strateji + beceri motoru', () => {
  it('zamanlama barı merkezde 100 güç ve kritik isabet verir', () => {
    expect(mancinikKonumu(750)).toBe(100)
    expect(mancinikGucu(50)).toBe(100)
    expect(mancinikGucu(0)).toBe(0)
    expect(mancinikDerecesi(90).kritik).toBe(true)
    expect(mancinikDerecesi(90).carpan).toBeGreaterThan(mancinikDerecesi(70).carpan)
    expect(mancinikDerecesi(10).iska).toBe(true)
  })

  it('kılıç boşluk refleksi ve savunma kaya bloklama zamanlaması doğru puanlanır', () => {
    // Kalkan kapı ortasındayken (50) vuruş bloklanır (20), kenardayken (0 veya 100) tam güç (100)
    expect(kalkanKonumu(0)).toBe(50)
    expect(kilicGucu(50)).toBe(20)
    expect(kilicGucu(0)).toBe(100)
    expect(kilicGucu(100)).toBe(100)
    // Kaya mavi blok halkasındayken (76) tam güç (100), uzaktayken hafif blok (40)
    expect(kayaKonumu(0)).toBe(0)
    expect(blokGucu(76)).toBe(100)
    expect(blokGucu(10)).toBe(40)
  })

  it('kritik mancınık dış suru hızlı yıkar, savunma kalkanı hasarı keser ve onarır', () => {
    const tek = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 0, '3': 0 },
          hamleler: [{ takim: 1, hamle: 'mancinik', hedef: 2, guc_ort: 95, kritik: 10, otomatik: false, teselli: false, sayi: 10 }],
        },
      ]),
    )!
    const kalkanli = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 10, '3': 0 },
          hamleler: [
            { takim: 1, hamle: 'mancinik', hedef: 2, guc_ort: 95, kritik: 10, otomatik: false, teselli: false, sayi: 10 },
            { takim: 2, hamle: 'savunma', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 10 },
          ],
        },
      ]),
    )!
    expect(tek.kaleler[1].sonAlinan).toBeGreaterThan(kalkanli.kaleler[1].sonAlinan * 2)
    expect(kalkanli.kaleler[1].sonKalkan).toBeGreaterThan(0.5)
  })

  it('hücum, mancınık kuran rakibe baskın bonusu vurur ve kırık surda iç kaleye ekstra vurur', () => {
    const baskin = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 10 },
          hamleler: [
            { takim: 1, hamle: 'hucum', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 10 },
            { takim: 2, hamle: 'mancinik', hedef: 1, guc_ort: 70, kritik: 0, otomatik: false, teselli: false, sayi: 10 },
          ],
        },
      ], 2),
    )!
    expect(baskin.sonOlaylar.some((o) => o.saldiran === 1 && o.baskin)).toBe(true)
    expect(baskin.kaleler[1].sonAlinan).toBeGreaterThan(25)
  })

  it('mancınık sağlam sura ağır vurur, hücum sağlam sura takılır ama yıkık surda iç kaleye ağır vurur', () => {
    const suraMancinik = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 0 },
          hamleler: [{ takim: 1, hamle: 'mancinik', hedef: 2, guc_ort: 75, kritik: 0, otomatik: false, teselli: false, sayi: 10 }],
        },
      ], 2),
    )!
    const suraHucum = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 0 },
          hamleler: [{ takim: 1, hamle: 'hucum', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 10 }],
        },
      ], 2),
    )!
    expect(suraMancinik.kaleler[1].sonAlinan).toBeGreaterThan(suraHucum.kaleler[1].sonAlinan * 2)

    // Önce suru yık, sonra hücumla iç kaleye gir
    const yikikSuraHucum = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 0 },
          hamleler: [{ takim: 1, hamle: 'mancinik', hedef: 2, guc_ort: 95, kritik: 10, otomatik: false, teselli: false, sayi: 10 }],
        },
        {
          adim: 's2',
          dogru: { '1': 10, '2': 0 },
          hamleler: [{ takim: 1, hamle: 'hucum', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 10 }],
        },
      ], 2),
    )!
    expect(yikikSuraHucum.kaleler[1].sonAlinan).toBeGreaterThan(35)
  })

  it('3 takımda düşmüş kale direnişle kurtulabilir ve tek ayakta kalan erken fetih kazanır', () => {
    const tur = (adim: string, hamle: 'mancinik' | 'hucum') => ({
      adim,
      dogru: { '1': 10, '2': 0, '3': 0 },
      hamleler: [
        { takim: 1, hamle, hedef: 2, guc_ort: 95, kritik: hamle === 'mancinik' ? 10 : 0, otomatik: false, teselli: false, sayi: 10 },
      ],
    })
    const d = kaleKusatmaHesapla(
      bazOzet([
        tur('s1', 'mancinik'), // dış sur sıfırlanır
        tur('s2', 'hucum'), // iç kale 40 düşer
        tur('s3', 'hucum'), // 2. kale düşer
        {
          adim: 's4',
          dogru: { '1': 0, '2': 5, '3': 0 },
          hamleler: [{ takim: 2, hamle: 'savunma', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 5 }],
        },
      ], 3, 6),
    )!
    expect(d.kaleler[1].kurtardi).toBe(true)
    expect(d.kaleler[1].dustu).toBe(false)
    expect(d.kaleler[1].icKale).toBe(30)
  })

  it('kalabalık takım üye başına normalizasyon yüzünden avantaj sağlamaz', () => {
    const d = kaleKusatmaHesapla({
      takim_sayisi: 2,
      toplam_soru: 6,
      uyeler: { '1': 4, '2': 20 },
      bekleyen: 0,
      aktif: null,
      sorular: [
        {
          adim: 's1',
          dogru: { '1': 4, '2': 20 },
          hamleler: [
            { takim: 1, hamle: 'hucum', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 4 },
            { takim: 2, hamle: 'hucum', hedef: 1, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 20 },
          ],
        },
      ],
    })!
    expect(d.kaleler[0].sonVurus).toBe(d.kaleler[1].sonVurus)
  })
})
