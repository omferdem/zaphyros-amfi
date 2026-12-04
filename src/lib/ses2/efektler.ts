// Yeni efektler: her biri birkaç katmandan oluşur (gövde, parlak üst ses, kısa gürültü, yankı kuyruğu). Her işlev efektin
// saniye olarak süresini döndürür; hiçbiri 3 saniyeyi geçmez.
import type { Ses } from '../ses'
import type { Motor } from './motor'

const C4 = 261.63
const G4 = 392
const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const C6 = 1046.5

/** Çan: temel ses, uyumsuz üst sesler ve uzun yankı */
function can(m: Motor, t: number, f: number, seviye: number, sure: number) {
  m.ton(t, { f, sure, seviye, atak: 0.004, yanki: 0.5 })
  m.ton(t, { f: f * 2.76, sure: sure * 0.45, seviye: seviye * 0.28, atak: 0.003, yanki: 0.4 })
}

export const YENI_EFEKTLER: Record<Ses, (m: Motor, t: number) => number> = {
  tik: (m, t) => {
    m.gurultu(t, { sure: 0.04, seviye: 0.3, suzgec: 'highpass', f: 3500 })
    m.ton(t, { tur: 'triangle', f: 1200, son: 820, sure: 0.08, seviye: 0.26, yanki: 0.15 })
    return 0.1
  },
  geri: (m, t) => {
    m.ton(t, { f: 1180, son: 880, sure: 0.14, seviye: 0.42, atak: 0.002, yanki: 0.25 })
    m.ton(t, { tur: 'triangle', f: 2360, sure: 0.06, seviye: 0.12, atak: 0.002 })
    m.gurultu(t, { sure: 0.03, seviye: 0.3, suzgec: 'bandpass', f: 2400, q: 4 })
    return 0.15
  },
  dogru: (m, t) => {
    ;[E5, G5, C6].forEach((f, i) => can(m, t + i * 0.09, f, 0.14, i === 2 ? 0.9 : 0.4))
    m.gurultu(t, { t: 0.18, sure: 0.5, seviye: 0.03, suzgec: 'highpass', f: 7500, yanki: 0.5 })
    return 1.1
  },
  yanlis: (m, t) => {
    ;[0, 0.17].forEach((g, i) => {
      m.ton(t, { t: g, tur: 'sawtooth', f: 196 - i * 36, son: 130 - i * 30, sure: 0.2 + i * 0.12, seviye: 0.13, suzgec: 850, titrek: [34, 0.05] })
      m.ton(t, { t: g, tur: 'square', f: 98 - i * 18, son: 65 - i * 12, sure: 0.2 + i * 0.12, seviye: 0.07, suzgec: 500 })
    })
    m.gurultu(t, { sure: 0.12, seviye: 0.06, suzgec: 'lowpass', f: 600 })
    return 0.55
  },
  zafer: (m, t) => {
    // Davul rulosu, ardından üç sesli akorla fanfar
    for (let i = 0; i < 9; i++) m.gurultu(t, { t: i * 0.05, sure: 0.07, seviye: 0.03 + i * 0.008, suzgec: 'bandpass', f: 1900, q: 1 })
    ;[
      [G4, 0.0, 0.16],
      [G4, 0.18, 0.16],
      [C5, 0.36, 0.3],
    ].forEach(([f, g, s]) => m.ton(t, { t: g, tur: 'sawtooth', f, sure: s, seviye: 0.09, suzgec: 2600, yanki: 0.3 }))
    ;[C5, E5, G5].forEach((f, i) => m.ton(t, { t: 0.55, tur: 'sawtooth', f, sure: 1.5, seviye: 0.085 - i * 0.012, atak: 0.03, suzgec: 3200, titrek: [5.5, 0.006], yanki: 0.4 }))
    m.ton(t, { t: 0.55, f: C4 / 2, sure: 1.2, seviye: 0.16, atak: 0.02 })
    m.gurultu(t, { t: 0.55, sure: 1.4, seviye: 0.07, suzgec: 'highpass', f: 5200, yanki: 0.5 })
    return 2.2
  },
  yenilgi: (m, t) => {
    ;[220, 261.63, 311.13].forEach((f, i) => m.ton(t, { t: i * 0.06, tur: 'sawtooth', f, son: f * 0.89, sure: 2.1, seviye: 0.065, atak: 0.12, suzgec: 900, titrek: [4, 0.008], yanki: 0.5 }))
    m.ton(t, { f: 110, son: 82, sure: 2.1, seviye: 0.13, atak: 0.1 })
    return 2.4
  },
  sure_bitti: (m, t) => {
    ;[0, 0.28].forEach((g) => {
      can(m, t + g, 880, 0.13, 0.35)
      can(m, t + g, 659.25, 0.09, 0.35)
    })
    m.ton(t, { t: 0.56, tur: 'square', f: 330, sure: 0.5, seviye: 0.08, suzgec: 1800, yanki: 0.3 })
    return 1.2
  },
  whoosh: (m, t) => {
    m.gurultu(t, { sure: 0.5, seviye: 0.16, suzgec: 'bandpass', f: 250, son: 5200, atak: 0.18, yanki: 0.3 })
    m.gurultu(t, { t: 0.05, sure: 0.4, seviye: 0.05, suzgec: 'highpass', f: 2000, son: 7000, atak: 0.15 })
    return 0.6
  },
  alkis: (m, t) => {
    // Kalabalık uğultusu ve tek tek el sesleri
    m.gurultu(t, { sure: 2.4, seviye: 0.18, suzgec: 'bandpass', f: 1300, q: 0.6, atak: 0.35, yanki: 0.5 })
    m.gurultu(t, { sure: 2.4, seviye: 0.06, suzgec: 'highpass', f: 3500, atak: 0.5 })
    for (let i = 0; i < 44; i++) m.gurultu(t, { t: i * 0.048 + Math.random() * 0.04, sure: 0.045, seviye: 0.1 + Math.random() * 0.18, suzgec: 'bandpass', f: 900 + Math.random() * 2200, q: 2.5, atak: 0.002, yanki: 0.2 })
    return 2.6
  },
  vurus: (m, t) => {
    m.ton(t, { f: 160, son: 42, sure: 0.22, seviye: 0.4, atak: 0.002 })
    m.gurultu(t, { sure: 0.1, seviye: 0.24, suzgec: 'lowpass', f: 2600, son: 300, atak: 0.001, yanki: 0.25 })
    m.gurultu(t, { sure: 0.025, seviye: 0.1, suzgec: 'highpass', f: 2500, atak: 0.001 })
    m.ton(t, { tur: 'square', f: 720, son: 240, sure: 0.07, seviye: 0.05, suzgec: 2200 })
    return 0.35
  },
  kukreme: (m, t) => {
    m.ton(t, { tur: 'sawtooth', f: 88, son: 52, sure: 1.6, seviye: 0.17, atak: 0.18, suzgec: 650, titrek: [27, 0.09], yanki: 0.5 })
    m.ton(t, { tur: 'sawtooth', f: 133, son: 74, sure: 1.45, seviye: 0.08, atak: 0.2, suzgec: 800, titrek: [31, 0.07] })
    m.gurultu(t, { sure: 1.6, seviye: 0.12, suzgec: 'bandpass', f: 620, son: 160, atak: 0.2, yanki: 0.5 })
    m.gurultu(t, { t: 0.15, sure: 0.9, seviye: 0.03, suzgec: 'highpass', f: 2200, atak: 0.2 })
    return 2
  },
  kurt: (m, t) => {
    m.ton(t, { f: 300, son: 540, sure: 0.8, seviye: 0.13, atak: 0.3, titrek: [5, 0.012], yanki: 0.8 })
    m.ton(t, { t: 0.75, f: 540, son: 340, sure: 1.35, seviye: 0.12, atak: 0.06, titrek: [5.5, 0.018], yanki: 0.8 })
    m.ton(t, { t: 0.25, tur: 'triangle', f: 610, son: 390, sure: 1.7, seviye: 0.025, atak: 0.5, yanki: 0.6 })
    m.gurultu(t, { sure: 2.2, seviye: 0.018, suzgec: 'bandpass', f: 500, q: 0.8, atak: 0.8 })
    return 2.6
  },
  roket: (m, t) => {
    m.gurultu(t, { sure: 2, seviye: 0.17, suzgec: 'bandpass', f: 180, son: 3200, atak: 0.35, q: 0.8, yanki: 0.3 })
    m.gurultu(t, { sure: 1.9, seviye: 0.12, suzgec: 'lowpass', f: 220, son: 700, atak: 0.15 })
    m.ton(t, { tur: 'sawtooth', f: 55, son: 190, sure: 1.9, seviye: 0.11, atak: 0.3, suzgec: 450, titrek: [18, 0.05] })
    m.ton(t, { t: 0.4, f: 330, son: 1500, sure: 1.4, seviye: 0.035, atak: 0.5, yanki: 0.4 })
    return 2.3
  },
  dusus: (m, t) => {
    m.ton(t, { f: 900, son: 110, sure: 0.65, seviye: 0.13, atak: 0.02, yanki: 0.3 })
    m.ton(t, { tur: 'triangle', f: 1350, son: 165, sure: 0.65, seviye: 0.035, atak: 0.02 })
    m.ton(t, { t: 0.62, f: 95, son: 32, sure: 0.35, seviye: 0.4, atak: 0.002 })
    m.gurultu(t, { t: 0.62, sure: 0.3, seviye: 0.17, suzgec: 'lowpass', f: 1100, son: 150, atak: 0.002, yanki: 0.4 })
    return 1.2
  },
  baslat: (m, t) => {
    m.gurultu(t, { sure: 0.6, seviye: 0.12, suzgec: 'bandpass', f: 220, son: 5000, atak: 0.4 })
    m.ton(t, { t: 0.55, f: 120, son: 42, sure: 0.45, seviye: 0.34, atak: 0.002 })
    ;[C5, G5, C6].forEach((f, i) => m.ton(t, { t: 0.55 + i * 0.04, tur: 'sawtooth', f, sure: 0.7, seviye: 0.06, suzgec: 2800, yanki: 0.45 }))
    m.gurultu(t, { t: 0.55, sure: 0.7, seviye: 0.06, suzgec: 'highpass', f: 6000, yanki: 0.5 })
    return 1.5
  },
  gedik: (m, t) => {
    // Ağır taş sur çöküşü + kırılma çatırtısı + uyarı borusu
    m.ton(t, { f: 145, son: 34, sure: 0.48, seviye: 0.42, atak: 0.002 })
    m.gurultu(t, { sure: 0.55, seviye: 0.28, suzgec: 'lowpass', f: 1800, son: 180, atak: 0.003, yanki: 0.45 })
    for (let i = 0; i < 4; i++) {
      m.gurultu(t, { t: 0.08 + i * 0.09, sure: 0.07, seviye: 0.14, suzgec: 'bandpass', f: 1400 - i * 220, q: 2.2, atak: 0.002 })
    }
    m.ton(t, { t: 0.18, tur: 'sawtooth', f: 220, son: 174.61, sure: 0.75, seviye: 0.11, atak: 0.04, suzgec: 950, titrek: [6, 0.01], yanki: 0.45 })
    return 1.15
  },
  fetih: (m, t) => {
    // Kale fethi: savaş davulu vuruşu ve yükselen kuşatma borusu (C4 -> G4 -> C5)
    m.ton(t, { f: 130, son: 38, sure: 0.38, seviye: 0.38, atak: 0.002 })
    m.gurultu(t, { sure: 0.22, seviye: 0.2, suzgec: 'lowpass', f: 1500, son: 240, atak: 0.002, yanki: 0.35 })
    ;[
      [C4, 0.04, 0.24],
      [G4, 0.26, 0.26],
      [C5, 0.5, 0.85],
    ].forEach(([f, g, s], i) => {
      m.ton(t, { t: g, tur: 'sawtooth', f, sure: s, seviye: 0.11, atak: 0.02, suzgec: 2400, titrek: i === 2 ? [5.5, 0.007] : undefined, yanki: 0.45 })
      m.ton(t, { t: g, tur: 'triangle', f: f * 0.5, sure: s, seviye: 0.08, atak: 0.02 })
    })
    return 1.5
  },
}

/** Efekti çalar ve süresince müziği kısar */
export function yeniEfekt(m: Motor, ad: Ses, t = m.ctx.currentTime + 0.02): number {
  const sure = YENI_EFEKTLER[ad](m, t)
  m.kis(t, sure)
  return sure
}
