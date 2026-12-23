// Şubelerin "Derse başla" düğmesi için veri: oturumlar, akışlar ve dönem başlangıcı birkaç sorguda toplu okunur.
import { supabase } from './supabase'
import { akislariGetir } from './akis'
import { parcaliCek } from './veri'
import { akisIlerlemeleri, dersOnerisi, type AkisIlerlemesi, type DersOnerisi } from './dersOnerisi'
import { eskiAcikOturum } from './eskiOturum'

export interface BaslatmaOturumu {
  id: string
  course_id: string
  basladi: string
  bitti: string | null
  lesson_id: string | null
  aktif_adim: string | null
  hafta_no: number | null
  attendance: { count: number }[]
  session_players: { count: number }[]
}

export interface BaslatmaBilgisi {
  oturumlar: BaslatmaOturumu[]
  akislar: { id: string; ad: string }[]
  oneri: DersOnerisi
  /** Şubede daha önce açılmış akışların kaldığı yer */
  ilerleme: Map<string, AkisIlerlemesi>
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

export async function baslatmaBilgileri(subeler: BaslatilacakSube[]): Promise<Map<string, BaslatmaBilgisi>> {
  const sonuc = new Map<string, BaslatmaBilgisi>()
  if (subeler.length === 0) return sonuc
  const icerikler = [...new Set(subeler.map((s) => s.subject_id))]
  const [oturumlar, akisListeleri, donemler] = await Promise.all([
    parcaliCek<BaslatmaOturumu>(subeler.map((s) => s.id), (parca, bas) =>
      supabase
        .from('sessions')
        .select('id, course_id, basladi, bitti, lesson_id, aktif_adim, hafta_no, attendance(count), session_players(count)')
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
  const kullanilan = [...new Set(oturumlar.filter((o) => o.aktif_adim).map((o) => o.lesson_id).filter((x): x is string => !!x))]
  const adimlar = await parcaliCek<{ id: string; lesson_id: string }>(kullanilan, (parca, bas) =>
    supabase.from('lesson_steps').select('id, lesson_id').in('lesson_id', parca).order('lesson_id').order('sira').order('id').range(bas, bas + 999),
  )
  const akisAdimlari = new Map<string, string[]>()
  for (const a of adimlar) akisAdimlari.set(a.lesson_id, [...(akisAdimlari.get(a.lesson_id) ?? []), a.id])

  for (const s of subeler) {
    const benim = oturumlar.filter((o) => o.course_id === s.id)
    const liste = akislar.get(s.subject_id) ?? []
    const acikOturum = benim.find((o) => !o.bitti) ?? null
    const oneriOturumlari = benim.map((o) => {
      const idler = (o.lesson_id && akisAdimlari.get(o.lesson_id)) || []
      const i = o.aktif_adim ? idler.indexOf(o.aktif_adim) : -1
      return { basladi: o.basladi, bitti: o.bitti, lesson_id: o.lesson_id, hafta_no: o.hafta_no, sira: i < 0 ? null : i + 1, toplam: idler.length, katilan: Math.max(o.attendance[0]?.count ?? 0, o.session_players[0]?.count ?? 0) }
    })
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
    })
  }
  return sonuc
}
