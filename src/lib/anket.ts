// Görselli anket (seçim ve sıralama): ayar.secenekler, sonuç hesapları ve CSV. Saf fonksiyonlar, birim testli.

export interface AnketSecenegi {
  ad: string
  gorsel?: string
}

/** "Ad | https://gorsel" satırlarından seçenekleri okur (2-6 seçenek; görsel isteğe bağlı, yalnız https). */
export function secenekleriOku(metin: string): { secenekler: AnketSecenegi[]; hata: string | null } {
  const satirlar = metin.split('\n').map((s) => s.trim()).filter(Boolean)
  const secenekler: AnketSecenegi[] = []
  for (const satir of satirlar) {
    const [ad, ...kalan] = satir.split('|')
    const gorsel = kalan.join('|').trim()
    if (!ad.trim()) return { secenekler: [], hata: 'Her satırın başında seçenek adı olmalı.' }
    if (gorsel && !/^https:\/\/\S+$/i.test(gorsel)) return { secenekler: [], hata: `"${ad.trim()}" için görsel adresi https:// ile başlamalı.` }
    secenekler.push({ ad: ad.trim().slice(0, 60), ...(gorsel ? { gorsel } : {}) })
  }
  if (secenekler.length < 2) return { secenekler: [], hata: 'En az 2 seçenek (satır) yaz.' }
  if (secenekler.length > 6) return { secenekler: [], hata: 'En çok 6 seçenek olabilir.' }
  return { secenekler, hata: null }
}

export const secenekleriYaz = (s: AnketSecenegi[] | undefined): string => (s ?? []).map((x) => (x.gorsel ? `${x.ad} | ${x.gorsel}` : x.ad)).join('\n')

/** Sıralamayı "2,0,1" metnine çevirir ve geri okur; geçerli değilse null. */
export const siralamaYaz = (sira: number[]): string => sira.join(',')
export function siralamaOku(metin: string, n: number): number[] | null {
  const k = metin.split(',').map(Number)
  if (k.length !== n || k.some((x) => !Number.isInteger(x) || x < 0 || x >= n) || new Set(k).size !== n) return null
  return k
}

/** Borda matrisi: satır seçenek, sütun sıra (0 = birinci); hücre o sırayı veren kişi sayısı. */
export function bordaMatrisi(siralamalar: { o: string; n: number }[], n: number): number[][] {
  const m = Array.from({ length: n }, () => Array<number>(n).fill(0))
  for (const s of siralamalar) {
    const k = siralamaOku(s.o, n)
    if (!k) continue
    k.forEach((secenek, sira) => {
      m[secenek][sira] += s.n
    })
  }
  return m
}

/** Sonuçların CSV'si (Excel için ; ayracı yerine virgül, UTF-8 BOM çağıran tarafta eklenir). */
export function anketCsv(tur: 'secim' | 'siralama', secenekler: AnketSecenegi[], sayilar: number[], siralamalar: { o: string; n: number }[] = []): string {
  const kac = (v: string) => `"${v.replace(/"/g, '""')}"`
  if (tur === 'secim') return ['Seçenek,Oy', ...secenekler.map((s, i) => `${kac(s.ad)},${sayilar[i] ?? 0}`)].join('\n')
  const m = bordaMatrisi(siralamalar, secenekler.length)
  const baslik = ['Seçenek', 'Borda puanı', ...secenekler.map((_, i) => `${i + 1}. sıra`)].join(',')
  return [baslik, ...secenekler.map((s, i) => [kac(s.ad), sayilar[i] ?? 0, ...m[i]].join(','))].join('\n')
}
