// Takma ada göre değişmeyen simge: hayvan, renk ve şekil. Etkinlikte kimse gerçek adını yazmadan kendini bulur.
// Şekil, rengi ayırt edemeyenler için ikinci ayraçtır. Kural kimlik.ts'dedir.
import { kimlik, type AvatarSekli } from './kimlik'

export { SEKIL_KIRPMASI, type AvatarSekli } from './kimlik'

export interface Avatar {
  hayvan: string
  renk: string
  sekil: AvatarSekli
}

export function avatar(ad: string): Avatar {
  const { hayvan, renk, sekil } = kimlik(ad)
  return { hayvan, renk, sekil }
}

/** Takma ada göre değişmeyen avatar görseli */
export function avatarGorseli(ad: string): string {
  return kimlik(ad).gorsel
}
