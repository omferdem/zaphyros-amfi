import { describe, expect, it } from 'vitest'
import { blokGucu, hasarTavani, isyanEsigi, kaleBittiMi, kaleCanlari, kaleKusatmaHesapla, kalkanKonumu, kayaKonumu, kilicGucu, mancinikDerecesi, mancinikGucu, mancinikKonumu, type KaleKusatmaOzeti } from './kaleKusatma'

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
          hamleler: [{ takim: 1, hamle: 'mancinik', hedef: 2, guc_ort: 95, kritik: 10, otomatik: false, teselli: false, sayi: 1 }],
        },
      ]),
    )!
    const kalkanli = kaleKusatmaHesapla(
      bazOzet([
        {
          adim: 's1',
          dogru: { '1': 10, '2': 10, '3': 0 },
          hamleler: [
            { takim: 1, hamle: 'mancinik', hedef: 2, guc_ort: 95, kritik: 10, otomatik: false, teselli: false, sayi: 1 },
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
            { takim: 1, hamle: 'hucum', hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 2 },
            { takim: 2, hamle: 'mancinik', hedef: 1, guc_ort: 70, kritik: 0, otomatik: false, teselli: false, sayi: 2 },
          ],
        },
      ], 2, 30),
    )!
    expect(baskin.sonOlaylar.some((o) => o.saldiran === 1 && o.baskin)).toBe(true)
    expect(baskin.kaleler[1].sonAlinan).toBeGreaterThan(4)
  })

  it('mancınık sağlam sura ağır vurur, hücum sağlam sura takılır ama yıkık surda iç kaleye ağır vurur', () => {
    const hamle = (hamleTuru: 'mancinik' | 'hucum', guc: number, kritik = 0) => ({
      adim: `s${Math.random()}`,
      dogru: { '1': 10, '2': 0 },
      hamleler: [{ takim: 1, hamle: hamleTuru, hedef: 2, guc_ort: guc, kritik, otomatik: false, teselli: false, sayi: 2 }],
    })
    const suraMancinik = kaleKusatmaHesapla(bazOzet([hamle('mancinik', 75)], 2, 30))!
    const suraHucum = kaleKusatmaHesapla(bazOzet([hamle('hucum', 100)], 2, 30))!
    expect(suraMancinik.kaleler[1].sonAlinan).toBeGreaterThan(suraHucum.kaleler[1].sonAlinan * 2)

    // Önce suru yık (tek soruda tavan kadar hasar vurulabilir), sonra hücumla iç kaleye gir
    const suruYik = Array.from({ length: 10 }, () => ({ ...hamle('mancinik', 95, 10), hamleler: [{ takim: 1, hamle: 'mancinik' as const, hedef: 2, guc_ort: 95, kritik: 10, otomatik: false, teselli: false, sayi: 10 }] }))
    const yikikSuraHucum = kaleKusatmaHesapla(bazOzet([...suruYik, hamle('hucum', 100)], 2, 30))!
    expect(yikikSuraHucum.kaleler[1].sur).toBe(0)
    expect(yikikSuraHucum.kaleler[1].sonAlinan).toBeGreaterThan(suraHucum.kaleler[1].sonAlinan * 2)
  })

  it('kale canı soru sayısına göre ölçeklenir ve sınırlıdır', () => {
    expect(kaleCanlari(5).toplam).toBe(60)
    expect(kaleCanlari(10).toplam).toBe(60)
    expect(kaleCanlari(20).toplam).toBe(120)
    expect(kaleCanlari(40).toplam).toBe(240)
    expect(kaleCanlari(100).toplam).toBe(240)
    expect(kaleCanlari(20).sur + kaleCanlari(20).icKale).toBe(120)
    // tek soruda alınabilecek hasar toplam canın %12'sini geçmez
    for (const n of [5, 10, 20, 40, 100]) expect(hasarTavani(n)).toBeLessThanOrEqual(kaleCanlari(n).toplam * 0.12 + 1e-9)
  })

  it('bütün takımlar tek kaleye vursa da kale soruların %60 ından önce düşmez (10, 20, 40 soru)', () => {
    for (const n of [10, 20, 40]) {
      let dustuTur = 0
      for (let tur = 1; tur <= n && !dustuTur; tur++) {
        const sorular = Array.from({ length: tur }, (_, i) => ({
          adim: `s${i}`,
          dogru: { '1': 10, '2': 0, '3': 10, '4': 10 },
          hamleler: [1, 3, 4].map((takim) => ({ takim, hamle: 'mancinik' as const, hedef: 2, guc_ort: 100, kritik: 10, otomatik: false, teselli: false, sayi: 10 })),
        }))
        const d = kaleKusatmaHesapla(bazOzet(sorular, 4, n))!
        if (d.kaleler[1].dustu) dustuTur = tur
      }
      // Kısa oyunda hiç düşmeyebilir (0): kabul; düşerse en az soruların %60'ı geçmiş olmalı
      if (dustuTur) expect(dustuTur).toBeGreaterThanOrEqual(Math.ceil(n * 0.6))
    }
  })

  it('iki takımlı oyunda biri düşünce oyun biter; üç takımda düşen elenmiş sayılır', () => {
    expect(kaleBittiMi(2, false, 3, 20)).toBe(true)
    expect(kaleBittiMi(null, true, 3, 20)).toBe(true)
    expect(kaleBittiMi(null, false, 20, 20)).toBe(true)
    expect(kaleBittiMi(null, false, 5, 20)).toBe(false)
    expect(kaleBittiMi(null, false, 0, 0)).toBe(false)
  })

  it('3 takımda düşmüş kale, kalan sorunun %40 ı kadar katılımla isyan eder: iç kale yarı canla döner, sur kapalı kalır, en çok bir kez', () => {
    const N = 30
    const saldiri = (i: number) => ({
      adim: `s${i}`,
      dogru: { '1': 10, '2': 0, '3': 0 },
      hamleler: [{ takim: 1, hamle: 'mancinik' as const, hedef: 2, guc_ort: 100, kritik: 10, otomatik: false, teselli: false, sayi: 10 }],
    })
    const direnis = (i: number) => ({
      adim: `d${i}`,
      dogru: { '1': 0, '2': 10, '3': 0 },
      hamleler: [{ takim: 2, hamle: 'savunma' as const, hedef: 2, guc_ort: 100, kritik: 0, otomatik: false, teselli: false, sayi: 10 }],
    })
    // 2. takım düşene kadar saldırı (kaç soruda düştüğü hesaptan çıkar), sonra düşmüş takım savunma hamlesi yapar
    const dusene: ReturnType<typeof saldiri>[] = []
    let once = kaleKusatmaHesapla(bazOzet([], 3, N))!
    while (!once.kaleler[1].dustu && dusene.length < N) {
      dusene.push(saldiri(dusene.length))
      once = kaleKusatmaHesapla(bazOzet(dusene, 3, N))!
    }
    expect(once.kaleler[1].dustu).toBe(true)
    expect(dusene.length).toBeGreaterThanOrEqual(Math.ceil(N * 0.6))
    const esik = isyanEsigi(N, dusene.length - 1)
    expect(once.kaleler[1].direnisEsik).toBeCloseTo(esik, 5)
    const gerekli = Math.ceil(esik)
    const erken = kaleKusatmaHesapla(bazOzet([...dusene, ...Array.from({ length: gerekli - 1 }, (_, i) => direnis(i))], 3, N))!
    expect(erken.kaleler[1].dustu).toBe(true)
    const isyan = kaleKusatmaHesapla(bazOzet([...dusene, ...Array.from({ length: gerekli }, (_, i) => direnis(i))], 3, N))!
    expect(isyan.kaleler[1].kurtardi).toBe(true)
    expect(isyan.kaleler[1].dustu).toBe(false)
    expect(isyan.kaleler[1].sur).toBe(0)
    expect(isyan.kaleler[1].icKale).toBe(Math.round(kaleCanlari(N).icKale / 2))
    expect(isyan.kaleler[1].isyanKullandi).toBe(true)
    expect(isyan.turOzeti).toContain('İSYAN')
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
