import { describe, expect, it } from 'vitest'
import { enerjiHesapla } from './oyunMotoru'
import { takimEnerjileri } from './takimEnerjisi'

describe('takım enerjisi', () => {
  const sonuclar = [
    { ad: 'A', sonuc: [1, 1] as (1 | 0)[] },
    { ad: 'B', sonuc: [0, 0] as (1 | 0)[] },
    { ad: 'C', sonuc: [1, 0] as (1 | 0)[], hizli: [1, 0] as (1 | 0)[] },
  ]
  const uyeler = [
    { ad: 'A', takim: 1 },
    { ad: 'B', takim: 1 },
    { ad: 'C', takim: 2 },
    { ad: 'Yeni', takim: 2 },
  ]

  it('toplam, üyelerin enerjilerinin toplamıdır; yeni katılan taban enerjiyle sayılır', () => {
    const { takimlar } = takimEnerjileri(sonuclar, uyeler, 2)
    for (const t of takimlar) expect(t.toplam).toBe(t.uyeler.reduce((a, o) => a + o.enerji, 0))
    expect(takimlar[0].toplam).toBe(80 + 20)
    expect(takimlar[1].toplam).toBe(55 + 50)
    expect(takimlar[1].ortalama).toBe(53)
  })

  it('görünen adı aynı iki öğrenci oyuncu anahtarıyla ayrı takımlarda ve ayrı enerjide kalır', () => {
    const { takimlar, oyuncular } = takimEnerjileri(
      [
        { ad: 'Ayşe Yı.', k: 'a1', sonuc: [1, 1] },
        { ad: 'Ayşe Yı.', k: 'b2', sonuc: [0, 0] },
      ],
      [
        { ad: 'Ayşe Yı.', k: 'a1', takim: 1 },
        { ad: 'Ayşe Yı.', k: 'b2', takim: 2 },
      ],
      2,
    )
    expect(oyuncular).toHaveLength(2)
    expect(takimlar.map((t) => t.toplam)).toEqual([80, 20])
  })

  it('bireysel modda takım ve takımsız listesi yoktur', () => {
    expect(takimEnerjileri(sonuclar, uyeler, 0).takimlar).toHaveLength(0)
    expect(takimEnerjileri(sonuclar, uyeler, 0).takimsiz).toHaveLength(0)
  })

  it('takımsız öğrenci ayrı listelenir, takım toplamına girmez', () => {
    const { takimlar, takimsiz, oyuncular } = takimEnerjileri([...sonuclar, { ad: 'Boşta', sonuc: [1] }], uyeler, 2)
    expect(takimsiz.map((o) => o.ad)).toEqual(['Boşta'])
    expect(takimlar.reduce((a, t) => a + t.uyeler.length, 0) + takimsiz.length).toBe(oyuncular.length)
  })

  it('ilk cevabından önceki cevapsız sorular geç katılanın enerjisini düşürmez', () => {
    expect(enerjiHesapla([-1, -1, 1]).enerji).toBe(65)
    expect(enerjiHesapla([-1]).enerji).toBe(40)
    expect(enerjiHesapla([1, -1]).enerji).toBe(55)
  })
})
