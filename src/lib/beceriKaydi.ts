// Beceri denemesi kaydı (0064, Faz 0): yalnız etkinlikte. Oyun kurallarını etkilemez; telefon, sonuç ekranına geçince
// cihaz ailesini, ekran genişliğini ve beceri ekranında ilk dokunmaya kadar geçen süreyi bir kez gönderir.
// Atış zamanı ve otomatik olup olmadığı zaten oyun tablolarındadır.
import { useCallback, useEffect, useRef } from 'react'
import { supabase } from './supabase'
import { cihazKimligi } from './cihaz'
import { tarayiciAilesi } from './beceriOzeti'

export type BeceriOyunu = 'hedef' | 'nisan' | 'kavga' | 'kale'

/**
 * `sifir`: beceri ekranının açıldığı an (performance.now ölçeğinde), ekran açık değilse null. `bitti` true olunca kayıt
 * gönderilir. Dönen işleyici beceri ekranının kök öğesine `onPointerDownCapture` olarak bağlanır.
 */
export function useBeceriKaydi(oturum: string, oyun: BeceriOyunu, etkin: boolean, sifir: number | null, bitti: boolean) {
  const ilk = useRef<number | null>(null)
  const acildi = useRef<number | null>(null)
  const gonderildi = useRef(false)
  if (sifir !== null) acildi.current = sifir
  useEffect(() => {
    if (!etkin || !bitti || gonderildi.current) return
    gonderildi.current = true
    // Sorgu tembeldir: then çağrılmadan istek gitmez
    void supabase
      .rpc('beceri_kaydet', {
        p_session: oturum,
        p_cihaz: cihazKimligi(),
        p_oyun: oyun,
        p_ilk_ms: ilk.current,
        p_tarayici: tarayiciAilesi(navigator.userAgent),
        p_genislik: Math.round(window.innerWidth),
      })
      .then(() => {})
  }, [etkin, bitti, oturum, oyun])
  return useCallback(() => {
    if (ilk.current === null && acildi.current !== null) ilk.current = Math.max(0, Math.min(20000, Math.round(performance.now() - acildi.current)))
  }, [])
}
