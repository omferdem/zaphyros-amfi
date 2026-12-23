// Derste anlık durak: haftanın paketinden tek soru, 20 saniye, sonuç, aynı slayta dönüş. Lobi, tur ve final yoktur.
// Sorular oturuma özel gizli bir akışta durur (akış listelerinde görünmez); cevaplar oturumun puan tablosuna sayılır.
import { adimlarEkle, adimlariGetir, sorulariGetir } from './akis'
import { durakSorusuSec, haftaninSorulari } from './durakOnerisi'
import { KAHOOT_ISARETI } from './gecis'
import { sonSorulanlar } from './soruSec'
import { supabase } from './supabase'
import type { Adim } from './tipler'

export const DURAK_SURESI = 20
const ONEK = `${KAHOOT_ISARETI} Durak `

/** Kumandanın istek RPC'si yalnız bildiği türleri geçirir; durak isteği bu paket adıyla yollanır. */
export const DURAK_ISTEGI = `${KAHOOT_ISARETI} hızlı durak`

export const durakAkisAdi = (oturumId: string) => ONEK + oturumId
export const durakAkisiMi = (ad: string | null | undefined): boolean => !!ad && ad.startsWith(ONEK)

/** Soruyu seçip adımını açar. Haftanın paketinde soru kalmadıysa null döner. */
export async function durakHazirla(g: { oturumId: string; icerikId: string; hafta: number | null; slayt: string; akistakiler: string[] }): Promise<{ akis: { id: string; ad: string }; adim: Adim; sureSn: number } | null> {
  const ad = durakAkisAdi(g.oturumId)
  const [sorular, { data: akislar, error }] = await Promise.all([sorulariGetir(g.icerikId), supabase.from('lessons').select('id').eq('subject_id', g.icerikId).eq('ad', ad).limit(1)])
  if (error) throw error
  let akisId = akislar?.[0]?.id as string | undefined
  const eski = akisId ? (await adimlariGetir(akisId)).flatMap((a) => (a.question_id ? [a.question_id] : [])) : []
  const adaylar = haftaninSorulari(sorular, g.hafta)
  const kullanilan = new Set([...eski, ...g.akistakiler])
  // Bu derste oyunda sorulmuş sorular ancak başka soru kalmadıysa gelir
  const soru = durakSorusuSec(g.slayt, '', adaylar, new Set([...kullanilan, ...sonSorulanlar(g.oturumId)])) ?? durakSorusuSec(g.slayt, '', adaylar, kullanilan)
  if (!soru) return null
  if (!akisId) {
    const { data, error: h } = await supabase.from('lessons').insert({ subject_id: g.icerikId, ad, sira: -1 }).select('id').single()
    if (h) throw h
    akisId = data.id as string
  }
  const [id] = await adimlarEkle(akisId, 0, [{ tur: 'soru', question_id: soru.id, ayar: { durak: true } }])
  const adim: Adim = { id, lesson_id: akisId, sira: eski.length + 1, tur: 'soru', presentation_id: null, sayfa_no: null, question_id: soru.id, ayar: { durak: true }, tur_id: null }
  return { akis: { id: akisId, ad }, adim, sureSn: soru.sure_sn }
}

/** Durakta sorulan ya da sorulacak sorular: içeriğin akışlarındaki duraklar ve bu oturumun anlık durakları. */
export async function durakSorulari(icerikId: string, oturumId: string | null): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('lesson_steps')
    .select('question_id, lessons!inner(ad, subject_id)')
    .eq('tur', 'soru')
    .eq('ayar->>durak', 'true')
    .eq('lessons.subject_id', icerikId)
  if (error) throw error
  const satirlar = (data ?? []) as unknown as { question_id: string; lessons: { ad: string } }[]
  return new Set(satirlar.filter((s) => !s.lessons.ad.startsWith(KAHOOT_ISARETI) || (oturumId !== null && s.lessons.ad === durakAkisAdi(oturumId))).map((s) => s.question_id))
}
