// Öğrencinin tekrar kartları: derste sorulan ve cevabı açıklanan sorular yalnız bu telefonda saklanır, sunucuya hiçbir şey gitmez.
// Yanlış yapılan ya da boş bırakılan soru, öğrenci tekrarda "Biliyorum" diyene kadar "çalışılacak" kalır.
import { oku, sakla } from './cihaz'

export interface TekrarKarti {
  soru: string
  dogru: string
  /** Öğrencinin derste seçtiği şık; cevap vermediyse null */
  benim: string | null
  ders: string
  baslik: string
  /** Yıl-ay-gün */
  gun: string
  /** Biliyor mu: derste doğru yaptı ya da tekrarda "Biliyorum" dedi */
  biliyor: boolean
}

const ANAHTAR = 'amfi_tekrar'
/** Bir dönemin bütün derslerine yeter, telefonun depolama sınırını zorlamaz */
export const EN_COK_KART = 500

/** Yeni kartı listeye katar: aynı dersin aynı sorusu tek kartta durur, son cevap geçerlidir; sınır aşılınca önce bilinen eski kartlar düşer. */
export function kartKat(liste: TekrarKarti[], yeni: TekrarKarti): TekrarKarti[] {
  const kalan = liste.filter((k) => !(k.soru === yeni.soru && k.ders === yeni.ders))
  const sonuc = [...kalan, yeni]
  while (sonuc.length > EN_COK_KART) {
    const i = sonuc.findIndex((k) => k.biliyor)
    sonuc.splice(i >= 0 ? i : 0, 1)
  }
  return sonuc
}

export function kartlariOku(): TekrarKarti[] {
  try {
    const l = JSON.parse(oku(ANAHTAR) ?? '[]') as unknown
    return Array.isArray(l) ? (l as TekrarKarti[]).filter((k) => typeof k?.soru === 'string' && typeof k.dogru === 'string') : []
  } catch {
    return []
  }
}
export const kartlariYaz = (l: TekrarKarti[]): void => sakla(ANAHTAR, JSON.stringify(l))
export const kartEkle = (k: TekrarKarti): void => kartlariYaz(kartKat(kartlariOku(), k))

/** Çalışma sırası: önce bilinmeyenler (eskiden yeniye), istenirse ardından bilinenler */
export const calisilacaklar = (l: TekrarKarti[], hepsi: boolean): TekrarKarti[] => [...l.filter((k) => !k.biliyor), ...(hepsi ? l.filter((k) => k.biliyor) : [])]
