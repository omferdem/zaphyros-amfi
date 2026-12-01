import { describe, expect, it } from 'vitest'
import { kadroAdi, kadroGruplari, kadroYerlesimi, sayfaSayisi, sayfadakiler } from './kadro'
import { takimEnerjileri } from './takimEnerjisi'

const oyuncular = (n: number, takimSayisi: number, takimsiz = 0) => {
  const l = Array.from({ length: n }, (_, i) => ({ ad: `Ö${i}`, k: `k${i}`, sonuc: [i % 2] as (1 | 0)[] }))
  const u = l.slice(0, n - takimsiz).map((o, i) => ({ ad: o.ad, k: o.k, takim: (i % Math.max(1, takimSayisi)) + 1 }))
  return takimEnerjileri(l, u, takimSayisi)
}

describe('kadro şeridi', () => {
  it('sütun toplamı hücrelerin toplamına, ortalama toplamın kişiye bölümüne eşittir', () => {
    for (const g of kadroGruplari(oyuncular(23, 3, 2), [])) {
      expect(g.toplam).toBe(g.oyuncular.reduce((a, o) => a + o.enerji, 0))
      expect(g.ortalama).toBe(Math.round(g.toplam / g.oyuncular.length))
    }
    expect(kadroGruplari(oyuncular(23, 3, 2), []).map((g) => g.anahtar)).toEqual([1, 2, 3, 'takimsiz'])
    expect(kadroGruplari(oyuncular(9, 0), []).map((g) => g.anahtar)).toEqual(['sinif'])
  })

  it('puana, eşitse enerjiye, sonra ada göre sıralar; puanı olmayanın sırası boştur', () => {
    const veri = takimEnerjileri(
      [
        { ad: 'Can', k: 'c', sonuc: [0] },
        { ad: 'Ali', k: 'a', sonuc: [1] },
        { ad: 'Ali', k: 'b', sonuc: [0] },
        { ad: 'Ece', k: 'e', sonuc: [0] },
      ],
      [],
      0,
    )
    const l = kadroGruplari(veri, [{ ad: 'Ece', k: 'e', puan: 900, sira: 1 }])[0].oyuncular
    expect(l.map((o) => o.k)).toEqual(['e', 'a', 'b', 'c'])
    expect(l.map((o) => o.sira)).toEqual([1, null, null, null])
  })

  it('puan satırında anahtar yoksa adla eşler; aynı adlı iki kişiye başkasının puanı yazılmaz', () => {
    const veri = takimEnerjileri(
      [
        { ad: 'Ece', k: 'e', sonuc: [1] },
        { ad: 'Ali', k: 'a', sonuc: [1] },
        { ad: 'Ali', k: 'b', sonuc: [0] },
      ],
      [],
      0,
    )
    const l = kadroGruplari(veri, [
      { ad: 'Ece', puan: 500, sira: 1 },
      { ad: 'Ali', puan: 400, sira: 2 },
    ])[0].oyuncular
    expect(l.map((o) => [o.k, o.puan, o.sira])).toEqual([
      ['e', 500, 1],
      ['a', 0, null],
      ['b', 0, null],
    ])
  })

  it('1280 genişlikte 72 kişiye kadar herkes aynı anda sığar', () => {
    for (const [n, t, bos] of [[40, 3, 0], [72, 0, 0], [72, 5, 0], [72, 4, 2], [60, 2, 0]]) {
      const g = kadroGruplari(oyuncular(n, t, bos), [])
      const y = kadroYerlesimi(g, 1280)
      expect(y.sutunlar.reduce((a, s) => a + s, 0)).toBeLessThanOrEqual(11)
      g.forEach((x, i) => expect(x.oyuncular.length).toBeLessThanOrEqual(y.sutunlar[i] * y.satir))
    }
  })

  it('takımlar dengesizken de 72 kişiye kadar kalabalık takıma daha çok sütun verilir', () => {
    const g = [40, 8, 8, 8, 8].map((n, i) => ({ anahtar: i + 1, oyuncular: Array.from({ length: n }) }))
    const y = kadroYerlesimi(g, 1280)
    g.forEach((x, i) => expect(x.oyuncular.length).toBeLessThanOrEqual(y.sutunlar[i] * y.satir))
  })

  it('sığmayınca ilk üç her sayfada durur ve bir turda herkes en az bir kez görünür', () => {
    for (const [n, kapasite] of [[50, 16], [250, 80], [120, 12], [13, 12]]) {
      const l = Array.from({ length: n }, (_, i) => i)
      const gorulen = new Set<number>()
      for (let s = 0; s < sayfaSayisi(n, kapasite); s++) {
        const sayfa = sayfadakiler(l, kapasite, s)
        expect(sayfa).toHaveLength(kapasite)
        expect(sayfa.slice(0, 3)).toEqual([0, 1, 2])
        expect([...sayfa].sort((a, b) => a - b)).toEqual(sayfa)
        sayfa.forEach((x) => gorulen.add(x))
      }
      expect(gorulen.size).toBe(n)
    }
  })

  it('uzun ad kısaltılır ve işaretlenir', () => {
    expect(kadroAdi('Elif K.', 7)).toEqual({ metin: 'Elif K.', kisaltildi: false })
    expect(kadroAdi('Abdurrahman', 6)).toEqual({ metin: 'Abdur…', kisaltildi: true })
  })
})
