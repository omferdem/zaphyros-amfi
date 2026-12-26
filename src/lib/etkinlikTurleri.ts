// Gelişmiş sınıf etkinlikleri: Görselde Pin, Görüş Barometresi (1-5), Kavram Eşleştirme ve Doğru Sıralama.
// Mevcut 'oylama' (gorsel_secim / gorsel_siralama) altyapısı üzerinde veritabanı şeması değiştirmeden çalışır;
// doğru cevap (pin alanı ve dogruSira) yalnızca hocanın okuduğu lesson_steps.ayar içinde saklanır, soru açıkken telefona gitmez.

import { siralamaOku, type AnketSecenegi } from './anket'

export type GelismisKip = 'pin' | 'barometre' | 'eslestir' | 'dogru_sira'

export interface PinAlani {
  /** Sol kenar yüzdesi (0-100) */
  x: number
  /** Üst kenar yüzdesi (0-100) */
  y: number
  /** Genişlik yüzdesi (2-100) */
  g: number
  /** Yükseklik yüzdesi (2-100) */
  yk: number
}

export interface PinNoktasi {
  x: number
  y: number
}

export const ETKINLIK_EK_KANALI = (oturumId: string) => `etkinlik_ek:${oturumId}`

export const VARSAYILAN_PIN: PinAlani = { x: 35, y: 30, g: 30, yk: 35 }

export function gelismisKip(secenekler?: AnketSecenegi[] | null): GelismisKip | null {
  const k = secenekler?.[0]?.kip
  return k === 'pin' || k === 'barometre' || k === 'eslestir' || k === 'dogru_sira' ? k : null
}

// ---------------------------------------------------------------------------
// 1. Görsel üzerinde pin (Pin on Image)

export function pinAlaniTemizle(p: PinAlani): PinAlani {
  const g = Math.min(100, Math.max(4, Math.round(p.g * 10) / 10))
  const yk = Math.min(100, Math.max(4, Math.round(p.yk * 10) / 10))
  const x = Math.min(100 - g, Math.max(0, Math.round(p.x * 10) / 10))
  const y = Math.min(100 - yk, Math.max(0, Math.round(p.y * 10) / 10))
  return { x, y, g, yk }
}

export function pinSecenekleriKur(gorselAdresi: string): AnketSecenegi[] {
  return [
    { ad: 'Görselde işaretle', gorsel: gorselAdresi, kip: 'pin' },
    { ad: 'Pin' },
  ]
}

export function pinYaz(n: PinNoktasi): string {
  const x = Math.min(100, Math.max(0, Math.round(n.x * 10) / 10))
  const y = Math.min(100, Math.max(0, Math.round(n.y * 10) / 10))
  return `pin:${x},${y}`
}

export function pinOku(metin: string | null | undefined): PinNoktasi | null {
  if (!metin || !metin.startsWith('pin:')) return null
  const parca = metin.slice(4).split(',')
  if (parca.length !== 2) return null
  const x = Number(parca[0])
  const y = Number(parca[1])
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) return null
  return { x, y }
}

export function pinDogruMu(nokta: PinNoktasi, hedef: PinAlani): boolean {
  return nokta.x >= hedef.x && nokta.x <= hedef.x + hedef.g && nokta.y >= hedef.y && nokta.y <= hedef.y + hedef.yk
}

export function pinOzetiHesapla(metinler: string[], hedef: PinAlani): { noktalar: (PinNoktasi & { dogru: boolean })[]; dogru: number; yanlis: number } {
  const noktalar: (PinNoktasi & { dogru: boolean })[] = []
  let dogru = 0
  let yanlis = 0
  for (const m of metinler) {
    const n = pinOku(m)
    if (!n) continue
    const ok = pinDogruMu(n, hedef)
    if (ok) dogru++
    else yanlis++
    noktalar.push({ ...n, dogru: ok })
  }
  return { noktalar, dogru, yanlis }
}

// ---------------------------------------------------------------------------
// 2. Görüş Barometresi (1-5 katılım ölçeği)

export function barometreSecenekleriKur(solUc = 'Kesinlikle katılmıyorum', sagUc = 'Kesinlikle katılıyorum'): AnketSecenegi[] {
  const sol = solUc.trim().slice(0, 48) || 'Kesinlikle katılmıyorum'
  const sag = sagUc.trim().slice(0, 48) || 'Kesinlikle katılıyorum'
  return [
    { ad: `1 · ${sol}`, kip: 'barometre' },
    { ad: '2 · Katılmıyorum' },
    { ad: '3 · Kararsızım' },
    { ad: '4 · Katılıyorum' },
    { ad: `5 · ${sag}` },
  ]
}

export function barometreOrtalamasi(sayilar: number[]): { toplam: number; ortalama: number; yuzde: number } {
  let toplam = 0
  let agirlik = 0
  for (let i = 0; i < 5; i++) {
    const n = sayilar[i] ?? 0
    toplam += n
    agirlik += n * (i + 1)
  }
  if (toplam === 0) return { toplam: 0, ortalama: 0, yuzde: 50 }
  const ortalama = Math.round((agirlik / toplam) * 100) / 100
  const yuzde = Math.round(((ortalama - 1) / 4) * 1000) / 10
  return { toplam, ortalama, yuzde }
}

// ---------------------------------------------------------------------------
// 3. Kavram Eşleştirme ve Doğru Sıralama

/** Karıştırma: dizi özdeş sırada kalmasın (en az 2 eleman varsa mutlaka farklı bir permütasyon döner). */
function farkliKaristir(n: number, tohum = Math.random): number[] {
  const d = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(tohum() * (i + 1))
    ;[d[i], d[j]] = [d[j], d[i]]
  }
  if (n >= 2 && d.every((x, i) => x === i)) {
    ;[d[0], d[1]] = [d[1], d[0]]
  }
  return d
}

/**
 * "Kavram = Açıklama" ya da "Kavram | Açıklama" ya da "Kavram : Açıklama" satırlarından eşleştirme kurar (2-10 çift).
 * Sağ sütun karıştırılır; `dogruSira[i]` i. kavramın sağ sütundaki doğru indeksidir.
 */
export function eslestirmeOku(
  metin: string,
  tohum?: () => number,
): { secenekler: AnketSecenegi[]; dogruSira: number[]; hata: string | null } {
  const satirlar = metin
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  if (satirlar.length < 2) return { secenekler: [], dogruSira: [], hata: 'En az 2 eşleşme satırı yaz (örn: İbn Sina = Şifa).' }
  if (satirlar.length > 10) return { secenekler: [], dogruSira: [], hata: 'En çok 10 eşleşme satırı yazabilirsin.' }

  const ciftler: { sol: string; sag: string }[] = []
  for (const satir of satirlar) {
    const ayir = satir.match(/^(.+?)\s*(?:=|\||→|:|-)\s*(.+)$/)
    if (!ayir || !ayir[1].trim() || !ayir[2].trim()) {
      return { secenekler: [], dogruSira: [], hata: `"${satir.slice(0, 40)}" satırında kavram ile karşılığını "=" ile ayır.` }
    }
    ciftler.push({ sol: ayir[1].trim().slice(0, 60), sag: ayir[2].trim().slice(0, 90) })
  }
  const n = ciftler.length
  if (new Set(ciftler.map((c) => c.sol.toLocaleLowerCase('tr'))).size !== n) {
    return { secenekler: [], dogruSira: [], hata: 'Sol taraftaki kavramlar birbirinden farklı olmalı.' }
  }
  if (new Set(ciftler.map((c) => c.sag.toLocaleLowerCase('tr'))).size !== n) {
    return { secenekler: [], dogruSira: [], hata: 'Sağ taraftaki karşılıklar birbirinden farklı olmalı.' }
  }

  // sagSirasi[k] = hangi orijinal çiftin sağ metni k. sağ kartta duruyor
  const sagSirasi = farkliKaristir(n, tohum)
  const dogruSira = Array<number>(n).fill(0)
  sagSirasi.forEach((orijinalIdx, karisikIdx) => {
    dogruSira[orijinalIdx] = karisikIdx
  })

  const secenekler: AnketSecenegi[] = ciftler.map((c, i) => ({
    ad: c.sol,
    sag: ciftler[sagSirasi[i]].sag,
    ...(i === 0 ? { kip: 'eslestir' as const } : {}),
  }))
  return { secenekler, dogruSira, hata: null }
}

/** Kayıtlı eşleştirme adımını düzenleme metnine geri çevirir ("Kavram = Karşılık"). */
export function eslestirmeYaz(secenekler?: AnketSecenegi[], dogruSira?: number[]): string {
  if (!secenekler?.length) return ''
  return secenekler
    .map((s, i) => {
      const sagIdx = dogruSira?.[i] ?? i
      const sag = secenekler[sagIdx]?.sag ?? ''
      return `${s.ad} = ${sag}`
    })
    .join('\n')
}

/**
 * Doğru sırası olan sıralama sorusu: hocanın yazdığı doğru sıradaki maddeleri karıştırır,
 * `dogruSira` dizisinde doğru dizilimi (karışık seçenek indeksleri cinsinden 1..N sırası) döndürür.
 */
export function dogruSiralamaKur(
  dogruMaddeler: AnketSecenegi[],
  tohum?: () => number,
): { secenekler: AnketSecenegi[]; dogruSira: number[] } {
  const n = dogruMaddeler.length
  // karisik[k] = orijinal maddelerden hangisi k. seçenek olarak gönderilecek
  const karisik = farkliKaristir(n, tohum)
  const dogruSira = Array<number>(n).fill(0)
  karisik.forEach((orijinalSira, secenekIdx) => {
    dogruSira[orijinalSira] = secenekIdx
  })
  const secenekler: AnketSecenegi[] = karisik.map((orijinalIdx, i) => ({
    ...dogruMaddeler[orijinalIdx],
    ...(i === 0 ? { kip: 'dogru_sira' as const } : {}),
  }))
  return { secenekler, dogruSira }
}

export function dogruSiralamaYaz(secenekler?: AnketSecenegi[], dogruSira?: number[]): string {
  if (!secenekler?.length) return ''
  const sira = dogruSira && dogruSira.length === secenekler.length ? dogruSira : secenekler.map((_, i) => i)
  return sira
    .map((idx) => {
      const x = secenekler[idx]
      return x ? (x.gorsel ? `${x.ad} | ${x.gorsel}` : x.ad) : ''
    })
    .filter(Boolean)
    .join('\n')
}

/** Eşleştirme ve doğru sıralama için ortak başarı hesabı: tam doğru sayısı ve her maddenin doğru yüzdesi. */
export function dizilimBasarisi(
  siralamalar: { o: string; n: number }[],
  dogruSira: number[],
): { toplamKisi: number; tamDogru: number; maddeDogru: number[] } {
  const n = dogruSira.length
  const maddeDogru = Array<number>(n).fill(0)
  let toplamKisi = 0
  let tamDogru = 0
  for (const s of siralamalar) {
    const d = siralamaOku(s.o, n)
    if (!d) continue
    toplamKisi += s.n
    let hepsi = true
    for (let i = 0; i < n; i++) {
      if (d[i] === dogruSira[i]) maddeDogru[i] += s.n
      else hepsi = false
    }
    if (hepsi) tamDogru += s.n
  }
  return { toplamKisi, tamDogru, maddeDogru }
}
