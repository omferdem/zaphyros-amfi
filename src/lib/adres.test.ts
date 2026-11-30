import { describe, expect, it } from 'vitest'
import { kisaAdres, kokAdres } from './adres'

describe('adres', () => {
  const kok = { origin: 'https://ornek.app', host: 'ornek.app' }
  it('index.html ile açılan sitede adres temiz kalır', () => {
    expect(kokAdres({ ...kok, pathname: '/index.html' })).toBe('https://ornek.app/')
    expect(kisaAdres({ ...kok, pathname: '/index.html' })).toBe('ornek.app')
  })
  it('alt klasörde yayınlanan kurulumda klasör korunur', () => {
    expect(kokAdres({ ...kok, pathname: '/ders/index.html' })).toBe('https://ornek.app/ders/')
    expect(kisaAdres({ ...kok, pathname: '/ders/' })).toBe('ornek.app/ders')
  })
})
