// Etkinlik sonunda paylaşılabilir skor görseli: yalnız takma adlar ve puanlar (kişisel veri yoktur). Tarayıcıda çizilir.
import { avatar } from './avatar'

export async function skorKartiOlustur(baslik: string, satirlar: { sira: number; ad: string; puan: number }[]): Promise<Blob | null> {
  const liste = satirlar.slice(0, 10)
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 360 + liste.length * 96
  const g = c.getContext('2d')
  if (!g) return null
  const zemin = g.createLinearGradient(0, 0, c.width, c.height)
  zemin.addColorStop(0, '#1a1450')
  zemin.addColorStop(1, '#070a1f')
  g.fillStyle = zemin
  g.fillRect(0, 0, c.width, c.height)
  g.textAlign = 'center'
  g.fillStyle = '#ffffff'
  g.font = '800 96px system-ui, sans-serif'
  g.fillText('🏆', 540, 130)
  g.font = '800 52px system-ui, sans-serif'
  g.fillText(baslik.slice(0, 34), 540, 220)
  liste.forEach((s, i) => {
    const y = 270 + i * 96
    g.fillStyle = i === 0 ? '#fbbf2433' : '#ffffff12'
    g.beginPath()
    g.roundRect(60, y, 960, 80, 22)
    g.fill()
    const a = avatar(s.ad)
    g.fillStyle = a.renk
    g.beginPath()
    g.arc(180, y + 40, 28, 0, 2 * Math.PI)
    g.fill()
    g.textAlign = 'center'
    g.font = '34px system-ui, sans-serif'
    g.fillText(a.hayvan, 180, y + 52)
    g.fillStyle = '#ffffff'
    g.textAlign = 'left'
    g.font = '800 38px system-ui, sans-serif'
    g.fillText(`${s.sira}.`, 90, y + 53)
    g.fillText(s.ad.slice(0, 20), 230, y + 53)
    g.textAlign = 'right'
    g.fillStyle = '#22e3d2'
    g.fillText(String(s.puan), 990, y + 53)
  })
  g.textAlign = 'center'
  g.fillStyle = '#94a3b8'
  g.font = '600 30px system-ui, sans-serif'
  g.fillText('ZAPEDU', 540, c.height - 30)
  return new Promise((coz) => c.toBlob(coz, 'image/png'))
}
