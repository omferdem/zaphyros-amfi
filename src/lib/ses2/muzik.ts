// Yeni müzik: her tarzda 8 ölçülük akor ilerlemesi (A ve B bölümü), bas, arpej ya da uzun akor, seyrek ve yinelenmeyen bir
// ezgi ve davul. Burada yalnız veri ve saf işlevler vardır; çalma `calar.ts` içindedir.
import type { OyunAnahtari } from '../oyun'

export type TarzAdi = 'lobi' | 'soru' | 'yaris' | 'orman' | 'gerilim' | 'savas' | 'zirve' | 'odak' | 'macera' | 'final'

export interface Tarz {
  ad: TarzAdi
  etiket: string
  bpm: number
  /** Her ölçü bir akor (MIDI nota numaraları) */
  a: number[][]
  b: number[][]
  /** Ezginin seçtiği beşli (pentatonik) dizi */
  dizi: number[]
  /** Bir ölçüde ezgi notası çıkma sıklığı 0-1 */
  ezgi: number
  eslik: 'arpej' | 'uzun'
  basDalga: OscillatorType
  eslikDalga: OscillatorType
  /** 16 adımlık davul desenleri: x vuruş */
  davul: { bas?: string; trampet?: string; zil?: string; tom?: string }
  ambiyans?: 'gece'
}

const Am = [57, 60, 64]
const F = [53, 57, 60]
const C = [48, 52, 55]
const G = [55, 59, 62]
const Dm = [50, 53, 57]
const Em = [52, 55, 59]
const Bm = [47, 50, 54]
const E = [52, 56, 59]
const Bb = [46, 50, 53]
const Gm = [55, 58, 62]
const D = [50, 54, 57]
const A = [57, 61, 64]
const LA_BESLI = [69, 72, 74, 76, 79, 81, 84]
const DO_BESLI = [72, 74, 76, 79, 81, 84, 86]
const RE_BESLI = [62, 65, 67, 69, 72, 74, 77]

export const TARZLAR: Record<TarzAdi, Tarz> = {
  lobi: { ad: 'lobi', etiket: 'Bekleme (lobi): hafif ve neşeli', bpm: 104, a: [C, G, Am, F], b: [C, G, F, G], dizi: DO_BESLI, ezgi: 0.32, eslik: 'arpej', basDalga: 'triangle', eslikDalga: 'triangle', davul: { bas: 'x.......x.......', zil: '..x...x...x...x.' } },
  soru: { ad: 'soru', etiket: 'Soru (Zapoot, quiz)', bpm: 118, a: [Am, F, C, G], b: [Dm, Am, F, E], dizi: LA_BESLI, ezgi: 0.3, eslik: 'arpej', basDalga: 'sawtooth', eslikDalga: 'square', davul: { bas: 'x...x...x...x...', trampet: '....x.......x...', zil: '..x...x...x...x.' } },
  yaris: { ad: 'yaris', etiket: 'Yarış (halat, hocayla yarış, roket, dart)', bpm: 142, a: [C, G, Am, F], b: [F, G, Em, Am], dizi: DO_BESLI, ezgi: 0.4, eslik: 'arpej', basDalga: 'sawtooth', eslikDalga: 'square', davul: { bas: 'x...x...x...x.x.', trampet: '....x.......x...', zil: 'x.x.x.x.x.x.x.x.' } },
  orman: { ad: 'orman', etiket: 'Orman gecesi (ambiyans, halk ezgisi)', bpm: 98, a: [D, G, D, A], b: [Bm, G, D, A], dizi: RE_BESLI, ezgi: 0.28, eslik: 'arpej', basDalga: 'triangle', eslikDalga: 'triangle', davul: { tom: 'x.......x...x...' }, ambiyans: 'gece' },
  gerilim: { ad: 'gerilim', etiket: 'Gerilim (zombi)', bpm: 114, a: [[52, 55, 59], [52, 55, 58], [50, 53, 57], [51, 54, 58]], b: [[52, 55, 59], [53, 56, 60], [52, 55, 58], [47, 51, 54]], dizi: [64, 67, 70, 71, 74, 76], ezgi: 0.18, eslik: 'arpej', basDalga: 'sawtooth', eslikDalga: 'sawtooth', davul: { bas: 'x..x..x.x...x...', tom: '........x.....x.', zil: '..x...x...x...x.' } },
  savas: { ad: 'savas', etiket: 'Marş ve savaş (kale, kule, arena, kapışma)', bpm: 116, a: [Am, Am, G, E], b: [Dm, Am, F, E], dizi: LA_BESLI, ezgi: 0.35, eslik: 'arpej', basDalga: 'square', eslikDalga: 'sawtooth', davul: { bas: 'x.......x.......', trampet: '..x.x.xx..x.x.xx', tom: '............x.x.' } },
  zirve: { ad: 'zirve', etiket: 'Zirve (yükselen, epik)', bpm: 104, a: [Dm, Bb, F, C], b: [Gm, Bb, C, D], dizi: RE_BESLI, ezgi: 0.4, eslik: 'arpej', basDalga: 'sawtooth', eslikDalga: 'triangle', davul: { bas: 'x.....x.x.......', trampet: '....x.......x...', tom: '..........x...xx' } },
  odak: { ad: 'odak', etiket: 'Odaklanma (nişancı, okçuluk): sakin ama ritimli', bpm: 96, a: [C, G, Am, F], b: [C, F, G, C], dizi: DO_BESLI, ezgi: 0.22, eslik: 'arpej', basDalga: 'triangle', eslikDalga: 'sine', davul: { bas: 'x.......x.......', zil: '....x.......x...' } },
  macera: { ad: 'macera', etiket: 'Macera (ejderha)', bpm: 110, a: [Gm, Gm, F, Am], b: [Bb, F, Gm, D], dizi: [67, 70, 72, 74, 77, 79], ezgi: 0.32, eslik: 'arpej', basDalga: 'sawtooth', eslikDalga: 'triangle', davul: { bas: 'x.......x..x....', tom: '....x.x.....x.x.' } },
  final: { ad: 'final', etiket: 'Final (zafer)', bpm: 128, a: [C, F, G, C], b: [Am, F, G, C], dizi: DO_BESLI, ezgi: 0.55, eslik: 'arpej', basDalga: 'sawtooth', eslikDalga: 'square', davul: { bas: 'x...x...x...x...', trampet: '....x.......x..x', zil: 'x.x.x.x.x.x.x.x.' } },
}

export const OYUN_MUZIGI: Record<OyunAnahtari, TarzAdi> = {
  zombi: 'gerilim',
  ejderha: 'macera',
  roket: 'yaris',
  halat: 'yaris',
  hoca: 'yaris',
  dart: 'yaris',
  takim: 'soru',
  orman: 'orman',
  okculuk: 'odak',
  nisan: 'odak',
  merdiven: 'zirve',
  kavga: 'savas',
  arena: 'savas',
  kale: 'savas',
  kule: 'savas',
}

export const midiHz = (n: number) => 440 * 2 ** ((n - 69) / 12)

/** Soru süresinin son 5 saniyesinde tempo yüzde 12 artar */
export function tempo(tarz: Tarz, kalanSn: number | null): number {
  return sonSaniyeler(kalanSn) ? tarz.bpm * 1.12 : tarz.bpm
}
export const sonSaniyeler = (kalanSn: number | null) => kalanSn !== null && kalanSn > 0 && kalanSn <= 5

/** Bir adımda vurulacak davullar; son saniyelerde zil sıklaşır ve trampet eklenir */
export function davulVuruslari(tarz: Tarz, adim: number, yogun: boolean): ('bas' | 'trampet' | 'zil' | 'tom')[] {
  const a = adim % 16
  const l = (['bas', 'trampet', 'zil', 'tom'] as const).filter((k) => tarz.davul[k]?.[a] === 'x')
  if (!yogun) return l
  if (a % 2 === 0 && !l.includes('zil')) l.push('zil')
  if (a % 4 === 3 && !l.includes('trampet')) l.push('trampet')
  return l
}

export const akor = (tarz: Tarz, olcu: number): number[] => [...tarz.a, ...tarz.b][olcu % (tarz.a.length + tarz.b.length)]

/** Tekrarlanabilir rastgele sayı (mulberry32) */
function tohumlu(tohum: number) {
  let x = tohum >>> 0
  return () => {
    x = (x + 0x6d2b79f5) >>> 0
    let t = x
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface EzgiNotasi {
  adim: number
  midi: number
  /** Adım sayısı */
  sure: number
}

/** Bir ölçünün ezgisi: seyrek, komşu sesler arasında yürür, her dönüşte farklıdır */
export function olcuEzgisi(tarz: Tarz, olcu: number): EzgiNotasi[] {
  const r = tohumlu((olcu + 1) * 2654435761 + tarz.bpm)
  const notalar: EzgiNotasi[] = []
  let sira = Math.floor(r() * tarz.dizi.length)
  for (const adim of [0, 4, 6, 8, 12, 14]) {
    if (r() > tarz.ezgi) continue
    sira = Math.max(0, Math.min(tarz.dizi.length - 1, sira + Math.floor(r() * 5) - 2))
    notalar.push({ adim, midi: tarz.dizi[sira], sure: r() < 0.3 ? 4 : 2 })
  }
  return notalar
}
