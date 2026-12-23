// Dönem adından başlangıç tarihi önerisi ve ad ile tarih uyuşmazlığı (saf fonksiyonlar).

type Mevsim = 'guz' | 'bahar'

function coz(ad: string): { mevsim: Mevsim | null; ilk: number | null; son: number | null } {
  const k = ad.toLocaleLowerCase('tr')
  const mevsim: Mevsim | null = k.includes('bahar') ? 'bahar' : /güz|guz/.test(k) ? 'guz' : null
  const cift = /(20\d{2})\s*[-–/]\s*(20\d{2})/.exec(k)
  if (cift) return { mevsim, ilk: Number(cift[1]), son: Number(cift[2]) }
  const tek = /20\d{2}/.exec(k)
  if (!tek) return { mevsim, ilk: null, son: null }
  // Tek yıl: "2026 Güz" o yılın güzü, "2027 Bahar" o yılın baharıdır
  const y = Number(tek[0])
  return mevsim === 'bahar' ? { mevsim, ilk: y - 1, son: y } : { mevsim, ilk: y, son: mevsim ? y + 1 : y }
}

const iso = (d: Date) => d.toISOString().slice(0, 10)
/** Şubat ortasına en yakın pazartesi */
function subatOrtasi(yil: number): string {
  const d = new Date(Date.UTC(yil, 1, 15))
  const fark = (d.getUTCDay() + 6) % 7
  d.setUTCDate(15 + (fark <= 3 ? -fark : 7 - fark))
  return iso(d)
}
/** Eylülün son pazartesisi */
function eylulSonu(yil: number): string {
  const d = new Date(Date.UTC(yil, 8, 30))
  d.setUTCDate(30 - ((d.getUTCDay() + 6) % 7))
  return iso(d)
}

/** Ada göre başlangıç önerisi; ad mevsim söylemiyorsa null. Yıl yazılmamışsa bugünden sonraki ilk dönem. */
export function onerilenBaslangic(ad: string, bugun = new Date()): string | null {
  const { mevsim, ilk, son } = coz(ad)
  if (!mevsim) return null
  const uret = mevsim === 'bahar' ? subatOrtasi : eylulSonu
  const yil = mevsim === 'bahar' ? son : ilk
  if (yil) return uret(yil)
  const bu = uret(bugun.getFullYear())
  return bu >= iso(bugun) ? bu : uret(bugun.getFullYear() + 1)
}

const BULUNMA = ["da", "de", "de", "te", "te", "te", "da", "de", "de", "da"]
/** Tarih, adındaki yıllarla ve mevsimle (bahar ocak-mart, güz eylül-ekim) tutmuyorsa soru metni; tutuyorsa ya da adda yıl yoksa null. */
export function donemTarihUyarisi(ad: string, baslangic: string): string | null {
  const { mevsim, ...yillar } = coz(ad)
  const t = baslangic.slice(0, 10)
  // Yıl yazılmamışsa yalnız aya bakılır
  const y0 = Number(t.slice(0, 4))
  const ilk = yillar.ilk ?? (mevsim ? y0 : null)
  const son = yillar.son ?? (mevsim ? y0 : null)
  if (ilk === null || son === null) return null
  const alt = mevsim === 'bahar' ? `${son}-01-01` : mevsim === 'guz' ? `${ilk}-09-01` : `${ilk}-08-01`
  const ust = mevsim === 'bahar' ? `${son}-03-31` : mevsim === 'guz' ? `${ilk}-10-31` : `${Math.max(son, ilk + 1)}-07-31`
  // Mevsimi olmayan tek yıllı ad ("2026"): o takvim yılı yeterli
  if (!mevsim && ilk === son ? t.slice(0, 4) === String(ilk) : t >= alt && t <= ust) return null
  const [y, a, g] = t.split('-')
  return `${ad.trim()} ${g}.${a}.${y}'${BULUNMA[Number(y) % 10]} başlıyor, doğru mu?`
}
