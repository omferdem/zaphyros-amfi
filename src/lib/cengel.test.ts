import { describe, expect, it } from 'vitest'
import { ayikla, izgaraKur } from './bulmaca'
import { cengelAdimMetni, cengelDesen, cengelDogruMu, cengelDurumuKur, cengelMi, cengelModSuresi, cengelModuMu, cengelSiralama, rastgeleKapaliHucre, type CengelCozum } from './cengel'

const sozluk = 'akıl septisizm idealizm realizm rasyonalizm duyumculuk pragmatizm basiret idea ilim sezgi hikmet'.split(' ').map((k) => ({ kelime: k, ipucu: `Kavram ${k.length}` }))
const rasgele = (t: number) => () => (t = (t * 16807) % 2147483647) / 2147483647

describe('serbest çengel bulmaca', () => {
  it('mod adı ve süre ayrıştırılır; adım metni çengel olarak tanınır', () => {
    expect(cengelModuMu('cengel:300')).toBe(true)
    expect(cengelModuMu('45')).toBe(false)
    expect(cengelModSuresi('cengel:480')).toBe(480)
    expect(cengelModSuresi('cengel:bozuk')).toBe(300)
    const z = izgaraKur(ayikla(sozluk), 8, rasgele(5))!
    const metin = cengelAdimMetni(z, 300)
    expect(cengelMi({ tur: 'fikir', soru: metin })).toBe(true)
    expect(cengelMi({ tur: 'fikir', soru: '🧩 Kare bulmaca\n...' })).toBe(false)
  })

  it('telefona giden durumda cevap kelimesi yer almaz; çözülen kelimenin harfleri kesişenlerde açılır', () => {
    const z = izgaraKur(ayikla(sozluk), 8, rasgele(5))!
    const cozulen = new Map<number, CengelCozum>([[0, { kisi: 'Ayşe', cihaz: 'c1', z: 10 }]])
    const durum = cengelDurumuKur('adim-1', z, cozulen, new Map(), false, 240)
    const json = JSON.stringify(durum)
    // İkinci (çözülmemiş) kelimenin kendisi payload'da geçmez
    expect(json).not.toContain(z.kelimeler[1].kelime)
    expect(durum.kelimeler[0].cozuldu).toBe(true)
    expect(durum.kelimeler[0].cozen).toBe('Ayşe')
    expect(cengelDesen(durum.kelimeler[0], durum.acikHarfler)).toBe(z.kelimeler[0].kelime)
    // İlk kelimeyle kesişen en az bir başka kelimede açık harf görünür
    const digerDesenler = durum.kelimeler.slice(1).map((k) => cengelDesen(k, durum.acikHarfler))
    expect(digerDesenler.some((d) => /\p{Lu}/u.test(d))).toBe(true)
  })

  it('sıralama en çok çözeni öne alır, eşitlikte erken çözen öndedir', () => {
    const cozulen = new Map<number, CengelCozum>([
      [0, { kisi: 'Ali', cihaz: 'a', z: 100 }],
      [1, { kisi: 'Ece', cihaz: 'e', z: 120 }],
      [2, { kisi: 'Ali', cihaz: 'a', z: 200 }],
      [3, { kisi: 'Ece', cihaz: 'e', z: 150 }],
      [4, { kisi: 'Can', cihaz: 'c', z: 50 }],
    ])
    expect(cengelSiralama(cozulen).map((s) => [s.ad, s.sayi])).toEqual([
      ['Ece', 2],
      ['Ali', 2],
      ['Can', 1],
    ])
  })

  it('rastgele kapalı hücre açılmamış bir harf döner, hepsi açılınca null döner', () => {
    const z = izgaraKur(ayikla(sozluk), 6, rasgele(2))!
    const durum = cengelDurumuKur('a', z, new Map(), new Map(), false, 180)
    const h = rastgeleKapaliHucre(z, durum.acikHarfler, rasgele(9))
    expect(h).not.toBeNull()
    expect(h!.harf).toMatch(/^\p{Lu}$/u)
    const bitmis = cengelDurumuKur('a', z, new Map(), new Map(), true, 0)
    expect(rastgeleKapaliHucre(z, bitmis.acikHarfler)).toBeNull()
    expect(cengelDogruMu('Fârâbî', 'farabi')).toBe(true)
  })
})
