// "Başka içerikten hafta getir": kimlik, ad ve çakışma kuralları (saf, birim testlenir).
import { adaGoreHafta, arsivMi, ARSIV_EKI } from './gecis'
import { md5 } from './md5'
import { paketAdi } from './paket'
import type { AdimAyari, Akis, Soru } from './tipler'

/**
 * Kopyanın kimliği kaynağın ve hedefin kimliğinden türetilir. Yarıda kalan aktarma yeniden başlayınca aynı kimlikler çıkar:
 * yazılmış kayıt ikinci kez yazılmaz, aynı sunum iki haftada kullanılıyorsa bir kez kopyalanır.
 */
export function kopyaKimligi(hedefIcerik: string, kaynakId: string): string {
  const h = md5(`zapedu-kopya|${hedefIcerik}|${kaynakId}`)
  // UUID biçimi: sürüm 8 (uygulamaya özel), RFC 9562 türü
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`
}

const EN_UZUN_AD = 200
/** Ek sona eklenir; ad sınırı aşılırsa baştaki ad kısalır, ek korunur */
export const adaEkle = (ad: string, ek: string) => `${ad.slice(0, EN_UZUN_AD - ek.length - 1).trimEnd()} ${ek}`

export type Karar = 'yanina' | 'yerine'

/** Hedefte aynı haftanın (haftasız akışta aynı adın) arşivlenmemiş akışları. */
export function cakisanlar(kaynak: Pick<Akis, 'ad'>, hedef: Akis[]): Akis[] {
  const h = adaGoreHafta(kaynak.ad)
  return hedef.filter((a) => !arsivMi(a.ad) && (h === null ? a.ad.trim() === kaynak.ad.trim() : adaGoreHafta(a.ad) === h))
}

export interface KopyaPlani {
  ad: string
  /** null: sona eklenir */
  sira: number | null
  arsivlenecek: { id: string; ad: string; sira: number }[]
}

export function kopyaPlani(kaynak: Pick<Akis, 'ad'>, hedef: Akis[], karar: Karar): KopyaPlani {
  const c = cakisanlar(kaynak, hedef)
  if (c.length === 0) return { ad: kaynak.ad, sira: null, arsivlenecek: [] }
  if (karar === 'yanina') return { ad: adaEkle(kaynak.ad, '(yeni)'), sira: c[0].sira, arsivlenecek: [] }
  const son = Math.max(...hedef.map((a) => a.sira))
  return { ad: kaynak.ad, sira: c[0].sira, arsivlenecek: c.map((a, i) => ({ id: a.id, ad: adaEkle(a.ad, ARSIV_EKI), sira: son + i + 1 })) }
}

/** Haftanın bütün paketleri ve akışın adımlarında geçen sorular. */
export function kopyalanacakSorular(akisAdi: string, adimSorulari: ReadonlySet<string>, sorular: Soru[]): Soru[] {
  const h = adaGoreHafta(akisAdi)
  return sorular.filter((s) => adimSorulari.has(s.id) || (h !== null && adaGoreHafta(paketAdi(s)) === h))
}

/**
 * Kopyalanan soruların satırları. Hedefte aynı adlı başka bir paket varsa ikisi karışmasın diye ada "(yeni)" eklenir;
 * "yerine geçsin" seçilince yeni paket haftanın önerisinde öne geçer (`ek.oncelik`).
 */
export function soruSatirlari(kaynak: Soru[], hedefIcerik: string, hedefSorulari: Pick<Soru, 'id' | 'ek'>[], karar: Karar): Omit<Soru, never>[] {
  const kimlik = new Map(kaynak.map((s) => [s.id, kopyaKimligi(hedefIcerik, s.id)]))
  const benim = new Set(kimlik.values())
  const dolu = new Set(hedefSorulari.filter((s) => !benim.has(s.id)).map((s) => paketAdi(s as Soru)))
  return kaynak.map((s) => {
    const paket = paketAdi(s)
    const { oncelik: _eski, ...ek } = s.ek ?? {}
    return {
      ...s,
      id: kimlik.get(s.id)!,
      subject_id: hedefIcerik,
      ek: { ...ek, ...(paket && dolu.has(paket) ? { paket: adaEkle(paket, '(yeni)') } : {}), ...(paket && karar === 'yerine' ? { oncelik: '1' } : {}) },
    }
  })
}

/** Fotoğraf adımındaki adres içeriğin kendi deposunu gösteriyorsa kaynak yolu; değilse null. */
export function fotoYolu(ayar: AdimAyari, icerikId: string): string | null {
  const m = /\/storage\/v1\/object\/public\/etkinlik-fotograflari\/([^?#]+)/.exec(ayar.url ?? '')
  return m && m[1].startsWith(`${icerikId}/`) ? m[1] : null
}

export const boyutYazisi = (bayt: number) => (bayt < 1024 * 1024 ? `${Math.round(bayt / 1024)} KB` : `${(bayt / (1024 * 1024)).toLocaleString('tr', { maximumFractionDigits: bayt < 10 * 1024 * 1024 ? 1 : 0 })} MB`)
