// Ders sürerken sınıf listesine öğrenci ekleme. Perde, oturum sayfası ve kumanda aynı işi kullanır.
import { supabase } from './supabase'
import { metindenAyristir, type OgrenciKaydi } from './sinifListesi'

export interface OgrenciEkleIstegi {
  oturum: string
  no: string
  ad: string
  /** Bu dersin yoklamasına da "var" yazılsın mı */
  varYaz: boolean
}
export interface OgrenciEkleSonucu {
  durum: 'eklendi' | 'zaten' | 'hata'
  mesaj: string
}
export interface GirisDenemesi {
  no: string
  /** SS:DD */
  saat: string
}

/** Numara ve ad geçerliyse temiz kayıt; değilse null */
export function ogrenciKaydi(no: string, ad: string): OgrenciKaydi | null {
  const { kayitlar } = metindenAyristir(`${no.replace(/\s/g, '')}\t${ad}`)
  return kayitlar.length === 1 ? kayitlar[0] : null
}

export async function ogrenciEkle({ oturum, no, ad, varYaz }: OgrenciEkleIstegi): Promise<OgrenciEkleSonucu> {
  const kayit = ogrenciKaydi(no, ad)
  if (!kayit) return { durum: 'hata', mesaj: 'Numara en az 3 rakam olmalı, ad soyad boş kalmamalı.' }
  const { data: o, error } = await supabase.from('sessions').select('course_id, tur').eq('id', oturum).maybeSingle()
  if (error || !o || o.tur === 'etkinlik') return { durum: 'hata', mesaj: 'Dersin sınıf listesine ulaşılamadı. Tekrar dene.' }
  const bul = () => supabase.from('students').select('id, ad_soyad').eq('course_id', o.course_id).eq('ogrenci_no', kayit.ogrenci_no).maybeSingle()
  const { data: var1, error: e1 } = await bul()
  if (e1) return { durum: 'hata', mesaj: 'Eklenemedi. Bağlantını kontrol edip tekrar dene.' }
  let ogrenci = var1 as { id: string; ad_soyad: string } | null
  const zaten = !!ogrenci
  if (!ogrenci) {
    // Listede olanın adı değiştirilmez: yalnız yeni numara eklenir
    const { data, error: e2 } = await supabase.from('students').insert({ ...kayit, course_id: o.course_id }).select('id, ad_soyad').single()
    if (e2 || !data) return { durum: 'hata', mesaj: 'Eklenemedi. Bağlantını kontrol edip tekrar dene.' }
    ogrenci = data as { id: string; ad_soyad: string }
  }
  const liste = zaten ? `Bu numara listede zaten var: ${ogrenci.ad_soyad}.` : `${ogrenci.ad_soyad} listeye eklendi.`
  if (!varYaz) return { durum: zaten ? 'zaten' : 'eklendi', mesaj: `${liste} Şimdi kendi telefonundan girebilir.` }
  const { error: e3 } = await supabase.from('attendance').insert({ session_id: oturum, student_id: ogrenci.id, yontem: 'elle' })
  // 23505: yoklaması bu derste zaten yazılmış
  if (e3 && e3.code !== '23505') return { durum: 'hata', mesaj: `${liste} Yoklamaya yazılamadı, tekrar dene.` }
  return { durum: zaten ? 'zaten' : 'eklendi', mesaj: `${liste} Bu derste "var" yazıldı.` }
}

/** Bu derste listede olmayan numarayla girmeyi deneyenler (yeniden eskiye) */
export async function girisDenemeleri(oturum: string): Promise<GirisDenemesi[]> {
  const [{ data: o }, { data }] = await Promise.all([
    supabase.from('sessions').select('course_id').eq('id', oturum).maybeSingle(),
    supabase.from('giris_denemeleri').select('numara, zaman').eq('session_id', oturum).order('zaman', { ascending: false }).limit(50),
  ])
  const denemeler = (data ?? []) as { numara: string; zaman: string }[]
  if (!o || denemeler.length === 0) return []
  const { data: kayitli } = await supabase
    .from('students')
    .select('ogrenci_no')
    .eq('course_id', o.course_id)
    .in('ogrenci_no', [...new Set(denemeler.map((d) => d.numara))])
  const listede = new Set(((kayitli ?? []) as { ogrenci_no: string }[]).map((s) => s.ogrenci_no.toUpperCase()))
  const goruldu = new Set<string>()
  return denemeler.flatMap((d) => {
    const no = d.numara.toUpperCase()
    if (listede.has(no) || goruldu.has(no)) return []
    goruldu.add(no)
    return [{ no, saat: new Date(d.zaman).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) }]
  })
}
