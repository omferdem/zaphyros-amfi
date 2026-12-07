// MD5 (yalnız eşleştirme için, güvenlik için değil): sunucudaki ozel.oyuncu_anahtari ile aynı anahtarı telefonda üretir.
// Web Crypto MD5 vermediği için kısa bir uygulama.
const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0)

export function md5(metin: string): string {
  const veri = new TextEncoder().encode(metin)
  const boy = (((veri.length + 8) >> 6) + 1) * 64
  const b = new Uint8Array(boy)
  b.set(veri)
  b[veri.length] = 0x80
  const dv = new DataView(b.buffer)
  dv.setUint32(boy - 8, (veri.length * 8) >>> 0, true)
  dv.setUint32(boy - 4, Math.floor(veri.length / 536870912), true)
  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]
  for (let blok = 0; blok < boy; blok += 64) {
    let [a, c1, c2, d] = h
    for (let i = 0; i < 64; i++) {
      const tur = i >> 4
      const f = tur === 0 ? (c1 & c2) | (~c1 & d) : tur === 1 ? (d & c1) | (~d & c2) : tur === 2 ? c1 ^ c2 ^ d : c2 ^ (c1 | ~d)
      const g = tur === 0 ? i : tur === 1 ? (5 * i + 1) % 16 : tur === 2 ? (3 * i + 5) % 16 : (7 * i) % 16
      const t = (a + f + K[i] + dv.getUint32(blok + g * 4, true)) | 0
      const s = S[tur * 4 + (i % 4)]
      a = d
      d = c2
      c2 = c1
      c1 = (c1 + ((t << s) | (t >>> (32 - s)))) | 0
    }
    h[0] = (h[0] + a) | 0
    h[1] = (h[1] + c1) | 0
    h[2] = (h[2] + c2) | 0
    h[3] = (h[3] + d) | 0
  }
  const cikti = new DataView(new ArrayBuffer(16))
  h.forEach((x, i) => cikti.setUint32(i * 4, x >>> 0, true))
  return Array.from(new Uint8Array(cikti.buffer), (x) => x.toString(16).padStart(2, '0')).join('')
}

/** Sunucudaki oyuncu anahtarı (0065): md5(oturum:cihaz) ilk 12 karakter */
export const oyuncuAnahtari = (oturum: string, cihaz: string): string => md5(`${oturum}:${cihaz}`).slice(0, 12)
