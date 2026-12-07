import { describe, expect, it } from 'vitest'
import { roketHedefi, roketHesapla } from './roket'
import { ejderhaHesapla, KAHRAMAN_CANI } from './ejderha'
import type { ZombiSorusu } from './zombi'

function sorular(toplam: number, acilan: number): ZombiSorusu[] {
  return Array.from({ length: toplam }, (_, i) => ({ adim: `s${i}`, sira: i + 1, acildi: i < acilan }))
}
function sonuc(toplam: number, acilan: number, deger: (i: number) => 1 | 0 | -1): (1 | 0 | -1 | null)[] {
  return Array.from({ length: toplam }, (_, i) => (i < acilan ? deger(i) : null))
}

describe('roket yarışı', () => {
  it('pist soru sayısı x 1 itki (orta), en az 8; kolayda 0,85, zorda 1,2 (simülasyonla ayarlı)', () => {
    expect(roketHedefi(20)).toBe(20)
    expect(roketHedefi(10)).toBe(10)
    expect(roketHedefi(2)).toBe(8)
    expect(roketHedefi(10, 'kolay')).toBe(9)
    expect(roketHedefi(10, 'zor')).toBe(12)
  })
  it('hiç kimse iki soruda bitiremez: en iyi oyuncu soru başına 3,75 itki alır', () => {
    // her soruda doğru, hızlı, mükemmel turbo; 3. sorudan seri bonusu (+0,5), 5. sorudan +1
    const sorular2 = sorular(4, 2)
    const d = roketHesapla(sorular2, [{ ad: 'A', sonuc: sonuc(4, 2, () => 1), hizli: [1, 1, 0, 0], atis: [{ b: null, g: 100, o: false }, { b: null, g: 100, o: false }] }])!
    expect(d.hedef).toBe(8)
    expect(d.oyuncular[0].ilerleme).toBe(5.5)
    expect(d.oyuncular[0].bitirdi).toBeNull()
  })
  it('seri: 3. doğruda +0,5, 5. doğruda +1; yanlış seriyi sıfırlar ve yarım itki götürür', () => {
    const seri = roketHesapla(sorular(10, 6), [{ ad: 'S', sonuc: sonuc(10, 6, () => 1) }])!
    // 1, 2, 3,5, 5, 7, 9
    expect(seri.oyuncular[0].ilerleme).toBe(9)
    expect(seri.oyuncular[0].seri).toBe(6)
    const kesik = roketHesapla(sorular(10, 5), [{ ad: 'K', sonuc: sonuc(10, 5, (i) => (i === 3 ? 0 : 1)) }])!
    // 1, 2, 3,5, 4. yanlış: 3, 5. arıza: 3 => seri 0
    expect(kesik.oyuncular[0].ilerleme).toBe(3)
    expect(kesik.oyuncular[0].seri).toBe(0)
    // ilerleme 0'ın altına inmez
    expect(roketHesapla(sorular(10, 1), [{ ad: 'Y', sonuc: sonuc(10, 1, () => 0) }])!.oyuncular[0].ilerleme).toBe(0)
  })
  it('yanlıştan sonraki ilk soruda roket motor arızası yapar: ilerlemez ama geri de gitmez', () => {
    const d = roketHesapla(sorular(10, 4), [{ ad: 'A', sonuc: sonuc(10, 4, (i) => (i === 1 ? 0 : 1)) }])!
    // doğru (1), yanlış (-0,5), arıza (0), doğru (+1) => 1,5
    expect(d.oyuncular[0].ilerleme).toBe(1.5)
    expect(d.oyuncular[0].ariza).toBe(false)
    const e = roketHesapla(sorular(10, 2), [{ ad: 'B', sonuc: sonuc(10, 2, (i) => (i === 1 ? 0 : 1)) }])!
    expect(e.oyuncular[0].ariza).toBe(true)
  })
  it('ilk bitiren birinci olur, bitirmeyenler ilerlemeye göre sıralanır', () => {
    const d = roketHesapla(sorular(20, 20), [
      { ad: 'Yavaş', sonuc: sonuc(20, 20, (i) => (i % 2 === 0 ? 1 : 0)) },
      { ad: 'Hızlı', sonuc: sonuc(20, 20, () => 1) },
      { ad: 'Orta', sonuc: sonuc(20, 20, (i) => (i < 8 ? 1 : 0)) },
    ])!
    expect(d.siralama.map((o) => o.ad)).toEqual(['Hızlı', 'Orta', 'Yavaş'])
    expect(d.oyuncular[2].bitirdi).toBeNull()
    // 1, 2, 3,5, 5, 7, 9, 11, 13, 15, 17, 19, 21: pist 20, 12. soruda biter
    expect(d.oyuncular[1].bitirdi).toBe(12)
    expect(d.bitirenler).toBe(1)
    expect(d.bitti).toBe(true)
  })
  it('soru yoksa durum yoktur; oynanmamış sorular sayılmaz', () => {
    expect(roketHesapla([], [])).toBeNull()
    const d = roketHesapla(sorular(20, 3), [{ ad: 'A', sonuc: sonuc(20, 3, () => 1) }])!
    expect(d.oyuncular[0].ilerleme).toBe(3.5)
    expect(d.bitti).toBe(false)
  })
})

describe('roket hızlı itki', () => {
  it('hızlı doğru +1 ek itki verir (soru başına en çok 1)', () => {
    const d = roketHesapla(sorular(10, 3), [{ ad: 'H', sonuc: sonuc(10, 3, () => 1), hizli: [1, 1, 0] }, { ad: 'Y', sonuc: sonuc(10, 3, () => 1) }])!
    // H: 2, 4, 5,5 (3. soruda seri +0,5); Y: 1, 2, 3,5
    expect(d.oyuncular[0].ilerleme).toBe(5.5)
    expect(d.oyuncular[1].ilerleme).toBe(3.5)
  })
})

describe('ejderha savaşı', () => {
  it('sınıf yeterince doğru bilirse ejderha yenilir', () => {
    const oy = Array.from({ length: 10 }, (_, i) => ({ ad: `K${i}`, sonuc: sonuc(20, 20, () => 1) }))
    const d = ejderhaHesapla(sorular(20, 20), oy)!
    expect(d.kazandi).toBe(true)
    expect(d.can).toBe(0)
    expect(d.bitti).toBe(true)
  })
  it('hiç bilmeyen kahramanlar üç yanlışta savaş dışı kalır', () => {
    const d = ejderhaHesapla(sorular(20, 5), [
      { ad: 'A', sonuc: sonuc(20, 5, () => 0) },
      { ad: 'B', sonuc: sonuc(20, 5, () => 1) },
    ])!
    expect(d.kahramanlar[0].dustu).toBe(KAHRAMAN_CANI)
    expect(d.kahramanlar[0].kalan).toBe(0)
    expect(d.kahramanlar[1].vurus).toBe(5)
    expect(d.ayakta).toBe(1)
    expect(d.kazandi).toBe(false)
    expect(d.bitti).toBe(false)
  })
  it('sınıf bilemezse oyun sonunda ejderha kazanır; oyuncu ya da soru yoksa durum yoktur', () => {
    const oy = Array.from({ length: 4 }, (_, i) => ({ ad: `K${i}`, sonuc: sonuc(20, 20, () => 0) }))
    const d = ejderhaHesapla(sorular(20, 20), oy)!
    expect(d.kazandi).toBe(false)
    expect(d.bitti).toBe(true)
    expect(d.ayakta).toBe(0)
    expect(ejderhaHesapla([], oy)).toBeNull()
    expect(ejderhaHesapla(sorular(5, 5), [])).toBeNull()
  })
})

import { arenaCani, arenaHesapla, ARENA_CANI } from './arena'
import { kuleHedefi, kuleHesapla } from './kule'

describe('son kalan arenası', () => {
  it('can soru sayısına bağlıdır: 10 soruda 4 yanlışla elenilir', () => {
    expect(arenaCani(10)).toBe(4)
    expect(arenaCani(3)).toBe(ARENA_CANI)
    const d = arenaHesapla(sorular(10, 10), [
      { ad: 'Güçlü', sonuc: sonuc(10, 10, () => 1) },
      { ad: 'Zayıf', sonuc: sonuc(10, 10, () => 0) },
      { ad: 'Orta', sonuc: sonuc(10, 10, (i) => (i % 2 === 0 ? 1 : 0)) },
    ])!
    expect(d.oyuncular[1].elendi).toBe(4)
    expect(d.oyuncular[2].elendi).toBe(8)
    expect(d.ayakta).toBe(1)
    expect(d.siralama[0].ad).toBe('Güçlü')
    expect(d.kazananlar.map((k) => k.ad)).toEqual(['Güçlü'])
    expect(d.bitti).toBe(true)
  })
  it('herkes aynı soruda elenirse kimse diriltilmez, kazanan ilan edilmez, son düşen ilk sıraya yazılır', () => {
    const d = arenaHesapla(sorular(10, 10), [
      { ad: 'A', sonuc: sonuc(10, 10, (i) => (i < 3 ? 1 : 0)) },
      { ad: 'B', sonuc: sonuc(10, 10, (i) => (i >= 3 && i < 6 ? 1 : 0)) },
    ])!
    expect(d.ayakta).toBe(0)
    expect(d.kimseKalmadi).toBe(true)
    expect(d.kazananlar).toEqual([])
    expect(d.sonDusen).not.toBeNull()
    expect(d.siralama[0]).toBe(d.sonDusen)
    expect(d.bitti).toBe(true)
    expect(arenaHesapla([], [])).toBeNull()
  })
  it('doğru oranı yüzde elliden düşükse ayakta kalsa da kazanan sayılmaz', () => {
    const d = arenaHesapla(sorular(10, 10), [{ ad: 'Tek', sonuc: sonuc(10, 10, (i) => (i < 4 ? 1 : 0)) }])!
    expect(d.oyuncular[0].elendi).not.toBeNull()
    const e = arenaHesapla(sorular(20, 20), [
      { ad: 'Yaşayan', sonuc: sonuc(20, 20, (i) => (i % 5 === 0 ? 0 : i % 2 === 0 ? 1 : 0)) },
      { ad: 'Öteki', sonuc: sonuc(20, 20, () => 0) },
    ])!
    expect(e.kazananlar.every((k) => k.dogru / e.oynanan >= 0.5)).toBe(true)
  })
  it('üst üste 3 doğru kalkan verir, sonraki yanlışı can gitmeden emer; son 2 soruda lav yükselir', () => {
    const kalkanli = arenaHesapla(sorular(10, 3), [
      { ad: 'Seri', sonuc: [1, 1, 1, null, null, null, null, null, null, null] },
      { ad: 'Rakip', sonuc: [1, 0, 1, null, null, null, null, null, null, null] },
    ])!
    expect(kalkanli.oyuncular[0].kalkan).toBe(true)
    expect(kalkanli.oyuncular[0].kalan).toBe(4)

    const kirdi = arenaHesapla(sorular(10, 4), [
      { ad: 'Seri', sonuc: [1, 1, 1, 0, null, null, null, null, null, null] },
      { ad: 'Rakip', sonuc: [1, 0, 1, 1, null, null, null, null, null, null] },
    ])!
    expect(kirdi.oyuncular[0].kalkan).toBe(false)
    expect(kirdi.oyuncular[0].kalkanKirdi).toBe(true)
    expect(kirdi.oyuncular[0].kalan).toBe(4)

    const sonTurlar = arenaHesapla(sorular(10, 8), [
      { ad: 'Seri', sonuc: sonuc(10, 8, () => 1) },
      { ad: 'Rakip', sonuc: sonuc(10, 8, () => 1) },
    ])!
    expect(sonTurlar.aniOlum).toBe(true)
  })
})

describe('kule yarışı', () => {
  it('hedef 5-14 arası ve üye başına doğruya göre sıralanır', () => {
    expect(kuleHedefi(20)).toBe(12)
    const d = kuleHesapla(
      [
        { takim: 1, uye: 10, dogru: 60 },
        { takim: 2, uye: 5, dogru: 40 },
        { takim: 3, uye: 8, dogru: 16 },
      ],
      6,
      20,
    )!
    expect(d.satirlar.find((s) => s.takim === 2)!.blok).toBe(8)
    expect(d.satirlar.find((s) => s.takim === 2)!.sira).toBe(1)
    expect(d.bitti).toBe(false)
    expect(d.kazanan).toBeNull()
  })
  it('hedefe ulaşan ya da sorular bitince kazanan belli olur; tek takımda oyun yok', () => {
    const d = kuleHesapla([{ takim: 1, uye: 2, dogru: 30 }, { takim: 2, uye: 2, dogru: 4 }], 12, 20)!
    expect(d.bitti).toBe(true)
    expect(d.kazanan).toBe(1)
    expect(kuleHesapla([{ takim: 1, uye: 2, dogru: 3 }], 3, 20)).toBeNull()
  })
})
