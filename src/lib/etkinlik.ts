import { supabase } from './supabase'
import { adimIsaretiniBosalt, sorulariEkle, sorulariGetir } from './akis'

/** Ana sayfadaki etkinlik bölümü. Her birinin soru bankası gizli bir derse bağlıdır. */
export type EtkinlikBolumu = 'zapoot' | 'oyun' | 'quiz' | 'bulmaca' | 'ders'

export const BOLUMLER: Record<EtkinlikBolumu, { ad: string; emoji: string; aciklama: string }> = {
  zapoot: { ad: 'Zapoot', emoji: '⚡', aciklama: 'Hızlı soru serileri: bireysel ya da önerilen oyun moduyla.' },
  oyun: { ad: 'Oyunlar', emoji: '🎮', aciklama: 'Ejderha, halat çekme, merdiven gibi sınıf oyunları.' },
  quiz: { ad: 'Quiz', emoji: '📝', aciklama: 'Süreli, ciddi quiz; öğrenci kodla girer, sonuç hocaya kalır.' },
  bulmaca: { ad: 'Bulmaca', emoji: '🧩', aciklama: 'Sıralı kare bulmaca ya da serbest çengel bulmaca (bireysel veya takımlı). Tek kelimelik cevabı olan sorulardan kurulur.' },
  ders: { ad: 'TEK Ders', emoji: '📚', aciklama: 'Slayt, video ve sorulu ders; karekod ya da kodla girilir, sınıf listesi gerekmez.' },
}

/** Gizli etkinlik derslerinin dönem metni ve ders kodu öneki; Derslerim listelerinde gösterilmez. */
export const GIZLI_DONEM = '__etkinlik'
export const GIZLI_KOD_ONEKI = '__etkinlik_'
/** Bulmaca etkinliğinde `mod` kelime başına süredir (sn), `adet` kelime sayısıdır */
export const BULMACA_BOLUMU = `${GIZLI_KOD_ONEKI}bulmaca`
export const BULMACA_VARSAYILAN = { mod: '45', adet: 8 }

/** Oturum ders dışı bir etkinlik mi? Mod `sessions.tur` alanından okunur; lobi ve karekod kararlarının tek kaynağıdır. */
export function oturumEtkinlikMi(oturum: { tur?: 'ders' | 'etkinlik' } | null | undefined): boolean {
  return oturum?.tur === 'etkinlik'
}

export interface EtkinlikSatiri {
  id: string
  course_id: string
  ad: string
  paket: string
  mod: string
  adet: number
  zorluk: 'kolay' | 'orta' | 'zor'
  /** Ejderha ve roket hızı; boşsa zorluğa göre önerilir */
  hiz?: 'yavas' | 'normal' | 'hizli' | null
  sira: number
  arsiv: boolean
  /** Bağlı ders akışı (slayt, video, soru adımları): doluysa etkinlik ders gibi işlenir */
  akis_id: string | null
}

/** Gizli etkinlik dersi (ve onun soru bankası) kimlikleri; yoksa ilk kullanımda açılır. */
export async function etkinlikAlani(bolum: EtkinlikBolumu): Promise<{ courseId: string; icerikId: string }> {
  const kod = GIZLI_KOD_ONEKI + bolum
  const bul = await supabase.from('courses').select('id, subject_id').eq('kod', kod).limit(1)
  if (bul.error) throw bul.error
  const var_ = bul.data?.[0] as { id: string; subject_id: string } | undefined
  if (var_) return { courseId: var_.id, icerikId: var_.subject_id }
  const { data, error } = await supabase
    .from('courses')
    .insert({ ad: `Etkinlik: ${BOLUMLER[bolum].ad}`, kod, donem: GIZLI_DONEM })
    .select('id, subject_id')
    .single()
  if (error || !data) throw error ?? new Error('etkinlik dersi acilamadi')
  const d = data as { id: string; subject_id: string }
  return { courseId: d.id, icerikId: d.subject_id }
}

export async function etkinlikleriGetir(courseId: string, arsiv = false): Promise<EtkinlikSatiri[]> {
  const { data, error } = await supabase
    .from('etkinlikler')
    .select('id, course_id, ad, paket, mod, adet, zorluk, hiz, sira, arsiv, akis_id')
    .eq('course_id', courseId)
    .eq('arsiv', arsiv)
    .order('sira')
    .order('olusturuldu')
  if (error) throw error
  return data as EtkinlikSatiri[]
}

/** Bu etkinlik bölümünde son 12 saatte açılmış ve hâlâ süren oturum */
export async function acikEtkinlik(courseId: string): Promise<{ id: string; baslik: string | null } | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, baslik')
    .eq('course_id', courseId)
    .is('bitti', null)
    .gt('basladi', new Date(Date.now() - 12 * 3600 * 1000).toISOString())
    .order('basladi', { ascending: false })
    .limit(1)
  if (error) throw error
  return (data?.[0] as { id: string; baslik: string | null } | undefined) ?? null
}

export async function etkinlikEkle(courseId: string, alanlar: Omit<EtkinlikSatiri, 'id' | 'course_id' | 'sira' | 'arsiv' | 'akis_id'> & { akis_id?: string | null }, sira: number): Promise<void> {
  const { error } = await supabase.from('etkinlikler').insert({ course_id: courseId, ...alanlar, sira })
  if (error) throw error
}

export async function etkinlikGuncelle(id: string, alanlar: Partial<Omit<EtkinlikSatiri, 'id' | 'course_id'>>): Promise<void> {
  const { error } = await supabase.from('etkinlikler').update(alanlar).eq('id', id)
  if (error) throw error
}

/** İçerik bir etkinlik bölümünün soru bankasıysa, bu paketi kullanan etkinlik satırları (arşivdekiler dahil). Ders içeriğinde boştur. */
export async function paketEtkinlikleri(icerikId: string, paket: string): Promise<string[]> {
  if (!paket) return []
  const { data, error } = await supabase.from('etkinlikler').select('id, courses!inner(subject_id)').eq('courses.subject_id', icerikId).eq('paket', paket).is('akis_id', null)
  if (error) throw error
  return (data as { id: string }[]).map((e) => e.id)
}

/** Satırları siler; sorulara dokunmaz (paketi silinmiş satırlar için). */
export async function etkinlikSatirlariniSil(idler: string[]): Promise<void> {
  if (idler.length === 0) return
  const { error } = await supabase.from('etkinlikler').delete().in('id', idler)
  if (error) throw error
}

/**
 * Etkinliği siler. Başka etkinlik (arşivdekiler dahil) kullanmıyorsa içeriği de silinir: soru paketinin soruları ve
 * bağlı ders akışı. Başka etkinliğin kullandığı içerik korunur.
 */
export async function etkinlikSil(e: EtkinlikSatiri, icerikId: string): Promise<void> {
  const { error } = await supabase.from('etkinlikler').delete().eq('id', e.id)
  if (error) throw error
  const kalan = [...(await etkinlikleriGetir(e.course_id, false)), ...(await etkinlikleriGetir(e.course_id, true))]
  if (e.paket && !kalan.some((k) => k.paket === e.paket)) {
    const idler = (await sorulariGetir(icerikId)).filter((q) => (q.ek?.paket ?? '') === e.paket).map((q) => q.id)
    for (let i = 0; i < idler.length; i += 100) {
      const sonuc = await supabase.from('questions').delete().in('id', idler.slice(i, i + 100))
      if (sonuc.error) throw sonuc.error
    }
  }
  if (e.akis_id && !kalan.some((k) => k.akis_id === e.akis_id)) {
    await adimIsaretiniBosalt([e.akis_id]).catch(() => {})
    const sonuc = await supabase.from('lessons').delete().eq('id', e.akis_id)
    if (sonuc.error) throw sonuc.error
  }
}

/** Etkinliği (ve paketinin sorularını) başka bir bölüme kopyalar. Ders akışı bağlı etkinlikler kopyalanamaz. */
export async function etkinlikKopyala(e: EtkinlikSatiri, kaynakIcerikId: string, hedef: EtkinlikBolumu): Promise<void> {
  const alan = await etkinlikAlani(hedef)
  const sorular = (await sorulariGetir(kaynakIcerikId)).filter((q) => (q.ek?.paket ?? '') === e.paket)
  if (e.paket && sorular.length > 0) {
    await sorulariEkle(
      alan.icerikId,
      sorular.map((q) => ({ soru: q.soru, dogru: q.dogru, yanlislar: q.yanlislar, ek: { ...q.ek } })),
      sorular[0].sure_sn,
      e.paket,
    )
  }
  const mevcut = await etkinlikleriGetir(alan.courseId)
  await etkinlikEkle(alan.courseId, { ad: e.ad, paket: e.paket, mod: hedef === 'oyun' && (e.mod === 'oneri' || e.mod === 'bireysel') ? 'ejderha' : hedef === 'zapoot' && !['oneri', 'bireysel'].includes(e.mod) ? 'oneri' : e.mod, adet: e.adet, zorluk: e.zorluk, hiz: e.hiz ?? null }, mevcut.length + 1)
}

/** Beceri denemesi (Faz 0): atış aşaması olan üç oyun, etkinlik olarak art arda oynanır; sonuç "Beceri denemesi özeti"ne düşer. */
export const BECERI_DENEMESI: { ad: string; mod: string }[] = [
  { ad: 'Beceri denemesi: Hedefi Vur', mod: 'okculuk' },
  { ad: 'Beceri denemesi: Keskin Nişancı', mod: 'nisan' },
  { ad: 'Beceri denemesi: Mahalle Kapışması', mod: 'kavga' },
]
export const BECERI_DENEMESI_SORU = 8

/** Henüz kurulmamış deneme etkinliklerini seçilen soru paketiyle ekler; kurulan satır sayısını döndürür */
export async function beceriDenemesiKur(courseId: string, paket: string, mevcut: EtkinlikSatiri[]): Promise<number> {
  const adlar = new Set(mevcut.map((e) => e.ad))
  const eksik = BECERI_DENEMESI.filter((b) => !adlar.has(b.ad))
  let sira = mevcut.length
  for (const b of eksik) await etkinlikEkle(courseId, { ad: b.ad, paket, mod: b.mod, adet: BECERI_DENEMESI_SORU, zorluk: 'orta' }, ++sira)
  return eksik.length
}
