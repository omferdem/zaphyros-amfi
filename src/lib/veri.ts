import { bosDeneme, dersYeri } from './dersOnerisi'
import { supabase } from './supabase'
import type { Ders, Ogrenci, Oturum, Yoklama } from './tipler'
import type { CevapKaydi, KatilimKaydi } from './gelisim'
import type { MisafirKatilim } from './rapor'
import { sakla } from './cihaz'

// PostgREST tek seferde en fazla 1000 satır döndürür. 14 hafta x 150 öğrenci bunu aşar,
// bu yüzden yoklama kayıtları sayfa sayfa çekilir.
const SAYFA = 1000

export async function dersYoklamalari(oturumIdleri: string[]): Promise<Yoklama[]> {
  if (oturumIdleri.length === 0) return []
  const sonuc: Yoklama[] = []
  for (let bas = 0; ; bas += SAYFA) {
    const { data, error } = await supabase
      .from('attendance')
      .select('session_id, student_id, yontem, zaman, ara_dogrulama')
      .in('session_id', oturumIdleri)
      .order('zaman')
      .order('student_id')
      .range(bas, bas + SAYFA - 1)
    if (error) throw error
    sonuc.push(...(data as Yoklama[]))
    if (data.length < SAYFA) return sonuc
  }
}

/** Uzun kimlik listelerini adrese sığsın diye parçalayıp her parçayı sayfa sayfa çeker. */
export async function parcaliCek<T>(
  idler: string[],
  cek: (parca: string[], bas: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const sonuc: T[] = []
  for (let i = 0; i < idler.length; i += 40) {
    const parca = idler.slice(i, i + 40)
    for (let bas = 0; ; bas += SAYFA) {
      const { data, error } = await cek(parca, bas)
      if (error) throw error
      sonuc.push(...(data ?? []))
      if ((data?.length ?? 0) < SAYFA) break
    }
  }
  return sonuc
}

/** Oturumların bilgi yarışması cevapları (gelişim raporu için). */
export function oturumCevaplari(oturumIdleri: string[]): Promise<CevapKaydi[]> {
  return parcaliCek<CevapKaydi>(oturumIdleri, (parca, bas) =>
    supabase
      .from('responses')
      .select('session_id, question_id, cihaz_id, dogru, puan, sure_ms')
      .in('session_id', parca)
      .order('session_id')
      .order('step_id')
      .order('cihaz_id')
      .range(bas, bas + SAYFA - 1),
  )
}

/** Bankadaki soruların geçmiş cevapları (yalnız hocanın kendi oturumları, RLS). Canlı prova oturumları sayılmaz. */
export async function soruCevaplari(soruIdleri: string[]): Promise<{ question_id: string; dogru: boolean }[]> {
  if (soruIdleri.length === 0) return []
  const { data: prova, error } = await supabase.from('sessions').select('id, courses!inner(kod)').eq('courses.kod', '__etkinlik_prova')
  if (error) throw error
  const atla = new Set((prova ?? []).map((s) => s.id as string))
  const hepsi = await parcaliCek<{ session_id: string; question_id: string; dogru: boolean }>(soruIdleri, (parca, bas) =>
    supabase
      .from('responses')
      .select('session_id, question_id, dogru')
      .in('question_id', parca)
      .order('session_id')
      .order('step_id')
      .order('cihaz_id')
      .range(bas, bas + SAYFA - 1),
  )
  return hepsi.filter((x) => !atla.has(x.session_id))
}

/** Yoklama kayıtları cihaz kimliğiyle: cevapları öğrenciye bağlamak için. */
export function oturumKatilimlari(oturumIdleri: string[]): Promise<KatilimKaydi[]> {
  return parcaliCek<KatilimKaydi>(oturumIdleri, (parca, bas) =>
    supabase
      .from('attendance')
      .select('session_id, student_id, cihaz_id')
      .in('session_id', parca)
      .order('session_id')
      .order('student_id')
      .range(bas, bas + SAYFA - 1),
  )
}

/**
 * Aynı telefondan birden çok öğrenci adına yoklama verilmiş mi? Şubenin bütün oturumlarındaki QR yoklamalarının cihaz kimliklerine
 * bakar ve ortak telefon kullanan öğrencileri döndürür (öğrenci kimliği -> aynı telefonu kullanan öteki öğrencilerin kimlikleri).
 * Cihaz kimliği kişisel veri değildir; hoca yalnızca "şüpheli" işaretini görür.
 */
export async function ortakTelefonlar(oturumIdleri: string[]): Promise<Map<string, Set<string>>> {
  const sonuc = new Map<string, Set<string>>()
  if (oturumIdleri.length === 0) return sonuc
  const cihazOgrenci = new Map<string, Set<string>>()
  for (let bas = 0; ; bas += SAYFA) {
    const { data, error } = await supabase
      .from('attendance')
      .select('student_id, cihaz_id')
      .in('session_id', oturumIdleri)
      .not('cihaz_id', 'is', null)
      .order('student_id')
      .range(bas, bas + SAYFA - 1)
    if (error) throw error
    for (const r of data as { student_id: string; cihaz_id: string }[]) {
      const l = cihazOgrenci.get(r.cihaz_id) ?? new Set<string>()
      l.add(r.student_id)
      cihazOgrenci.set(r.cihaz_id, l)
    }
    if (data.length < SAYFA) break
  }
  for (const ogrenciler of cihazOgrenci.values()) {
    if (ogrenciler.size < 2) continue
    for (const o of ogrenciler) {
      const l = sonuc.get(o) ?? new Set<string>()
      for (const d of ogrenciler) if (d !== o) l.add(d)
      sonuc.set(o, l)
    }
  }
  return sonuc
}

export async function oturumYoklamalari(oturumId: string): Promise<Yoklama[]> {
  return dersYoklamalari([oturumId])
}

export async function dersGetir(id: string): Promise<Ders | null> {
  const { data, error } = await supabase.from('courses').select('id, subject_id, term_id, ad, kod, donem, sube, yoklama_sayisi, yoklama_birimi, olusturuldu').eq('id', id).maybeSingle()
  if (error) throw error
  return data as Ders | null
}

export async function ogrencileriGetir(dersId: string): Promise<Ogrenci[]> {
  const { data, error } = await supabase
    .from('students')
    .select('id, course_id, ogrenci_no, ad_soyad, asil_id')
    .eq('course_id', dersId)
    .order('ogrenci_no')
    .limit(SAYFA)
  if (error) throw error
  return data as Ogrenci[]
}

export async function oturumlariGetir(dersId: string): Promise<Oturum[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, course_id, tur, baslik, yoklama_acik, basladi, bitti, lesson_id, aktif_adim, aktif_tur, soru_durum, telefon_modu, ekran_goruntusu, sure_ezme, duraklatildi, hafta_no')
    .eq('course_id', dersId)
    .order('basladi', { ascending: false })
  if (error) throw error
  return data as Oturum[]
}

export async function oturumGetir(id: string): Promise<(Oturum & { courses: Ders }) | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, course_id, tur, baslik, yoklama_acik, basladi, bitti, lesson_id, aktif_adim, aktif_tur, soru_durum, telefon_modu, ekran_goruntusu, sure_ezme, duraklatildi, hafta_no, courses(id, subject_id, term_id, ad, kod, donem, sube, yoklama_sayisi, yoklama_birimi, olusturuldu)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data as unknown as (Oturum & { courses: Ders }) | null
}

const OTURUM_ALANLARI = 'id, course_id, tur, baslik, yoklama_acik, basladi, bitti, lesson_id, aktif_adim, aktif_tur, soru_durum, telefon_modu, ekran_goruntusu, sure_ezme, duraklatildi, hafta_no'

/** Perdenin yoklaması: oturum satırının değişebilen alanları ve kumandadan gelen istek (yanıt yoksa null) */
export async function oturumYokla(id: string): Promise<(Partial<Oturum> & { kumanda_istek?: unknown }) | null> {
  const { data, error } = await supabase.from('sessions').select(`${OTURUM_ALANLARI}, kumanda_istek`).eq('id', id).maybeSingle()
  return error ? null : (data as unknown as (Partial<Oturum> & { kumanda_istek?: unknown }) | null)
}

/** Dersi bitirir: yoklama kapanır, öğrencilerin telefonunda "Ders bitti" görünür. Silmez; yeniden açılabilir. */
export async function oturumuBitir(id: string): Promise<Oturum> {
  // Açık kalan anket, açık uçlu soru ve oyun sorusu sonuç durumuna alınır; şubenin açık quizleri kapanır (öğrenci telefonunda süren iş kalmaz)
  await supabase.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', id).eq('soru_durum', 'acik')
  const { data: o } = await supabase.from('sessions').select('course_id').eq('id', id).maybeSingle()
  if (o?.course_id) {
    const { data: acik } = await supabase.from('quizzes').select('id').eq('course_id', o.course_id).eq('durum', 'acik')
    for (const q of (acik ?? []) as { id: string }[]) await supabase.rpc('quiz_kapat', { p_quiz: q.id })
  }
  const { data, error } = await supabase
    .from('sessions')
    .update({ yoklama_acik: false, bitti: new Date().toISOString() })
    .eq('id', id)
    .select(OTURUM_ALANLARI)
    .single()
  if (error) throw error
  return data as Oturum
}

/** Bitmiş dersi yeniden açar (yoklama kapalı kalır; gerekirse dersin içinde açılır). */
export async function oturumuYenidenAc(id: string): Promise<Oturum> {
  const { data, error } = await supabase.from('sessions').update({ bitti: null }).eq('id', id).select(OTURUM_ALANLARI).single()
  if (error) throw error
  return data as Oturum
}

const DERSI_BITIR_SORUSU =
  'Ders bitirilsin mi? Yoklama kapanır ve öğrencilerin telefonunda "Ders bitti" görünür. İstersen sonra yeniden açabilirsin.'
const ETKINLIGI_BITIR_SORUSU = 'Etkinlik bitirilsin mi? Öğrencilerin telefonunda "Etkinlik bitti" görünür. İstersen sonra yeniden açabilirsin.'

/** Dersi bitirmeden önceki tek ekran */
export const CIKIS_PENCERESI = {
  baslik: 'Son 2 dakika: çıkış sorusu sorulsun mu?',
  metin: 'Sor: telefonlarda "Bugün aklında kalan tek şey" ve "Anlamadığın yer" açılır. Bitir: ders hemen kapanır, telefonlarda "Ders bitti" görünür.',
  dugmeler: [
    { deger: 'sor', etiket: 'Sor' },
    { deger: 'bitir', etiket: 'Bitir', tehlike: true },
  ],
}

/** Bitirme onayının metni moda göredir: etkinlikte ders ve yoklama sözü geçmez. */
export const bitirOnayi = (etkinlik: boolean) =>
  etkinlik ? { baslik: ETKINLIGI_BITIR_SORUSU, onayEtiketi: 'Etkinliği bitir', tehlike: true } : { baslik: DERSI_BITIR_SORUSU, onayEtiketi: 'Dersi bitir', tehlike: true }

type KatilimSatiri = Parameters<typeof bosDeneme>[0] & Parameters<typeof dersYeri>[0]

/**
 * Bu şubede aynı akışla yapılmış son oturumun kaldığı adım (varsa). Böylece hoca bir sonraki hafta
 * "nerede kalmıştık" diye aramadan, akışı kaldığı yerden sürdürür. Zapoot geçişlerinin gizli (⚡) akışları ve kimsenin
 * katılmadığı bitmiş denemeler sayılmaz; oyun sürerken biten derste oyundan önceki adım alınır (kumandadaki karşılığı: kumanda_durumu, hedef_adim).
 */
export async function kalinanAdim(dersId: string, akisId: string): Promise<{ adimId: string; sira: number; toplam: number } | null> {
  const { data } = await supabase
    .from('sessions')
    .select('lesson_id, aktif_adim, bitti, donus:sahne_notu->donus, lessons(ad), attendance(count), session_players(count)')
    .eq('course_id', dersId)
    .or(`lesson_id.eq.${akisId},sahne_notu->donus->>lesson_id.eq.${akisId}`)
    .not('aktif_adim', 'is', null)
    .order('basladi', { ascending: false })
    .limit(20)
  const adimId = ((data ?? []) as unknown as KatilimSatiri[])
    .filter((o) => !bosDeneme(o))
    .map(dersYeri)
    .find((y) => y.lesson_id === akisId && y.aktif_adim)?.aktif_adim
  if (!adimId) return null
  const { data: adimlar } = await supabase.from('lesson_steps').select('id').eq('lesson_id', akisId).order('sira').order('id')
  const idler = (adimlar ?? []).map((a) => a.id as string)
  const i = idler.indexOf(adimId)
  // İlk adımda kalınmışsa ya da adım silinmişse devam edilecek bir şey yoktur
  return i > 0 ? { adimId, sira: i + 1, toplam: idler.length } : null
}

/** Bu şubede en son çalışılan (Zapoot geçişi olmayan) akış ve kaldığı adım; yeni derste "devam et" önerisi için. */
export async function sonAkisBilgisi(dersId: string): Promise<{ akisId: string; ad: string; sira: number; toplam: number } | null> {
  const { data } = await supabase
    .from('sessions')
    .select('lesson_id, aktif_adim, bitti, donus:sahne_notu->donus, lessons(ad), attendance(count), session_players(count)')
    .eq('course_id', dersId)
    .not('lesson_id', 'is', null)
    .not('aktif_adim', 'is', null)
    .order('basladi', { ascending: false })
    .limit(30)
  const idler = [...new Set(((data ?? []) as unknown as KatilimSatiri[]).filter((o) => !bosDeneme(o)).map((x) => dersYeri(x).lesson_id))].filter((x): x is string => !!x)
  if (idler.length === 0) return null
  const { data: akislar } = await supabase.from('lessons').select('id, ad').in('id', idler)
  const ad = new Map((akislar ?? []).map((a) => [a.id as string, a.ad as string]))
  const secilen = idler.find((id) => ad.has(id) && !(ad.get(id) as string).startsWith('⚡'))
  if (!secilen) return null
  const k = await kalinanAdim(dersId, secilen)
  if (!k) return null
  return { akisId: secilen, ad: ad.get(secilen) as string, sira: k.sira, toplam: k.toplam }
}

/** Seçilen yoklama haftasının oturumu zaten var; hoca "devam et" ya da "ilk boş haftaya yaz" der. */
export class HaftaDoluHatasi extends Error {
  oturumId: string
  haftaNo: number
  basladi: string
  akisAd: string | null
  constructor(haftaNo: number, o: { id: string; basladi: string; lessons?: { ad: string } | null }) {
    super('hafta-dolu')
    this.haftaNo = haftaNo
    this.oturumId = o.id
    this.basladi = o.basladi
    this.akisAd = o.lessons?.ad ?? null
  }
}

/** Haftanın oturumu varsa HaftaDoluHatasi fırlatır. */
async function haftaBosMu(dersId: string, haftaNo: number): Promise<void> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id, basladi, bitti, lessons(ad), attendance(count), session_players(count)')
    .eq('course_id', dersId)
    .eq('hafta_no', haftaNo)
    .maybeSingle()
  if (error) throw error
  // Kimsenin katılmadığı bitmiş deneme haftayı tutmaz: oturum silinmez, yalnız haftası boşaltılır
  if (data && bosDeneme(data as unknown as Parameters<typeof bosDeneme>[0])) {
    const { error: e2 } = await supabase.from('sessions').update({ hafta_no: null }).eq('id', data.id)
    if (e2) throw e2
    return
  }
  if (data) throw new HaftaDoluHatasi(haftaNo, data as unknown as { id: string; basladi: string; lessons: { ad: string } | null })
}

/** Şubenin (istenirse biri dışındaki) açık oturumlarını kapatır. */
async function acikOturumlariKapat(dersId: string, haric: string | null = null): Promise<void> {
  let sorgu = supabase.from('sessions').update({ yoklama_acik: false, bitti: new Date().toISOString(), bitis_nedeni: 'yeni_etkinlik' }).eq('course_id', dersId).is('bitti', null)
  if (haric) sorgu = sorgu.neq('id', haric)
  await sorgu
}

/** Akış açılırken gelinecek adım: önceki ders yarım kaldıysa kaldığı adım, yoksa (ya da akış bitmişse) ilk adım. */
async function baslangicAdimi(dersId: string, akisId: string, bastan = false): Promise<string | null> {
  const kalinan = bastan ? null : await kalinanAdim(dersId, akisId).catch(() => null)
  if (kalinan && kalinan.sira < kalinan.toplam) return kalinan.adimId
  const { data } = await supabase.from('lesson_steps').select('id').eq('lesson_id', akisId).order('sira').order('id').limit(1)
  return (data?.[0]?.id as string | undefined) ?? null
}

export interface BaslatmaIstegi {
  dersId: string
  akisId: string | null
  /** Yoklama haftası; haftasız (ek ya da yoklamasız) ders için null */
  haftaNo: number | null
  yoklamaAl: boolean
  telefonModu: boolean
  baslik?: string
  /** Akış yarım kalmış olsa da ilk adımdan başlanır */
  bastan?: boolean
}

/**
 * Dersi başlatmanın tek yolu: oturuma hem akışı hem yoklama haftasını yazar, hedef adımı saklar, şubenin öbür açık oturumunu
 * kapatır. Haftanın oturumu varsa hiçbir şey değiştirmez, HaftaDoluHatasi fırlatır (eski oturumun akışı sessizce ezilmez).
 * Yoklama alınacaksa oturum yoklama ekranında açılır; hoca derse geçince hedef adım gelir.
 */
export async function dersiBaslat({ dersId, akisId, haftaNo, yoklamaAl, telefonModu, baslik, bastan = false }: BaslatmaIstegi): Promise<string> {
  if (haftaNo !== null) await haftaBosMu(dersId, haftaNo)
  const adim = akisId ? await baslangicAdimi(dersId, akisId, bastan) : null
  await acikOturumlariKapat(dersId)
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      course_id: dersId,
      baslik: baslik?.trim() || null,
      lesson_id: akisId,
      hafta_no: haftaNo,
      aktif_adim: yoklamaAl ? null : adim,
      yoklama_acik: yoklamaAl,
      telefon_modu: telefonModu,
    })
    .select('id')
    .single()
  if (error) {
    // Aynı hafta bu arada başka cihazdan açıldıysa (tekil indeks) hocaya sorulur
    if (error.code === '23505' && haftaNo !== null) await haftaBosMu(dersId, haftaNo)
    throw error
  }
  if (yoklamaAl && adim) sakla(hedefAdimAnahtari(data.id as string), adim)
  if (yoklamaAl && bastan) sakla(bastanAnahtari(data.id as string), '1')
  return data.id as string
}

/** Var olan oturumu sürdürür: yeniden açılır, akışı değişmez (hiç akışı yoksa verilen akış bağlanır); öbür açık oturumlar kapanır. */
export async function oturumuSurdur(oturumId: string, { dersId, akisId, yoklamaAl, telefonModu }: Pick<BaslatmaIstegi, 'dersId' | 'akisId' | 'yoklamaAl' | 'telefonModu'>): Promise<string> {
  const { data: o, error: e1 } = await supabase.from('sessions').select('lesson_id').eq('id', oturumId).single()
  if (e1) throw e1
  await acikOturumlariKapat(dersId, oturumId)
  const bagla = !o.lesson_id && akisId ? akisId : null
  const adim = bagla ? await baslangicAdimi(dersId, bagla) : null
  const { error } = await supabase
    .from('sessions')
    .update({ bitti: null, telefon_modu: telefonModu, ...(yoklamaAl ? { yoklama_acik: true } : {}), ...(bagla ? { lesson_id: bagla, aktif_adim: yoklamaAl ? null : adim } : {}) })
    .eq('id', oturumId)
  if (error) throw error
  if (yoklamaAl && adim) sakla(hedefAdimAnahtari(oturumId), adim)
  return oturumId
}

/** Yoklama haftasından bağımsız oturum (yoklamasız etkinlikler). Asıl iş dersiBaslat'tadır. */
export function oturumBaslat(dersId: string, baslik: string, akisId: string | null = null, yoklamaAl = true, telefonModu = false): Promise<string> {
  return dersiBaslat({ dersId, akisId, haftaNo: null, yoklamaAl, telefonModu, baslik })
}

/** Yoklama ekranından derse geçince açılacak adım (aynı cihazdaki kumanda için) */
export const hedefAdimAnahtari = (oturum: string) => `amfi_hedef_${oturum}`
/** Hoca "Baştan" seçerek başlattı: sahne derse geçerken eski derste kalınan adıma gitmez */
export const bastanAnahtari = (oturum: string) => `amfi_bastan_${oturum}`

/** Öğrencilerin misafir olarak başka şubelerde katıldığı oturumlar (asıl şubenin yoklamasına yazılmak üzere). */
export async function misafirKatilimlari(ogrenciler: Ogrenci[]): Promise<MisafirKatilim[]> {
  const evler = ogrenciler.filter((o) => !o.asil_id).map((o) => o.id)
  if (evler.length === 0) return []
  const misafirler = await parcaliCek<{ id: string; asil_id: string }>(evler, (parca, bas) =>
    supabase.from('students').select('id, asil_id').in('asil_id', parca).order('id').range(bas, bas + SAYFA - 1),
  )
  if (misafirler.length === 0) return []
  const asil = new Map(misafirler.map((m) => [m.id, m.asil_id]))
  const katilimlar = await parcaliCek<{ session_id: string; student_id: string; zaman: string }>(misafirler.map((m) => m.id), (parca, bas) =>
    supabase.from('attendance').select('session_id, student_id, zaman').in('student_id', parca).order('session_id').order('student_id').range(bas, bas + SAYFA - 1),
  )
  if (katilimlar.length === 0) return []
  const oturumlar = await parcaliCek<{ id: string; lesson_id: string | null }>([...new Set(katilimlar.map((k) => k.session_id))], (parca, bas) =>
    supabase.from('sessions').select('id, lesson_id').in('id', parca).order('id').range(bas, bas + SAYFA - 1),
  )
  const akis = new Map(oturumlar.map((o) => [o.id, o.lesson_id]))
  return katilimlar.map((k) => ({ asil_id: asil.get(k.student_id)!, lesson_id: akis.get(k.session_id) ?? null, zaman: k.zaman }))
}

/**
 * Şubenin bir yoklama haftasını açar ve oturumun kimliğini döndürür. O haftanın oturumu varsa (aynı gün yeniden açma dahil)
 * o kullanılır: yoklama yeniden açılır ve yeni gelenler aynı yoklamaya yazılır. Yoksa verilen akışla yeni oturum açılır.
 */
export async function haftaYoklamasiAc(dersId: string, haftaNo: number, birim: 'hafta' | 'ders' = 'hafta', telefonModu = false, akis: { id: string; ad: string } | null = null, bastan = false): Promise<string> {
  const istek: BaslatmaIstegi = { bastan, dersId, akisId: akis?.id ?? null, haftaNo, yoklamaAl: true, telefonModu, baslik: akis?.ad ?? `${haftaNo}. ${birim}` }
  try {
    return await dersiBaslat(istek)
  } catch (e) {
    // Eski haftayı yeniden açmak yalnız yoklamayı açar; akışına dokunulmaz
    if (e instanceof HaftaDoluHatasi) return oturumuSurdur(e.oturumId, { ...istek, akisId: null })
    throw e
  }
}

/** Haftasız kalmış bir oturumu yoklama haftasına bağlar. Hafta doluysa HaftaDoluHatasi fırlatır. */
export async function haftayaBagla(dersId: string, oturumId: string, haftaNo: number): Promise<void> {
  await haftaBosMu(dersId, haftaNo)
  const { error } = await supabase.from('sessions').update({ hafta_no: haftaNo }).eq('id', oturumId).is('hafta_no', null)
  if (error) throw error
}
