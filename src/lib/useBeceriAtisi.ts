// Ejderha ve roket beceri aşamalarının ortak telefon mantığı: hak açma (beceri_baslat), tek atış gönderme (beceri_at),
// süre sayacı. Atış hakkı yalnız soruyu doğru bilene verilir; sunucu süreyi ve hakkı doğrular (0073).
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { cihazKimligi } from './cihaz'
import { titret } from './titresim'
import { VURUS_SURESI_MS } from './ejderhaVurus'

interface Hak {
  hata?: string
  durum?: string
  oyun?: string
  gecen_ms?: number
  atildi?: boolean
  bolge?: string | null
  guc?: number | null
  otomatik?: boolean
}

export type BeceriDurumu =
  | { asama: 'yok' }
  | { asama: 'bilgi'; metin: string }
  | { asama: 'hazir'; sifir: number }
  | { asama: 'atildi'; bolge: string | null; guc: number; otomatik: boolean }

export function useBeceriAtisi(oturum: string, bilgiMetni: string) {
  const [d, setD] = useState<BeceriDurumu>({ asama: 'yok' })
  const [hata, setHata] = useState(false)
  const gonderildi = useRef(false)

  useEffect(() => {
    let iptal = false
    void supabase.rpc('beceri_baslat', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      const v = data as Hak | null
      if (iptal || !v) return
      if (v.hata === 'hak_yok' || v.hata === 'cevap_yok') return setD({ asama: 'bilgi', metin: bilgiMetni })
      if (v.hata) return
      if (v.atildi) {
        gonderildi.current = true
        return setD({ asama: 'atildi', bolge: v.bolge ?? null, guc: v.guc ?? 0, otomatik: !!v.otomatik })
      }
      setD({ asama: 'hazir', sifir: performance.now() - (v.gecen_ms ?? 0) })
    })
    return () => {
      iptal = true
    }
  }, [oturum, bilgiMetni])

  const at = useCallback(
    async (bolge: string | null, guc: number, otomatik: boolean) => {
      if (gonderildi.current) return
      gonderildi.current = true
      setHata(false)
      const { data, error } = await supabase.rpc('beceri_at', {
        p_session: oturum,
        p_cihaz: cihazKimligi(),
        p_bolge: bolge,
        p_guc: Math.max(0, Math.min(100, Math.round(guc))),
        p_otomatik: otomatik,
      })
      const v = data as Hak | null
      if (v && (v.durum || v.hata === 'zaten_atildi')) {
        titret(guc >= 85 ? [60, 40, 120] : 80)
        return setD({ asama: 'atildi', bolge: v.bolge ?? bolge, guc: v.guc ?? guc, otomatik: v.otomatik ?? otomatik })
      }
      if (v?.hata === 'atis_yok' || v?.hata === 'sure_doldu') return setD({ asama: 'yok' })
      if (error || v?.hata) {
        setHata(true)
        gonderildi.current = false
      }
    },
    [oturum],
  )

  return { d, hata, at }
}

/** Atış ekranı açıkken her karede çağrılır; süre dolunca `doldu` bir kez tetiklenir. */
export function useVurusSayaci(sifir: number | null, kare: (ms: number) => void, doldu: () => void) {
  const [ms, setMs] = useState(0)
  const kareRef = useRef(kare)
  const dolduRef = useRef(doldu)
  kareRef.current = kare
  dolduRef.current = doldu
  useEffect(() => {
    if (sifir === null) return
    let k = 0
    let bitti = false
    const don = () => {
      const gecen = performance.now() - sifir
      if (gecen >= VURUS_SURESI_MS) {
        if (!bitti) {
          bitti = true
          setMs(VURUS_SURESI_MS)
          dolduRef.current()
        }
        return
      }
      setMs(gecen)
      kareRef.current(gecen)
      k = requestAnimationFrame(don)
    }
    k = requestAnimationFrame(don)
    return () => cancelAnimationFrame(k)
  }, [sifir])
  return ms
}
