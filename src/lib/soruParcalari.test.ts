import { expect, it, vi } from 'vitest'
import type { Soru } from './tipler'

const istekler: { islem: string; adet: number }[] = []

vi.mock('./supabase', () => {
  const zincir = (islem: string) => {
    const z = {
      select: () => z,
      delete: () => zincir('sil'),
      order: () => z,
      range: () => z,
      not: () => z,
      in: (_: string, idler: string[]) => {
        istekler.push({ islem, adet: idler.length })
        return zincirSonuc((idler[0] === 'icerik' ? ['s0'] : idler).map((id) => ({ id, question_id: id, lessons: { ad: 'Akış 1' } })))
      },
      // oxlint-disable-next-line unicorn/no-thenable
      then: (f: (s: unknown) => unknown) => f({ data: [], error: null }),
    }
    return z
  }
  const zincirSonuc = (data: unknown[]) => {
    // oxlint-disable-next-line unicorn/no-thenable
    const z = { order: () => z, range: () => z, then: (f: (s: unknown) => unknown) => f({ data, error: null }) }
    return z
  }
  return { supabase: { from: () => zincir('oku') } }
})

const sorular = Array.from({ length: 450 }, (_, i) => ({ id: `s${i}`, ek: { paket: 'Paket A' } })) as unknown as Soru[]

it('yüzlerce soru tek adrese yığılmaz, parça parça istenir ve hiçbiri atlanmaz', async () => {
  const { paketiSil, soruKullanimi, sorulariGetirIdIle } = await import('./akis')
  expect(await sorulariGetirIdIle(sorular.map((s) => s.id))).toHaveLength(450)
  const once = istekler.length
  expect((await soruKullanimi('icerik', sorular)).get('Paket A')).toEqual(['Akış 1'])
  expect(istekler.length - once).toBe(1)
  await paketiSil(sorular)
  expect(istekler.every((i) => i.adet <= 100)).toBe(true)
  expect(istekler.filter((i) => i.islem === 'sil').reduce((t, i) => t + i.adet, 0)).toBe(450)
})
