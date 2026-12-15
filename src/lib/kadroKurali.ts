// Alttaki ortak öğrenci şeridi (SahneKadro) ne zaman çıkar: sahnenin kendi öğrenci satırı varsa çıkmaz, aynı öğrenciler iki kez görünmesin.
// Hoca "Alt öğrenci şeridi" anahtarıyla bunu sahneye bakmadan açıp kapatabilir (tercih bu bilgisayarda saklanır).
import type { OyunAnahtari } from './oyun'

/**
 * Her öğrenciyi kendi sahnesinde gösteren oyunlar (ejderha, arena, zombi, roket enerji barıyla; kale ve kule asker/işçi satırıyla; halat takım sıralarıyla).
 * Orman ve zirve (merdiven) görünen sayıyı sınırladığı, hoca yarışı ve kavga öğrenci göstermediği için şeritle kalır.
 */
export const KENDI_KADROSU: readonly OyunAnahtari[] = ['ejderha', 'arena', 'zombi', 'roket', 'kale', 'kule', 'halat']

export type SeritTercihi = 'oto' | 'ac' | 'kapat'

export function seritGorunsunMu(oyun: OyunAnahtari | null, tercih: SeritTercihi): boolean {
  if (tercih === 'ac') return true
  if (tercih === 'kapat') return false
  return !(oyun !== null && KENDI_KADROSU.includes(oyun))
}

export function seritTercihiOku(): SeritTercihi {
  try {
    const d = localStorage.getItem('amfi_alt_serit')
    return d === '1' ? 'ac' : d === '0' ? 'kapat' : 'oto'
  } catch {
    return 'oto'
  }
}

export function seritTercihiYaz(t: SeritTercihi) {
  try {
    if (t === 'oto') localStorage.removeItem('amfi_alt_serit')
    else localStorage.setItem('amfi_alt_serit', t === 'ac' ? '1' : '0')
  } catch {
    /* önemsiz */
  }
}
