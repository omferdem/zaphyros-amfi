// Canlı prova: gizli "TEST-BOT Prova" dersinde gerçek bir oturum kurulur; perde ve telefon gerçek sunucu fonksiyonlarıyla
// çalışır. Gerçek derslere, yoklamaya, öğrenci listesine, rozetlere ve beceri özetine dokunmaz (ders kodu da kapalıdır).
// Akış provası dersin kendisidir: adımlar, soru paketleri ve etkinlik kartları akışın içeriğinden okunur. Oyun ve bulmaca bu
// sırada içeriğe gizli adımlar yazar; prova bitince (sayfa kapandıysa sonraki provada) silinirler.
import { supabase } from './supabase'
import { akisGetir, sorulariEkle, sorulariGetir } from './akis'
import { GIZLI_DONEM, GIZLI_KOD_ONEKI } from './etkinlik'
import { KAHOOT_ISARETI, adaGoreHafta } from './gecis'
import { OYUNLAR, type OyunAnahtari } from './oyun'

export const PROVA_KODU = `${GIZLI_KOD_ONEKI}prova`
/** "TEST-BOT" öneki sanal öğrencilerin doğru şıkkı sorabilmesi içindir (0047) */
export const PROVA_DERS_ADI = 'TEST-BOT Prova'
const PAKET = 'Prova'
const QUIZ_PAKETI = 'Prova quizi'
/** Quize yalnız sınıf listesindeki numara girer: prova dersinde telefon bu numarayı yazar, ötekiler botlarındır */
export const PROVA_NUMARASI = '1'
export const BOT_NUMARALARI = Array.from({ length: 8 }, (_, i) => `BOT${i + 1}`)

export const ORNEK_SORULAR: { soru: string; dogru: string; yanlislar: string[] }[] = [
  { soru: 'Bir haftada kaç gün vardır?', dogru: '7', yanlislar: ['5', '6', '8'] },
  { soru: 'Aşağıdakilerden hangisi bir mevsimdir?', dogru: 'İlkbahar', yanlislar: ['Ocak', 'Salı', 'Öğle'] },
  { soru: '12 ile 8 toplamı kaçtır?', dogru: '20', yanlislar: ['18', '22', '24'] },
  { soru: 'Güneş hangi yönden doğar?', dogru: 'Doğu', yanlislar: ['Batı', 'Kuzey', 'Güney'] },
  { soru: 'Bir yılda kaç ay vardır?', dogru: '12', yanlislar: ['10', '11', '13'] },
  { soru: 'Aşağıdakilerden hangisi bir renktir?', dogru: 'Mavi', yanlislar: ['Masa', 'Koşu', 'Yağmur'] },
]

export type ProvaSecimi = { oyun: OyunAnahtari } | { akisId: string; /** Boşsa akışın ilk adımı */ adimId: string | null }

export interface ProvaOturumu {
  oturum: string
  /** Akış provasında akışın içeriği: perde soruları ve paketleri buradan okur */
  icerik: string | null
  /** Perde hazır olunca uygulanacak oyun başlatma isteği (akış provasında yoktur) */
  istek: Record<string, unknown> | null
  /** Takımlı oyunda takım sayısı, bireyselde 0 */
  takim: number
  baslik: string
  dersSuruyor: boolean
}

/** Oyunun provada açılacağı takım sayısı */
export function provaTakimSayisi(oyun: OyunAnahtari, etiket: 'bireysel' | 'takim' | 'ikisi'): number {
  if (etiket === 'bireysel') return 0
  return oyun === 'halat' ? 2 : 3
}

const BIREYSEL: OyunAnahtari[] = ['orman', 'zombi', 'roket', 'arena']
export const oyunEtiketi = (o: OyunAnahtari) => (BIREYSEL.includes(o) ? 'bireysel' : 'ikisi')

async function provaDersi(): Promise<{ courseId: string; icerikId: string }> {
  const bul = await supabase.from('courses').select('id, subject_id').eq('kod', PROVA_KODU).limit(1)
  if (bul.error) throw bul.error
  let d = bul.data?.[0] as { id: string; subject_id: string } | undefined
  if (!d) {
    const { data, error } = await supabase.from('courses').insert({ ad: PROVA_DERS_ADI, kod: PROVA_KODU, donem: GIZLI_DONEM }).select('id, subject_id').single()
    if (error || !data) throw error ?? new Error('prova dersi açılamadı')
    d = data as { id: string; subject_id: string }
  }
  return { courseId: d.id, icerikId: d.subject_id }
}

/** Provanın gerçek içeriğe yazdığı gizli adımları ve akışları siler. Yalnız prova dersinin oturumlarına ait olanlara bakar. */
async function izleriSil(courseId: string, icerikId: string, oturumlar: string[]): Promise<void> {
  if (!oturumlar.length) return
  const { data: turlar } = await supabase.from('oyun_turlari').select('id, lesson_id, lessons!inner(subject_id)').in('session_id', oturumlar).neq('lessons.subject_id', icerikId)
  if (turlar?.length) {
    // Turun adımları da onunla silinir; oynanan paketin gizli akışında başka adım kalmadıysa akış da gider
    await supabase.from('oyun_turlari').delete().in('id', turlar.map((t) => t.id as string))
    const akislar = [...new Set(turlar.map((t) => t.lesson_id as string))]
    const { data: dolu } = await supabase.from('lesson_steps').select('lesson_id').in('lesson_id', akislar)
    // Gerçek derste de oynanmış paketin akışına dokunulmaz
    const [{ data: tur }, { data: oturum }] = await Promise.all([
      supabase.from('oyun_turlari').select('lesson_id').in('lesson_id', akislar),
      supabase.from('sessions').select('lesson_id').in('lesson_id', akislar).neq('course_id', courseId),
    ])
    const kullanilan = new Set([...(dolu ?? []), ...(tur ?? []), ...(oturum ?? [])].map((x) => x.lesson_id as string))
    const bos = akislar.filter((a) => !kullanilan.has(a))
    if (dolu && tur && oturum && bos.length) await supabase.from('lessons').delete().in('id', bos).like('ad', `${KAHOOT_ISARETI}%`)
  }
  // Bulmaca, durak ve çıkış sorusu oturuma özel gizli akıştadır, adında oturumun kimliği geçer
  await supabase.from('lessons').delete().like('ad', `${KAHOOT_ISARETI}%`).or(oturumlar.map((o) => `ad.like.*${o}*`).join(','))
}

/** Gerçek bir ders açıkken önizleme sanal öğrencisiz başlar: aynı veritabanını kullanırlar */
async function dersSuruyorMu(courseId: string): Promise<boolean> {
  const { data } = await supabase.from('sessions').select('id').neq('course_id', courseId).is('bitti', null).gt('basladi', new Date(Date.now() - 4 * 3600_000).toISOString()).limit(1)
  return !!data?.length
}

export async function provaKur(secim: ProvaSecimi): Promise<ProvaOturumu> {
  const { courseId, icerikId } = await provaDersi()
  // Yalnız prova dersinin açık oturumları kapanır; gerçek şubelerin süren dersine dokunulmaz
  const kapat = await supabase.from('sessions').update({ yoklama_acik: false, bitti: new Date().toISOString() }).eq('course_id', courseId).is('bitti', null)
  if (kapat.error) throw kapat.error
  // Sayfası kapatılan prova sonradan kendiliğinden bitmiş olabilir: son oturumların hepsine bakılır
  const son = await supabase.from('sessions').select('id').eq('course_id', courseId).order('basladi', { ascending: false }).limit(20)
  await izleriSil(courseId, icerikId, (son.data ?? []).map((s) => s.id as string)).catch(() => {})
  if ('akisId' in secim) return akisProvasi(courseId, secim)
  const sorular = await sorulariGetir(icerikId)
  if (sorular.filter((q) => (q.ek?.paket ?? '') === PAKET).length < ORNEK_SORULAR.length) await sorulariEkle(icerikId, ORNEK_SORULAR.map((s) => ({ ...s, ek: {} })), 45, PAKET)

  const takim = provaTakimSayisi(secim.oyun, oyunEtiketi(secim.oyun))
  const istek = { tur: 'kahoot', paket: PAKET, mod: secim.oyun, adet: ORNEK_SORULAR.length, zorluk: 'orta', sure: takim, lobi: true }
  return { oturum: await oturumAc({ course_id: courseId }), icerik: null, istek, takim, baslik: OYUNLAR[secim.oyun].ad, dersSuruyor: false }
}

async function oturumAc(satir: Record<string, unknown>): Promise<string> {
  const { data, error } = await supabase.from('sessions').insert({ baslik: 'Prova', yoklama_acik: false, ...satir }).select('id').single()
  if (error || !data) throw error ?? new Error('prova oturumu açılamadı')
  return data.id as string
}

/** Dersin provası: akış olduğu gibi açılır, hoca derste ne yapacaksa perdede onu yapar */
async function akisProvasi(courseId: string, { akisId, adimId }: { akisId: string; adimId: string | null }): Promise<ProvaOturumu> {
  const [akis, ilk, dersSuruyor] = await Promise.all([
    akisGetir(akisId),
    adimId ? null : supabase.from('lesson_steps').select('id').eq('lesson_id', akisId).is('tur_id', null).order('sira').order('id').limit(1),
    dersSuruyorMu(courseId),
    // Önceki provanın quizi yeni telefona düşmesin; quiz numarayla açıldığı için liste hazır olsun
    supabase.from('quizzes').delete().eq('course_id', courseId),
    provaListesi(courseId),
  ])
  if (!akis) throw new Error('akış bulunamadı')
  if (ilk?.error) throw ilk.error
  const oturum = await oturumAc({ course_id: courseId, lesson_id: akisId, aktif_adim: adimId ?? ilk?.data?.[0]?.id ?? null, hafta_no: adaGoreHafta(akis.ad) })
  return { oturum, icerik: akis.subject_id, istek: null, takim: 0, baslik: akis.ad, dersSuruyor }
}

async function provaListesi(courseId: string): Promise<void> {
  const { count, error } = await supabase.from('students').select('id', { count: 'exact', head: true }).eq('course_id', courseId)
  if (error || count) return
  await supabase.from('students').insert([
    { course_id: courseId, ogrenci_no: PROVA_NUMARASI, ad_soyad: 'Deneyen Telefon' },
    ...BOT_NUMARALARI.map((n, i) => ({ course_id: courseId, ogrenci_no: n, ad_soyad: `Bot ${i + 1}` })),
  ])
}

/** Quiz yalnız kendi dersinin içeriğindeki sorularla açılır: prova dersinde soruların kopyası kullanılır. Başka derste null döner. */
export async function provaQuizKopyasi(courseId: string, soruIdleri: string[]): Promise<string[] | null> {
  const { data: ders } = await supabase.from('courses').select('subject_id').eq('id', courseId).eq('kod', PROVA_KODU).maybeSingle()
  if (!ders) return null
  const icerikId = ders.subject_id as string
  await supabase.from('questions').delete().eq('subject_id', icerikId).eq('ek->>paket', QUIZ_PAKETI)
  const { data, error } = await supabase.from('questions').select('id, soru, dogru, yanlislar, sure_sn').in('id', soruIdleri)
  if (error) throw error
  const sirali = soruIdleri.flatMap((id) => data.find((q) => q.id === id) ?? [])
  const yeni = await supabase
    .from('questions')
    .insert(sirali.map(({ soru, dogru, yanlislar, sure_sn }) => ({ subject_id: icerikId, soru, dogru, yanlislar, sure_sn, ek: { paket: QUIZ_PAKETI } })))
    .select('id')
  if (yeni.error) throw yeni.error
  return yeni.data.map((q) => q.id as string)
}

export async function provaIstegiGonder(p: ProvaOturumu): Promise<void> {
  if (!p.istek) return
  const { error } = await supabase.from('sessions').update({ kumanda_istek: { ...p.istek, t: Date.now() } }).eq('id', p.oturum)
  if (error) throw error
}

export async function provaBitir(oturum: string): Promise<void> {
  const { data } = await supabase.from('sessions').update({ yoklama_acik: false, bitti: new Date().toISOString() }).eq('id', oturum).select('course_id, courses(subject_id)').maybeSingle()
  const o = data as unknown as { course_id: string; courses: { subject_id: string } } | null
  if (o) await izleriSil(o.course_id, o.courses.subject_id, [oturum]).catch(() => {})
}
