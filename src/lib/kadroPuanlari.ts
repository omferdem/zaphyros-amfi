// Puan tablosu: sıralama kutusu ve avatar şeridi aynı sorguyu paylaşır (tek döngü). Puan yalnız sonuç açılınca değişir,
// bu yüzden en çok 6 saniyede bir sorulur.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { ortakKaynak, type KaynakDurumu } from './ortakKaynak'

export interface KadroPuani {
  ad: string
  k?: string
  puan: number
  sira: number
}

const PUAN_ARALIGI = 6000

export function useKadroPuanlari(oturum: string): KadroPuani[] {
  const [d, setD] = useState<KaynakDurumu<KadroPuani[]>>({ veri: null, sorun: false })
  useEffect(
    () =>
      ortakKaynak<KadroPuani[]>(
        `puan|${oturum}`,
        async () => {
          let veri: unknown = null
          try {
            veri = (await supabase.rpc('puan_tablosu', { p_session: oturum, p_limit: 1000 })).data
          } catch {
            veri = null
          }
          return Array.isArray(veri) ? { veri: veri as KadroPuani[], tamam: true } : { veri: null, tamam: false }
        },
        setD,
        PUAN_ARALIGI,
      ),
    [oturum],
  )
  return d.veri ?? []
}
