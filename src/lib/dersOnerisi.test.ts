import { describe, expect, it } from 'vitest'
import { akisDugmeAdi, akisDurumu, akisIlerlemeleri, dersYeri, bosHaftalar, dersOnerisi, gundenBeri, takvimHaftasi, type OneriOturumu } from './dersOnerisi'

const akislar = [
  { id: 'a', ad: '1. hafta: Giriş' },
  { id: 'b', ad: '2. hafta: Bilgi' },
  { id: 'c', ad: '3. hafta: Varlık' },
]
const o = (e: Partial<OneriOturumu>): OneriOturumu => ({ basladi: '2026-12-15T09:00:00Z', lesson_id: null, hafta_no: null, sira: null, toplam: 0, ...e })
const temel = { akislar, donemBaslangici: '2026-10-18', yoklamaSayisi: 15, bugun: new Date(2026, 11, 23) }

describe('akış ilerlemesi', () => {
  it('en yeni adımlı oturumu alır; adımı bilinmeyen oturum eskisini örtmez, açılmamış akış yoktur', () => {
    const m = akisIlerlemeleri([
      o({ basladi: '2026-12-01T09:00:00Z', lesson_id: 'a', sira: 9, toplam: 9 }),
      o({ basladi: '2026-12-08T09:00:00Z', lesson_id: 'b', sira: 3, toplam: 9 }),
      o({ basladi: '2026-12-15T09:00:00Z', lesson_id: 'b', sira: 6, toplam: 9 }),
      o({ basladi: '2026-12-16T09:00:00Z', lesson_id: 'b' }),
    ])
    expect(m.get('a')).toEqual({ sira: 9, toplam: 9, durum: 'bitti' })
    expect(m.get('b')).toEqual({ sira: 6, toplam: 9, durum: 'yarim' })
    expect(m.has('c')).toBe(false)
  })
})

describe('deneme kaldığı yeri belirlemez', () => {
  const ders = o({ basladi: '2026-12-09T09:00:00Z', bitti: '2026-12-09T10:30:00Z', lesson_id: 'b', sira: 15, toplam: 53, katilan: 40 })
  const deneme = o({ basladi: '2026-12-16T19:00:00Z', bitti: '2026-12-16T19:20:00Z', lesson_id: 'b', sira: 51, toplam: 53, katilan: 0 })
  it('katılımlı dersin adımı geçerlidir', () => {
    expect(akisIlerlemeleri([ders, deneme]).get('b')).toMatchObject({ sira: 15, durum: 'yarim' })
    expect(dersOnerisi({ ...temel, oturumlar: [ders, deneme] })).toMatchObject({ akisId: 'b', neden: 'yarim', sira: 15 })
  })
  it('yalnız deneme varsa akış hiç açılmamış gibidir', () => {
    expect(akisIlerlemeleri([deneme]).has('b')).toBe(false)
  })
  it('açık oturum deneme sayılmaz, katılımı bilinmeyen de', () => {
    expect(akisIlerlemeleri([ders, { ...deneme, bitti: null }]).get('b')?.sira).toBe(51)
    expect(akisIlerlemeleri([ders, { ...deneme, katilan: undefined }]).get('b')?.sira).toBe(51)
  })
})

describe('ders önerisi', () => {
  it('hiç ders yoksa ilk akış', () => {
    expect(dersOnerisi({ ...temel, oturumlar: [] })).toEqual({ akisId: 'a', akisAd: '1. hafta: Giriş', yoklamaHaftasi: 10, neden: 'ilk' })
  })
  it('yarım akış kaldığı yerden sürer', () => {
    const r = dersOnerisi({ ...temel, oturumlar: [o({ lesson_id: 'b', sira: 21, toplam: 41 })] })
    expect(r).toMatchObject({ akisId: 'b', neden: 'yarim', sira: 21, toplam: 41 })
  })
  it('biten akıştan sonra sıradaki akış; son akış da bittiyse akış önerilmez', () => {
    expect(dersOnerisi({ ...temel, oturumlar: [o({ lesson_id: 'b', sira: 41, toplam: 41 })] })).toMatchObject({ akisId: 'c', neden: 'siradaki' })
    expect(dersOnerisi({ ...temel, oturumlar: [o({ lesson_id: 'c', sira: 5, toplam: 5 })] })).toMatchObject({ akisId: null, neden: 'bitti', yoklamaHaftasi: 10 })
  })
  it('açılıp ilerlenmemiş akış baştan önerilir', () => {
    expect(dersOnerisi({ ...temel, oturumlar: [o({ lesson_id: 'b', sira: 1, toplam: 41 })] })).toMatchObject({ akisId: 'b', neden: 'bastan' })
    expect(dersOnerisi({ ...temel, oturumlar: [o({ lesson_id: 'b' })] })).toMatchObject({ akisId: 'b', neden: 'bastan' })
  })
  it('en yeni akışlı oturuma bakar; akışsız ve listede olmayan (gizli) akışlı oturum atlanır', () => {
    const r = dersOnerisi({
      ...temel,
      oturumlar: [
        o({ basladi: '2026-12-01T09:00:00Z', lesson_id: 'a', sira: 3, toplam: 9 }),
        o({ basladi: '2026-12-08T09:00:00Z', lesson_id: 'b', sira: 3, toplam: 9 }),
        o({ basladi: '2026-12-15T09:00:00Z' }),
        o({ basladi: '2026-12-16T09:00:00Z', lesson_id: 'zapoot', sira: 3, toplam: 9 }),
      ],
    })
    expect(r.akisId).toBe('b')
  })
  it('kimsenin katılmadığı bitmiş oturum denemedir; açık oturum deneme sayılmaz', () => {
    const ders = o({ lesson_id: 'b', sira: 21, toplam: 41, katilan: 45 })
    const deneme = o({ basladi: '2026-12-16T19:00:00Z', lesson_id: 'c', sira: 51, toplam: 53, katilan: 0, bitti: '2026-12-16T20:00:00Z' })
    expect(dersOnerisi({ ...temel, oturumlar: [deneme, ders] }).akisId).toBe('b')
    expect(dersOnerisi({ ...temel, oturumlar: [deneme] })).toMatchObject({ akisId: 'a', neden: 'ilk' })
    expect(dersOnerisi({ ...temel, oturumlar: [{ ...deneme, bitti: null }, ders] }).akisId).toBe('c')
  })
  it('dolu hafta: ilk boş hafta', () => {
    expect(dersOnerisi({ ...temel, oturumlar: [o({ hafta_no: 10 }), o({ hafta_no: 1 })] }).yoklamaHaftasi).toBe(2)
  })
  it('kimsenin katılmadığı bitmiş deneme haftayı doldurmaz; açık ders ve katılımlı ders doldurur', () => {
    const bitti = '2026-12-23T18:31:27Z'
    expect(bosHaftalar([{ hafta_no: 1, bitti, attendance: [{ count: 0 }], session_players: [{ count: 0 }] }], 2)).toEqual([1, 2])
    expect(bosHaftalar([{ hafta_no: 1, bitti: null, attendance: [{ count: 0 }], session_players: [] }], 2)).toEqual([2])
    expect(bosHaftalar([{ hafta_no: 1, bitti, attendance: [{ count: 0 }], session_players: [{ count: 3 }] }], 2)).toEqual([2])
    expect(bosHaftalar([{ hafta_no: 1, bitti, katilan: 37 }], 2)).toEqual([2])
    expect(dersOnerisi({ ...temel, oturumlar: [o({ hafta_no: 10, bitti, katilan: 0 })] }).yoklamaHaftasi).toBe(10)
  })
  it('dönem dışı: başlamamış ya da bitmiş dönemde ilk boş hafta; hepsi doluysa null', () => {
    expect(dersOnerisi({ ...temel, donemBaslangici: '2027-10-18', oturumlar: [] }).yoklamaHaftasi).toBe(1)
    expect(dersOnerisi({ ...temel, donemBaslangici: '2025-10-18', oturumlar: [o({ hafta_no: 1 })] }).yoklamaHaftasi).toBe(2)
    expect(dersOnerisi({ ...temel, yoklamaSayisi: 2, oturumlar: [o({ hafta_no: 1 }), o({ hafta_no: 2 })] }).yoklamaHaftasi).toBeNull()
  })
  it('birim "ders" ise takvim haftası değil sıradaki boş ders', () => {
    expect(dersOnerisi({ ...temel, birim: 'ders', yoklamaSayisi: 30, oturumlar: [o({ hafta_no: 1 })] }).yoklamaHaftasi).toBe(2)
  })
  it('akış numarası yoklama haftasını etkilemez', () => {
    expect(dersOnerisi({ ...temel, oturumlar: [o({ lesson_id: 'a', sira: 9, toplam: 9 })] })).toMatchObject({ akisAd: '2. hafta: Bilgi', yoklamaHaftasi: 10 })
  })
  it('akış yoksa yalnız hafta önerilir', () => {
    expect(dersOnerisi({ ...temel, akislar: [], oturumlar: [] })).toEqual({ akisId: null, akisAd: null, yoklamaHaftasi: 10, neden: 'akis-yok' })
  })
})

describe('yardımcılar', () => {
  it('takvim haftası gün sınırında değişir', () => {
    expect(takvimHaftasi('2026-10-18', new Date(2026, 9, 18, 23, 59))).toBe(1)
    expect(takvimHaftasi('2026-10-18', new Date(2026, 9, 24, 23))).toBe(1)
    expect(takvimHaftasi('2026-10-18', new Date(2026, 9, 25, 0, 5))).toBe(2)
    expect(takvimHaftasi('2026-10-18', new Date(2026, 9, 17))).toBeLessThan(1)
  })
  it('akış durumu, boş haftalar, adlar', () => {
    expect([akisDurumu({ sira: 1, toplam: 1 }), akisDurumu({ sira: 1, toplam: 3 }), akisDurumu({ sira: 2, toplam: 3 }), akisDurumu({ sira: null, toplam: 3 })]).toEqual(['bitti', 'baslamadi', 'yarim', 'baslamadi'])
    expect(bosHaftalar([{ hafta_no: 2 }, { hafta_no: null }], 3)).toEqual([1, 3])
    expect(akisDugmeAdi('7. hafta: Varlık meselesi')).toBe('7. hafta, Varlık meselesi')
    expect(akisDugmeAdi('Geocaching')).toBe('Geocaching')
    expect(gundenBeri('2026-12-16T12:00:00Z')).toBe("16 Aralık'tan")
  })
})

describe('arşivlenmiş akış', () => {
  const akislar = [
    { id: 'a5', ad: '5. hafta: Ruh' },
    { id: 'y6', ad: '6. hafta: Bilgi (yeni içerik)' },
    { id: 'a8', ad: '8. hafta: Değer' },
    { id: 'e6', ad: '6. hafta: Bilgi (Arşiv)' },
  ]
  const oner = (lesson_id: string, sira: number) =>
    dersOnerisi({ akislar, donemBaslangici: null, yoklamaSayisi: 15, oturumlar: [{ basladi: '2026-12-01T09:00:00Z', lesson_id, hafta_no: 1, sira, toplam: 9 }] })
  it('yarım kaldıysa sürdürülür', () => expect(oner('e6', 4)).toMatchObject({ akisId: 'e6', neden: 'yarim' }))
  it('bittiyse yerine gelen haftanın sonrakisi önerilir', () => expect(oner('e6', 9).akisId).toBe('a8'))
  it('ilerlenmemişse yerine gelen akış önerilir', () => expect(oner('e6', 1).akisId).toBe('y6'))
  it('son canlı akıştan sonra arşive geçilmez', () => expect(oner('a8', 9).neden).toBe('bitti'))
})

describe('dersYeri', () => {
  const donus = { lesson_id: 'ders', aktif_adim: 'a22', ad: null }
  it('oyun sürerken biten derste oyundan önceki adımı verir', () => {
    expect(dersYeri({ lesson_id: 'oyun', aktif_adim: 's1', donus, lessons: { ad: '⚡ Paket' } })).toEqual({ lesson_id: 'ders', aktif_adim: 'a22' })
  })
  it('derse dönülmüşse eski dönüş notuna bakmaz', () => {
    expect(dersYeri({ lesson_id: 'ders', aktif_adim: 'a30', donus, lessons: { ad: '8. hafta' } })).toEqual({ lesson_id: 'ders', aktif_adim: 'a30' })
  })
  it('notu olmayan prova oturumu olduğu gibi kalır', () => {
    expect(dersYeri({ lesson_id: 'oyun', aktif_adim: 's1', donus: null, lessons: { ad: '⚡ Prova' } })).toEqual({ lesson_id: 'oyun', aktif_adim: 's1' })
  })
})
