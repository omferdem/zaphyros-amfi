import { describe, expect, it } from 'vitest'
import { anlamliKokler, durakAdimi, durakSirasi, durakSorusuSec, durakYerleri, duraklariOner, durakMetni, haftaninSorulari } from './durakOnerisi'
import type { AdimTuru, Soru } from './tipler'

const HARF: Record<string, AdimTuru> = { s: 'slayt', q: 'soru', f: 'fikir', o: 'oylama', v: 'video', y: 'yoklama' }
const akis = (desen: string) => [...desen].map((h) => ({ tur: HARF[h] }))
const soru = (id: string, metin: string, paket = '6. hafta: Zapoot'): Soru => ({ id, subject_id: 'i', soru: metin, dogru: 'Evet', yanlislar: ['Hayır'], sure_sn: 20, ek: { paket }, olusturuldu: '' })

/** Duraklar konduktan sonra kalan etkileşimsiz parçaların boyları */
const parcalar = (n: number) => {
  const yerler = durakYerleri(akis('s'.repeat(n)))
  return [...yerler, n - 1].map((y, i) => y - (i ? yerler[i - 1] : -1))
}

describe('durak yerleri', () => {
  it('10 ve üstü slaytta her parça 5-7 slayttır', () => {
    for (let n = 10; n <= 60; n++) for (const p of parcalar(n)) expect(p, `${n} slayt`).toSatisfy((x: number) => x >= 5 && x <= 7)
  })
  it('8 ve 9 slayt ortadan bölünür, 7 ve altına dokunulmaz', () => {
    expect(parcalar(8)).toEqual([4, 4])
    expect(parcalar(9)).toHaveLength(2)
    expect(durakYerleri(akis('sssssss'))).toEqual([])
  })
  it('hep bir slaytın arkasına girer, var olan etkileşimin yanına girmez', () => {
    const a = akis('yssssvssssqsssf')
    expect(durakYerleri(a)).toEqual([4])
    expect(a[4].tur).toBe('slayt')
  })
})

describe('durak sorusu', () => {
  it('ekli kelimeler aynı kökte buluşur, boş kelimeler sayılmaz', () => {
    expect(anlamliKokler('Bilginin kaynağı nedir?')).toEqual(new Set(['bilgi', 'kayna']))
    expect([...anlamliKokler("Tanrı'nın varlığı")]).toEqual(['tanrı', 'varlı'])
    expect(anlamliKokler('İLAHİ IŞIK')).toEqual(new Set(['ilahi', 'ışık']))
  })
  const adaylar = [soru('a', 'Kötülük problemi nedir?'), soru('b', 'Bilginin kaynağı akıl mıdır?'), soru('c', 'Akıl ve bilgi vahye nasıl bakar?')]
  it('slaytla ortak kelimesi en çok olan soru seçilir', () => {
    expect(durakSorusuSec('Bilginin kaynağı\nAkıl ve deney', '', adaylar, new Set())?.id).toBe('b')
  })
  it('kullanılmış soru atlanır', () => {
    expect(durakSorusuSec('Bilginin kaynağı\nAkıl ve deney', '', adaylar, new Set(['b']))?.id).toBe('c')
  })
  it('slaytta yazı yoksa (yalnız görsel adı olsa da) paketin sırası izlenir', () => {
    expect(durakSorusuSec('', 'bilgi', adaylar, new Set())?.id).toBe('a')
    expect(durakSorusuSec('image1.png', '', adaylar, new Set(['a']))?.id).toBe('b')
  })
  it('eşitlikte bölümün geri kalanına bakılır', () => {
    expect(durakSorusuSec('Ontoloji', 'Kötülük\nBilginin kaynağı', adaylar, new Set())?.id).toBe('b')
  })
  it('haftanın Zapoot paketi yeğlenir, yoksa quizi alınır', () => {
    const l = [soru('1', 'x', '6. hafta: Quiz'), soru('2', 'x', '6. hafta: Zapoot'), soru('3', 'x', '7. hafta: Quiz')]
    expect(haftaninSorulari(l, 6).map((s) => s.id)).toEqual(['2'])
    expect(haftaninSorulari(l, 7).map((s) => s.id)).toEqual(['3'])
    expect(haftaninSorulari(l, null)).toEqual([])
  })
})

describe('durak önerisi', () => {
  const metinler = Array.from({ length: 28 }, (_, i) => `Başlık ${i + 1}\nİnsan bilgisi deneyle sınırlı olabilir.`)
  it('türler sırayla döner ve aynı soru iki kez önerilmez', () => {
    const l = duraklariOner({ adimlar: akis('s'.repeat(28)), metinler, sorular: [soru('a', 'bilgi'), soru('b', 'deney')], akisAdi: '6. hafta: Bilgi' })
    expect(l.map((d) => d.tur)).toEqual(['soru', 'bulut', 'oylama'])
    const uzun = duraklariOner({ adimlar: akis('s'.repeat(35)), metinler: [...metinler, ...metinler], sorular: [soru('a', 'bilgi'), soru('b', 'deney')], akisAdi: '' })
    expect(uzun.map((d) => d.tur)).toEqual(['soru', 'bulut', 'oylama', 'soru'])
    expect(uzun[0].soruId).not.toBe(uzun[3].soruId)
  })
  it('soru yoksa kelime bulutu ve oylama döner; akışta olan soru önerilmez', () => {
    const adimlar = [...akis('s'.repeat(28)), { tur: 'soru' as const, question_id: 'a' }]
    expect(duraklariOner({ adimlar, metinler, sorular: [soru('a', 'bilgi')], akisAdi: '' }).map((d) => d.tur)).toEqual(['bulut', 'oylama', 'bulut'])
  })
  it('metinler slaytın başlığından ve cümlesinden kurulur, yazısız slaytta akışın konusu kullanılır', () => {
    expect(durakMetni('bulut', 'Bilgi nedir:\n...', '')).toBe('“Bilgi nedir” deyince aklına gelen ilk kelime ne?')
    expect(durakMetni('bulut', '', '6. hafta: Bilgi ve din')).toContain('Bilgi ve din')
    expect(durakMetni('oylama', metinler[0], '')).toBe('Bu görüşe katılıyor musun? “İnsan bilgisi deneyle sınırlı olabilir.”')
    expect(durakMetni('oylama', 'x'.repeat(900), '').length).toBeLessThanOrEqual(300)
  })
  it('adımlar durak işareti taşır', () => {
    expect(durakAdimi({ sonra: 0, tur: 'soru', soruId: 'q', metin: '' })).toEqual({ tur: 'soru', question_id: 'q', ayar: { durak: true } })
    expect(durakAdimi({ sonra: 0, tur: 'bulut', soruId: null, metin: ' ne? ' })).toEqual({ tur: 'fikir', ayar: { soru: 'ne?', durak: true } })
  })
  it('sıraya kendi slaytının arkasından girer', () => {
    expect(durakSirasi(['a', 'b', 'c'], [{ sonra: 2, id: 'y' }, { sonra: 0, id: 'x' }])).toEqual(['a', 'x', 'b', 'c', 'y'])
  })
})
