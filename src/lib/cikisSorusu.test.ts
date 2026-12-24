import { describe, expect, it } from 'vitest'
import { cikisOku, cikisYaz, dersSonu, enBolunen, gecenDers, gecenDersMetni, sikAnlamadim } from './cikisSorusu'

const oy = (...n: number[]) => ({ soru: `s${n}`, secenekler: n.map((sayi, i) => ({ ad: `${i}`, sayi })) })

describe('çıkış cevabı', () => {
  it('iki alan yazılıp geri okunur; biri boş olabilir, sınır aşılmaz', () => {
    expect(cikisOku(cikisYaz(' İman  ve akıl ', 'Teodise'))).toEqual({ kalan: 'İman ve akıl', anlamadim: 'Teodise' })
    expect(cikisOku(cikisYaz('', 'Teodise'))).toEqual({ kalan: '', anlamadim: 'Teodise' })
    expect(cikisOku(cikisYaz('Akıl', ''))).toEqual({ kalan: 'Akıl', anlamadim: '' })
    expect(cikisOku(cikisYaz('a ‖ b', 'c'))).toEqual({ kalan: 'a b', anlamadim: 'c' })
    expect(cikisYaz('x'.repeat(400), 'y'.repeat(400)).length).toBeLessThanOrEqual(300)
  })
  it('ayraçsız metin (eski sayfa) "aklında kalan" sayılır', () => expect(cikisOku('Teodise')).toEqual({ kalan: 'Teodise', anlamadim: '' }))
  it('sıklık harf ve noktalamaya bakmaz, "yok" sayılmaz, en çok üç', () => {
    const m = ['İbn Sina', 'ibn sina!', 'Yok', 'yok.', 'yok', 'Teodise', 'Kozmolojik kanıt', 'teodise', 'TEODİSE', 'Vahiy'].map((x) => cikisYaz('k', x))
    expect(sikAnlamadim(m)).toEqual([
      { metin: 'Teodise', sayi: 3 },
      { metin: 'İbn Sina', sayi: 2 },
      { metin: 'Kozmolojik kanıt', sayi: 1 },
    ])
  })
})

describe('en çok bölünen oylama', () => {
  it('dengeli olan seçilir, az oylu ve tek yanlı olan seçilmez', () => {
    expect(enBolunen([oy(20, 5), oy(13, 12), oy(1, 1)])).toEqual(oy(13, 12))
    expect(enBolunen([oy(20, 0), oy(1, 2)])).toBeNull()
  })
  it('seçenek sayısı farklı oylamalar kendi en dengeli hâline göre kıyaslanır; eşitlikte çok oylu olan', () => {
    expect(enBolunen([oy(10, 10, 0, 0), oy(11, 10)])).toEqual(oy(11, 10))
    expect(enBolunen([oy(3, 3), oy(9, 9)])).toEqual(oy(9, 9))
  })
})

describe('ders sonu ve geçen ders', () => {
  const adimlar = [
    { id: 'o', tur: 'oylama', ayar: { soru: 'Akıl yeter mi?', etiketler: ['Evet', 'Hayır'] } },
    { id: 'c', tur: 'fikir', ayar: { soru: 'x' } },
  ]
  const katkilar = [
    ...['a', 'b', 'c', 'd'].map((kisi, i) => ({ step_id: 'o', kisi, taraf: i % 2, metin: '' })),
    { step_id: 'c', kisi: 'a', taraf: null, metin: cikisYaz('x', 'Teodise') },
    { step_id: 'c', kisi: 'e', taraf: null, metin: cikisYaz('x', 'Ayıp söz'), gizli: true },
  ]
  it('katkı veren telefon bir kez sayılır, gizlenen cevap listeye girmez', () => {
    const o = dersSonu(adimlar, katkilar, 'c')
    expect(o.katkiVeren).toBe(5)
    expect(o.cikisCevabi).toBe(2)
    expect(o.anlamadim).toEqual([{ metin: 'Teodise', sayi: 1 }])
    expect(o.bolunen?.secenekler).toEqual([{ ad: 'Evet', sayi: 2 }, { ad: 'Hayır', sayi: 2 }])
  })
  it('işaretlenmeyen cevap perdeye gitmez; çıkış sorusu yoksa ekran çıkmaz', () => {
    const o = dersSonu(adimlar, katkilar, 'c')
    const g = gecenDers(o, [])!
    expect(g.anlamadim).toEqual([])
    expect(gecenDersMetni(g)).not.toContain('Teodise')
    expect(gecenDersMetni(gecenDers(o, ['Teodise'])!)).toContain('• Teodise')
    expect(gecenDers(dersSonu(adimlar, katkilar, null), [])).toBeNull()
    expect(gecenDers({ ...o, bolunen: null }, [])).toBeNull()
  })
})
