// Oyun anındaki canlı sıralama: yalnız ilk 10 ve son 5 görünür, tamamı oyun sonu podyumunda. Avatar şeridi herkesi gösterir
// ve altında adıyla, enerji çubuğuyla (puan yok); 73 kişiden sonra sayfalanır.
import { kadroGruplari, kadroSirala, type KadroGrubu, type KadroOyuncusu } from './kadro'
import { SAYFA_ESIGI, sabitSira, SAYFA_KISI, isimBicimi, sayfaSayisi, type IsimBicimi } from './isimKurali'
import type { EnerjiliOyuncu, TakimEnerjisi } from './takimEnerjisi'

export const ILK_SAYISI = 10
export const SON_SAYISI = 5

export interface SiralamaBolumleri {
  ilk: KadroOyuncusu[]
  son: KadroOyuncusu[]
  /** Ne ilkte ne sonda olan, görünmeyen kişi sayısı */
  gizli: number
}

/** Sıralı listeden ilk 10 ile son 5; 15 kişi ya da azsa hepsi "ilk" bölümünde, son boştur */
export function siralamaBolumleri(sirali: KadroOyuncusu[]): SiralamaBolumleri {
  if (sirali.length <= ILK_SAYISI + SON_SAYISI) return { ilk: sirali, son: [], gizli: 0 }
  return { ilk: sirali.slice(0, ILK_SAYISI), son: sirali.slice(-SON_SAYISI), gizli: sirali.length - ILK_SAYISI - SON_SAYISI }
}

type Veri = { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[] }
type Puan = { ad: string; k?: string; puan: number; sira: number }

/** Herkes tek listede: puana, eşitse enerjiye, sonra ada göre */
export const tumKadro = (veri: Veri, puanlar: Puan[]): KadroOyuncusu[] => kadroSirala(kadroGruplari(veri, puanlar).flatMap((g) => g.oyuncular))

export interface SeritYerlesimi {
  /** Hücre eni (px) */
  en: number
  /** Hücre boyu: enerji çubuğu, avatar, takım çizgisi ve isim */
  boy: number
  avatar: number
  sutun: number
  satir: number
  /** İsim biçimi (isimKurali): 'tam' ya da 'ilk' ad, en çok karakter ve punto */
  isim: IsimBicimi
  /** 73 kişi ve üstü: şerit sayfalanır */
  sayfali: boolean
  /** Bir sayfada gösterilen kişi (sayfalı değilse hepsi) */
  gorunen: number
  sayfa: number
}

// Her avatarın altında her zaman ad yazar (CLAUDE.md değil, hocanın 2 Aralık kararı): hücre enini ad belirler
const HUCRE_TAM = { en: 76, avatar: 26, ad: 15 }
const HUCRE_ILK = { en: 56, avatar: 22, ad: 14 }

/** Hücre ölçüsü isim kuralına göre sabittir; kalabalıkta satır sayısı artar, 73 ve üstünde şerit sayfalanır (sayfa başına 36 kişi) */
export function seritYerlesimi(kisi: number, genislik: number): SeritYerlesimi {
  const isim = isimBicimi(kisi)
  const h = isim.kip === 'tam' ? HUCRE_TAM : HUCRE_ILK
  const sayfali = kisi > SAYFA_ESIGI
  const gorunen = sayfali ? SAYFA_KISI : kisi
  const boy = h.avatar + 6 + h.ad
  const bos = { en: h.en, boy, avatar: h.avatar, sutun: 1, satir: 0, isim, sayfali, gorunen, sayfa: sayfaSayisi(kisi) }
  if (kisi <= 0 || genislik <= 0) return bos
  const sutun = Math.max(1, Math.floor(genislik / h.en))
  return { ...bos, sutun, satir: Math.ceil(gorunen / sutun) }
}

/** Şerit hücreleri: takım sırasıyla, her takımın içinde alfabetik (puan değişince yerler karışmasın) */
export const seritSirasi = (gruplar: KadroGrubu[]): { o: KadroOyuncusu; anahtar: KadroGrubu['anahtar'] }[] => gruplar.flatMap((g) => sabitSira(g.oyuncular).map((o) => ({ o, anahtar: g.anahtar })))
