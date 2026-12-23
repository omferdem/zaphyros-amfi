import { describe, expect, it } from 'vitest'
import { adaEkle, boyutYazisi, cakisanlar, fotoYolu, kopyaKimligi, kopyalanacakSorular, kopyaPlani, soruSatirlari } from './haftaKopya'
import { arsivMi, paketleriSirala } from './gecis'
import { haftayaGoreSirala } from './haftaSirasi'
import { paketleriGrupla } from './paket'
import type { Akis, Soru } from './tipler'

const akis = (id: string, ad: string, sira: number): Akis => ({ id, ad, sira, subject_id: 'h', olusturuldu: '' })
const soru = (id: string, paket: string): Soru => ({ id, subject_id: 'k', soru: id, dogru: 'a', yanlislar: ['b'], sure_sn: 20, ek: { paket }, olusturuldu: id })
const hedef = [akis('1', '5. hafta: Ruh', 5), akis('2', '6. hafta: Bilgi', 6), akis('3', '6. hafta: Eski (Arşiv)', 9)]

describe('kopya kimliği', () => {
  it('aynı girdide aynı, hedef ya da kaynak değişince farklıdır ve UUID biçimindedir', () => {
    const a = kopyaKimligi('h', 'x')
    expect(a).toBe(kopyaKimligi('h', 'x'))
    expect(new Set([a, kopyaKimligi('h2', 'x'), kopyaKimligi('h', 'y')]).size).toBe(3)
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})

describe('kopya planı', () => {
  it('hafta yoksa adı aynen girer', () => {
    expect(kopyaPlani({ ad: '7. hafta: Değer' }, hedef, 'yanina')).toEqual({ ad: '7. hafta: Değer', sira: null, arsivlenecek: [] })
  })
  it('yanına ekle: adına (yeni) gelir, eski akışa dokunulmaz', () => {
    expect(kopyaPlani({ ad: '6. hafta: Bilgi' }, hedef, 'yanina')).toEqual({ ad: '6. hafta: Bilgi (yeni)', sira: 6, arsivlenecek: [] })
  })
  it('yerine geçsin: eski akış Arşiv ekiyle sona gider, arşivdeki yeniden arşivlenmez', () => {
    expect(kopyaPlani({ ad: '6. hafta: Yeni bilgi' }, hedef, 'yerine')).toEqual({ ad: '6. hafta: Yeni bilgi', sira: 6, arsivlenecek: [{ id: '2', ad: '6. hafta: Bilgi (Arşiv)', sira: 10 }] })
  })
  it('arşivlenmiş akış çakışma sayılmaz ve hafta sıralamasında haftasına dönmez', () => {
    expect(cakisanlar({ ad: '6. hafta: x' }, [hedef[2]])).toEqual([])
    expect(haftayaGoreSirala([hedef[0], hedef[1], hedef[2], akis('4', '14. hafta', 3)], (a) => a.ad).map((a) => a.id)).toEqual(['1', '2', '4', '3'])
  })
  it('uzun adda ek kesilmez', () => {
    const ad = adaEkle('6. hafta: ' + 'x'.repeat(300), '(Arşiv)')
    expect(ad.length).toBeLessThanOrEqual(200)
    expect(arsivMi(ad)).toBe(true)
  })
})

describe('kopyalanan sorular', () => {
  const kaynak = [soru('a', '6. hafta: Bilgi | Zapoot'), soru('b', '6. hafta: Bilgi | Quiz'), soru('c', '7. hafta | Zapoot'), soru('d', '')]
  it('haftanın paketleri ve adımlardaki sorular alınır', () => {
    expect(kopyalanacakSorular('6. hafta: x', new Set(['d']), kaynak).map((s) => s.id)).toEqual(['a', 'b', 'd'])
    expect(kopyalanacakSorular('Giriş', new Set(['c']), kaynak).map((s) => s.id)).toEqual(['c'])
  })
  it('aynı adlı başka paketle karışmaz; yarım kalan kopyanın kendisi çakışma sayılmaz', () => {
    const [ilk] = soruSatirlari([kaynak[0]], 'h', [], 'yanina')
    expect(ilk).toMatchObject({ subject_id: 'h', ek: { paket: '6. hafta: Bilgi | Zapoot' } })
    expect(soruSatirlari([kaynak[0]], 'h', [ilk], 'yanina')[0]).toEqual(ilk)
    expect(soruSatirlari([kaynak[0]], 'h', [kaynak[0]], 'yanina')[0].ek.paket).toBe('6. hafta: Bilgi | Zapoot (yeni)')
  })
  it('yerine geçen paket haftanın önerisinde öne geçer', () => {
    const eski = soru('e', '6. hafta: Zapoot (eski)')
    const gruplar = (l: Soru[]) => paketleriSirala(paketleriGrupla(l), 'kahoot', 6).map((g) => g.ad)
    expect(gruplar([eski, ...soruSatirlari([kaynak[0]], 'h', [], 'yanina')])[0]).toBe('6. hafta: Zapoot (eski)')
    expect(gruplar([eski, ...soruSatirlari([kaynak[0]], 'h', [], 'yerine')])[0]).toBe('6. hafta: Bilgi | Zapoot')
  })
})

describe('yardımcılar', () => {
  it('yalnız kaynağın kendi fotoğrafı kopyalanır', () => {
    const u = (k: string) => ({ url: `https://x.supabase.co/storage/v1/object/public/etkinlik-fotograflari/${k}/a.jpg` })
    expect(fotoYolu(u('k'), 'k')).toBe('k/a.jpg')
    expect(fotoYolu(u('baska'), 'k')).toBeNull()
    expect(fotoYolu({ url: 'https://youtu.be/x' }, 'k')).toBeNull()
  })
  it('boyut yazısı', () => {
    expect(boyutYazisi(2048)).toBe('2 KB')
    expect(boyutYazisi(205 * 1024 * 1024)).toBe('205 MB')
  })
})
