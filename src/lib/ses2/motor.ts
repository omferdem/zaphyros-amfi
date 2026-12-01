// Yeni ses motoru: dosya yok, her ses Web Audio ile üretilir. Efektler kuru yola ve kısa bir oda yankısına gider; müzik
// efektlerden 12 dB kısık bir yoldan geçer ve efekt çalarken biraz daha kısılır. Motor herhangi bir ses bağlamında
// (canlı ya da çevrimdışı) kurulabilir; testler sesleri çevrimdışı çizip ölçer.
import { SES_SINIRI, sesNobeti } from './nobet'

/** Müziğin efektlere göre kazancı: -12 dB */
export const MUZIK_KAZANCI = 10 ** (-12 / 20)
/** Efekt çalarken müzik bu orana kısılır */
const KISMA = 0.5

export interface Katman {
  tur?: OscillatorType
  /** Hz */
  f: number
  /** Sonunda ulaşacağı frekans (kayan sesler) */
  son?: number
  /** Başlangıca göre saniye */
  t?: number
  sure: number
  seviye: number
  atak?: number
  /** Alçak geçiren süzgeç (Hz) */
  suzgec?: number
  /** Yankıya gönderilen pay 0-1 */
  yanki?: number
  /** Titreşim: hızı (Hz) ve derinliği (frekansın oranı) */
  titrek?: [number, number]
}

export interface Gurultu {
  t?: number
  sure: number
  seviye: number
  suzgec: BiquadFilterType
  f: number
  son?: number
  q?: number
  atak?: number
  yanki?: number
}

export interface Motor {
  ctx: BaseAudioContext
  /** Verilen ana göre bir ton katmanı çalar; yer yoksa atlar */
  ton(bas: number, k: Katman, yol?: AudioNode): void
  gurultu(bas: number, g: Gurultu, yol?: AudioNode): void
  muzikYolu: GainNode
  /** Efekt süresince müziği kısar */
  kis(bas: number, sure: number): void
  anaDuzey(oran: number): void
}

/** Sönümlenen gürültüden oda yankısı (dosya gerekmez) */
function yankiTepkisi(ctx: BaseAudioContext, sure = 1.1): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * sure)
  const b = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let k = 0; k < 2; k++) {
    const v = b.getChannelData(k)
    for (let i = 0; i < n; i++) v[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
  }
  return b
}

/** Art arda aynı ses sıkmasın: perdeye en çok ±3 sentlik rastgele kayma */
export const rastgelePerde = (r: () => number = Math.random) => 2 ** (((r() * 2 - 1) * 3) / 1200)

export function motorKur(ctx: BaseAudioContext, duzey = 0.8): Motor {
  const sikistirici = ctx.createDynamicsCompressor()
  sikistirici.threshold.value = -14
  sikistirici.ratio.value = 6
  const ana = ctx.createGain()
  ana.gain.value = duzey
  sikistirici.connect(ana).connect(ctx.destination)

  const yankiGirisi = ctx.createGain()
  const yanki = ctx.createConvolver()
  yanki.buffer = yankiTepkisi(ctx)
  const yankiCikisi = ctx.createGain()
  yankiCikisi.gain.value = 0.7
  yankiGirisi.connect(yanki).connect(yankiCikisi).connect(sikistirici)

  const muzikYolu = ctx.createGain()
  muzikYolu.gain.value = MUZIK_KAZANCI
  muzikYolu.connect(sikistirici)

  const tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const v = tampon.getChannelData(0)
  for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1

  const nobet = sesNobeti(SES_SINIRI)
  const zarf = (g: GainNode, t0: number, sure: number, seviye: number, atak: number) => {
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, seviye), t0 + Math.min(atak, sure / 2))
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure)
  }
  const bagla = (g: GainNode, yol: AudioNode | undefined, pay: number | undefined) => {
    g.connect(yol ?? sikistirici)
    if (pay) {
      const p = ctx.createGain()
      p.gain.value = pay
      g.connect(p).connect(yankiGirisi)
    }
  }
  /** Müzik yoluna gidenler daha dar sınırla yer ister */
  const yer = (t0: number, t1: number, yol?: AudioNode) => nobet.al(t0, t1, ctx.currentTime, yol ? 8 : SES_SINIRI)

  return {
    ctx,
    muzikYolu,
    ton(bas, k, yol) {
      const t0 = bas + (k.t ?? 0)
      if (!yer(t0, t0 + k.sure, yol)) return
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const kayma = rastgelePerde()
      o.type = k.tur ?? 'sine'
      o.frequency.setValueAtTime(k.f * kayma, t0)
      if (k.son) o.frequency.exponentialRampToValueAtTime(k.son * kayma, t0 + k.sure)
      if (k.titrek) {
        const l = ctx.createOscillator()
        const d = ctx.createGain()
        l.frequency.value = k.titrek[0]
        d.gain.value = k.f * k.titrek[1]
        l.connect(d).connect(o.frequency)
        l.start(t0)
        l.stop(t0 + k.sure + 0.05)
      }
      zarf(g, t0, k.sure, k.seviye, k.atak ?? 0.012)
      let son: AudioNode = o
      if (k.suzgec) {
        const f = ctx.createBiquadFilter()
        f.type = 'lowpass'
        f.frequency.value = k.suzgec
        son = o.connect(f)
      }
      son.connect(g)
      bagla(g, yol, k.yanki)
      o.start(t0)
      o.stop(t0 + k.sure + 0.05)
    },
    gurultu(bas, s, yol) {
      const t0 = bas + (s.t ?? 0)
      if (!yer(t0, t0 + s.sure, yol)) return
      const k = ctx.createBufferSource()
      k.buffer = tampon
      k.loop = true
      const f = ctx.createBiquadFilter()
      f.type = s.suzgec
      f.frequency.setValueAtTime(s.f, t0)
      if (s.son) f.frequency.exponentialRampToValueAtTime(s.son, t0 + s.sure)
      f.Q.value = s.q ?? (s.suzgec === 'bandpass' ? 1.5 : 0.7)
      const g = ctx.createGain()
      zarf(g, t0, s.sure, s.seviye, s.atak ?? Math.min(0.02, s.sure / 3))
      k.connect(f).connect(g)
      bagla(g, yol, s.yanki)
      k.start(t0, Math.random() * 1.5)
      k.stop(t0 + s.sure + 0.05)
    },
    kis(bas, sure) {
      const g = muzikYolu.gain
      g.setTargetAtTime(MUZIK_KAZANCI * KISMA, bas, 0.04)
      g.setTargetAtTime(MUZIK_KAZANCI, bas + sure, 0.25)
    },
    anaDuzey(oran) {
      ana.gain.setTargetAtTime(oran, ctx.currentTime, 0.03)
    },
  }
}
