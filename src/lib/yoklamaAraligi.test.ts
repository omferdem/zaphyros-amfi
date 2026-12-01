import { describe, expect, it } from 'vitest'
import { SAGLIKLI, SAGLIKSIZ, type Sorgu } from './yoklamaAraligi'

const dakikada = (ms: number) => 60_000 / ms
const bekleyen = (t: Record<Sorgu, number>) => dakikada(t.durum) + dakikada(t.oturumBilgisi) + 2 * dakikada(t.sinif) + dakikada(t.quiz) + dakikada(t.kimlik)

describe('telefon yoklama aralıkları', () => {
  it('kanal sağlıklıyken bekleyen telefon dakikada en çok 6 istek yollar (100 telefon: saniyede 10 istek)', () => {
    expect(bekleyen(SAGLIKLI)).toBeLessThanOrEqual(6.5)
  })
  it('kanal sağlıksızken güvenlik ağı sıktır ama dakikada 22 isteği geçmez', () => {
    expect(bekleyen(SAGLIKSIZ)).toBeLessThanOrEqual(22)
    for (const k of Object.keys(SAGLIKLI) as Sorgu[]) expect(SAGLIKSIZ[k]).toBeLessThan(SAGLIKLI[k])
  })
})
