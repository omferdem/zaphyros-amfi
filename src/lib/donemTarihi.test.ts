import { describe, expect, it } from 'vitest'
import { donemTarihUyarisi, onerilenBaslangic } from './donemTarihi'

describe('dönem tarihi', () => {
  it('Bahar akademik yılın Şubat ortası, Güz Eylül sonu (pazartesi)', () => {
    expect(onerilenBaslangic('2026-2027 BAHAR')).toBe('2027-02-15')
    expect(onerilenBaslangic('2026-2027 Güz')).toBe('2026-09-28')
    expect(onerilenBaslangic('2027-2028 GÜZ')).toBe('2027-09-27')
    expect(onerilenBaslangic('2027/2028 bahar')).toBe('2028-02-14')
    expect(onerilenBaslangic('2027 Bahar')).toBe('2027-02-15')
  })
  it('yıl yoksa sıradaki dönem, mevsim yoksa öneri yok', () => {
    expect(onerilenBaslangic('Bahar', new Date('2026-12-23T00:00:00Z'))).toBe('2027-02-15')
    expect(onerilenBaslangic('Güz', new Date('2026-05-01T00:00:00Z'))).toBe('2026-09-28')
    expect(onerilenBaslangic('Yaz okulu 2027')).toBeNull()
  })
  it('ad ile tutmayan tarih sorulur', () => {
    expect(donemTarihUyarisi('2026-2027 Bahar', '2027-10-18')).toBe("2026-2027 Bahar 18.10.2027'de başlıyor, doğru mu?")
    expect(donemTarihUyarisi('2026-2027 Güz', '2027-02-15')).toContain('doğru mu?')
    expect(donemTarihUyarisi('2026-2027 Bahar', '2026-02-15')).toBe("2026-2027 Bahar 15.02.2026'da başlıyor, doğru mu?")
  })
  it('bahar ocak-mart, güz eylül-ekim dışındaysa sorulur; yıl yazılmamışsa aya bakılır', () => {
    expect(donemTarihUyarisi('2026-2027 BAHAR', '2027-04-05')).not.toBeNull()
    expect(donemTarihUyarisi('2026-2027 BAHAR', '2027-03-31')).toBeNull()
    expect(donemTarihUyarisi('2026-2027 GÜZ', '2026-11-02')).not.toBeNull()
    expect(donemTarihUyarisi('2026-2027 GÜZ', '2026-09-01')).toBeNull()
    expect(donemTarihUyarisi('Bahar', '2027-10-18')).not.toBeNull()
    expect(donemTarihUyarisi('Bahar', '2027-02-15')).toBeNull()
  })
  it('tutan ya da yılı olmayan ad sorulmaz', () => {
    expect(donemTarihUyarisi('2026-2027 GÜZ', '2026-10-18')).toBeNull()
    expect(donemTarihUyarisi('2026-2027 BAHAR', '2027-02-15')).toBeNull()
    expect(donemTarihUyarisi('Dönemsiz', '2026-12-02')).toBeNull()
    expect(donemTarihUyarisi('2026-2027', '2027-03-01')).toBeNull()
    expect(donemTarihUyarisi('2026', '2026-03-01')).toBeNull()
  })
})
