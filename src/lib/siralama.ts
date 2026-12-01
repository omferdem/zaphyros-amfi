// Oyun anındaki canlı sıralama: yalnız ilk 10 ve son 5 görünür, tamamı oyun sonu podyumunda. Avatar şeridi herkesi gösterir
// ama yalnızca enerji çubuğuyla (isim ve puan yok).
import { kadroGruplari, kadroSirala, type KadroGrubu, type KadroOyuncusu } from './kadro'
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
  /** Hücre boyu: enerji çubuğu, avatar ve takım çizgisi */
  boy: number
  avatar: number
  sutun: number
  satir: number
}

export const SERIT_EN_COK = 26
export const SERIT_EN_AZ = 12
const SERIT_SATIR = 2

/** Herkes mümkünse 2 satırda görünsün diye hücre eni, kişi sayısına göre 12 ile 26 px arasında seçilir (sağdaki kutuya yer kalsın) */
export function seritYerlesimi(kisi: number, genislik: number): SeritYerlesimi {
  const bos = { en: SERIT_EN_COK, boy: SERIT_EN_COK + 6, avatar: SERIT_EN_COK - 4, sutun: 1, satir: 0 }
  if (kisi <= 0 || genislik <= 0) return bos
  const istenen = Math.floor(genislik / Math.ceil(kisi / SERIT_SATIR))
  const en = Math.max(SERIT_EN_AZ, Math.min(SERIT_EN_COK, istenen))
  const sutun = Math.max(1, Math.floor(genislik / en))
  const avatar = Math.max(8, en - 4)
  return { en, boy: avatar + 10, avatar, sutun, satir: Math.ceil(kisi / sutun) }
}

/** Şerit hücreleri: takım sırasıyla, her takımın içinde puana göre */
export const seritSirasi = (gruplar: KadroGrubu[]): { o: KadroOyuncusu; anahtar: KadroGrubu['anahtar'] }[] => gruplar.flatMap((g) => g.oyuncular.map((o) => ({ o, anahtar: g.anahtar })))
