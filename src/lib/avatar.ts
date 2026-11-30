// Takma ada göre değişmeyen simge: hayvan, renk ve şekil. Etkinlikte kimse gerçek adını yazmadan kendini bulur.
// Şekil, rengi ayırt edemeyenler için ikinci ayraçtır.

const HAYVANLAR = ['🦊', '🐼', '🐯', '🐸', '🦉', '🐙', '🦁', '🐨', '🐧', '🦄', '🐝', '🦋', '🐬', '🦔', '🐢', '🦜', '🐺', '🐰', '🐳', '🦒', '🐞', '🦩', '🐿', '🦎']
const RENKLER = ['#f43f5e', '#38bdf8', '#10b981', '#fbbf24', '#8b5cf6', '#f97316', '#f472b6', '#22d3ee']
export type AvatarSekli = 'daire' | 'kare' | 'baklava' | 'altigen'
const SEKILLER: AvatarSekli[] = ['daire', 'kare', 'baklava', 'altigen']

export interface Avatar {
  hayvan: string
  renk: string
  sekil: AvatarSekli
}

export function avatar(ad: string): Avatar {
  let h = 2166136261
  for (const c of ad.toLocaleLowerCase('tr')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return { hayvan: HAYVANLAR[h % HAYVANLAR.length], renk: RENKLER[(h >>> 8) % RENKLER.length], sekil: SEKILLER[(h >>> 16) % SEKILLER.length] }
}

export const SEKIL_KIRPMASI: Record<AvatarSekli, string> = {
  daire: 'circle(50%)',
  kare: 'inset(4% round 18%)',
  baklava: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
  altigen: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0 50%)',
}

const GORSELLER = ['aslan', 'kartal', 'yunus', 'kaplan', 'panda', 'tilki', 'baykus', 'kurt', 'penguen', 'ahtapot', 'kelebek', 'kaplumbaga', 'ay', 'gunes', 'yildirim', 'yaprak']

/** Takma ada göre değişmeyen avatar görseli */
export function avatarGorseli(ad: string): string {
  let h = 0
  for (let i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) >>> 0
  return `ui-avatar-${GORSELLER[h % GORSELLER.length]}.webp`
}
