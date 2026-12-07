// Oyun sahnelerinin ortak oyuncu satırı türü. Eski enerji şeridi ve kendi 3,5 saniyelik yoklaması hiçbir yerde
// kullanılmıyordu, kaldırıldı; perdedeki enerji bilgisi EnerjiPaneli'nden (ortak kaynak) gelir.
import type { OyuncuSonucu } from '../lib/oyunMotoru'

export interface SeritOyuncusu {
  ad: string
  sonuc: OyuncuSonucu[]
  hizli?: (1 | 0)[]
  cevapladi?: boolean
}
