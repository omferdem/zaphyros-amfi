// Panelde ve kumandada hangi dönemin dersleri görünür: hocanın son seçtiği, yoksa bugüne göre süren dönem.
import type { Donem } from './tipler'

export const SECILI_DONEM = 'amfi_secili_donem'

/** Bugüne göre varsayılan dönem: başlamış dönemlerin en yenisi; hiçbiri başlamadıysa en yakın gelecek dönem. */
export function varsayilanDonem(donemler: Donem[]): string {
  const bugun = new Date().toISOString().slice(0, 10)
  const baslamis = donemler.find((d) => d.baslangic <= bugun)
  return (baslamis ?? donemler[donemler.length - 1]).id
}
