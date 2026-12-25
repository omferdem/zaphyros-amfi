// Kumandadan istenen "ders değiştir / etkinlik başlat" işleri. Bilgisayar (hoca girişli) kumanda adına yapar; telefonda hoca
// girişi varsa ve bilgisayar kapalıysa aynı işler telefonda çalışır.
import { supabase } from './supabase'
import { baslatmaBilgileri, type BaslatmaBilgisi } from './dersBaslatma'
import { bosHaftalar, takvimHaftasi } from './dersOnerisi'
import { gununDersleri, saatleriCoz } from './dersSaati'
import { SECILI_DONEM, varsayilanDonem } from './donemSec'
import { BOLUMLER, GIZLI_KOD_ONEKI, type EtkinlikBolumu } from './etkinlik'
import { oku } from './cihaz'
import { kopruSirala } from './kopruKurali'
import { dersiBaslat, HaftaDoluHatasi, hedefAdimAnahtari, oturumBaslat, oturumuBitir, oturumuSurdur } from './veri'
import { donemDersleri, donemleriGetir, dersSaatleriniGetir, type DersSatiri } from './plan'

export interface KopruAkisi {
  id: string
  ad: string
  /** Bu şubede işlenme durumu */
  durum: 'yeni' | 'yarim' | 'bitti'
  /** Yarım kaldıysa "7/24" */
  yer?: string
}
export interface KopruSubesi {
  id: string
  ad: string
  sube: string | null
  mevcut: number
  /** Süren dersi (12 saatten yeni) */
  acik: { id: string; baslik: string | null } | null
  /** Bugün bu saatte dersi var */
  bugun: string | null
  akislar: KopruAkisi[]
  /** Önerilen akış ve yoklama haftası */
  akis: string | null
  hafta: number | null
  birim: 'hafta' | 'ders'
  sayi: number
  bos: number[]
}
export interface KopruEtkinligi {
  id: string
  ad: string
  bolum: string
}
export interface KopruListesi {
  donem: string
  subeler: KopruSubesi[]
  etkinlikler: KopruEtkinligi[]
}

export function kopruSubesi(d: DersSatiri, b: BaslatmaBilgisi | undefined, saat: string | null): KopruSubesi {
  const sayi = d.yoklama_sayisi ?? 15
  return {
    id: d.id,
    ad: d.ad,
    sube: d.sube?.trim() || null,
    mevcut: d.students[0]?.count ?? 0,
    acik: b?.acik ? { id: b.acik.id, baslik: b.acik.lessons?.ad ?? null } : null,
    bugun: saat,
    akislar: (b?.akislar ?? []).map((a) => {
      const i = b?.ilerleme.get(a.id)
      return { id: a.id, ad: a.ad, durum: i?.durum === 'bitti' ? 'bitti' : i?.durum === 'yarim' ? 'yarim' : 'yeni', ...(i?.durum === 'yarim' ? { yer: `${i.sira}/${i.toplam}` } : {}) }
    }),
    akis: b?.oneri.akisId ?? null,
    hafta: b?.oneri.yoklamaHaftasi ?? null,
    birim: d.yoklama_birimi ?? 'hafta',
    sayi,
    bos: b ? bosHaftalar(b.oturumlar, sayi) : [],
  }
}

async function etkinlikListesi(): Promise<KopruEtkinligi[]> {
  const { data, error } = await supabase.from('etkinlikler').select('id, ad, paket, akis_id, courses(kod)').eq('arsiv', false).order('sira').order('olusturuldu').limit(100)
  if (error) return []
  return (data as unknown as { id: string; ad: string; paket: string | null; akis_id: string | null; courses: { kod: string | null } | null }[])
    .filter((e) => e.paket || e.akis_id)
    .map((e) => ({ id: e.id, ad: e.ad, bolum: BOLUMLER[(e.courses?.kod ?? '').replace(GIZLI_KOD_ONEKI, '') as EtkinlikBolumu]?.ad ?? 'Etkinlik' }))
}

export async function dersleriOku(): Promise<KopruListesi> {
  const donemler = await donemleriGetir()
  if (donemler.length === 0) return { donem: '', subeler: [], etkinlikler: await etkinlikListesi() }
  const kayitli = oku(SECILI_DONEM)
  const donem = donemler.find((d) => d.id === kayitli) ?? donemler.find((d) => d.id === varsayilanDonem(donemler))!
  const [dersler, etkinlikler] = await Promise.all([donemDersleri(donem.id), etkinlikListesi()])
  const [bilgiler, saatler] = await Promise.all([baslatmaBilgileri(dersler), dersSaatleriniGetir(dersler.map((d) => d.id))])
  const simdi = new Date()
  const hafta = takvimHaftasi(donem.baslangic, simdi)
  const gunun =
    saatler && hafta >= 1 && hafta <= 20
      ? gununDersleri(
          dersler.map((d) => ({ id: d.id, saatler: saatleriCoz(saatler.get(d.id)), oturumlar: (bilgiler.get(d.id)?.oturumlar ?? []).map((o) => ({ basladi: o.basladi, katilan: o.attendance[0]?.count ?? 0 })) })),
          simdi,
        ).dersler
      : []
  const saat = new Map(gunun.map((g) => [g.id, g.saat]))
  return { donem: donem.ad, subeler: kopruSirala(dersler.map((d) => kopruSubesi(d, bilgiler.get(d.id), saat.get(d.id) ?? null)), gunun.map((g) => g.id)), etkinlikler }
}

export type AcmaIstegi = {
  /** Önce bitirilecek ders (geçilen dersin oturumu) */
  bitir?: string | null
  /** Bilgisayar yoksa ders telefondan yönetilir */
  telefon?: boolean
} & (
  | { tur: 'gec'; oturum: string }
  | { tur: 'etkinlik'; etkinlik: string }
  | { tur: 'ders'; sube: string; akis: string | null; akisAd: string | null; hafta: number | null; bastan?: boolean; /** Dolu haftanın var olan oturumu */ surdur?: string | null }
)
export type AcmaSonucu =
  | { s: string; k: string; /** Yoklama ekranından geçilecek adım */ h: string | null; yol: string }
  | { dolu: { oturum: string; hafta: number; akis: string | null; tarih: string } }
  | { hata: string }

async function ac(i: AcmaIstegi): Promise<{ s: string; yol: string }> {
  if (i.tur === 'gec') return { s: i.oturum, yol: `/sahne/${i.oturum}` }
  if (i.tur === 'etkinlik') {
    const { data, error } = await supabase.from('etkinlikler').select('course_id, ad, akis_id').eq('id', i.etkinlik).single()
    if (error) throw error
    const e = data as { course_id: string; ad: string; akis_id: string | null }
    const s = await oturumBaslat(e.course_id, e.ad, null, false, !!i.telefon)
    if (!e.akis_id) return { s, yol: `/sahne/${s}?etkinlik=${i.etkinlik}` }
    await supabase.from('sessions').update({ lesson_id: e.akis_id }).eq('id', s)
    return { s, yol: `/sahne/${s}` }
  }
  const istek = { dersId: i.sube, akisId: i.akis, haftaNo: i.hafta, yoklamaAl: true, telefonModu: !!i.telefon, baslik: i.akisAd ?? (i.hafta ? `${i.hafta}. hafta` : ''), bastan: !!i.bastan }
  const s = i.surdur ? await oturumuSurdur(i.surdur, istek) : await dersiBaslat(istek)
  return { s, yol: `/sahne/${s}` }
}

/** Yeni ders açılamazsa süren ders bitirilmez: bitirme en son yapılır */
export async function dersAc(i: AcmaIstegi): Promise<AcmaSonucu> {
  try {
    const { s, yol } = await ac(i)
    const { data, error } = await supabase.rpc('kumanda_anahtari', { p_session: s })
    if (error || typeof data !== 'string') return { hata: 'Ders açıldı ama kumanda bağlanamadı. Sahnedeki Kumanda karekodunu okut.' }
    if (i.bitir && i.bitir !== s) await oturumuBitir(i.bitir).catch(() => {})
    return { s, k: data, h: oku(hedefAdimAnahtari(s)), yol }
  } catch (e) {
    if (e instanceof HaftaDoluHatasi) return { dolu: { oturum: e.oturumId, hafta: e.haftaNo, akis: e.akisAd, tarih: e.basladi } }
    return { hata: 'Açılamadı. Bağlantını kontrol edip tekrar dene.' }
  }
}
