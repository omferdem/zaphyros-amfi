import { describe, expect, it } from 'vitest'
import { OYUNLAR, OYUN_BASLIKLARI } from './oyun'
import { onerilenGrup, oyunOnerileri, type OyunKullanimi } from './oyunOnerisi'

const k = (mod: string | null, gun: number, grup: number | null = null): OyunKullanimi => ({ mod, grup, baslangic: `2026-12-${String(gun).padStart(2, '0')}T10:00:00Z` })

describe('oyun önerileri', () => {
  it('son, en çok ve denenmemiş üç ayrı oyun verir', () => {
    const o = oyunOnerileri([k('kale', 1, 4), k('kale', 2, 5), k('kale', 3, 2), k('dart', 9)])
    expect(o.map((x) => x.oyun)).toEqual(['dart', 'kale', 'ejderha'])
    expect(o.map((x) => x.neden)).toEqual(['Son oynattığın', 'En çok oynattığın', 'Henüz denemediğin'])
    // En son kullanılan takım sayısı gelir
    expect(o[1].grup).toBe(2)
    expect(o[0].grup).toBeNull()
  })
  it('son oynanan aynı zamanda en çoksa ikinci sıradaki sık oynanan gelir', () => {
    const o = oyunOnerileri([k('kale', 5), k('kale', 6), k('orman', 2)])
    expect(o.map((x) => x.neden)).toEqual(['Son ve en çok oynattığın', 'Sık oynattığın', 'Henüz denemediğin'])
    expect(new Set(o.map((x) => x.oyun)).size).toBe(3)
  })
  it('hiç oyun yoksa da üç öneri vardır; Zapoot (kipsiz) ve bilinmeyen kipler sayılmaz', () => {
    const o = oyunOnerileri([k(null, 3), k('eski_kip', 4)])
    expect(o).toHaveLength(3)
    expect(o.every((x) => x.neden === 'Henüz denemediğin')).toBe(true)
  })
  it('bütün oyunlar denendiyse en eskide kalan önerilir', () => {
    const hepsi = Object.keys(OYUNLAR)
    const o = oyunOnerileri(hepsi.map((m, i) => k(m, i + 1)))
    expect(o.at(-1)).toMatchObject({ oyun: hepsi[0], neden: 'Uzun süredir oynatmadığın' })
    expect(o).toHaveLength(3)
  })
  it('takım sayısı oyunun sınırını aşmaz', () => {
    expect(onerilenGrup('kavga', 8)).toBe(3)
    expect(onerilenGrup('halat', 2)).toBeNull()
    expect(onerilenGrup('kule', null)).toBe(3)
    expect(onerilenGrup('zombi', null)).toBeNull()
  })
})

it('15 oyunun hepsi üç başlıktan yalnız birindedir', () => {
  const l = OYUN_BASLIKLARI.flatMap((b) => b.oyunlar)
  expect(l).toHaveLength(15)
  expect(new Set(l)).toEqual(new Set(Object.keys(OYUNLAR)))
})
