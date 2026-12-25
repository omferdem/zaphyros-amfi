// Hocanın oyun geçmişinden öneri üretir ve kumandaya iletir. Kumandanın (telefonun) hoca girişi yoktur, oyun_turlari tablosunu
// okuyamaz: isteyince perde cevabı Broadcast ile yollar. Yayında yalnız oyun adı ve paket adı vardır, veritabanına yazılmaz.
import { useEffect, useRef, useState } from 'react'
import { sorulariGetir } from './akis'
import { paketleriSirala } from './gecis'
import type { OyunAnahtari } from './oyun'
import { oyunOnerileri, type OyunKullanimi, type OyunOnerisi } from './oyunOnerisi'
import { paketleriGrupla, type PaketGrubu } from './paket'
import { PROVA_KODU } from './prova'
import { dengeliSec, havuzSirasinaDiz, sonSorulanlar, turuKaydet } from './soruSec'
import { supabase } from './supabase'
import type { TurIstegi } from '../bilesenler/OyunSihirbazi'

/** Hocanın bütün derslerinde ve etkinliklerinde açtığı oyunlar (RLS yalnız kendi oturumlarını verir); prova sayılmaz */
async function kullanimiGetir(): Promise<OyunKullanimi[]> {
  const { data, error } = await supabase
    .from('oyun_turlari')
    .select('mod, grup, baslangic, sessions!oyun_turlari_session_id_fkey!inner(courses!inner(kod))')
    .not('mod', 'is', null)
    .order('baslangic', { ascending: false })
    .limit(500)
  if (error) throw error
  const satirlar = (data ?? []) as unknown as (OyunKullanimi & { sessions: { courses: { kod: string | null } } })[]
  return satirlar.filter((s) => s.sessions.courses.kod !== PROVA_KODU)
}

/** Kullanım okunamazsa boş geçmişle öneri üretilir; oyun başlatmak buna bağlı kalmaz */
export const onerileriGetir = (): Promise<OyunOnerisi[]> => kullanimiGetir().catch(() => []).then(oyunOnerileri)

export type SiraliPaket = PaketGrubu & { onerilen: boolean }
export const paketleriGetir = async (icerikId: string, hafta: number | null): Promise<SiraliPaket[]> => paketleriSirala(paketleriGrupla(await sorulariGetir(icerikId)), 'kahoot', hafta)

/** Öneriye (ya da oyunsuz Zapoot'ta pakete) dokununca açılacak tur: sihirbazın varsayılanlarıyla aynı (20 soru, orta zorluk, paketin kendi sırası) */
export function hizliTur(oturumId: string, oyun: OyunAnahtari | null, grup: number | null, paket: SiraliPaket, soruSure: number | null): TurIstegi {
  const secilen = havuzSirasinaDiz(
    dengeliSec([{ ad: paket.ad, sorular: paket.sorular }], Math.min(20, paket.sorular.length), (s) => s.id, sonSorulanlar(oturumId)),
    paket.sorular,
  )
  turuKaydet(
    oturumId,
    secilen.map((s) => s.id),
  )
  return { ad: paket.ad, sorular: secilen, havuz: paket.sorular, mod: oyun, grup, sureDk: null, zorluk: 'orta', soruSure }
}

export interface OneriYaniti {
  oneriler: OyunOnerisi[]
  /** Önerilen (bu haftanın) paketi; yoksa ilk paket */
  paket: string | null
}

const kanalAdi = (oturum: string) => `oyun-oneri:${oturum}`
/** Kumanda art arda sorarsa perde aynı cevabı verir, veritabanına yeniden gitmez */
const TAZELIK = 60_000

/** Perde: kumandanın öneri isteğini cevaplar */
export function useOneriYaniti(oturum: string, icerikId: string | undefined, hafta: number | null, etkin: boolean): void {
  const girdi = useRef({ icerikId, hafta })
  girdi.current = { icerikId, hafta }
  useEffect(() => {
    if (!etkin) return
    let son: { an: number; hafta: number | null; yanit: Promise<OneriYaniti> } | null = null
    const kanal = supabase.channel(kanalAdi(oturum))
    kanal
      .on('broadcast', { event: 'iste' }, () => {
        const { icerikId: icerik, hafta: h } = girdi.current
        // Akışı olmayan ders: perde açıktır ama önerilecek paket yoktur
        if (!icerik) return void kanal.httpSend('yanit', { oneriler: [], paket: null }).catch(() => {})
        if (!son || son.hafta !== h || Date.now() - son.an > TAZELIK)
          son = { an: Date.now(), hafta: h, yanit: Promise.all([onerileriGetir(), paketleriGetir(icerik, h)]).then(([oneriler, p]) => ({ oneriler, paket: p[0]?.ad ?? null })) }
        void son.yanit.then((y) => kanal.httpSend('yanit', { ...y })).catch(() => (son = null))
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum, etkin])
}

/** Kumanda: bölüm açılınca perdeden öneri ister, cevap gelene kadar 5 saniyede bir yineler. `undefined`: bekleniyor, `null`: perde cevap vermedi */
export function useOneriIste(oturum: string, etkin: boolean): OneriYaniti | null | undefined {
  const [yanit, setYanit] = useState<OneriYaniti | null | undefined>(undefined)
  useEffect(() => {
    if (!etkin) return
    let geldi = false
    const kanal = supabase.channel(kanalAdi(oturum))
    const iste = () => void kanal.httpSend('iste', {}).catch(() => {})
    kanal
      .on('broadcast', { event: 'yanit' }, ({ payload }) => {
        const y = payload as OneriYaniti | null
        if (!Array.isArray(y?.oneriler)) return
        geldi = true
        setYanit(y)
      })
      .subscribe((durum) => {
        if (durum === 'SUBSCRIBED') iste()
      })
    const t = setInterval(() => {
      if (geldi) return clearInterval(t)
      setYanit((y) => y ?? null)
      iste()
    }, 5000)
    return () => {
      clearInterval(t)
      void supabase.removeChannel(kanal)
    }
  }, [oturum, etkin])
  return yanit
}
