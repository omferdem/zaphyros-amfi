// Şubelerin "Derse başla" düğmesi için veri: oturumlar, akışlar ve dönem başlangıcı birkaç sorguda toplu okunur.
import { supabase } from './supabase'
import { akislariGetir } from './akis'
import { parcaliCek } from './veri'
import { akisIlerlemeleri, dersOnerisi, dersYeri, type AkisIlerlemesi, type DersOnerisi } from './dersOnerisi'
import { eskiAcikOturum } from './eskiOturum'
import { dersAdimlari, dersHizi } from './dersHizi'
import { KAHOOT_ISARETI } from './gecis'
import type { DonusNotu } from './sahneNotuMantik'

export interface BaslatmaOturumu {
  id: string
  course_id: string
  basladi: string
  bitti: string | null
  lesson_id: string | null
  aktif_adim: string | null
  hafta_no: number | null
  donus: DonusNotu | null
  lessons: { ad: string } | null
  attendance: { count: number }[]
  session_players: { count: number }[]
}

export interface BaslatmaBilgisi {
  oturumlar: BaslatmaOturumu[]
  akislar: { id: string; ad: string }[]
  oneri: DersOnerisi
  /** Şubede daha önce açılmış akışların kaldığı yer */
  ilerleme: Map<string, AkisIlerlemesi>
  /** Ders başına ortanca adım; en az iki ders yoksa null */
  hiz: number | null
  /** Dönemin ilk günü (YYYY-AA-GG) */
  donemBaslangici: string | null
  /** 12 saatten yeni açık ders */
  acik: BaslatmaOturumu | null
  /** Unutulmuş (12 saatten eski) açık ders */
  unutulan: BaslatmaOturumu | null
}

export interface BaslatilacakSube {
  id: string
  subject_id: string
  term_id: string
  yoklama_sayisi?: number
  yoklama_birimi?: 'hafta' | 'ders'
}

/** Akışların adım kimlikleri, akış sırasıyla */
async function adimSiralari(akisIdler: string[]): Promise<Map<string, string[]>> {
  const adimlar = await parcaliCek<{ id: string; lesson_id: string }>(akisIdler, (parca, bas) =>
    supabase.from('lesson_steps').select('id, lesson_id').in('lesson_id', parca).order('lesson_id').order('sira').order('id').range(bas, bas + 999),
  )
  const m = new Map<string, string[]>()
  for (const a of adimlar) m.set(a.lesson_id, [...(m.get(a.lesson_id) ?? []), a.id])
  return m
}

function oturumIlerlemesi(o: BaslatmaOturumu, akisAdimlari: Map<string, string[]>) {
  const yer = dersYeri(o)
  const idler = (yer.lesson_id && akisAdimlari.get(yer.lesson_id)) || []
  const i = yer.aktif_adim ? idler.indexOf(yer.aktif_adim) : -1
  return { basladi: o.basladi, bitti: o.bitti, lesson_id: yer.lesson_id, hafta_no: o.hafta_no, sira: i < 0 ? null : i + 1, toplam: idler.length, katilan: Math.max(o.attendance[0]?.count ?? 0, o.session_players[0]?.count ?? 0) }
}

/** İçeriğin bütün şubelerindeki derslerin ortanca hızı: akış şubelerin ortak malıdır, düzenlerken tek şube seçili değildir. */
export async function icerikHizi(icerikId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, course_id, basladi, bitti, lesson_id, aktif_adim, hafta_no, donus:sahne_notu->donus, attendance(count), session_players(count), courses!inner(subject_id), lessons!inner(ad)')
    .eq('courses.subject_id', icerikId)
    .not('aktif_adim', 'is', null)
    .order('basladi', { ascending: false })
    .limit(300)
  if (error) throw error
  const oturumlar = (data as unknown as BaslatmaOturumu[]).filter((o) => o.donus?.lesson_id || !o.lessons?.ad.startsWith(KAHOOT_ISARETI))
  const adimlar = await adimSiralari([...new Set(oturumlar.map((o) => dersYeri(o).lesson_id!))])
  const subeler = new Set(oturumlar.map((o) => o.course_id))
  return dersHizi([...subeler].flatMap((s) => dersAdimlari(oturumlar.filter((o) => o.course_id === s).map((o) => oturumIlerlemesi(o, adimlar)))))
}

export async function baslatmaBilgileri(subeler: BaslatilacakSube[]): Promise<Map<string, BaslatmaBilgisi>> {
  const sonuc = new Map<string, BaslatmaBilgisi>()
  if (subeler.length === 0) return sonuc
  const icerikler = [...new Set(subeler.map((s) => s.subject_id))]
  const [oturumlar, akisListeleri, donemler] = await Promise.all([
    parcaliCek<BaslatmaOturumu>(subeler.map((s) => s.id), (parca, bas) =>
      supabase
        .from('sessions')
        .select('id, course_id, basladi, bitti, lesson_id, aktif_adim, hafta_no, donus:sahne_notu->donus, lessons(ad), attendance(count), session_players(count)')
        .in('course_id', parca)
        .order('basladi', { ascending: false })
        .order('id')
        .range(bas, bas + 999) as unknown as PromiseLike<{ data: BaslatmaOturumu[] | null; error: unknown }>,
    ),
    Promise.all(icerikler.map((i) => akislariGetir(i))),
    supabase.from('terms').select('id, baslangic').in('id', [...new Set(subeler.map((s) => s.term_id))]),
  ])
  if (donemler.error) throw donemler.error
  const akislar = new Map(icerikler.map((i, n) => [i, akisListeleri[n]]))
  const baslangic = new Map((donemler.data as { id: string; baslangic: string }[]).map((d) => [d.id, d.baslangic]))

  // Kaldığı adımın sırası için yalnız kullanılmış akışların adımları okunur
  const kullanilan = [...new Set(oturumlar.map(dersYeri).filter((o) => o.aktif_adim).map((o) => o.lesson_id).filter((x): x is string => !!x))]
  const akisAdimlari = await adimSiralari(kullanilan)

  for (const s of subeler) {
    const benim = oturumlar.filter((o) => o.course_id === s.id)
    const liste = akislar.get(s.subject_id) ?? []
    const acikOturum = benim.find((o) => !o.bitti) ?? null
    const oneriOturumlari = benim.map((o) => oturumIlerlemesi(o, akisAdimlari))
    const gorunen = new Set(liste.map((a) => a.id))
    const eski = !!acikOturum && eskiAcikOturum(acikOturum)
    sonuc.set(s.id, {
      oturumlar: benim,
      akislar: liste,
      acik: eski ? null : acikOturum,
      unutulan: eski ? acikOturum : null,
      donemBaslangici: baslangic.get(s.term_id) ?? null,
      oneri: dersOnerisi({
        akislar: liste,
        donemBaslangici: baslangic.get(s.term_id) ?? null,
        yoklamaSayisi: s.yoklama_sayisi ?? 15,
        birim: s.yoklama_birimi ?? 'hafta',
        oturumlar: oneriOturumlari,
      }),
      ilerleme: akisIlerlemeleri(oneriOturumlari),
      hiz: dersHizi(dersAdimlari(oneriOturumlari.filter((o) => o.lesson_id && gorunen.has(o.lesson_id)))),
    })
  }
  return sonuc
}
