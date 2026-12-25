// Bir içerikten seçilen haftaları başka içeriğe kopyalar: soru paketi, sunumlar, telefon görselleri, akış ve adımlar.
// Kaynağa hiç yazılmaz. Dosyalar depoda sunucu tarafında kopyalanır; PDF yeniden işlenmez.
import { adimlariGetir, akislariGetir, gorselYolu, sorulariGetir, sunumlariGetir, sunumlariGetirIdIle, sunumYolu } from './akis'
import { fotoYolu, kopyaKimligi, kopyalanacakSorular, kopyaPlani, soruSatirlari, type Karar } from './haftaKopya'
import { supabase } from './supabase'
import type { Adim, AdimAyari, Akis, Sunum } from './tipler'

const SUNUM_KOVASI = 'sunumlar'
const GORSEL_KOVASI = 'slayt-gorselleri'
const FOTO_KOVASI = 'etkinlik-fotograflari'
/** Supabase ücretsiz plan */
export const DOSYA_SINIRI = 1024 * 1024 * 1024

export interface HaftaSecimi {
  akisId: string
  ad: string
  karar: Karar
  /** Açılacak akışın kimliği; aktarma sürdürülünce aynı akış tamamlanır */
  yeniId: string
  bitti: boolean
}

export interface AktarmaIsi {
  kaynak: string
  hedef: string
  secimler: HaftaSecimi[]
}

export const isAnahtari = (hedef: string) => `zapedu_hafta_getir_${hedef}`

// ---------------------------------------------------------------------------
// Dosya alanı

export interface DosyaAlani {
  toplam: number
  /** Sunum başına bayt: PDF ve sayfa görselleri */
  sunum: Map<string, number>
}

/** Hocanın depodaki dosyaları (RLS yalnız kendi dosyalarını verir). */
export async function dosyaAlani(): Promise<DosyaAlani> {
  const sonuc: DosyaAlani = { toplam: 0, sunum: new Map() }
  await Promise.all(
    [SUNUM_KOVASI, GORSEL_KOVASI, FOTO_KOVASI].map(async (kova) => {
      let cursor: string | undefined
      do {
        const { data, error } = await supabase.storage.from(kova).listV2({ limit: 1000, ...(cursor ? { cursor } : {}) })
        if (error) throw error
        for (const f of data.objects) {
          const bayt = Number(f.metadata?.size ?? 0)
          sonuc.toplam += bayt
          const id = (f.key ?? f.name).split('/')[1]?.replace(/\.pdf$/, '')
          if (id && kova !== FOTO_KOVASI) sonuc.sunum.set(id, (sonuc.sunum.get(id) ?? 0) + bayt)
        }
        cursor = data.hasNext ? data.nextCursor : undefined
      } while (cursor)
    }),
  )
  return sonuc
}

// ---------------------------------------------------------------------------
// Kaynak listesi

export interface KaynakHafta {
  akis: Akis
  adim: number
  sunumlar: string[]
  soru: number
}

/** Adımın soruları: soru adımında bir, etkinlik kartında hepsi */
const adimSorulari = (a: Adim): string[] => (a.question_id ? [a.question_id] : (a.ayar.etkinlik?.sorular ?? []))

export async function digerIcerikler(hedef: string): Promise<{ id: string; ad: string; akis: number }[]> {
  const { data, error } = await supabase.from('subjects').select('id, ad, lessons(ad)').neq('id', hedef).order('ad')
  if (error) throw error
  return (data as { id: string; ad: string; lessons: { ad: string }[] }[]).map((i) => ({ id: i.id, ad: i.ad, akis: i.lessons.filter((l) => !l.ad.startsWith('⚡')).length })).filter((i) => i.akis > 0)
}

export async function kaynakHaftalari(kaynak: string): Promise<KaynakHafta[]> {
  const [akislar, sorular] = await Promise.all([akislariGetir(kaynak), sorulariGetir(kaynak)])
  const adimlar = await Promise.all(akislar.map((a) => adimlariGetir(a.id)))
  return akislar.map((akis, i) => ({
    akis,
    adim: adimlar[i].filter((a) => !a.tur_id).length,
    sunumlar: [...new Set(adimlar[i].flatMap((a) => (a.presentation_id ? [a.presentation_id] : [])))],
    soru: kopyalanacakSorular(akis.ad, new Set(adimlar[i].flatMap(adimSorulari)), sorular).length,
  }))
}

// ---------------------------------------------------------------------------
// Kopyalama

/** Hedefte zaten duran dosya (yarım kalan aktarmadan) hata değildir. */
async function dosyaKopyala(kova: string, kaynak: string, hedef: string): Promise<void> {
  const { error } = await supabase.storage.from(kova).copy(kaynak, hedef)
  if (!error) return
  const h = error as { statusCode?: string | number; message?: string }
  if (String(h.statusCode) === '409' || /already exists/i.test(h.message ?? '')) return
  throw error
}

/** En çok `n` iş aynı anda. Biri düşerse yenisi başlamaz; hata, süren işler de bitince fırlatılır. */
async function sirayla<T>(isler: T[], n: number, yap: (t: T) => Promise<void>): Promise<void> {
  const kuyruk = [...isler]
  const hatalar: unknown[] = []
  await Promise.all(
    Array.from({ length: Math.min(n, kuyruk.length) }, async () => {
      while (kuyruk.length && !hatalar.length) await yap(kuyruk.shift()!).catch((h: unknown) => hatalar.push(h))
    }),
  )
  if (hatalar.length) throw hatalar[0]
}

async function sunumKopyala(s: Sunum, hedef: string, bildir: (m: string) => void): Promise<void> {
  const id = kopyaKimligi(hedef, s.id)
  bildir(`${s.ad}: sunum dosyası`)
  await dosyaKopyala(SUNUM_KOVASI, sunumYolu(s.subject_id, s.id), sunumYolu(hedef, id))
  const [kaynaktaki, hedefteki] = await Promise.all(
    [`${s.subject_id}/${s.id}`, `${hedef}/${id}`].map(async (klasor) => {
      const { data, error } = await supabase.storage.from(GORSEL_KOVASI).list(klasor, { limit: 1000 })
      if (error) throw error
      return data.map((f) => f.name)
    }),
  )
  const kalan = kaynaktaki.filter((ad) => !hedefteki.includes(ad))
  let biten = kaynaktaki.length - kalan.length
  await sirayla(kalan, 5, async (ad) => {
    await dosyaKopyala(GORSEL_KOVASI, `${s.subject_id}/${s.id}/${ad}`, gorselYolu(hedef, id, Number(ad)))
    bildir(`${s.ad}: telefon görselleri ${++biten} / ${kaynaktaki.length}`)
  })
  // Kayıt dosyalardan sonra yazılır: tabloda görünen sunumun dosyaları tamdır
  const { error } = await supabase
    .from('presentations')
    .upsert({ id, subject_id: hedef, ad: s.ad, kaynak: s.kaynak, durum: s.durum, sayfa_sayisi: s.sayfa_sayisi, metinler: s.metinler, gorseller_hazir: s.gorseller_hazir }, { onConflict: 'id', ignoreDuplicates: true })
  if (error) throw error
}

/** Bir haftayı kopyalar. Her adım yinelenebilir: yarıda kalırsa yeniden çağrılınca eksikler tamamlanır. */
async function haftaKopyala(is: AktarmaIsi, secim: HaftaSecimi, bildir: (m: string) => void): Promise<void> {
  const { kaynak, hedef } = is
  bildir('Akış okunuyor…')
  const { data: varOlan, error: h0 } = await supabase.from('lessons').select('id, lesson_steps(count)').eq('id', secim.yeniId).maybeSingle()
  if (h0) throw h0
  if (((varOlan?.lesson_steps as unknown as { count: number }[] | undefined)?.[0]?.count ?? 0) > 0) return

  const [adimlar, kaynakSorulari, hedefSorulari, hedefSunumlari] = await Promise.all([
    adimlariGetir(secim.akisId).then((l) => l.filter((a) => !a.tur_id)),
    sorulariGetir(kaynak),
    sorulariGetir(hedef),
    sunumlariGetir(hedef),
  ])

  const mevcutSunum = new Set(hedefSunumlari.map((s) => s.id))
  const sunumlar = await sunumlariGetirIdIle([...new Set(adimlar.flatMap((a) => (a.presentation_id ? [a.presentation_id] : [])))])
  for (const s of sunumlar) if (!mevcutSunum.has(kopyaKimligi(hedef, s.id))) await sunumKopyala(s, hedef, bildir)

  bildir('Soru paketi kopyalanıyor…')
  const sorular = kopyalanacakSorular(secim.ad, new Set(adimlar.flatMap(adimSorulari)), kaynakSorulari)
  if (sorular.length) {
    const { error } = await supabase.from('questions').upsert(soruSatirlari(sorular, hedef, hedefSorulari, secim.karar), { onConflict: 'id', ignoreDuplicates: true })
    if (error) throw error
  }

  const ayarlar = new Map<string, AdimAyari>()
  await sirayla(adimlar, 4, async (a) => {
    const yol = fotoYolu(a.ayar, kaynak)
    if (!yol) return
    const yeni = `${hedef}/${kopyaKimligi(hedef, yol)}.${yol.split('.').pop()}`
    await dosyaKopyala(FOTO_KOVASI, yol, yeni)
    ayarlar.set(a.id, { ...a.ayar, url: supabase.storage.from(FOTO_KOVASI).getPublicUrl(yeni).data.publicUrl })
  })

  bildir('Akış yazılıyor…')
  if (!varOlan) {
    // Eski akış yeni akıştan hemen önce arşivlenir; arada kesilirse sürdürünce çakışma kalmadığı için ad yine doğru çıkar
    const hedefAkislari = await akislariGetir(hedef)
    const plan = kopyaPlani({ ad: secim.ad }, hedefAkislari, secim.karar)
    for (const { id, ad, sira } of plan.arsivlenecek) {
      const { error } = await supabase.from('lessons').update({ ad, sira }).eq('id', id)
      if (error) throw error
    }
    const sira = plan.sira ?? Math.max(0, ...hedefAkislari.map((a) => a.sira)) + 1
    const { error } = await supabase.from('lessons').insert({ id: secim.yeniId, subject_id: hedef, ad: plan.ad, sira })
    if (error) throw error
  }
  if (adimlar.length) {
    const { error } = await supabase.from('lesson_steps').insert(
      adimlar.map((a) => ({
        lesson_id: secim.yeniId,
        sira: a.sira,
        tur: a.tur,
        presentation_id: a.presentation_id && kopyaKimligi(hedef, a.presentation_id),
        sayfa_no: a.sayfa_no,
        question_id: a.question_id && kopyaKimligi(hedef, a.question_id),
        ayar: ayarlar.get(a.id) ?? (a.ayar.etkinlik ? { ...a.ayar, etkinlik: { ...a.ayar.etkinlik, sorular: a.ayar.etkinlik.sorular.map((id) => kopyaKimligi(hedef, id)) } } : a.ayar),
      })),
    )
    if (error) throw error
  }
}

/** İşi baştan ya da kaldığı yerden yürütür; her haftadan sonra `kaydet` çağrılır. */
export async function haftalariGetir(is: AktarmaIsi, bildir: (m: string) => void, kaydet: (is: AktarmaIsi) => void): Promise<void> {
  kaydet(is)
  for (const [i, s] of is.secimler.entries()) {
    if (s.bitti) continue
    await haftaKopyala(is, s, (m) => bildir(`${i + 1} / ${is.secimler.length} · ${s.ad.slice(0, 40)}: ${m}`))
    s.bitti = true
    kaydet(is)
  }
}
