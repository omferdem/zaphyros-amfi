// Öğrencinin tek kimlik kuralı: telefon, enerji paneli, kadro şeridi ve sahne karakteri aynı özetten okur. Böylece aynı
// kişi her yerde aynı hayvan, renk, şekil, avatar görseli ve sahne karakteriyle görünür. Anahtar görünen addır (ekranların
// hepsinde ortak olan tek bilgi); takım ve enerji eşleştirmesi ise sunucunun verdiği oyuncu anahtarıyla yapılır.

const HAYVANLAR = ['🦊', '🐼', '🐯', '🐸', '🦉', '🐙', '🦁', '🐨', '🐧', '🦄', '🐝', '🦋', '🐬', '🦔', '🐢', '🦜', '🐺', '🐰', '🐳', '🦒', '🐞', '🦩', '🐿', '🦎']
const RENKLER = ['#f43f5e', '#38bdf8', '#10b981', '#fbbf24', '#8b5cf6', '#f97316', '#f472b6', '#22d3ee']
export type AvatarSekli = 'daire' | 'kare' | 'baklava' | 'altigen'
const SEKILLER: AvatarSekli[] = ['daire', 'kare', 'baklava', 'altigen']
const GORSELLER = ['aslan', 'kartal', 'yunus', 'kaplan', 'panda', 'tilki', 'baykus', 'kurt', 'penguen', 'ahtapot', 'kelebek', 'kaplumbaga', 'ay', 'gunes', 'yildirim', 'yaprak']
/** Sahnedeki insan karakteri sayısı (ogrenci-1..8, kahraman-1..8) */
export const SAHNE_KARAKTERI = 8

export const SEKIL_KIRPMASI: Record<AvatarSekli, string> = {
  daire: 'circle(50%)',
  kare: 'inset(4% round 18%)',
  baklava: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
  altigen: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)',
}

export interface Kimlik {
  /** Ekranlar arasında karşılaştırılabilen kısa kod (data-kimlik) */
  kod: string
  /** 0..23; avatar görseli ve sahne karakteri bundan çıkar: aynı hayvan hep aynı karakter */
  hayvanNo: number
  hayvan: string
  renk: string
  sekil: AvatarSekli
  gorsel: string
  /** 1..8 */
  sahneKarakteri: number
}

export function kimlik(anahtar: string): Kimlik {
  let h = 2166136261
  for (const c of anahtar.trim().toLocaleLowerCase('tr')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const hayvanNo = h % HAYVANLAR.length
  const renkNo = (h >>> 8) % RENKLER.length
  const sekilNo = (h >>> 16) % SEKILLER.length
  return {
    kod: `${hayvanNo}.${renkNo}.${sekilNo}`,
    hayvanNo,
    hayvan: HAYVANLAR[hayvanNo],
    renk: RENKLER[renkNo],
    sekil: SEKILLER[sekilNo],
    gorsel: `ui-avatar-${GORSELLER[hayvanNo % GORSELLER.length]}.webp`,
    sahneKarakteri: (hayvanNo % SAHNE_KARAKTERI) + 1,
  }
}

/** Addan 1..n arasında sabit sıra numarası; n = 8 için sahne karakteriyle aynıdır */
export const kimlikSirasi = (anahtar: string, n: number) => (kimlik(anahtar).hayvanNo % n) + 1
