// Soru bankasında her sorunun geçmiş doğru oranı ve "çok kolay / çok zor" işareti.

export interface ZorlukKaydi {
  /** Toplam cevap sayısı */
  n: number
  /** Doğru oranı, 0-100 */
  oran: number
}

/** Bundan az cevapta oran yanıltır: işaret konmaz. */
export const EN_AZ_CEVAP = 5

export function zorlukOzeti(cevaplar: { question_id: string; dogru: boolean }[]): Map<string, ZorlukKaydi> {
  const say = new Map<string, { n: number; d: number }>()
  for (const c of cevaplar) {
    const k = say.get(c.question_id) ?? { n: 0, d: 0 }
    k.n++
    if (c.dogru) k.d++
    say.set(c.question_id, k)
  }
  return new Map([...say].map(([id, k]) => [id, { n: k.n, oran: Math.round((k.d / k.n) * 100) }]))
}

export function zorlukEtiketi(z: ZorlukKaydi): 'kolay' | 'zor' | null {
  if (z.n < EN_AZ_CEVAP) return null
  if (z.oran >= 90) return 'kolay'
  if (z.oran <= 30) return 'zor'
  return null
}
