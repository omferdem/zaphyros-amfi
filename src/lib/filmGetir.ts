// Sınıf filmi için okuma: dersin bir dönemdeki oturumları ve cevapları. Yalnız hocanın kendi verisi gelir (RLS).
import { supabase } from './supabase'
import { adaGoreHafta, arsivMi } from './gecis'
import { subeEtiketi, subeSirala } from './plan'
import { oturumCevaplari, oturumKatilimlari, parcaliCek } from './veri'
import type { FilmGirdisi } from './sinifFilmi'

export interface FilmSecimi {
  hafta?: number | null
  akis?: string | null
  donem?: string | null
}

export interface FilmKaynagi {
  ders: string
  /** Ekranda yazan bölüm adı: hafta, akış ya da dönem */
  bolum: string
  oturumlar: { id: string; subeId: string; sube: string; basladi: string; cevap: number }[]
  girdi: FilmGirdisi
  /** Yalnız hocanın yazdığı yorumda ad geçiyor mu diye bakmak için; filme girmez */
  ogrenciler: { ogrenci_no: string; ad_soyad: string }[]
}

interface OturumSatiri {
  id: string
  course_id: string
  basladi: string
  hafta_no: number | null
  lesson_id: string | null
  lessons: { ad: string } | null
}

/** Oturum istenen haftaya mı ait? Önce akışın adındaki numaraya, akış numarasızsa yoklama haftasına bakılır. */
export function haftayaAit(o: Pick<OturumSatiri, 'hafta_no' | 'lessons'>, hafta: number): boolean {
  return (adaGoreHafta(o.lessons?.ad) ?? o.hafta_no) === hafta
}

export async function filmKaynagiGetir(icerikId: string, { hafta, akis, donem }: FilmSecimi): Promise<FilmKaynagi | null> {
  const [ic, d] = await Promise.all([
    supabase.from('subjects').select('ad').eq('id', icerikId).maybeSingle(),
    supabase.from('courses').select('id, ad, sube, sira, term_id, terms(ad)').eq('subject_id', icerikId),
  ])
  if (ic.error) throw ic.error
  if (d.error) throw d.error
  if (!ic.data) return null
  const dersler = d.data as unknown as { id: string; ad: string; sube: string | null; sira: number | null; term_id: string; terms: { ad: string } | null }[]
  const hepsi = await parcaliCek<OturumSatiri>(
    dersler.map((x) => x.id),
    (parca, bas) =>
      supabase.from('sessions').select('id, course_id, basladi, hafta_no, lesson_id, lessons(ad)').in('course_id', parca).eq('tur', 'ders').order('basladi').order('id').range(bas, bas + 999) as unknown as PromiseLike<{ data: OturumSatiri[] | null; error: unknown }>,
  )
  const uyan = hepsi.filter((o) => (akis ? o.lesson_id === akis : hafta ? haftayaAit(o, hafta) : true))
  const dersinDonemi = new Map(dersler.map((x) => [x.id, x.term_id]))
  // Dönem verilmediyse bu seçime uyan en son dersin dönemi
  const sonOturum = [...uyan].sort((a, b) => b.basladi.localeCompare(a.basladi))[0]
  const donemId = donem || (sonOturum ? dersinDonemi.get(sonOturum.course_id) : dersler[0]?.term_id)
  const subeler = subeSirala(dersler.filter((x) => x.term_id === donemId))
  const etiket = new Map(subeler.map((s) => [s.id, subeEtiketi(s.sube, subeler.length)]))
  const oturumlar = uyan.filter((o) => etiket.has(o.course_id))
  const idler = oturumlar.map((o) => o.id)
  const [cevaplar, katilimlar, sikildim, ogrenciler] = await Promise.all([
    oturumCevaplari(idler),
    oturumKatilimlari(idler),
    parcaliCek<{ session_id: string; zaman: string }>(idler, (parca, bas) =>
      supabase.from('sinif_olaylari').select('session_id, zaman').in('session_id', parca).eq('tur', 'sikildim').order('zaman').order('id').range(bas, bas + 999),
    ),
    parcaliCek<{ ogrenci_no: string; ad_soyad: string }>([...etiket.keys()], (parca, bas) =>
      supabase.from('students').select('ogrenci_no, ad_soyad').in('course_id', parca).order('id').range(bas, bas + 999),
    ),
  ])
  const sorular = await parcaliCek<{ id: string; soru: string; dogru: string; yanlislar: string[] }>([...new Set(cevaplar.map((c) => c.question_id))], (parca, bas) =>
    supabase.from('questions').select('id, soru, dogru, yanlislar').in('id', parca).order('id').range(bas, bas + 999),
  )
  const adet = new Map<string, number>()
  for (const c of cevaplar) adet.set(c.session_id, (adet.get(c.session_id) ?? 0) + 1)
  const sira = [...etiket.keys()]
  const liste = oturumlar
    .map((o) => ({ id: o.id, subeId: o.course_id, sube: etiket.get(o.course_id)!, basladi: o.basladi, cevap: adet.get(o.id) ?? 0 }))
    .sort((a, b) => sira.indexOf(a.subeId) - sira.indexOf(b.subeId) || a.basladi.localeCompare(b.basladi))
  const akisAdi = akis ? oturumlar[0]?.lessons?.ad : null
  return {
    ders: (ic.data as { ad: string }).ad,
    bolum: hafta ? `${hafta}. hafta` : akisAdi && !arsivMi(akisAdi) ? akisAdi : (subeler[0]?.terms?.ad ?? 'Dönem'),
    oturumlar: liste,
    girdi: { oturumlar: liste.map(({ id, sube, basladi }) => ({ id, sube, basladi })), cevaplar, katilimlar, sikildim, sorular },
    ogrenciler,
  }
}
