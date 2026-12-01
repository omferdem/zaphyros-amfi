// Müziği çalan zamanlayıcı: kısa bir süre ilerisini planlar. Durdurulunca zamanlayıcı kalmaz.
import type { Motor } from './motor'
import { type Tarz, akor, davulVuruslari, midiHz, olcuEzgisi, sonSaniyeler, tempo } from './muzik'

const ARPEJ = [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1, 2, 1, 0, 1]
const ILERI = 0.25
const TUR_MS = 60

export function muzikAdimiCal(m: Motor, tarz: Tarz, adim: number, t: number, adimSn: number, yogun: boolean): void {
  const yol = m.muzikYolu
  const olcu = Math.floor(adim / 16)
  const a = adim % 16
  const notalar = akor(tarz, olcu)
  // Müzik yolu 12 dB kısık olduğu için seviyeler efektlerinkinden yüksek yazılır. Yer darsa son çağrılan atlanır:
  // sıra bas, eşlik, ezgi, davul, ambiyans
  // Bas
  if (tarz.eslik === 'uzun') {
    if (a === 0 || a === 8) m.ton(t, { tur: tarz.basDalga, f: midiHz(notalar[0] - 12), sure: adimSn * 7.5, seviye: 0.22, atak: 0.05, suzgec: 500 }, yol)
  } else if (a % 2 === 0) m.ton(t, { tur: tarz.basDalga, f: midiHz(notalar[0] - 12 + (a === 6 || a === 14 ? 12 : 0)), sure: adimSn * 1.7, seviye: 0.17, suzgec: 520 }, yol)
  // Eşlik: arpej ya da uzun akor
  if (tarz.eslik === 'uzun') {
    if (a === 0) notalar.forEach((n) => m.ton(t, { tur: tarz.eslikDalga, f: midiHz(n + 12), sure: adimSn * 15.5, seviye: 0.07, atak: adimSn * 3, suzgec: 1800 }, yol))
  } else m.ton(t, { tur: tarz.eslikDalga, f: midiHz(notalar[ARPEJ[a] % 3] + (ARPEJ[a] === 3 ? 24 : 12)), sure: adimSn * 0.85, seviye: 0.055, suzgec: 2400 }, yol)
  // Ezgi
  for (const e of olcuEzgisi(tarz, olcu))
    if (e.adim === a) {
      m.ton(t, { tur: 'triangle', f: midiHz(e.midi), sure: adimSn * e.sure * 1.2, seviye: 0.17, atak: 0.02, titrek: [5, 0.006] }, yol)
    }
  davulVuruslari(tarz, adim, yogun).forEach((d) => {
    if (d === 'bas') m.ton(t, { f: 150, son: 44, sure: 0.17, seviye: 0.6, atak: 0.003 }, yol)
    else if (d === 'tom') m.ton(t, { f: a < 8 ? 130 : 98, son: 52, sure: 0.28, seviye: 0.45, atak: 0.004 }, yol)
    else if (d === 'trampet') m.gurultu(t, { sure: 0.12, seviye: 0.3, suzgec: 'bandpass', f: 1900, q: 0.8, atak: 0.002 }, yol)
    else m.gurultu(t, { sure: 0.035, seviye: 0.12, suzgec: 'highpass', f: 7800, atak: 0.002 }, yol)
  })
  if (tarz.ambiyans === 'gece') {
    if (a === 0) m.gurultu(t, { sure: adimSn * 16, seviye: 0.12, suzgec: 'bandpass', f: 320 + (olcu % 3) * 90, son: 520, q: 0.5, atak: adimSn * 6 }, yol)
    if (a === 3 || a === 11) for (let i = 0; i < 3; i++) m.ton(t, { t: i * 0.055, f: 4300 + (a === 3 ? 0 : 350), sure: 0.04, seviye: 0.05 }, yol)
  }
}

export interface Calan {
  /** Soru süresi azaldıkça tempo ve yoğunluk artar */
  kalanAyarla(sn: number | null): void
  durdur(): void
}

export function muzikCal(m: Motor, tarz: Tarz): Calan {
  let kalan: number | null = null
  let adim = 0
  let sonraki = m.ctx.currentTime + 0.1
  const tur = () => {
    // Sekme uykudan dönünce kaçan adımlar topluca çalınmaz
    if (sonraki < m.ctx.currentTime - 1) sonraki = m.ctx.currentTime + 0.05
    while (sonraki < m.ctx.currentTime + ILERI) {
      const adimSn = 60 / tempo(tarz, kalan) / 4
      muzikAdimiCal(m, tarz, adim, sonraki, adimSn, sonSaniyeler(kalan))
      sonraki += adimSn
      adim++
    }
  }
  const sayac = setInterval(tur, TUR_MS)
  return {
    kalanAyarla: (sn) => {
      kalan = sn
    },
    durdur: () => clearInterval(sayac),
  }
}

/** Soru sonucunda kısa vurgu: sınıfın çoğu bildiyse majör, bilemediyse minör */
export function stinger(m: Motor, cogunlukDogru: boolean, t = m.ctx.currentTime + 0.02): number {
  const notalar = cogunlukDogru ? [60, 64, 67, 72] : [57, 60, 63, 69]
  notalar.forEach((n, i) => m.ton(t, { t: i * 0.07, tur: 'sawtooth', f: midiHz(n), sure: 0.9 - i * 0.07, seviye: 0.08, suzgec: 2200, yanki: 0.45 }))
  m.ton(t, { f: midiHz(notalar[0] - 24), sure: 0.8, seviye: 0.2 })
  m.gurultu(t, { sure: 0.12, seviye: 0.1, suzgec: 'lowpass', f: 900 })
  m.kis(t, 1)
  return 1.1
}
