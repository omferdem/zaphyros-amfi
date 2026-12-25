// Sunumlar, ders akışları ve akış adımları için veri işlemleri (hoca tarafı).
import { supabase } from './supabase'
import { parcaliCek } from './veri'
import type { Adim, AdimAyari, Akis, Soru, Sunum } from './tipler'
import type { ZomrSorusu } from './zomr'
import { adimSirasi, type Konum } from './paket'
import { KAHOOT_ISARETI } from './gecis'
import { haftayaGoreSirala } from './haftaSirasi'
export { haftaSatirlari } from './haftaPlani'
import type { PdfBelgesi } from './pdf'

const KOVA = 'sunumlar'
const GORSEL_KOVA = 'slayt-gorselleri'
const SUNUM_ALANLARI = 'id, subject_id, ad, kaynak, durum, sayfa_sayisi, metinler, gorseller_hazir, olusturuldu'
const ADIM_ALANLARI = 'id, lesson_id, sira, tur, presentation_id, sayfa_no, question_id, ayar, tur_id'
const SORU_ALANLARI = 'id, subject_id, soru, dogru, yanlislar, sure_sn, ek, olusturuldu'

/** Telefon modunda öğrenciye giden sayfa görselinin yolu (veritabanı da aynı yolu üretir). */
export function gorselYolu(icerikId: string, sunumId: string, sayfaNo: number): string {
  return `${icerikId}/${sunumId}/${sayfaNo}`
}

/** Depodaki yol: ilk klasör ders içeriğinin kimliğidir (depo politikası buna bakar). */
export function sunumYolu(icerikId: string, sunumId: string): string {
  return `${icerikId}/${sunumId}.pdf`
}

export async function sunumlariGetir(icerikId: string): Promise<Sunum[]> {
  const { data, error } = await supabase
    .from('presentations')
    .select(SUNUM_ALANLARI)
    .eq('subject_id', icerikId)
    .order('olusturuldu', { ascending: false })
  if (error) throw error
  return data as Sunum[]
}

export async function sunumlariGetirIdIle(idler: string[]): Promise<Sunum[]> {
  if (idler.length === 0) return []
  const { data, error } = await supabase.from('presentations').select(SUNUM_ALANLARI).in('id', idler)
  if (error) throw error
  return data as Sunum[]
}

/** PDF'i görüntülemek için kısa süreli (6 saat) imzalı adres. */
export async function sunumAdresi(icerikId: string, sunumId: string): Promise<string> {
  const { data, error } = await supabase.storage.from(KOVA).createSignedUrl(sunumYolu(icerikId, sunumId), 6 * 3600)
  if (error || !data) throw error ?? new Error('adres alınamadı')
  return data.signedUrl
}

/**
 * PDF'i yükler: önce tarayıcıda açıp sayfa sayısını ve sayfa metinlerini çıkarır, dosyayı depoya,
 * kaydı tabloya yazar; sonra telefon modu için sayfa görsellerini hazırlar. Görseller hazırlanamazsa
 * sunum yine kullanılabilir (öğrenci metni görür); görseller sonra elle hazırlanabilir.
 */
export async function sunumYukle(icerikId: string, dosya: File, ad: string, durumBildir: (metin: string) => void): Promise<Sunum> {
  const { pdfAc, sayfaMetinleri } = await import('./pdf')
  durumBildir('Dosya okunuyor…')
  const veri = await dosya.arrayBuffer()
  // pdf.js veriyi işçiye aktarırken boşaltabilir; yükleme için ayrı bir kopya tutulur.
  const belge = await pdfAc(veri.slice(0))
  try {
    durumBildir(`${belge.numPages} sayfanın metni çıkarılıyor…`)
    const metinler = await sayfaMetinleri(belge)
    const sayfaSayisi = belge.numPages

    const id = crypto.randomUUID()
    durumBildir('Yükleniyor…')
    const { error: yuklemeHatasi } = await supabase.storage
      .from(KOVA)
      .upload(sunumYolu(icerikId, id), new Blob([veri], { type: 'application/pdf' }), { contentType: 'application/pdf', upsert: false })
    if (yuklemeHatasi) throw yuklemeHatasi

    const { data, error } = await supabase
      .from('presentations')
      .insert({ id, subject_id: icerikId, ad: ad.trim().slice(0, 200) || 'Sunum', sayfa_sayisi: sayfaSayisi, metinler })
      .select(SUNUM_ALANLARI)
      .single()
    if (error) {
      await supabase.storage.from(KOVA).remove([sunumYolu(icerikId, id)])
      throw error
    }
    try {
      return await gorselleriHazirla(data as Sunum, durumBildir, belge)
    } catch {
      return data as Sunum
    }
  } finally {
    await belge.loadingTask.destroy()
  }
}

/**
 * Sunumun sayfa görsellerini üretip depoya yükler (telefon modu için). Açık bir belge verilmezse
 * PDF depodan açılır. Daha önce yüklenmiş görseller üzerine yazılır.
 */
export async function gorselleriHazirla(sunum: Sunum, durumBildir: (metin: string) => void, acikBelge?: PdfBelgesi): Promise<Sunum> {
  const { pdfAc, sayfaGorseliUret } = await import('./pdf')
  const belge = acikBelge ?? (await pdfAc(await sunumAdresi(sunum.subject_id, sunum.id)))
  try {
    for (let no = 1; no <= belge.numPages; no++) {
      durumBildir(`Telefon görselleri hazırlanıyor… ${no} / ${belge.numPages}`)
      const blob = await sayfaGorseliUret(belge, no)
      const { error } = await supabase.storage
        .from(GORSEL_KOVA)
        .upload(gorselYolu(sunum.subject_id, sunum.id, no), blob, { contentType: blob.type, cacheControl: '3600', upsert: true })
      if (error) throw error
    }
    const { data, error } = await supabase
      .from('presentations')
      .update({ gorseller_hazir: true })
      .eq('id', sunum.id)
      .select(SUNUM_ALANLARI)
      .single()
    if (error) throw error
    return data as Sunum
  } finally {
    if (!acikBelge) await belge.loadingTask.destroy()
  }
}

/** Klasördeki bütün dosyaları alt klasörleriyle siler. Alt klasörün kimliği boştur. */
async function klasoruSil(kova: string, klasor: string): Promise<void> {
  const adlar: { id: string | null; name: string }[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(kova).list(klasor, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } })
    if (error) throw error
    adlar.push(...data)
    if (data.length < 1000) break
  }
  for (const a of adlar) if (a.id === null) await klasoruSil(kova, `${klasor}/${a.name}`)
  const yollar = adlar.filter((a) => a.id !== null).map((a) => `${klasor}/${a.name}`)
  for (let i = 0; i < yollar.length; i += 100) {
    const { error } = await supabase.storage.from(kova).remove(yollar.slice(i, i + 100))
    if (error) throw error
  }
}

/** Sunumu ve onu kullanan bütün akış adımlarını siler (PDF ve sayfa görselleri de depodan kalkar). */
export async function sunumSil(sunum: Sunum): Promise<void> {
  const { error } = await supabase.from('presentations').delete().eq('id', sunum.id)
  if (error) throw error
  await supabase.storage.from(KOVA).remove([sunumYolu(sunum.subject_id, sunum.id)])
  await klasoruSil(GORSEL_KOVA, `${sunum.subject_id}/${sunum.id}`)
}

/**
 * Silinecek akışlarla yapılmış derslerin adım işaretini boşaltır: işaret doluyken veritabanı silmeyi reddeder (0092'den önceki
 * kurulumlar) ve içeriğin dosyaları silinmiş, kendisi kalmış olur. Oturum ve yoklama kayıtları kalır.
 */
export async function adimIsaretiniBosalt(akisIdler: string[]): Promise<void> {
  for (let i = 0; i < akisIdler.length; i += 40) {
    const { error } = await supabase.from('sessions').update({ aktif_adim: null }).in('lesson_id', akisIdler.slice(i, i + 40)).not('aktif_adim', 'is', null)
    if (error) throw error
  }
}

/**
 * Hiçbir döneme bağlı olmayan ders içeriğini siler: önce depodaki klasörleri (sunum, slayt görseli, fotoğraf), sonra kayıtlar
 * (akışlar ve sunumlar içerikle birlikte silinir). Sıra önemlidir: içerik silinince hocanın dosyalara yetkisi kalmaz. Dosya
 * silinemezse içerik de silinmez, yeniden denenebilir. Dersi olan içeriğin dosyalarına dokunulmaz.
 */
export async function icerikSil(icerikId: string): Promise<void> {
  const { count, error: e1 } = await supabase.from('courses').select('id', { count: 'exact', head: true }).eq('subject_id', icerikId)
  if (e1) throw e1
  if (count) throw new Error('içeriğin dersi var')
  const { data: akislar, error: e0 } = await supabase.from('lessons').select('id').eq('subject_id', icerikId)
  if (e0) throw e0
  await adimIsaretiniBosalt((akislar ?? []).map((a) => a.id as string))
  for (const kova of [KOVA, GORSEL_KOVA, 'etkinlik-fotograflari']) await klasoruSil(kova, icerikId)
  const { error } = await supabase.from('subjects').delete().eq('id', icerikId)
  if (error) throw error
}

export async function akislariGetir(icerikId: string): Promise<Akis[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('id, subject_id, ad, sira, olusturuldu')
    .eq('subject_id', icerikId)
    .not('ad', 'like', `${KAHOOT_ISARETI}%`)
    .order('sira')
    .order('olusturuldu')
  if (error) throw error
  // Hafta numaralı akışlar sayısal sıraya dizilir (10. hafta 9. haftadan sonra gelir)
  return haftayaGoreSirala(data as Akis[], (a) => a.ad)
}

export async function akisGetir(id: string): Promise<Akis | null> {
  const { data, error } = await supabase.from('lessons').select('id, subject_id, ad, sira, olusturuldu').eq('id', id).maybeSingle()
  if (error) throw error
  return data as Akis | null
}

export async function akisOlustur(icerikId: string, ad: string): Promise<Akis> {
  const { data, error } = await supabase
    .from('lessons')
    .insert({ subject_id: icerikId, ad: ad.trim().slice(0, 200) })
    .select('id, subject_id, ad, sira, olusturuldu')
    .single()
  if (error) throw error
  return data as Akis
}

/** Akışı aynı ders içeriği içinde çoğaltır: bütün adımlar (slayt, soru, etkinlik, oyun) aynı sırayla yeni akışa kopyalanır. */
export async function akisiCogalt(akis: Akis, yeniAd: string): Promise<Akis> {
  const yeni = await akisOlustur(akis.subject_id, yeniAd)
  const adimlar = await adimlariGetir(akis.id)
  if (adimlar.length > 0) {
    const { error } = await supabase.from('lesson_steps').insert(
      adimlar.map((a) => ({ lesson_id: yeni.id, sira: a.sira, tur: a.tur, presentation_id: a.presentation_id, sayfa_no: a.sayfa_no, question_id: a.question_id, ayar: a.ayar })),
    )
    if (error) {
      await supabase.from('lessons').delete().eq('id', yeni.id)
      throw error
    }
  }
  return yeni
}

export async function adimlariGetir(akisId: string): Promise<Adim[]> {
  const { data, error } = await supabase
    .from('lesson_steps')
    .select(ADIM_ALANLARI)
    .eq('lesson_id', akisId)
    .order('sira')
    .order('id')
  if (error) throw error
  return data as Adim[]
}

/**
 * Adımları akışın sonuna ekler ve yeni adımların kimliklerini eklenme sırasıyla döndürür.
 * Sıra numarası, silinmiş adımlardan kalan boşluklar yüzünden çakışmasın diye mevcut en büyük sıradan başlar.
 */
export async function adimlarEkle(
  akisId: string,
  _mevcutSayi: number,
  yeni: { tur: Adim['tur']; presentation_id?: string; sayfa_no?: number; question_id?: string; ayar?: AdimAyari; tur_id?: string }[],
): Promise<string[]> {
  if (yeni.length === 0) return []
  const { data: son } = await supabase.from('lesson_steps').select('sira').eq('lesson_id', akisId).order('sira', { ascending: false }).limit(1)
  const taban = (son?.[0]?.sira as number | undefined) ?? 0
  const { data, error } = await supabase
    .from('lesson_steps')
    .insert(yeni.map((a, i) => ({ lesson_id: akisId, sira: taban + i + 1, ...a })))
    .select('id, sira')
  if (error) throw error
  return ((data ?? []) as { id: string; sira: number }[]).sort((a, b) => a.sira - b.sira).map((r) => r.id)
}

/** Soruları akışa tek seferde ekler: sona, başa ya da bir adımın hemen arkasına (slaytların arasına). */
export async function sorulariAkisaYerlestir(akisId: string, mevcut: Adim[], soruIdleri: string[], konum: Konum): Promise<void> {
  const yeni = await adimlarEkle(
    akisId,
    mevcut.length,
    soruIdleri.map((id) => ({ tur: 'soru' as const, question_id: id })),
  )
  if (konum.tur !== 'son' && yeni.length) {
    await akisSirala(akisId, adimSirasi(mevcut.map((a) => a.id), yeni, konum))
  }
}

export async function akisSirala(akisId: string, idler: string[]): Promise<void> {
  const { error } = await supabase.rpc('akis_sirala', { p_lesson: akisId, p_adimlar: idler })
  if (error) throw error
}

// ---------------------------------------------------------------------------
// Soru bankası (ders içeriğine bağlı)

export async function sorulariGetir(icerikId: string): Promise<Soru[]> {
  const hepsi: Soru[] = []
  // Sunucu bir istekte en çok 1000 satır verir; hafta getirilen içeriklerde soru sayısı bunu geçer
  for (;;) {
    const { data, error } = await supabase
      .from('questions')
      .select(SORU_ALANLARI)
      .eq('subject_id', icerikId)
      .order('olusturuldu')
      .order('id')
      .range(hepsi.length, hepsi.length + 999)
    if (error) throw error
    hepsi.push(...(data as Soru[]))
    if (data.length < 1000) return hepsi
  }
}

export async function sorulariGetirIdIle(idler: string[]): Promise<Soru[]> {
  if (idler.length === 0) return []
  return parcaliCek<Soru>(idler, (parca, bas) => supabase.from('questions').select(SORU_ALANLARI).in('id', parca).order('id').range(bas, bas + 999))
}

/**
 * Soruları bankaya ekler ve dosyadaki sırasıyla kimliklerini döndürür. `paket` verilirse bütün sorular o
 * pakete girer; verilmezse dosyadaki #PAKET satırı (varsa) korunur.
 */
export async function sorulariEkle(icerikId: string, sorular: ZomrSorusu[], sureSn: number, paket = ''): Promise<string[]> {
  if (sorular.length === 0) return []
  // Aynı anda eklenen sorular dosyadaki sırasını korusun diye her birine bir milisaniye ileri zaman verilir.
  const simdi = Date.now()
  const ad = paket.trim().slice(0, 80)
  const { data, error } = await supabase
    .from('questions')
    .insert(
      sorular.map((s, i) => ({
        subject_id: icerikId,
        soru: s.soru,
        dogru: s.dogru,
        yanlislar: s.yanlislar,
        ek: ad ? { ...s.ek, paket: ad } : s.ek,
        sure_sn: sureSn,
        olusturuldu: new Date(simdi + i).toISOString(),
      })),
    )
    .select('id, olusturuldu')
  if (error) throw error
  return ((data ?? []) as { id: string; olusturuldu: string }[]).sort((a, b) => a.olusturuldu.localeCompare(b.olusturuldu)).map((r) => r.id)
}

/** Bir sorunun paketini değiştirir (boş ad: paketsiz). Sorunun diğer ek bilgileri korunur. */
export async function soruPaketiniDegistir(s: Soru, ad: string): Promise<void> {
  const { paket: _eski, ...kalan } = s.ek
  const temiz = ad.trim().slice(0, 80)
  const { error } = await supabase
    .from('questions')
    .update({ ek: temiz ? { ...kalan, paket: temiz } : kalan })
    .eq('id', s.id)
  if (error) throw error
}

export async function paketiYenidenAdlandir(sorular: Soru[], ad: string): Promise<void> {
  for (const s of sorular) await soruPaketiniDegistir(s, ad)
}

/** Paketin kopyasını yeni adla (aynı içerikte ya da başka bir ders içeriğinde) açar; kaynak değişmez. */
export async function paketiKopyala(sorular: Soru[], hedefIcerik: string, yeniAd: string): Promise<number> {
  if (sorular.length === 0) return 0
  const ad = yeniAd.trim().slice(0, 80)
  const simdi = Date.now()
  const { error } = await supabase.from('questions').insert(
    sorular.map((s, i) => ({
      subject_id: hedefIcerik,
      soru: s.soru,
      dogru: s.dogru,
      yanlislar: s.yanlislar,
      ek: ad ? { ...s.ek, paket: ad } : (({ paket: _p, ...k }) => k)(s.ek),
      sure_sn: s.sure_sn,
      olusturuldu: new Date(simdi + i).toISOString(),
    })),
  )
  if (error) throw error
  return sorular.length
}

/** Hocanın öteki ders içerikleri ve her birindeki paketler ("Başka dersten paket çek" için). */
export async function digerIcerikPaketleri(buIcerik: string): Promise<{ icerik: { id: string; ad: string }; sorular: Soru[] }[]> {
  const { data: icerikler, error } = await supabase.from('subjects').select('id, ad').neq('id', buIcerik).order('ad')
  if (error) throw error
  const sonuc: { icerik: { id: string; ad: string }; sorular: Soru[] }[] = []
  for (const ic of (icerikler ?? []) as { id: string; ad: string }[]) {
    const sorular = await sorulariGetir(ic.id)
    if (sorular.some((s) => (s.ek?.paket ?? '').trim())) sonuc.push({ icerik: ic, sorular })
  }
  return sonuc
}

/** Soru kimliklerinin hangi akışlarda (dolayısıyla hangi derslerde) kullanıldığı: paket adı → akış adları. */
export async function soruKullanimi(icerikId: string, sorular: Soru[]): Promise<Map<string, string[]>> {
  const ad = new Map<string, string>()
  const paketOf = new Map(sorular.map((s) => [s.id, (s.ek?.paket ?? '').trim()]))
  const sonuc = new Map<string, Set<string>>()
  if (sorular.length === 0) return new Map()
  // Yüzlerce soru kimliği tek adrese sığmaz (sunucu 400 döner); kimlik yerine içerikle sorulur, tek istek yeter
  const data = await parcaliCek<unknown>([icerikId], (parca, bas) => supabase.from('lesson_steps').select('question_id, lessons(ad), questions!inner(subject_id)').in('questions.subject_id', parca).order('id').range(bas, bas + 999))
  // Etkinlik kartları soruları ayarlarında taşır
  const { data: kartlar } = await supabase.from('lesson_steps').select('ayar, lessons(ad)').not('ayar->etkinlik', 'is', null)
  const kartSatirlari = ((kartlar ?? []) as unknown as { ayar: AdimAyari; lessons: { ad: string } | null }[]).flatMap((k) => (k.ayar.etkinlik?.sorular ?? []).map((question_id) => ({ question_id, lessons: k.lessons })))
  for (const r of [...(data as unknown as { question_id: string; lessons: { ad: string } | null }[]), ...kartSatirlari]) {
    const p = paketOf.get(r.question_id) ?? ''
    if (!p || !r.lessons) continue
    ad.set(p, p)
    sonuc.set(p, (sonuc.get(p) ?? new Set()).add(r.lessons.ad))
  }
  return new Map([...sonuc].map(([k, v]) => [k, [...v]]))
}

/** Paketteki bütün soruları bankadan (ve onları kullanan akışlardan) siler. */
export async function paketiSil(sorular: Soru[]): Promise<void> {
  for (let i = 0; i < sorular.length; i += 100) {
    const { error } = await supabase.from('questions').delete().in('id', sorular.slice(i, i + 100).map((s) => s.id))
    if (error) throw error
  }
}

/** Adları verilen akışları sırayla, mevcut akışların arkasına açar. */
export async function akislariTopluOlustur(icerikId: string, adlar: string[]): Promise<number> {
  if (adlar.length === 0) return 0
  const { data: son } = await supabase.from('lessons').select('sira').eq('subject_id', icerikId).order('sira', { ascending: false }).limit(1)
  const taban = (son?.[0]?.sira as number | undefined) ?? 0
  const { error } = await supabase
    .from('lessons')
    .insert(adlar.map((ad, i) => ({ subject_id: icerikId, ad, sira: taban + i + 1 })))
  if (error) throw error
  return adlar.length
}
