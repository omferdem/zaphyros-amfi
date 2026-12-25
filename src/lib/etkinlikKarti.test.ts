import { describe, expect, it } from 'vitest'
import { kartAyari, kartOku, kartOyunu, kartOzeti, kartPaketleri, kartSorulari, ortakPaket } from './etkinlikKarti'
import type { KartEtkinligi, Soru } from './tipler'

const soru = (id: string, paket: string, dogru = 'İki kelime'): Soru => ({ id, subject_id: 's', soru: `Soru ${id}?`, dogru, yanlislar: ['x'], sure_sn: 20, ek: { paket }, olusturuldu: '' }) as Soru
const e: KartEtkinligi = { tur: 'oyun', oyun: 'kale', grup: 3, paket: '4. hafta: Âlem anlayışları | Zapoot', sorular: ['b', 'a'] }

describe('etkinlik kartı', () => {
  it('kumanda ve telefon kartı metninden tanır; hocanın kendi metin kartı karışmaz', () => {
    const a = kartAyari(e, 'notum')
    expect(a.kart).toBe(true)
    expect(a.not).toBe('notum')
    expect(kartOku({ tur: 'video', soru: a.baslik })).toEqual({ ad: '🏰 Kale kuşatması', konu: 'Âlem anlayışları', sayi: '2 soru' })
    expect(kartOku({ tur: 'video', soru: 'Sırada: kahve arası' })).toBeNull()
    expect(kartOku({ tur: 'video', soru: a.baslik, video: 'https://x' })).toBeNull()
  })
  it('ayar özeti ve oyun kipi', () => {
    expect(kartOzeti(e)).toBe('2 soru · 3 takım')
    expect(kartOyunu(e)).toBe('kale')
    expect(kartOyunu({ ...e, tur: 'zapoot' })).toBe('takim')
    expect(kartOyunu({ ...e, tur: 'zapoot', grup: null })).toBeNull()
    expect(kartOzeti({ ...e, tur: 'quiz', sureDk: 10 })).toBe('2 soru · 10 dakika')
  })
  it('sorular kart sırasıyla gelir; kimlikler yoksa aynı adlı paket kullanılır', () => {
    const s = [soru('a', e.paket), soru('b', e.paket), soru('c', 'Başka')]
    expect(kartSorulari(e, s).map((x) => x.id)).toEqual(['b', 'a'])
    expect(kartSorulari({ ...e, sorular: ['yok'] }, s).map((x) => x.id)).toEqual(['a'])
    expect(ortakPaket(s)).toBe(e.paket)
  })
  it('bulmacaya yalnız yeterli kelimesi olan paketler, ötekilere bulmaca dışındakiler gelir', () => {
    const s = [soru('a', 'Uzun'), ...['Kant', 'Platon', 'Hegel', 'Akıl'].map((k, i) => soru(`k${i}`, '1. hafta: X | Kare bulmaca', k))]
    expect(kartPaketleri(s, 'bulmaca').map((g) => g.ad)).toEqual(['1. hafta: X | Kare bulmaca'])
    expect(kartPaketleri(s, 'zapoot').map((g) => g.ad)).toEqual(['Uzun'])
  })
})
