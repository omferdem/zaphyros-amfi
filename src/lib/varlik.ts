// Çevrimiçi öğrenci sayısı: dersteki telefon 25 saniyede bir "buradayım" yayını yollar, yalnız sahne dinler. Telefonlar bu
// kanala abone olmaz; bu yüzden birbirlerinin haberini almaz ve ileti sayısı kişi sayısıyla doğru orantılı kalır
// (eski "presence" kanalında her katılma herkese gidiyordu). Hiçbir şey veritabanına yazılmaz.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { supabase } from './supabase'
import { oku, sakla } from './cihaz'
import { BURADA_ARALIGI, GENIS_SURE, ISINMA_SURESI, buradaSayaci } from './buradaSayaci'
import { NABIZ_OLAYI, tazeleGonder, useTazele } from './tazele'
import { yayinGonder } from './yayin'

const kanalAdi = (oturumId: string) => `varlik:${oturumId}`

/** Yayında cihaz kimliği gönderilmez: yalnız sayım için ayrı, rastgele bir etiket (aynı telefonun sekmeleri tek sayılır) */
function etiket(): string {
  let e = oku('amfi_varlik')
  if (!e) {
    e = Math.random().toString(36).slice(2, 12)
    sakla('amfi_varlik', e)
  }
  return e
}

/** Öğrenci tarafı: derse girince, aralıklarla ve sahne sorunca ses verir. Ekranı kapalı telefon sayılmaz. */
export function useVarlikBildir(oturumId: string): void {
  const [benim] = useState(etiket)
  const yolla = useRef<() => void>(() => {})
  useEffect(() => {
    const gonder = (git = false) => void yayinGonder(kanalAdi(oturumId), 'burada', git ? { c: benim, git } : { c: benim })
    yolla.current = () => {
      if (!document.hidden) gonder()
    }
    // Bütün sınıf aynı anda yollamasın
    const ilk = setTimeout(yolla.current, Math.random() * 2000)
    const t = setInterval(yolla.current, BURADA_ARALIGI * (0.9 + Math.random() * 0.2))
    const gorunur = () => yolla.current()
    const ayril = () => gonder(true)
    document.addEventListener('visibilitychange', gorunur)
    window.addEventListener('pagehide', ayril)
    return () => {
      clearTimeout(ilk)
      clearInterval(t)
      document.removeEventListener('visibilitychange', gorunur)
      window.removeEventListener('pagehide', ayril)
      yolla.current = () => {}
      ayril()
    }
  }, [oturumId, benim])
  useTazele('varlik', () => yolla.current())
}

/** Sahne tarafı: son bir dakikada ses veren telefon sayısı. `genis` verilirse son 2 dakikanın sayısı ona yazılır. */
export function useVarlikSayisi(oturumId: string, etkin: boolean, genis?: RefObject<number | null>): number {
  const [sayi, setSayi] = useState(0)
  useEffect(() => {
    if (!etkin) return
    const sayac = buradaSayaci()
    let hazir = false
    let isinma: ReturnType<typeof setTimeout> | undefined
    const goster = () => {
      if (!hazir) return
      setSayi(sayac.say())
      if (genis) genis.current = sayac.say(GENIS_SURE)
    }
    const kanal = supabase.channel(kanalAdi(oturumId)).on('broadcast', { event: 'burada' }, ({ payload }) => {
      const y = payload as { c?: unknown; git?: unknown } | null
      sayac.duy(y?.c, y?.git === true)
      goster()
    })
    kanal.subscribe((durum) => {
      if (durum !== 'SUBSCRIBED') return
      // Dersteki telefonlar hemen ses versin
      tazeleGonder(oturumId, 'varlik')
      clearTimeout(isinma)
      isinma = setTimeout(() => {
        hazir = true
        goster()
      }, ISINMA_SURESI)
    })
    const t = setInterval(goster, 5000)
    return () => {
      clearTimeout(isinma)
      clearInterval(t)
      void supabase.removeChannel(kanal)
    }
  }, [oturumId, etkin, genis])
  return sayi
}

/** Perde nabzı 10 saniyede bir gelir; bu kadar susarsa kumanda telefonları kendisi dinler */
const PERDE_SUSTU = 25_000

/**
 * Kumanda tarafı: son 2 dakikada derste görünen telefon sayısı, bilinmiyorsa null. Perde açıksa sayı onun nabzıyla gelir (ek ileti
 * yok); perde yoksa kumanda telefonların yayınını kendisi dinler.
 */
export function useTelefonSayisi(oturumId: string, etkin: boolean): number | null {
  const [perde, setPerde] = useState<number | null>(null)
  const [perdeYok, setPerdeYok] = useState(false)
  const kendi = useRef<number | null>(null)
  useEffect(() => {
    if (!etkin) return
    let son = Date.now()
    const duy = (e: Event) => {
      const y = (e as CustomEvent<{ rol?: string; telefon?: unknown } | null>).detail
      if (y?.rol !== 'perde' || typeof y.telefon !== 'number') return
      son = Date.now()
      setPerde(y.telefon)
      setPerdeYok(false)
    }
    window.addEventListener(NABIZ_OLAYI, duy)
    const t = setInterval(() => Date.now() - son > PERDE_SUSTU && setPerdeYok(true), 2500)
    return () => {
      window.removeEventListener(NABIZ_OLAYI, duy)
      clearInterval(t)
    }
  }, [oturumId, etkin])
  useVarlikSayisi(oturumId, etkin && perdeYok, kendi)
  return perdeYok ? kendi.current : perde
}
