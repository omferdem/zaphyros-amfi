import { describe, expect, it, vi } from 'vitest'
import { yanitGecerli, yazimiIzle } from './oturumYazimi'

describe('oturum yazımı izleme', () => {
  it('yazım sürerken ya da yoklama başladıktan sonra biten yazımda yanıt geçersizdir', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    expect(yanitGecerli(Date.now())).toBe(true)
    let bitir = () => {}
    const yazim = yazimiIzle(() => new Promise<void>((r) => (bitir = r)))
    expect(yanitGecerli(Date.now())).toBe(false)
    const yoklamaBasi = Date.now()
    vi.setSystemTime(2000)
    bitir()
    await yazim
    expect(yanitGecerli(yoklamaBasi)).toBe(false)
    vi.setSystemTime(2001)
    expect(yanitGecerli(Date.now())).toBe(true)
    vi.useRealTimers()
  })
})
