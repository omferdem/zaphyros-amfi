// Görselli anket (seçim ve sıralama): ayar.secenekler, sonuç hesapları ve CSV. Saf fonksiyonlar, birim testli.

import { CIKIS_SORUSU, cikisOku } from './cikisSorusu'

/** Anket ve sıralamada seçenek sınırı (veritabanı 0090 ile aynı). */
export const EN_AZ_SECENEK = 2
export const EN_COK_SECENEK = 10

export interface AnketSecenegi {
  ad: string
  gorsel?: string
}

/** "Ad | https://gorsel" satırlarından seçenekleri okur (2-10 seçenek; görsel isteğe bağlı, yalnız https). */
export function secenekleriOku(metin: string): { secenekler: AnketSecenegi[]; hata: string | null } {
  let satirlar = metin.split('\n').map((s) => s.trim()).filter(Boolean)
  // Tek satıra virgül ya da noktalı virgülle yazılmış liste
  if (satirlar.length === 1 && !satirlar[0].includes('|')) satirlar = satirlar[0].split(/[,;]/).map((s) => s.trim()).filter(Boolean)
  const secenekler: AnketSecenegi[] = []
  for (const satir of satirlar) {
    const [ad, ...kalan] = satir.split('|')
    const gorsel = kalan.join('|').trim()
    if (!ad.trim()) return { secenekler: [], hata: 'Her satırın başında seçenek adı olmalı.' }
    if (gorsel && !/^https:\/\/\S+$/i.test(gorsel)) return { secenekler: [], hata: `"${ad.trim()}" için görsel adresi https:// ile başlamalı.` }
    secenekler.push({ ad: ad.trim().slice(0, 60), ...(gorsel ? { gorsel } : {}) })
  }
  if (secenekler.length < 2) return { secenekler: [], hata: 'En az 2 seçenek (satır) yaz.' }
  if (secenekler.length > EN_COK_SECENEK) return { secenekler: [], hata: `En çok ${EN_COK_SECENEK} seçenek olabilir.` }
  return { secenekler, hata: null }
}

/** Seçenek adı yazılmadıysa otomatik adlar: seçimde A, B, C...; sıralamada 1, 2, 3... (resimler slaytta, öğrenci numarayı sıralar). */
export function otomatikSecenekler(tur: 'secim' | 'siralama', sayi: number): AnketSecenegi[] {
  const n = Math.min(EN_COK_SECENEK, Math.max(EN_AZ_SECENEK, Math.round(sayi)))
  return Array.from({ length: n }, (_, i) => ({ ad: tur === 'secim' ? String.fromCharCode(65 + i) : String(i + 1) }))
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

/** Genel sıralama: Borda puanına göre; eşit puanlı seçenekler aynı sırayı alır (1, 1, 3 gibi). Sıra çıktıda puana göre azalan dizilir. */
export function genelSiralama(puanlar: number[]): { secenek: number; sira: number; puan: number }[] {
  const sirali = puanlar.map((puan, secenek) => ({ secenek, puan })).sort((a, b) => b.puan - a.puan || a.secenek - b.secenek)
  const cikti: { secenek: number; sira: number; puan: number }[] = []
  sirali.forEach((x, i) => cikti.push({ ...x, sira: i > 0 && sirali[i - 1].puan === x.puan ? cikti[i - 1].sira : i + 1 }))
  return cikti
}

/** Sonuçların CSV'si (Excel için ; ayracı yerine virgül, UTF-8 BOM çağıran tarafta eklenir). */
export function anketCsv(tur: 'secim' | 'siralama', secenekler: AnketSecenegi[], sayilar: number[], siralamalar: { o: string; n: number }[] = []): string {
  const kac = (v: string) => `"${v.replace(/"/g, '""')}"`
  if (tur === 'secim') return ['Seçenek,Oy', ...secenekler.map((s, i) => `${kac(s.ad)},${sayilar[i] ?? 0}`)].join('\n')
  const m = bordaMatrisi(siralamalar, secenekler.length)
  const baslik = ['Seçenek', 'Borda puanı', ...secenekler.map((_, i) => `${i + 1}. sıra`)].join(',')
  return [baslik, ...secenekler.map((s, i) => [kac(s.ad), sayilar[i] ?? 0, ...m[i]].join(','))].join('\n')
}

export interface KatkiSatiri {
  taraf: number | null
  metin: string
  gizli?: boolean
}
export interface OzetAdimi {
  tur: string
  ayar: { soru?: string; mod?: string; etiketler?: string[]; secenekler?: AnketSecenegi[]; bulmaca?: { kelime: string; ipucu: string } }
}

/** Oturum özeti için bir etkinlik adımının sonucu: satırlar (etiket ve değer) ve indirilebilir CSV. */
export function etkinlikOzeti(adim: OzetAdimi, hamKatkilar: KatkiSatiri[]): { baslik: string; kisi: number; satirlar: { etiket: string; deger: number }[]; csv: string } {
  const a = adim.ayar
  const baslik = a.bulmaca ? `Kare bulmaca: ${a.bulmaca.kelime} (${a.bulmaca.ipucu})` : (a.soru ?? '')
  // Çıkış sorusunun iki alanı tek katkıdadır
  const katkilar =
    baslik === CIKIS_SORUSU
      ? hamKatkilar.map((k) => {
          const c = cikisOku(k.metin)
          return { ...k, metin: [c.kalan, c.anlamadim && `Anlamadığı: ${c.anlamadim}`].filter(Boolean).join(' · ') }
        })
      : hamKatkilar
  const kisi = katkilar.length
  if (adim.tur === 'oylama' && (a.mod === 'gorsel_secim' || a.mod === 'gorsel_siralama') && a.secenekler) {
    const n = a.secenekler.length
    if (a.mod === 'gorsel_secim') {
      const sayilar = Array.from({ length: n }, (_, i) => katkilar.filter((k) => k.taraf === i).length)
      return { baslik, kisi, satirlar: a.secenekler.map((s, i) => ({ etiket: s.ad, deger: sayilar[i] })), csv: anketCsv('secim', a.secenekler, sayilar) }
    }
    const grup = new Map<string, number>()
    for (const k of katkilar) grup.set(k.metin, (grup.get(k.metin) ?? 0) + 1)
    const siralamalar = [...grup].map(([o, c]) => ({ o, n: c }))
    const matris = bordaMatrisi(siralamalar, n)
    const puan = matris.map((satir) => satir.reduce((t, c, sira) => t + c * (n - 1 - sira), 0))
    return { baslik, kisi, satirlar: a.secenekler.map((s, i) => ({ etiket: s.ad, deger: puan[i] })), csv: anketCsv('siralama', a.secenekler, puan, siralamalar) }
  }
  if (adim.tur === 'oylama') {
    const [sol, sag] = a.etiketler ?? ['Katılıyorum', 'Katılmıyorum']
    const s0 = katkilar.filter((k) => k.taraf === 0).length
    const s1 = katkilar.filter((k) => k.taraf === 1).length
    return { baslik, kisi, satirlar: [{ etiket: sol, deger: s0 }, { etiket: sag, deger: s1 }], csv: `Taraf,Oy\n"${sol.replace(/"/g, '""')}",${s0}\n"${sag.replace(/"/g, '""')}",${s1}` }
  }
  const grup = new Map<string, { m: string; n: number }>()
  for (const k of katkilar) {
    const an = k.metin.toLocaleLowerCase('tr')
    grup.set(an, { m: grup.get(an)?.m ?? k.metin, n: (grup.get(an)?.n ?? 0) + 1 })
  }
  const sirali = [...grup.values()].sort((x, y) => y.n - x.n)
  return { baslik, kisi, satirlar: sirali.slice(0, 15).map((g) => ({ etiket: g.m, deger: g.n })), csv: ['Cevap,Kişi', ...sirali.map((g) => `"${g.m.replace(/"/g, '""')}",${g.n}`)].join('\n') }
}
