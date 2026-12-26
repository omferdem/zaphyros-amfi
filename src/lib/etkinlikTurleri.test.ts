import { describe, expect, it } from 'vitest'
import {
  barometreOrtalamasi,
  barometreSecenekleriKur,
  dizilimBasarisi,
  dogruSiralamaKur,
  dogruSiralamaYaz,
  eslestirmeOku,
  eslestirmeYaz,
  gelismisKip,
  pinAlaniTemizle,
  pinDogruMu,
  pinOku,
  pinOzetiHesapla,
  pinSecenekleriKur,
  pinYaz,
} from './etkinlikTurleri'

describe('etkinlikTurleri', () => {
  it('görsel pin koordinatlarını yazar, okur ve hedef alan içinde doğru/yanlış sayar', () => {
    const hedef = pinAlaniTemizle({ x: 20, y: 30, g: 25, yk: 30 })
    const s = pinSecenekleriKur('https://ornek.com/harita.jpg')
    expect(gelismisKip(s)).toBe('pin')
    const icerde = pinOku(pinYaz({ x: 32.4, y: 44.8 }))!
    const disarda = pinOku(pinYaz({ x: 80, y: 15 }))!
    expect(pinDogruMu(icerde, hedef)).toBe(true)
    expect(pinDogruMu(disarda, hedef)).toBe(false)
    expect(pinOku('bozuk')).toBeNull()

    const ozet = pinOzetiHesapla([pinYaz(icerde), pinYaz(disarda), 'gecersiz'], hedef)
    expect(ozet.dogru).toBe(1)
    expect(ozet.yanlis).toBe(1)
    expect(ozet.noktalar).toHaveLength(2)
  })

  it('görüş barometresi seçeneklerini ve ağırlıklı ortalamasını hesaplar', () => {
    const sec = barometreSecenekleriKur('Hiç katılmıyorum', 'Tamamen katılıyorum')
    expect(gelismisKip(sec)).toBe('barometre')
    expect(sec).toHaveLength(5)
    // 1 kişi "1", 0 kişi "2", 1 kişi "3", 2 kişi "4", 4 kişi "5" -> toplam 8, ağırlık = 1+3+8+20 = 32 -> ortalama 4.0
    const o = barometreOrtalamasi([1, 0, 1, 2, 4])
    expect(o.toplam).toBe(8)
    expect(o.ortalama).toBe(4)
    expect(o.yuzde).toBe(75)
  })

  it('kavram eşleştirme çiftlerini karıştırır, geri yazar ve öğrenci başarı oranını ölçer', () => {
    const giris = 'İbn Sina = Şifa\nGazali = Tehafüt\nİbn Rüşd = Faslül Makal'
    const sonuc = eslestirmeOku(giris, () => 0.2)
    expect(sonuc.hata).toBeNull()
    expect(gelismisKip(sonuc.secenekler)).toBe('eslestir')
    // Karıştırıldığı için özdeş sıra [0,1,2] olmamalı
    expect(sonuc.dogruSira).not.toEqual([0, 1, 2])
    expect(eslestirmeYaz(sonuc.secenekler, sonuc.dogruSira)).toBe(giris)

    const dogruMetin = sonuc.dogruSira.join(',')
    const kismi = [sonuc.dogruSira[0], sonuc.dogruSira[2], sonuc.dogruSira[1]].join(',')
    const basari = dizilimBasarisi(
      [
        { o: dogruMetin, n: 5 },
        { o: kismi, n: 3 },
      ],
      sonuc.dogruSira,
    )
    expect(basari.toplamKisi).toBe(8)
    expect(basari.tamDogru).toBe(5)
    expect(basari.maddeDogru).toEqual([8, 5, 5])
  })

  it('doğru sıralama maddelerini karıştırır ve orijinal doğru sırayı geri çözer', () => {
    const orijinal = [{ ad: 'Kindi' }, { ad: 'Farabi' }, { ad: 'İbn Sina' }, { ad: 'İbn Rüşd' }]
    const kur = dogruSiralamaKur(orijinal, () => 0.3)
    expect(gelismisKip(kur.secenekler)).toBe('dogru_sira')
    expect(kur.dogruSira).not.toEqual([0, 1, 2, 3])
    expect(dogruSiralamaYaz(kur.secenekler, kur.dogruSira)).toBe('Kindi\nFarabi\nİbn Sina\nİbn Rüşd')
  })
})
