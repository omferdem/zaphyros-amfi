// Kumandanın ders açılmadan eşleştirilmesi. Hocanın telefonu bir kez, Panel'deki karekodla eşleşir; sahne açılınca oturumu
// ve kumanda anahtarını eşleşmiş telefona yayınlar. Eşleşme kimliği rastgeledir, yalnız o karekodda ve hocanın hesap bilgisinde
// durur; bu yüzden hocanın başka bir bilgisayarında da geçerlidir. Yayın veritabanına yazılmaz.
import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { yayinGonder } from './yayin'
import { oku } from './cihaz'
import { hedefAdimAnahtari } from './veri'
import { provaCercevesiMi } from './provaYalitim'

export interface EsDersi {
  s: string
  k: string
  /** Yoklama ekranından geçilecek adım */
  h?: string | null
}

const BICIM = /^[0-9a-f]{32}$/
const UUID = /^[0-9a-f-]{36}$/
const konu = (es: string) => `kumanda-es:${es}`

export const esGecerliMi = (es: unknown): es is string => typeof es === 'string' && BICIM.test(es)

/** Yayından gelen ders bilgisini doğrular */
export function esDersiCoz(yuk: unknown): EsDersi | null {
  const d = yuk as Partial<EsDersi> | null
  if (!d || typeof d.s !== 'string' || !UUID.test(d.s) || typeof d.k !== 'string' || !/^[0-9a-f]{64}$/.test(d.k)) return null
  return { s: d.s, k: d.k, h: typeof d.h === 'string' && UUID.test(d.h) ? d.h : null }
}

/** Telefon yeni duyurulan derse kendiliğinden geçsin mi: elinde süren bir ders varken geçmez, hocaya sorar */
export function esKarari(simdiki: string, suruyor: boolean, gelen: string): 'ayni' | 'gec' | 'sor' {
  if (simdiki === gelen) return 'ayni'
  return simdiki && suruyor ? 'sor' : 'gec'
}

function uret(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Hocanın eşleşme kimliği; giriş yoksa ya da hiç eşleşmediyse null */
async function esOku(): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser()
  if (error) return null
  const v = data.user?.user_metadata?.kumanda_es
  return esGecerliMi(v) ? v : null
}

/** Eşleşme kimliği yenilendi: sayfadaki öbür dinleyiciler yeni kimliğe geçer */
const ES_DEGISTI = 'amfi-kumanda-es'

/** Yeni kimlik üretir; eski kimlikle eşleşmiş telefonlar sonraki dersleri almaz */
export async function esYenile(): Promise<string> {
  const yeni = uret()
  const { error } = await supabase.auth.updateUser({ data: { kumanda_es: yeni } })
  if (error) throw error
  window.dispatchEvent(new CustomEvent(ES_DEGISTI, { detail: yeni }))
  return yeni
}

export function useKumandaEsi(etkin = true): [string | null | undefined, (es: string) => void] {
  const [es, setEs] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    if (!etkin) return
    let iptal = false
    void esOku()
      .catch(() => null)
      .then((v) => !iptal && setEs(v))
    const degisti = (e: Event) => setEs((e as CustomEvent<string>).detail)
    window.addEventListener(ES_DEGISTI, degisti)
    return () => {
      iptal = true
      window.removeEventListener(ES_DEGISTI, degisti)
    }
  }, [etkin])
  return [es, setEs]
}

/** Hoca tarafı: telefonun bağlı olup olmadığını izler; `ders` verilirse telefona duyurur */
export function useEsHoca(es: string | null | undefined, ders: EsDersi | null = null): { telefon: boolean; sor: () => void } {
  const [telefon, setTelefon] = useState(false)
  const guncel = useRef(ders)
  guncel.current = ders
  const duyur = useCallback(() => {
    if (es && guncel.current) void yayinGonder(konu(es), 'ders', { ...guncel.current, h: oku(hedefAdimAnahtari(guncel.current.s)) })
  }, [es])
  const sor = useCallback(() => {
    if (es) void yayinGonder(konu(es), 'kimvar', {})
  }, [es])
  useEffect(() => {
    setTelefon(false)
    if (!es) return
    const kanal = supabase
      .channel(konu(es))
      .on('broadcast', { event: 'burada' }, () => setTelefon(true))
      .on('broadcast', { event: 'sor' }, () => {
        setTelefon(true)
        duyur()
      })
      .subscribe((d) => {
        if (d !== 'SUBSCRIBED') return
        duyur()
        sor()
      })
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [es, duyur, sor])
  // Anahtar kanal kurulduktan sonra geldiyse
  useEffect(() => {
    if (ders?.s) duyur()
  }, [ders?.s, duyur])
  return { telefon, sor }
}

/** Hoca ekranında (sahne, projeksiyonsuz kumanda) açık dersi eşleşmiş telefona duyurur */
export function useDersDuyurusu(oturum: string, etkin: boolean): { telefon: boolean; sor: () => void } {
  const acik = etkin && !!oturum && !provaCercevesiMi()
  const [es] = useKumandaEsi(acik)
  const [anahtar, setAnahtar] = useState<{ s: string; k: string } | null>(null)
  useEffect(() => {
    if (!es || !acik) return
    let iptal = false
    void supabase.rpc('kumanda_anahtari', { p_session: oturum }).then(({ data }) => {
      if (!iptal && typeof data === 'string') setAnahtar({ s: oturum, k: data })
    })
    return () => {
      iptal = true
    }
  }, [es, acik, oturum])
  return useEsHoca(acik ? es : null, acik && anahtar?.s === oturum ? anahtar : null)
}

/** Telefon tarafı: eşleşme kanalını dinler. `bekliyor` iken (ders yok ya da bitti) açık ders düzenli sorulur. */
export function useEsTelefon(es: string | null, bekliyor: boolean, dersGeldi: (d: EsDersi) => void): void {
  const is = useRef(dersGeldi)
  is.current = dersGeldi
  useEffect(() => {
    if (!es) return
    const kanal = supabase
      .channel(konu(es))
      .on('broadcast', { event: 'ders' }, ({ payload }) => {
        const d = esDersiCoz(payload)
        if (d) is.current(d)
      })
      .on('broadcast', { event: 'kimvar' }, () => void yayinGonder(konu(es), 'burada', {}))
      .subscribe((d) => {
        if (d === 'SUBSCRIBED') void yayinGonder(konu(es), 'sor', {})
      })
    // Telefon uykudan dönünce kaçan duyuru hemen sorulur
    const uyan = () => {
      if (!document.hidden) void yayinGonder(konu(es), 'sor', {})
    }
    document.addEventListener('visibilitychange', uyan)
    return () => {
      document.removeEventListener('visibilitychange', uyan)
      void supabase.removeChannel(kanal)
    }
  }, [es])
  useEffect(() => {
    if (!es || !bekliyor) return
    const t = setInterval(() => {
      if (!document.hidden) void yayinGonder(konu(es), 'sor', {})
    }, 5000)
    return () => clearInterval(t)
  }, [es, bekliyor])
}
