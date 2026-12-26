// Bulmacanın veritabanı işleri: oturuma özel gizli akış, kelime başına bir adım.
import { adimlarEkle, adimlariGetir } from './akis'
import { adimMetni, bulmacaAkisAdi, bulmacaAkisOneki, type BulmacaKisisi, type Izgara } from './bulmaca'
import { cengelAdimMetni } from './cengel'
import { supabase } from './supabase'
import type { Adim } from './tipler'

export async function bulmacaHazirla(icerikId: string, oturumId: string, izgara: Izgara, sureSn: number): Promise<{ akis: { id: string; ad: string }; adim: Adim; adimlar: Adim[] }> {
  const ad = bulmacaAkisAdi(oturumId, Date.now())
  const { data, error } = await supabase.from('lessons').insert({ subject_id: icerikId, ad, sira: -1 }).select('id').single()
  if (error) throw error
  const id = data.id as string
  try {
    await adimlarEkle(
      id,
      0,
      izgara.kelimeler.map((k, i) => ({ tur: 'fikir' as const, ayar: { soru: adimMetni(izgara, i), mod: 'bulut' as const, sure_sn: sureSn, bulmaca: { ...k } } })),
    )
    const adimlar = await adimlariGetir(id)
    return { akis: { id, ad }, adim: adimlar[0], adimlar }
  } catch (e) {
    await supabase.from('lessons').delete().eq('id', id)
    throw e
  }
}

export async function cengelHazirla(icerikId: string, oturumId: string, izgara: Izgara, sureSn: number, takimSayisi = 0): Promise<{ akis: { id: string; ad: string }; adim: Adim; adimlar: Adim[] }> {
  const ad = bulmacaAkisAdi(oturumId, Date.now())
  const { data, error } = await supabase.from('lessons').insert({ subject_id: icerikId, ad, sira: -1 }).select('id').single()
  if (error) throw error
  const id = data.id as string
  try {
    await adimlarEkle(id, 0, [{ tur: 'fikir' as const, ayar: { soru: cengelAdimMetni(izgara, sureSn, takimSayisi), mod: 'bulut' as const, sure_sn: sureSn, cengel: { ...izgara, takim: takimSayisi >= 2 ? takimSayisi : 0 } } }])
    const adimlar = await adimlariGetir(id)
    return { akis: { id, ad }, adim: adimlar[0], adimlar }
  } catch (e) {
    await supabase.from('lessons').delete().eq('id', id)
    throw e
  }
}

/** Hiç kelime yazılmadan kapanan bulmacanın gizli akışı iz bırakmaz; yazıldıysa cevaplar kalır */
export async function bosBulmacayiSil(akisId: string, adimlar: Adim[]): Promise<void> {
  const { count, error } = await supabase
    .from('contributions')
    .select('id', { count: 'exact', head: true })
    .in('step_id', adimlar.map((a) => a.id))
  if (!error && count === 0) await supabase.from('lessons').delete().eq('id', akisId)
}

/** Dersteki öğrenciler ve yazdıkları kelimeler. Migration 0101 yoksa ya da okunamazsa null: ekranlar yalnız sayı gösterir. */
export async function bulmacaKisileri(oturumId: string): Promise<BulmacaKisisi[] | null> {
  const { data, error } = await supabase.rpc('bulmaca_sonucu', { p_session: oturumId })
  return error || !Array.isArray(data) ? null : (data as BulmacaKisisi[])
}

/** Bu derste oynanan bulmacalar, oynanma sırasıyla */
export async function oturumunBulmacalari(oturumId: string): Promise<{ id: string; kelimeler: { id: string; kelime: string; ipucu: string }[] }[]> {
  const { data: akislar, error } = await supabase.from('lessons').select('id, ad').like('ad', `${bulmacaAkisOneki(oturumId)}%`).order('ad')
  if (error) throw error
  if (!akislar?.length) return []
  const { data: adimlar, error: hata } = await supabase.from('lesson_steps').select('id, lesson_id, sira, ayar').in('lesson_id', akislar.map((a) => a.id)).order('sira')
  if (hata) throw hata
  return akislar
    .map((a) => ({
      id: a.id as string,
      kelimeler: ((adimlar ?? []) as Pick<Adim, 'id' | 'lesson_id' | 'ayar'>[]).flatMap((s) => (s.lesson_id === a.id && s.ayar.bulmaca ? [{ id: s.id, kelime: s.ayar.bulmaca.kelime, ipucu: s.ayar.bulmaca.ipucu }] : [])),
    }))
    .filter((b) => b.kelimeler.length > 0)
}
