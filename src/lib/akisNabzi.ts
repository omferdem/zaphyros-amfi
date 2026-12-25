// Akışın nabzı: öğrencinin yalnız izlediği en uzun slayt dizisi. Saf fonksiyonlar, birim testlenir.
import type { AdimTuru } from './tipler'

/** Bu türler öğrenciyi işe katar; ötekiler (slayt, video, yoklama) diziyi bölmez. */
const ETKILESIM: AdimTuru[] = ['soru', 'fikir', 'oylama', 'oyun']

type NabizAdimi = { tur: AdimTuru; ayar?: { etkinlik?: unknown } }

/** Bundan kısa diziler gösterilmez */
export const NABIZ_ESIGI = 8

export interface EtkilesimsizBolum {
  /** Bölümdeki slaytların akıştaki yerleri (0'dan başlar) */
  slaytlar: number[]
  /** İlk ve son slaytın adım numarası (1'den başlar) */
  bas: number
  son: number
}

/** Akışı etkileşim adımlarından böler; slaytı olmayan parçalar atlanır. */
export function etkilesimsizBolumler(adimlar: NabizAdimi[]): EtkilesimsizBolum[] {
  const sonuc: EtkilesimsizBolum[] = []
  let slaytlar: number[] = []
  const kapat = () => {
    if (slaytlar.length) sonuc.push({ slaytlar, bas: slaytlar[0] + 1, son: slaytlar[slaytlar.length - 1] + 1 })
    slaytlar = []
  }
  adimlar.forEach((a, i) => {
    if (ETKILESIM.includes(a.tur) || a.ayar?.etkinlik) kapat()
    else if (a.tur === 'slayt') slaytlar.push(i)
  })
  kapat()
  return sonuc
}

/** En çok slaytı olan bölüm; eşitlikte ilki. Slayt yoksa null. */
export function enUzunEtkilesimsiz(adimlar: NabizAdimi[]): EtkilesimsizBolum | null {
  return etkilesimsizBolumler(adimlar).reduce<EtkilesimsizBolum | null>((en, b) => (!en || b.slaytlar.length > en.slaytlar.length ? b : en), null)
}

/** "En uzun etkileşimsiz bölüm: 20 slayt (2-21)"; eşiğin altındaysa null. */
export function nabizMetni(adimlar: NabizAdimi[]): string | null {
  const b = enUzunEtkilesimsiz(adimlar)
  return b && b.slaytlar.length >= NABIZ_ESIGI ? `En uzun etkileşimsiz bölüm: ${b.slaytlar.length} slayt (${b.bas}-${b.son})` : null
}
