// Ders hızı: şube bir derste kaç adım ilerliyor, akışın kalanı kaç ders sürer (saf fonksiyonlar).
import { bosDeneme } from './dersOnerisi'
import type { AdimAyari, AdimTuru } from './tipler'

export interface HizOturumu {
  basladi: string
  bitti: string | null
  lesson_id: string | null
  /** Oturumun kaldığı adımın akıştaki sırası (1'den başlar) */
  sira: number | null
  toplam: number
  katilan?: number
}

/** Bundan kısa oturum ders sayılmaz */
const EN_AZ_SURE = 30 * 60_000
/** Bundan az dersle tahmin yapılmaz */
const EN_AZ_DERS = 2

/**
 * Tek şubenin derslerinde ilerlenen adım sayıları. Akış önceki oturumda yarım kaldıysa ders oradan başlamıştır; akış baştan
 * alındıysa (kaldığı yer başlangıcın gerisindeyse) 1. adımdan. Hiç ilerlenmemiş ders sayılmaz; boş deneme kaldığı yeri değiştirmez.
 */
export function dersAdimlari(oturumlar: HizOturumu[]): number[] {
  const kalinan = new Map<string, number>()
  const sonuc: number[] = []
  for (const o of [...oturumlar].sort((a, b) => a.basladi.localeCompare(b.basladi))) {
    if (!o.lesson_id || o.sira === null || bosDeneme(o)) continue
    const onceki = kalinan.get(o.lesson_id) ?? 1
    kalinan.set(o.lesson_id, o.sira >= o.toplam ? 1 : o.sira)
    if (!o.katilan || !o.bitti || Date.parse(o.bitti) - Date.parse(o.basladi) < EN_AZ_SURE) continue
    const fark = o.sira - (o.sira < onceki ? 1 : onceki)
    if (fark > 0) sonuc.push(fark)
  }
  return sonuc
}

/** Ders başına ortanca adım sayısı; yeterli ders yoksa null */
export function dersHizi(adimlar: number[]): number | null {
  if (adimlar.length < EN_AZ_DERS) return null
  const s = [...adimlar].sort((a, b) => a - b)
  const o = s.length >> 1
  return s.length % 2 ? s[o] : (s[o - 1] + s[o]) / 2
}

/** "Kalan 38 adım, senin hızınla yaklaşık 2-3 ders"; kalan bir derse sığıyorsa null */
export function kalanMetni(kalan: number, hiz: number | null): string | null {
  if (!hiz || kalan <= hiz) return null
  const az = Math.floor(kalan / hiz)
  const cok = Math.ceil(kalan / hiz)
  return `Kalan ${kalan} adım, senin hızınla yaklaşık ${az === cok ? az : `${az}-${cok}`} ders`
}

/** Baştan işlenen akışta derslerin tahminen biteceği adım numaraları (1'den başlar); son ders yazılmaz */
export function dersSonlari(toplam: number, hiz: number | null): number[] {
  const sonuc: number[] = []
  if (!hiz || toplam <= hiz) return sonuc
  for (let n = 1; Math.round(1 + n * hiz) < toplam; n++) sonuc.push(Math.round(1 + n * hiz))
  return sonuc
}

const SORULAR: AdimTuru[] = ['soru', 'fikir', 'oylama']
export const soruAdimiMi = (tur: AdimTuru) => SORULAR.includes(tur)

/** Dersin sonuna kopyalanacak adım: çıkış bileti, yoksa akışın son sorusu; ikisi de yoksa null */
export function cikisAdayi<T extends { tur: AdimTuru; ayar: AdimAyari }>(adimlar: T[]): T | null {
  const sorular = adimlar.filter((a) => soruAdimiMi(a.tur))
  return sorular.findLast((a) => /çıkış\s+(bileti|sorusu)/i.test(a.ayar.soru ?? '')) ?? sorular.at(-1) ?? null
}
