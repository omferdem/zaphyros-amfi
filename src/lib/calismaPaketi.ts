// Ders dışı kendi hızında öğrenci çalışması (/calis) ve geçmiş yanlışlardan otomatik tekrar paketi seçici.
// Çalışma paketi deflate-raw + base64url ile bağlantı içinde taşınır: veritabanı sorgusu ya da Realtime bağlantısı harcamaz,
// yüzlerce öğrenci sınav gecesi aynı anda çalışsa da sunucuya sıfır yük bindirir.

import { kokAdres } from './adres'
import type { ZorlukKaydi } from './soruZorlugu'
import type { Soru } from './tipler'

export interface CalismaSorusu {
  soru: string
  dogru: string
  yanlislar: string[]
}

export interface CalismaPaketi {
  baslik: string
  sorular: CalismaSorusu[]
}

/** Sıkıştırılmış pakete konacak en çok soru sayısı (bağlantı WhatsApp ve OBS'de rahat paylaşılsın diye). */
export const EN_COK_CALISMA_SORUSU = 30

function base64UrlKodla(baytlar: Uint8Array): string {
  let ikili = ''
  for (let i = 0; i < baytlar.length; i++) ikili += String.fromCharCode(baytlar[i])
  return btoa(ikili).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlCoz(metin: string): Uint8Array {
  const b64 = metin.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((metin.length + 3) % 4)
  const ikili = atob(b64)
  const cikti = new Uint8Array(ikili.length)
  for (let i = 0; i < ikili.length; i++) cikti[i] = ikili.charCodeAt(i)
  return cikti
}

async function akisiOku(akis: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const okuyucu = akis.getReader()
  const parcalar: Uint8Array[] = []
  let toplam = 0
  for (;;) {
    const { done, value } = await okuyucu.read()
    if (done) break
    if (value) {
      parcalar.push(value)
      toplam += value.length
    }
  }
  const birlesik = new Uint8Array(toplam)
  let konum = 0
  for (const p of parcalar) {
    birlesik.set(p, konum)
    konum += p.length
  }
  return birlesik
}

export async function calismaPaketiKodla(paket: CalismaPaketi): Promise<string> {
  const kisa = {
    b: paket.baslik.trim().slice(0, 100) || 'Tekrar Çalışması',
    s: paket.sorular
      .slice(0, EN_COK_CALISMA_SORUSU)
      .map((q) => [q.soru.trim().slice(0, 320), q.dogru.trim().slice(0, 140), ...q.yanlislar.slice(0, 4).map((y) => y.trim().slice(0, 140))]),
  }
  const ham = new TextEncoder().encode(JSON.stringify(kisa))
  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('deflate-raw')
    const yazici = cs.writable.getWriter()
    void yazici.write(ham)
    void yazici.close()
    const sikismis = await akisiOku(cs.readable)
    return 'd.' + base64UrlKodla(sikismis)
  }
  return 'u.' + base64UrlKodla(ham)
}

export async function calismaPaketiCoz(kod: string | null | undefined): Promise<CalismaPaketi | null> {
  if (!kod || kod.length < 4) return null
  try {
    const sikismisMi = kod.startsWith('d.')
    const govde = kod.startsWith('d.') || kod.startsWith('u.') ? kod.slice(2) : kod
    const baytlar = base64UrlCoz(govde)
    let cozulmus: Uint8Array
    if (sikismisMi) {
      if (typeof DecompressionStream === 'undefined') return null
      const ds = new DecompressionStream('deflate-raw')
      const yazici = ds.writable.getWriter()
      void yazici.write(baytlar as unknown as BufferSource)
      void yazici.close()
      cozulmus = await akisiOku(ds.readable)
    } else {
      cozulmus = baytlar
    }
    const veri = JSON.parse(new TextDecoder().decode(cozulmus)) as { b?: unknown; s?: unknown }
    if (!Array.isArray(veri.s) || veri.s.length === 0) return null
    const sorular: CalismaSorusu[] = []
    for (const satir of veri.s) {
      if (!Array.isArray(satir) || satir.length < 2) continue
      const [soru, dogru, ...yanlislar] = satir.map((x) => String(x ?? '').trim())
      if (!soru || !dogru) continue
      sorular.push({ soru, dogru, yanlislar: yanlislar.filter(Boolean) })
    }
    if (sorular.length === 0) return null
    return { baslik: typeof veri.b === 'string' && veri.b.trim() ? veri.b.trim() : 'Tekrar Çalışması', sorular }
  } catch {
    return null
  }
}

export function calismaAdresi(kod: string): string {
  return `${kokAdres()}#/calis?v=${kod}`
}

/**
 * Geçmiş oturumlarda en çok yanlış yapılan soruları seçer (aynı metinli kopyaları tekilleştirir).
 * Varsayılan olarak en az 3 kez cevaplanmış ve doğru oranı %60'ın altında kalmış en zor 20 soruyu döndürür.
 */
export function zorlanilanSorularSec(
  sorular: Soru[],
  zorluk: ReadonlyMap<string, ZorlukKaydi>,
  secenek: { esikOran?: number; enAzCevap?: number; enCok?: number } = {},
): (Soru & { dogruOrani: number; cevapSayisi: number })[] {
  const esik = secenek.esikOran ?? 60
  const enAz = secenek.enAzCevap ?? 3
  const enCok = secenek.enCok ?? 20
  const gorulen = new Set<string>()
  return sorular
    .flatMap((s) => {
      const z = zorluk.get(s.id)
      if (!z || z.n < enAz || z.oran >= esik) return []
      return [{ ...s, dogruOrani: z.oran, cevapSayisi: z.n }]
    })
    .sort((a, b) => a.dogruOrani - b.dogruOrani || b.cevapSayisi - a.cevapSayisi)
    .filter((s) => {
      const anahtar = s.soru.trim().toLocaleLowerCase('tr')
      if (gorulen.has(anahtar)) return false
      gorulen.add(anahtar)
      return true
    })
    .slice(0, enCok)
}
