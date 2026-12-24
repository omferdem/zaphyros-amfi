// Çıkış sorusu, ders sonu kartı ve "Geçen ders" ekranının veritabanı işleri. Yeni tablo yoktur: soru oturuma özel gizli akışta,
// cevaplar contributions'ta, hocanın işaretledikleri oturumun sahne notunda durur.
import { adimlarEkle } from './akis'
import { CIKIS_SORUSU, CIKIS_SURESI, cikisAkisAdi, dersSonu, gecenDers, gecenDersMetni, type DersSonu, type GecenDers } from './cikisSorusu'
import { KAHOOT_ISARETI } from './gecis'
import type { SahneNotu } from './sahneNotuMantik'
import { supabase } from './supabase'
import type { Adim } from './tipler'

const GECEN_ONEK = `${KAHOOT_ISARETI} Geçen ders `
export const gecenAkisiMi = (ad: string | null | undefined): boolean => !!ad && ad.startsWith(GECEN_ONEK)

type YeniAdim = Parameters<typeof adimlarEkle>[2][number]

/** Oturuma özel, tek adımlı gizli akış. Varsa aynısı kullanılır. */
async function tekAdimliAkis(icerikId: string, ad: string, adim: YeniAdim): Promise<{ akis: { id: string; ad: string }; adim: Adim }> {
  const { data: var1, error } = await supabase.from('lessons').select('id, lesson_steps(*)').eq('subject_id', icerikId).eq('ad', ad).limit(1)
  if (error) throw error
  const eski = var1?.[0] as { id: string; lesson_steps: Adim[] } | undefined
  if (eski?.lesson_steps[0]) return { akis: { id: eski.id, ad }, adim: eski.lesson_steps[0] }
  let id = eski?.id
  if (!id) {
    const { data, error: h } = await supabase.from('lessons').insert({ subject_id: icerikId, ad, sira: -1 }).select('id').single()
    if (h) throw h
    id = data.id as string
  }
  const [adimId] = await adimlarEkle(id, 0, [adim])
  const { data, error: h2 } = await supabase.from('lesson_steps').select('*').eq('id', adimId).single()
  if (h2) throw h2
  return { akis: { id, ad }, adim: data as Adim }
}

export const cikisHazirla = (icerikId: string, oturumId: string) =>
  tekAdimliAkis(icerikId, cikisAkisAdi(oturumId), { tur: 'fikir', ayar: { soru: CIKIS_SORUSU, mod: 'acik', sure_sn: CIKIS_SURESI } })

/** Perde bu adımı `ayar.gecen` ile çizer, telefonda aynı bilgi metin kartı olarak görünür. */
export const gecenHazirla = (icerikId: string, oturumId: string, g: GecenDers) =>
  tekAdimliAkis(icerikId, GECEN_ONEK + oturumId, { tur: 'video', ayar: { kart: true, baslik: gecenDersMetni(g), gecen: g } as YeniAdim['ayar'] })

/** Ekran kapanınca gizli akışı kaldırılır: cevap taşımaz */
export async function gecenSil(akisId: string): Promise<void> {
  await supabase.from('lessons').delete().eq('id', akisId).like('ad', `${GECEN_ONEK}%`)
}

export async function dersSonuGetir(oturumId: string): Promise<DersSonu> {
  type Satir = { step_id: string; kisi: string; taraf: number | null; metin: string; gizli: boolean }
  const katkilar: Satir[] = []
  for (let bas = 0; ; bas += 1000) {
    const { data, error } = await supabase.from('contributions').select('step_id, kisi, taraf, metin, gizli').eq('session_id', oturumId).order('zaman').order('id').range(bas, bas + 999)
    if (error) throw error
    katkilar.push(...(data as Satir[]))
    if (data.length < 1000) break
  }
  const idler = [...new Set(katkilar.map((k) => k.step_id))]
  const [adimlar, cikis] = await Promise.all([
    idler.length ? supabase.from('lesson_steps').select('id, tur, ayar').in('id', idler) : { data: [], error: null },
    supabase.from('lesson_steps').select('id, lessons!inner(ad)').eq('lessons.ad', cikisAkisAdi(oturumId)).limit(1),
  ])
  if (adimlar.error) throw adimlar.error
  if (cikis.error) throw cikis.error
  return dersSonu((adimlar.data ?? []) as Parameters<typeof dersSonu>[0], katkilar, (cikis.data?.[0]?.id as string | undefined) ?? null)
}

/** Şubenin bir önceki dersi (kimsenin katılmadığı denemeler atlanır); gösterilecek bir şey yoksa null. */
export async function gecenDersGetir(o: { id: string; course_id: string; basladi: string }): Promise<GecenDers | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, sahne_notu, attendance(count), session_players(count)')
    .eq('course_id', o.course_id)
    .eq('tur', 'ders')
    .neq('id', o.id)
    .not('bitti', 'is', null)
    .lt('basladi', o.basladi)
    .order('basladi', { ascending: false })
    .limit(5)
  if (error) throw error
  const onceki = (data as unknown as { id: string; sahne_notu: SahneNotu | null; attendance: { count: number }[]; session_players: { count: number }[] }[]).find(
    (s) => (s.attendance[0]?.count ?? 0) + (s.session_players[0]?.count ?? 0) > 0,
  )
  return onceki ? gecenDers(await dersSonuGetir(onceki.id), onceki.sahne_notu?.anlamadim ?? []) : null
}
