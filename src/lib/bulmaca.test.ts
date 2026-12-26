import { describe, expect, it } from 'vitest'
import { bulmacaKarnesi, karneCsv, adimMetni, ayikla, bulmacaAkisAdi, bulmacaAkisiMi, bulmacaOku, desen, haftaninKelimeleri, hedef, hucreleri, izgaraKur, izgaraSiniri, kelimeSonucu, kelimeYap, ozetle, sadelestir, satirlardanKelimeler, sinifBuldu } from './bulmaca'
import type { Soru } from './tipler'

const sozluk = 'akıl septisizm idealizm realizm rasyonalizm duyumculuk pragmatizm basiret tertullianus idea ilim sezgi'.split(' ').map((k) => ({ kelime: k, ipucu: `İpucu ${k.length}` }))
const rasgele = (t: number) => () => (t = (t * 16807) % 2147483647) / 2147483647

describe('kare bulmaca', () => {
  it('kelime büyük harfe çevrilir, şapka kalkar; tek kelime olmayan alınmaz', () => {
    expect(kelimeYap('Fârâbî')).toBe('FARABİ')
    expect(kelimeYap('ihtiyar')).toBe('İHTİYAR')
    expect(kelimeYap('Akıl.')).toBe('AKIL')
    for (const m of ['Rudolf Otto', '99', 'ab', 'İbn-i', '']) expect(kelimeYap(m)).toBeNull()
  })
  it('Türkçe klavyesi olmayan telefon da bilebilir', () => {
    expect(sadelestir('Septisizm')).toBe(sadelestir('SEPTISIZM'))
    expect(sadelestir(' fârâbî ')).toBe(sadelestir('Farabi'))
    expect(ozetle('Südûr')).toBe(ozetle('sudur'))
    expect(ozetle('akıl')).not.toBe(ozetle('akil et'))
  })
  it('ızgarada harfler çakışmaz, her kelime öncekilerden biriyle kesişir, yan yana yabancı kelime oluşmaz', () => {
    for (let t = 1; t <= 40; t++) {
      const z = izgaraKur(ayikla(sozluk), 10, rasgele(t))!
      expect(z.kelimeler.length).toBeGreaterThanOrEqual(8)
      expect(z.en).toBeLessThanOrEqual(17)
      expect(z.boy).toBeLessThanOrEqual(11)
      const harf = new Map<string, string>()
      z.kelimeler.forEach((k, i) => {
        let kesisen = 0
        for (const h of hucreleri(k)) {
          const a = `${h.x},${h.y}`
          if (harf.has(a)) {
            expect(harf.get(a)).toBe(h.harf)
            kesisen++
          }
          harf.set(a, h.harf)
        }
        if (i) expect(kesisen).toBeGreaterThan(0)
      })
      // Satır ve sütunlarda okunan her 2+ harflik dizi konan kelimelerden biridir
      const kelimeler = new Set(z.kelimeler.map((k) => k.kelime))
      for (const [a, b, al] of [[z.boy, z.en, (i: number, j: number) => harf.get(`${j},${i}`)], [z.en, z.boy, (i: number, j: number) => harf.get(`${i},${j}`)]] as const)
        for (let i = 0; i < a; i++)
          for (const parca of Array.from({ length: b }, (_, j) => al(i, j) ?? ' ').join('').split(' ')) if (parca.length > 1) expect(kelimeler.has(parca)).toBe(true)
    }
  })
  it('12 kelimeden fazlası da ızgara genişleyerek kurulur', () => {
    const genis = 'akıl septisizm idealizm realizm rasyonalizm duyumculuk pragmatizm basiret tertullianus idea ilim sezgi hikmet varlık mantık ahlak bilgi adalet irade kelam felsefe hakikat erdem vicdan'.split(' ').map((k) => ({ kelime: k, ipucu: `İpucu ${k.length}` }))
    const z = izgaraKur(ayikla(genis), 20, rasgele(7))!
    expect(z.kelimeler.length).toBeGreaterThan(12)
    const sinir = izgaraSiniri(20)
    expect(z.en).toBeLessThanOrEqual(sinir.en)
    expect(z.boy).toBeLessThanOrEqual(sinir.boy)
    expect(izgaraSiniri(12)).toEqual({ en: 17, boy: 11 })
  })

  it('kesişmeyen ya da az kelimede ızgara kurulmaz', () => {
    expect(izgaraKur(ayikla(sozluk).slice(0, 3), 8)).toBeNull()
    expect(izgaraKur(['AAA', 'BBB', 'CCC', 'DDD'].map((kelime) => ({ kelime, ipucu: 'x' })), 8)).toBeNull()
  })
  it('adım metni telefonda geri okunur, cevabı içermez, 300 harfi aşmaz', () => {
    const z = izgaraKur(ayikla(sozluk.map((k) => ({ ...k, ipucu: 'ü'.repeat(210) }))), 12, rasgele(3))!
    z.kelimeler.forEach((k, i) => {
      const soru = adimMetni(z, i)
      expect(soru.length).toBeLessThanOrEqual(300)
      expect(soru).not.toContain(k.kelime)
      const o = bulmacaOku({ tur: 'fikir', soru })!
      expect(o).toMatchObject({ no: k.no, yatay: k.yatay, desen: desen(z, i), ozet: ozetle(k.kelime) })
      expect(o.desen).toHaveLength(k.kelime.length)
      if (i) expect(o.desen).toMatch(/\p{Lu}/u)
    })
    expect(bulmacaOku({ tur: 'fikir', soru: 'Bugün ne öğrendin?' })).toBeNull()
  })
  it('kelimeler haftanın paketlerinden gelir, bulmaca paketi öne geçer', () => {
    const s = (paket: string, dogru: string, soru = 'İpucu') => ({ id: dogru, soru, dogru, yanlislar: ['x'], ek: { paket } }) as unknown as Soru
    const l = [s('6. hafta: Bilgi | Zapoot', 'İdea'), s('6. hafta: Bilgi | Kare bulmaca', 'Sezgi'), s('5. hafta: Ruh | Zapoot', 'Kalp'), s('6. hafta: Bilgi | Zapoot', 'Sezgi', 'Başka'), s('6. hafta: Bilgi | Zapoot', 'Realizm', 'Realizm nedir?')]
    expect(haftaninKelimeleri(l, 6).map((k) => k.kelime)).toEqual(['SEZGİ', 'İDEA'])
    expect(haftaninKelimeleri(l, null)).toHaveLength(3)
  })
  it('hocanın satırları okunur', () => {
    expect(satirlardanKelimeler('Akıl: Düşünme yetisi\n\nboş satır\nKalp = Gazap kuvvetinin merkezi')).toEqual([
      { kelime: 'AKIL', ipucu: 'Düşünme yetisi' },
      { kelime: 'KALP', ipucu: 'Gazap kuvvetinin merkezi' },
    ])
  })
  it('sonuç telefon başına sayılır; yarısı bilince açılır', () => {
    const k = [{ kisi: 'a', metin: 'akil' }, { kisi: 'a', metin: 'Akıl' }, { kisi: 'b', metin: 'ruh' }]
    expect(kelimeSonucu('AKIL', k)).toEqual({ yazan: 2, bilen: 1 })
    expect(sinifBuldu({ yazan: 2, bilen: 1 })).toBe(true)
    expect(sinifBuldu({ yazan: 3, bilen: 1 })).toBe(false)
    expect(sinifBuldu(undefined)).toBe(false)
    expect([hedef(0, 0), hedef(37, 20), hedef(5, 9)]).toEqual([1, 19, 5])
  })
  it('gizli akış durak sayılır: ders bulmaca açıkken biterse kalınan adıma dönülür', () => {
    const ad = bulmacaAkisAdi('o1', 5)
    expect(bulmacaAkisiMi(ad) && ad.startsWith('⚡ Durak ')).toBe(true)
    expect(bulmacaAkisiMi('⚡ Durak o1')).toBe(false)
  })

  it('cevabı veren ipucu elenir, sözcük arasına denk gelen harfler elemez', () => {
    expect(ayikla([{ kelime: 'Akıl', ipucu: 'İnsana hak ile bâtılı ayırması için verilen yeti' }])).toHaveLength(1)
    expect(ayikla([{ kelime: 'Akıl', ipucu: 'Aklın değil, akılcılığın kökü' }])).toHaveLength(0)
  })

  it('karne: kim kaç kelime bildi, hangi kelime ne kadar bilindi', () => {
    const c = (a: string, m: string, z: string) => ({ a, m, z })
    const k = bulmacaKarnesi(
      [{ id: 'a', kelime: 'KANT' }, { id: 'b', kelime: 'İDEALİZM' }],
      [
        { ad: 'Can', tam: 'Can Örnek', no: '3', cevaplar: [] },
        { ad: 'Ayşe', tam: 'Ayşe Örnek', no: '1', cevaplar: [c('a', 'hegel', '1'), c('a', 'kant', '3'), c('b', 'realizm', '5')] },
        { ad: 'Ece', tam: 'Ece Örnek', no: '2', cevaplar: [c('a', 'Kant', '2'), c('b', 'idealizm', '4'), c('baska', 'x', '9')] },
      ],
    )
    expect(k.katilan).toBe(2)
    expect(k.kisiler.map((s) => [s.ad, s.bilinen, s.deneme, s.hucreler])).toEqual([['Ece', 2, 2, [1, 1]], ['Ayşe', 1, 3, [2, 0]], ['Can', 0, 0, [null, null]]])
    expect(k.kelimeler[0]).toMatchObject({ yazan: 2, bilen: 2, bilenler: ['Ece', 'Ayşe'], yanlislar: [{ metin: 'HEGEL', n: 1 }] })
    expect(karneCsv(k).split('\n')).toEqual(['No;Ad Soyad;Bildiği;Deneme;KANT;İDEALİZM', '2;Ece Örnek;2;2;Doğru;Doğru', '1;Ayşe Örnek;1;3;Doğru;Yanlış', '3;Can Örnek;0;0;;'])
  })
})
