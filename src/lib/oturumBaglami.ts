// İki mod: genel etkinlik (takma adla, yoklama yok) ve ders (numarayla, yoklamalı). Mod `sessions.tur` alanından gelir;
// moda göre değişen bütün sözcükler burada durur, ekranlar kendi koşulunu kurmaz.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { aralik } from './yoklamaAraligi'
import { periyodik } from './yukKalkani'
import { tazeleGonder } from './tazele'
import { DURUM_OLAYI } from './oturumYazimi'

export type OturumTuru = 'ders' | 'etkinlik'

export interface ModMetinleri {
  rozet: string
  kisaRozet: string
  kod: string
  katilan: string
  bitti: string
  anaEkran: string
}

export const MOD_METINLERI: Record<OturumTuru, ModMetinleri> = {
  ders: { rozet: 'DERS · yoklamalı', kisaRozet: 'DERS', kod: 'Ders kodu', katilan: 'Katılan', bitti: 'Ders bitti', anaEkran: 'Yoklama ekranı' },
  etkinlik: { rozet: 'ETKİNLİK · takma adla', kisaRozet: 'ETKİNLİK', kod: 'Giriş kodu', katilan: 'Katılanlar', bitti: 'Etkinlik bitti', anaEkran: 'Giriş ekranı' },
}

export interface OturumBilgisi {
  tur: OturumTuru
  bitti: boolean
  yoklama_acik: boolean
  /** Ders kodu ve numara girişi şu an yoklama yazıyor */
  kod_yoklama: boolean
}

/** Öğrenci sayfası için modun ve yoklamanın durumu. `bekliyor`: yoklama henüz yazılmadı, daha sık sorulur. */
export function useOturumBilgisi(oturum: string, bekliyor = false): [OturumBilgisi | null, () => void] {
  const [bilgi, setBilgi] = useState<OturumBilgisi | null>(null)
  const sor = useCallback(async () => {
    const { data } = await supabase.rpc('oturum_bilgisi', { p_session: oturum })
    const v = data as (OturumBilgisi & { hata?: string }) | null
    if (v && !v.hata) setBilgi((e) => (e && e.tur === v.tur && e.bitti === v.bitti && e.yoklama_acik === v.yoklama_acik && e.kod_yoklama === v.kod_yoklama ? e : v))
  }, [oturum])
  useEffect(() => {
    void sor()
    return periyodik(sor, aralik(bekliyor ? 'oturumBilgisiBekleyen' : 'oturumBilgisi'))
  }, [sor, bekliyor])
  return [bilgi, () => void sor()]
}

export interface YoklamaOzeti {
  tur: OturumTuru
  acik: boolean
  tur_no: number
  kod_acik: boolean
  kod_kalan_sn: number | null
  sayi: number
  kod_sayi: number
  mevcut: number
}

/** Hoca perdesi ve kumanda için yoklama özeti; yedek mod açıkken 2, yoklama açıkken 6, kapalıyken 30 saniyede bir yenilenir. */
export function useYoklamaOzeti(oturum: string, anahtar: string | null, etkin = true): [YoklamaOzeti | null, (dk: number) => Promise<boolean>] {
  const [ozet, setOzet] = useState<YoklamaOzeti | null>(null)
  const sor = useCallback(async () => {
    const { data } = await supabase.rpc('yoklama_ozeti', { p_session: oturum, p_anahtar: anahtar })
    const v = data as (YoklamaOzeti & { hata?: string }) | null
    if (v && !v.hata) setOzet(v)
  }, [oturum, anahtar])
  const kodAcik = !!ozet?.kod_acik
  const kapali = !!ozet && !ozet.acik && !ozet.kod_acik
  useEffect(() => {
    if (!etkin) return
    void sor()
    // Sekme gizliyken sorulmaz; ±%10 sapma istemcileri aynı saniyeden ayırır
    const t = setInterval(() => {
      if (!document.hidden) void sor()
    }, (kodAcik ? 2000 : kapali ? 30000 : 6000) * (0.9 + Math.random() * 0.2))
    // Oturum bu sayfadan değişince (yoklama açma gibi) beklemeden sorulur
    const hemen = () => void sor()
    window.addEventListener(DURUM_OLAYI, hemen)
    return () => {
      clearInterval(t)
      window.removeEventListener(DURUM_OLAYI, hemen)
    }
  }, [sor, etkin, kodAcik, kapali])
  const kodAyarla = useCallback(
    async (dk: number) => {
      const { data, error } = await supabase.rpc('kod_yoklama_ayarla', { p_session: oturum, p_dk: dk, p_anahtar: anahtar })
      tazeleGonder(oturum, 'bilgi')
      await sor()
      return !error && !(data as { hata?: string } | null)?.hata
    },
    [oturum, anahtar, sor],
  )
  return [ozet, kodAyarla]
}

export function kalanYazisi(sn: number | null): string {
  if (sn === null) return 'elle kapatılana kadar'
  return `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`
}
