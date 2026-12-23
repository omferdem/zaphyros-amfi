import { useEffect, useState } from 'react'
import { durakSorulari } from './hizliDurak'

/** "Bu soru durakta kullanıldı" işareti için; okunamazsa işaret çıkmaz, seçim etkilenmez. */
export function useDurakSorulari(icerikId: string | undefined, oturumId: string | null, etkin = true): Set<string> {
  const [idler, setIdler] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!icerikId || !etkin) return
    let iptal = false
    durakSorulari(icerikId, oturumId)
      .then((s) => !iptal && setIdler(s))
      .catch(() => {})
    return () => {
      iptal = true
    }
  }, [icerikId, oturumId, etkin])
  return idler
}
