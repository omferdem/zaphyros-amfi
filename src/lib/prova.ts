// Canlı prova: gizli "TEST-BOT Prova" dersinde gerçek bir oturum kurulur; perde ve telefon gerçek sunucu fonksiyonlarıyla
// çalışır. Gerçek derslere, yoklamaya, öğrenci listesine, rozetlere ve beceri özetine dokunmaz (ders kodu da kapalıdır).
import { supabase } from './supabase'
import { sorulariEkle, sorulariGetir } from './akis'
import { GIZLI_DONEM, GIZLI_KOD_ONEKI } from './etkinlik'
import { OYUNLAR, type OyunAnahtari } from './oyun'

export const PROVA_KODU = `${GIZLI_KOD_ONEKI}prova`
/** "TEST-BOT" öneki sanal öğrencilerin doğru şıkkı sorabilmesi içindir (0047) */
export const PROVA_DERS_ADI = 'TEST-BOT Prova'
const PAKET = 'Prova'
const ADIM_PAKETI = 'Prova adımı'

export const ORNEK_SORULAR: { soru: string; dogru: string; yanlislar: string[] }[] = [
  { soru: 'Bir haftada kaç gün vardır?', dogru: '7', yanlislar: ['5', '6', '8'] },
  { soru: 'Aşağıdakilerden hangisi bir mevsimdir?', dogru: 'İlkbahar', yanlislar: ['Ocak', 'Salı', 'Öğle'] },
  { soru: '12 ile 8 toplamı kaçtır?', dogru: '20', yanlislar: ['18', '22', '24'] },
  { soru: 'Güneş hangi yönden doğar?', dogru: 'Doğu', yanlislar: ['Batı', 'Kuzey', 'Güney'] },
  { soru: 'Bir yılda kaç ay vardır?', dogru: '12', yanlislar: ['10', '11', '13'] },
  { soru: 'Aşağıdakilerden hangisi bir renktir?', dogru: 'Mavi', yanlislar: ['Masa', 'Koşu', 'Yağmur'] },
]

export type ProvaSecimi = { oyun: OyunAnahtari } | { akisId: string; adimId: string }

export interface ProvaOturumu {
  oturum: string
  /** Perde hazır olunca uygulanacak oyun başlatma isteği (adım provasında yoktur) */
  istek: Record<string, unknown> | null
  /** Takımlı oyunda takım sayısı, bireyselde 0 */
  takim: number
  baslik: string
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

export async function provaKur(secim: ProvaSecimi): Promise<ProvaOturumu> {
  const { courseId, icerikId } = await provaDersi()
  // Yalnız prova dersinin açık oturumları kapanır; gerçek şubelerin süren dersine dokunulmaz
  const kapat = await supabase.from('sessions').update({ yoklama_acik: false, bitti: new Date().toISOString() }).eq('course_id', courseId).is('bitti', null)
  if (kapat.error) throw kapat.error
  const sorular = await sorulariGetir(icerikId)
  if (sorular.filter((q) => (q.ek?.paket ?? '') === PAKET).length < ORNEK_SORULAR.length) await sorulariEkle(icerikId, ORNEK_SORULAR.map((s) => ({ ...s, ek: {} })), 45, PAKET)

  const satir: Record<string, unknown> = { course_id: courseId, baslik: 'Prova', yoklama_acik: false }
  let istek: Record<string, unknown> | null = null
  let takim = 0
  let baslik = 'Prova'
  const oyunIstegi = (oyun: OyunAnahtari) => {
    takim = provaTakimSayisi(oyun, oyunEtiketi(oyun))
    baslik = OYUNLAR[oyun].ad
    istek = { tur: 'kahoot', paket: PAKET, mod: oyun, adet: ORNEK_SORULAR.length, zorluk: 'orta', sure: takim, lobi: true }
  }
  if ('oyun' in secim) oyunIstegi(secim.oyun)
  else {
    const { data: adim, error } = await supabase.from('lesson_steps').select('id, tur, ayar, question_id, questions(soru, dogru, yanlislar, sure_sn)').eq('id', secim.adimId).single()
    if (error || !adim) throw error ?? new Error('adım bulunamadı')
    const a = adim as unknown as { id: string; tur: string; ayar: { oyun?: string } | null; questions: { soru: string; dogru: string; yanlislar: string[]; sure_sn: number } | null }
    if (a.tur === 'oyun' && a.ayar?.oyun && a.ayar.oyun in OYUNLAR) oyunIstegi(a.ayar.oyun as OyunAnahtari)
    else if (a.tur === 'soru' && a.questions) {
      const eski = (await sorulariGetir(icerikId)).filter((q) => q.ek?.paket === ADIM_PAKETI).map((q) => q.id)
      if (eski.length) await supabase.from('questions').delete().in('id', eski)
      const q = a.questions
      await sorulariEkle(icerikId, [{ soru: q.soru, dogru: q.dogru, yanlislar: q.yanlislar, ek: {} }], q.sure_sn, ADIM_PAKETI)
      istek = { tur: 'kahoot', paket: ADIM_PAKETI, mod: '', adet: 1, zorluk: 'orta', sure: 0, lobi: false }
      baslik = 'Soru adımı'
    } else {
      satir.lesson_id = secim.akisId
      satir.aktif_adim = secim.adimId
      baslik = 'Ders adımı'
    }
  }
  const { data: o, error } = await supabase.from('sessions').insert(satir).select('id').single()
  if (error || !o) throw error ?? new Error('prova oturumu açılamadı')
  return { oturum: (o as { id: string }).id, istek, takim, baslik }
}

export async function provaIstegiGonder(p: ProvaOturumu): Promise<void> {
  if (!p.istek) return
  const { error } = await supabase.from('sessions').update({ kumanda_istek: { ...p.istek, t: Date.now() } }).eq('id', p.oturum)
  if (error) throw error
}

export async function provaBitir(oturum: string): Promise<void> {
  await supabase.from('sessions').update({ yoklama_acik: false, bitti: new Date().toISOString() }).eq('id', oturum)
}
