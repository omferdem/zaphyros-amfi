// Yüzdeden sonra gelen iyelik eki sayının son okunan sözcüğüne uyar: %73'ü (üç), %60'ı (altmış), %100'ü (yüz).

const BIRLER = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u']
const ONLAR = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı']

export function yuzdeIyelik(n: number): string {
  const s = Math.max(0, Math.round(n))
  const ek = s === 0 ? 'ı' : s % 10 ? BIRLER[s % 10] : s % 100 ? ONLAR[(s % 100) / 10] : 'ü'
  return `%${s}'${ek}`
}
