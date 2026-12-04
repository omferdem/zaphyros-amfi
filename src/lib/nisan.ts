// "Keskin Nişancı" oyununun hedef hesabı. Formüller veritabanındaki ozel.nisan_hedefleri (0060) ile birebir aynıdır:
// telefonda görülen hedef, sunucunun puanladığı yerdedir. Dünya ölçüsü 160 x 90 birimdir.

export const NISAN_EN = 160
export const NISAN_BOY = 90
/** Basılı tutunca sallantının azaldığı en uzun süre ve tamamen dolma süresi */
export const NEFES_MS = 2000

export type NisanZorlugu = 'kolay' | 'orta' | 'zor'

/**
 * Zorluk tablosu (v0.89.1, veritabanındaki ozel.nisan_hedefleri ve ozel.nisan_zorlugu ile aynı):
 * r hedef yarıçapı çarpanı (çizilen boy = isabet yarıçapı), hiz hedef hızı çarpanı, sallanti boştaki nişan sallantısı
 * (dünya birimi), sure atış aşaması (ms), nefes sallantının en aza indiği basılı tutma süresi (ms).
 */
export const NISAN_ZORLUK: Record<NisanZorlugu, { r: number; hiz: number; sallanti: number; sure: number; nefes: number }> = {
  kolay: { r: 1.5, hiz: 0.6, sallanti: 1.2, sure: 12000, nefes: 350 },
  orta: { r: 1.3, hiz: 0.75, sallanti: 1.8, sure: 10000, nefes: 350 },
  zor: { r: 1, hiz: 1, sallanti: 3, sure: 8000, nefes: 350 },
}
export const nisanZorlugu = (z: string | null | undefined): NisanZorlugu => (z === 'kolay' || z === 'zor' ? z : 'orta')
export const nisanSuresi = (z: string | null | undefined): number => NISAN_ZORLUK[nisanZorlugu(z)].sure
/** Sahne ve oyun önizlemesinde (zorluk bilinmediğinde) kullanılan en uzun süre */
export const NISAN_SURESI_MS = NISAN_ZORLUK.orta.sure

export type HedefTuru = 'kirmizi' | 'mavi' | 'teneke' | 'yesil' | 'drone' | 'altin'

interface HedefTanimi {
  tur: HedefTuru
  puan: number
  r: number
  hiz: number
  taban: number
}

const HEDEFLER: HedefTanimi[] = [
  { tur: 'kirmizi', puan: 30, r: 9, hiz: 14, taban: 18 },
  { tur: 'mavi', puan: 30, r: 9, hiz: 14, taban: 34 },
  { tur: 'teneke', puan: 40, r: 7, hiz: 8, taban: 74 },
  { tur: 'yesil', puan: 60, r: 5.5, hiz: 26, taban: 52 },
  { tur: 'drone', puan: 70, r: 6.5, hiz: 34, taban: 14 },
  { tur: 'teneke', puan: 40, r: 7, hiz: 8, taban: 76 },
  { tur: 'altin', puan: 150, r: 4.5, hiz: 30, taban: 58 },
]

export interface NisanHedefi extends HedefTanimi {
  no: number
  x: number
  y: number
}

/** t (ms) anında sahnedeki hedefler. Altın hedef yalnız dört sahnenin birinde çıkar. */
export function nisanHedefleri(tohum: number, ms: number, zorluk: string | null = 'orta'): NisanHedefi[] {
  const z = NISAN_ZORLUK[nisanZorlugu(zorluk)]
  return HEDEFLER.flatMap((t, no) => {
    if (no === 6 && tohum % 4 !== 0) return []
    const h = { ...t, r: t.r * z.r, hiz: t.hiz * z.hiz }
    const ham = (((tohum * (no + 3) * 37) % 1000) / 1000) * 180 + ((no % 2 === 1 ? -1 : 1) * h.hiz * ms) / 1000
    const x = ham - 180 * Math.floor(ham / 180) - 10
    const y = h.taban + 6 * Math.sin((2 * Math.PI * ms) / (1500 + no * 170) + (2 * Math.PI * (tohum % (97 + no))) / (97 + no))
    return [{ ...h, no, x, y }]
  })
}

/** Noktanın vurduğu en değerli hedef; daha önce vurulanlar sayılmaz */
export function nisanIsabeti(tohum: number, ms: number, x: number, y: number, vurulan: number[] = [], zorluk: string | null = 'orta'): NisanHedefi | null {
  const aday = nisanHedefleri(tohum, ms, zorluk).filter((h) => !vurulan.includes(h.no) && Math.hypot(h.x - x, h.y - y) <= h.r)
  return aday.sort((a, b) => b.puan - a.puan || a.no - b.no)[0] ?? null
}

/**
 * Nişanın sallantısı (dünya birimi). Parmak basılıyken nefes tutulur ve sallantı azalır; 2 saniyeden sonra yorulup
 * artar. `tutus` basılı tutulan süre (ms), parmak kalkıkken 0.
 */
export function nisanSallantisi(ms: number, tutus: number, zorluk: string | null = 'orta'): { x: number; y: number } {
  const z = NISAN_ZORLUK[nisanZorlugu(zorluk)]
  // Eski formül (zor): boşta 3, nefesle 0,4'e iner, 2 sn sonra yorulup 4,5'e çıkar; diğer zorluklarda oranla küçülür
  const k = z.sallanti / 3
  const siddet = k * (tutus <= 0 ? 3 : tutus <= NEFES_MS ? 3 - (2.6 * Math.min(tutus, z.nefes)) / z.nefes : Math.min(4.5, 0.4 + (tutus - NEFES_MS) / 150))
  return { x: siddet * Math.sin(ms / 230), y: siddet * Math.sin(ms / 170 + 1.3) }
}

/**
 * Perdede ad etiketlerinin yeri: etiket isabet noktasının üstüne (tepedeyse altına) konur, başka etikete değiyorsa bir
 * sıra kaydırılır. Kutu 28 x 5 dünya birimidir.
 */
export function etiketYerleri(noktalar: { x: number; y: number }[]): { x: number; y: number }[] {
  const yerler: { x: number; y: number }[] = []
  for (const n of noktalar) {
    const x = Math.max(14, Math.min(NISAN_EN - 14, n.x))
    const yon = n.y < 20 ? 1 : -1
    let y = n.y + yon * 11
    while (yerler.some((e) => Math.abs(e.x - x) < 28.5 && Math.abs(e.y - y) < 5.5)) y += yon * 5.6
    yerler.push({ x, y })
  }
  return yerler
}

export interface NisanAtisi {
  ad: string
  takim: number | null
  puan: number
  x: number
  y: number
  hedef: number | null
  /** Bu hedefi ilk vuran */
  ilk: boolean
  otomatik: boolean
  adim: string
}

export interface NisanDurumu {
  adim: string | null
  /** Oyunun zorluğu (kolay, orta, zor) */
  zorluk?: string | null
  tohum: number | null
  bekleyen: number
  /** En eskiden en yeniye, son 40 atış */
  atislar: NisanAtisi[]
  oyuncular: { ad: string; takim: number | null; puan: number; atis: number; isabet: number }[]
  takimlar: { takim: number; puan: number; atis: number }[]
}
