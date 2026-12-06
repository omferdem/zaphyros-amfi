import { describe, expect, it } from 'vitest'
import { KURTULMA_ORANI, zirveSeviyesi, zombiHesapla, zombiSeviyesi, type ZombiSorusu } from './zombi'

function sorular(toplam: number, acilan: number): ZombiSorusu[] {
  return Array.from({ length: toplam }, (_, i) => ({ adim: `s${i}`, sira: i + 1, acildi: i < acilan }))
}
function sonuc(toplam: number, acilan: number, deger: (i: number) => 1 | 0 | -1): (1 | 0 | -1 | null)[] {
  return Array.from({ length: toplam }, (_, i) => (i < acilan ? deger(i) : null))
}

/** Doğruları soru boyunca eşit yayılmış, verilen başarı oranında oyuncu. */
function oranli(toplam: number, oran: number) {
  return sonuc(toplam, toplam, (i) => (Math.floor((i + 1) * oran + 1e-9) > Math.floor(i * oran + 1e-9) ? 1 : 0))
}
const durumu = (toplam: number, oran: number) => zombiHesapla(sorular(toplam, toplam), [{ ad: 'X', sonuc: oranli(toplam, oran) }])!.oyuncular[0].durum

describe('zombi sayısal hedefleri', () => {
  it('15-30 soruda %40 bilen yakalanır, %60 bilen kurtulur, %80 bilen zirveye çıkar', () => {
    for (const n of [15, 20, 30]) {
      expect(durumu(n, 0.4)).toBe('yakalandi')
      expect(durumu(n, 0.6)).toBe('canli')
      expect(durumu(n, 0.8)).toBe('zirve')
    }
  })
  it('üst üste 3 yanlış bir kat aşağı kaydırır', () => {
    const d = zombiHesapla(sorular(20, 6), [{ ad: 'A', sonuc: [1, 1, 1, 1, 0, 0, ...Array(14).fill(null)] }])!
    // 4 doğru = 2 kat; 2 yanlış kaydırmaz
    expect(d.oyuncular[0].seviye).toBe(2)
    const e = zombiHesapla(sorular(20, 7), [{ ad: 'A', sonuc: [1, 1, 1, 1, 0, 0, 0, ...Array(13).fill(null)] }])!
    expect(e.oyuncular[0].seviye).toBe(1)
  })
})

describe('zombi kaçışı', () => {
  it('zirve soru sayısının yüzde kırkı, 3-12 arasında', () => {
    expect(zirveSeviyesi(20)).toBe(8)
    expect(zirveSeviyesi(10)).toBe(4)
    expect(zirveSeviyesi(4)).toBe(3)
    expect(zirveSeviyesi(40)).toBe(12)
  })
  it('zombi sürüsü yavaş yavaş yükselir ve zirveye ulaşmaz', () => {
    expect(zombiSeviyesi(0, 20)).toBe(-2)
    expect(zombiSeviyesi(6, 20)).toBe(0)
    expect(zombiSeviyesi(20, 20)).toBeLessThan(zirveSeviyesi(20))
  })
  it('hep doğru bilen zirveye çıkar, hiç bilmeyen yakalanır', () => {
    const d = zombiHesapla(sorular(20, 20), [
      { ad: 'Ayşe', sonuc: sonuc(20, 20, () => 1) },
      { ad: 'Mehmet', sonuc: sonuc(20, 20, () => 0) },
    ])!
    expect(d.oyuncular[0].durum).toBe('zirve')
    expect(d.oyuncular[1].durum).toBe('yakalandi')
    expect(d.zirvede).toBe(1)
    expect(d.yakalanan).toBe(1)
    expect(d.bitti).toBe(true)
    expect(d.kazandi).toBe(false)
  })
  it('oyun sonunda sınıfın %60\'ı yakalanmadan kalırsa kazanılır', () => {
    // 10 kişi: 6'sı %80 bilir (zirve), 4'ü hiç bilmez (yakalanır) => kurtulan %60
    const oy = Array.from({ length: 10 }, (_, i) => ({ ad: `Ö${i}`, sonuc: i < 6 ? oranli(20, 0.8) : sonuc(20, 20, () => 0) }))
    const d = zombiHesapla(sorular(20, 20), oy)!
    expect(d.kurtulanOrani).toBeCloseTo(KURTULMA_ORANI)
    expect(d.kazandi).toBe(true)
    const az = zombiHesapla(sorular(20, 20), oy.map((o, i) => ({ ...o, sonuc: i < 5 ? oranli(20, 0.8) : sonuc(20, 20, () => 0) })))!
    expect(az.kurtulanOrani).toBeCloseTo(0.5)
    expect(az.kazandi).toBe(false)
  })
  it('oyun bitmeden, herkes zirveye çıkmadıkça kazanıldı denmez', () => {
    const d = zombiHesapla(sorular(20, 10), [{ ad: 'A', sonuc: sonuc(20, 10, () => 1) }, { ad: 'B', sonuc: sonuc(20, 10, () => 1) }])!
    expect(d.bitti).toBe(false)
    expect(d.kazandi).toBe(false)
  })
  it('oyun bitmeden zirvedekiler yetmediği sürece kazanıldı denmez; oynanmamış sorular sayılmaz', () => {
    const d = zombiHesapla(sorular(20, 5), [{ ad: 'A', sonuc: sonuc(20, 5, () => 1) }])!
    expect(d.oynanan).toBe(5)
    expect(d.bitti).toBe(false)
    expect(d.oyuncular[0].seviye).toBe(2)
    expect(d.kazandi).toBe(false)
  })
  it('soru yoksa durum yoktur; cevapsız öğrenci zombiye yakalanır', () => {
    expect(zombiHesapla([], [])).toBeNull()
    const d = zombiHesapla(sorular(20, 10), [{ ad: 'Sessiz', sonuc: sonuc(20, 10, () => -1) }])!
    expect(d.oyuncular[0].durum).toBe('yakalandi')
  })
  it('hızlı doğru adrenalin sıçraması (+1 tam kat) verir', () => {
    const normal = zombiHesapla(sorular(20, 1), [{ ad: 'A', sonuc: [1, ...Array(19).fill(null)], hizli: [0, ...Array(19).fill(0)] }])!
    const hizli = zombiHesapla(sorular(20, 1), [{ ad: 'B', sonuc: [1, ...Array(19).fill(null)], hizli: [1, ...Array(19).fill(0)] }])!
    expect(normal.oyuncular[0].seviye).toBe(0)
    expect(hizli.oyuncular[0].seviye).toBe(1)
    expect(hizli.oyuncular[0].adrenalin).toBe(true)
  })
  it('yakalanan oyuncu üst üste 2 doğruyla panzehir bulup oyuna döner', () => {
    // 6 yanlışla 6. soruda yakalanır (zombiSeviyesi(6) = 0 >= seviye 0), sonraki 2 doğruyla 8. soruda kurtulur
    const s = [0, 0, 0, 0, 0, 0, 1, 1, ...Array(12).fill(null)] as (1 | 0 | -1 | null)[]
    const yakali = zombiHesapla(sorular(20, 6), [{ ad: 'Ali', sonuc: s }])!
    expect(yakali.oyuncular[0].durum).toBe('yakalandi')
    const kurtuldu = zombiHesapla(sorular(20, 8), [{ ad: 'Ali', sonuc: s }])!
    expect(kurtuldu.oyuncular[0].durum).toBe('canli')
    expect(kurtuldu.oyuncular[0].panzehir).toBe(true)
    expect(kurtuldu.oyuncular[0].seviye).toBeGreaterThan(kurtuldu.zombiSeviyesi)
  })
})

describe('zombi becerisi: barikat ve kurtarma', () => {
  const tut = (b: 'barikat' | 'kurtarma') => ({ b, g: 100, o: false })
  const kacir = (b: 'barikat' | 'kurtarma') => ({ b, g: 0, o: false })

  it('beceri kaydı yoksa sonuçlar eskisiyle aynıdır', () => {
    const d = zombiHesapla(sorular(20, 10), [{ ad: 'A', sonuc: oranli(20, 0.6) }])!
    expect(d.barikatToplam).toBe(0)
    expect(d.sonBeceri).toBeNull()
    expect(d.kurtarilanSon).toBe(0)
  })

  it('yeterince oyuncunun barikatı tutarsa sürü yarım adım geride kalır, azsa kalmaz', () => {
    // 10 oyuncu: eşik 2. İki oyuncu 1. soruda barikatı tutturur
    const ad = (n: number) => ({ ad: `O${n}`, sonuc: [1, ...Array(19).fill(null)] as (1 | 0 | -1 | null)[] })
    const oyuncular = Array.from({ length: 10 }, (_, n) => ({ ...ad(n), atis: [n < 2 ? tut('barikat') : kacir('barikat'), ...Array(19).fill(null)] }))
    const d = zombiHesapla(sorular(20, 6), oyuncular)!
    const yok = zombiHesapla(sorular(20, 6), oyuncular.map((o) => ({ ...o, atis: undefined })))!
    expect(d.barikatToplam).toBe(1)
    // 6 soru, adım 3 (orta): barikatsız sürü 0. katta, barikatla 6 - 1,5 = 4,5 -> floor(1,5) = 1 kat geride kalır
    expect(zombiSeviyesi(6, 20, undefined, 'orta', 1)).toBeLessThan(zombiSeviyesi(6, 20))
    expect(d.zombiSeviyesi).toBeLessThanOrEqual(yok.zombiSeviyesi)
    const tek = oyuncular.map((o, n) => ({ ...o, atis: [n < 1 ? tut('barikat') : kacir('barikat'), ...Array(19).fill(null)] }))
    expect(zombiHesapla(sorular(20, 6), tek)!.barikatToplam).toBe(0)
  })

  it('kurtarma tutan arkadaşın yakalanan oyuncuyu oyuna döndürür ve oyunda yalnız bir kez kurtarır', () => {
    // Ali ilk 6 soruda yanlış yapıp 6. soruda yakalanır; Veli kurtarma sorusunu (7. soru) tutturur
    const ali = [0, 0, 0, 0, 0, 0, 0, ...Array(13).fill(null)] as (1 | 0 | -1 | null)[]
    const veli = [1, 1, 1, 1, 1, 1, 1, ...Array(13).fill(null)] as (1 | 0 | -1 | null)[]
    const atisVeli = [null, null, null, null, null, null, tut('kurtarma'), ...Array(13).fill(null)]
    const oncesi = zombiHesapla(sorular(20, 6), [{ ad: 'Ali', sonuc: ali }, { ad: 'Veli', sonuc: veli, atis: atisVeli }])!
    expect(oncesi.oyuncular[0].durum).toBe('yakalandi')
    const sonrasi = zombiHesapla(sorular(20, 7), [{ ad: 'Ali', sonuc: ali }, { ad: 'Veli', sonuc: veli, atis: atisVeli }])!
    expect(sonrasi.oyuncular[0].durum).toBe('canli')
    expect(sonrasi.oyuncular[0].kurtarildi).toBe(true)
    expect(sonrasi.kurtarilanSon).toBe(1)
    expect(sonrasi.sonBeceri).toBe('kurtarma')
    expect(sonrasi.oyuncular[0].seviye).toBeGreaterThan(sonrasi.zombiSeviyesi)
    // Tutmayan kurtarma kimseyi kurtarmaz; otomatik atış da sayılmaz
    const kacirdi = [null, null, null, null, null, null, kacir('kurtarma'), ...Array(13).fill(null)]
    expect(zombiHesapla(sorular(20, 7), [{ ad: 'Ali', sonuc: ali }, { ad: 'Veli', sonuc: veli, atis: kacirdi }])!.oyuncular[0].durum).toBe('yakalandi')
    const oto = [null, null, null, null, null, null, { b: 'kurtarma', g: 100, o: true }, ...Array(13).fill(null)]
    expect(zombiHesapla(sorular(20, 7), [{ ad: 'Ali', sonuc: ali }, { ad: 'Veli', sonuc: veli, atis: oto }])!.oyuncular[0].durum).toBe('yakalandi')
  })
})
