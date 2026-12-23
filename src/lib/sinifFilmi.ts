// Sınıf filmi: seçilen oturumların cevaplarından perdede oynatılacak filmin verisi ve sahneleri (saf, Supabase'e bağımlı değil).
// Gizlilik: buradan yalnız toplam çıkar. Ad, numara, takma ad, cihaz ve öğrenci kimliği hiçbir çıktıda yer almaz.

/** Bir sorunun oranı bundan az cevapla yorumlanmaz */
export const EN_AZ_CEVAP = 20
/** Bundan az kişiyle katılan şube yarışta gösterilmez */
export const EN_AZ_KISI = 8
/** Sıkıldım grafiği için gereken en az basış */
export const EN_AZ_BASIS = 3
/** "Tam puan" için bir derste sorulmuş olması gereken en az soru */
export const TAM_PUAN_SORU = 5
export const ZOR_SORU_SAYISI = 4
const DILIM_DK = 5
/** Açık unutulmuş oturumun kuyruğu grafiği uzatmasın */
const EN_GEC_DK = 240
/** Bundan kısa süre insan tepkisi değil, ölçüm kaymasıdır */
const EN_KISA_MS = 300

export interface FilmGirdisi {
  oturumlar: { id: string; sube: string; basladi: string }[]
  cevaplar: { session_id: string; question_id: string; cihaz_id: string; dogru: boolean; sure_ms: number }[]
  /** Yalnız aynı kişinin değişen telefonunu iki kez saymamak için */
  katilimlar: { session_id: string; student_id: string; cihaz_id: string | null }[]
  sikildim: { session_id: string; zaman: string }[]
  sorular: { id: string; soru: string; dogru: string; yanlislar: string[] }[]
}

export interface SubeSonucu {
  ad: string
  oran: number
  soru: number
  cevap: number
}

export interface FilmSorusu {
  metin: string
  dogru: string
  secenekler: string[]
  oran: number
  cevap: number
}

export interface FilmVerisi {
  cevap: number
  kisi: number
  soru: number
  oturum: number
  sube: number
  subeler: SubeSonucu[]
  /** Az katılım yüzünden yarışa alınmayan şube sayısı */
  azKatilimliSube: number
  zorlar: FilmSorusu[]
  enIyi: FilmSorusu | null
  enHizli: { saniye: number; dogru: boolean; metin: string | null } | null
  sikildim: { bas: number; bitis: number; n: number }[]
  tamPuan: number
}

const yuzde = (d: number, n: number) => (n ? Math.round((100 * d) / n) : 0)

/** Seçeneklerin sırası her üretimde aynıdır ama doğru cevap hep başta durmaz */
function karistir(l: string[], tohum: string): string[] {
  const puan = (s: string) => [...(tohum + s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
  return [...l].sort((a, b) => puan(a) - puan(b) || a.localeCompare(b, 'tr'))
}

export function filmVerisi(g: FilmGirdisi): FilmVerisi {
  const oturum = new Map(g.oturumlar.map((o) => [o.id, o]))
  const cevaplar = g.cevaplar.filter((c) => oturum.has(c.session_id))

  // Bir telefon tek öğrenciye bağlıysa kişi odur; bağlı değilse ya da ortak kullanılmışsa telefonun kendisi sayılır
  const sahipler = new Map<string, Set<string>>()
  for (const k of g.katilimlar) if (k.cihaz_id) sahipler.set(k.cihaz_id, (sahipler.get(k.cihaz_id) ?? new Set()).add(k.student_id))
  const kisi = (cihaz: string) => {
    const s = sahipler.get(cihaz)
    return s?.size === 1 ? [...s][0] : cihaz
  }

  const soruBazli = new Map<string, { n: number; d: number }>()
  const subeBazli = new Map<string, { n: number; d: number; kisiler: Set<string>; sorular: Set<string> }>()
  const oturumSorulari = new Map<string, Set<string>>()
  const oturumDogrulari = new Map<string, Map<string, Set<string>>>()
  const kisiler = new Set<string>()
  for (const c of cevaplar) {
    const k = kisi(c.cihaz_id)
    kisiler.add(k)
    const s = soruBazli.get(c.question_id) ?? { n: 0, d: 0 }
    s.n++
    if (c.dogru) s.d++
    soruBazli.set(c.question_id, s)
    const ad = oturum.get(c.session_id)!.sube
    const b = subeBazli.get(ad) ?? { n: 0, d: 0, kisiler: new Set<string>(), sorular: new Set<string>() }
    b.n++
    if (c.dogru) b.d++
    b.kisiler.add(k)
    b.sorular.add(c.question_id)
    subeBazli.set(ad, b)
    oturumSorulari.set(c.session_id, (oturumSorulari.get(c.session_id) ?? new Set()).add(c.question_id))
    if (c.dogru) {
      const m = oturumDogrulari.get(c.session_id) ?? new Map<string, Set<string>>()
      m.set(k, (m.get(k) ?? new Set()).add(c.question_id))
      oturumDogrulari.set(c.session_id, m)
    }
  }

  // Tam puan: bir derste sorulan soruların tamamını bilen kişi (kaç derste yaptığına bakılmaz, bir kez sayılır)
  const tam = new Set<string>()
  for (const [id, sorular] of oturumSorulari) {
    if (sorular.size < TAM_PUAN_SORU) continue
    for (const [k, d] of oturumDogrulari.get(id) ?? []) if (d.size === sorular.size) tam.add(k)
  }

  const metin = new Map(g.sorular.map((s) => [s.id, s]))
  const oranli: FilmSorusu[] = [...soruBazli].flatMap(([id, s]) => {
    const q = metin.get(id)
    if (!q || s.n < EN_AZ_CEVAP) return []
    return [{ metin: q.soru, dogru: q.dogru, secenekler: karistir([q.dogru, ...q.yanlislar], q.soru), oran: (100 * s.d) / s.n, cevap: s.n }]
  })
  oranli.sort((a, b) => a.oran - b.oran || b.cevap - a.cevap || a.metin.localeCompare(b.metin, 'tr'))
  // Aşağı yuvarlanır: %49,6 "%50", %99,6 "%100" diye görünmesin
  const yuvarla = (s: FilmSorusu): FilmSorusu => ({ ...s, oran: Math.floor(s.oran) })
  const zorlar = oranli.filter((s) => s.oran < 50).slice(0, ZOR_SORU_SAYISI).map(yuvarla)
  const iyi = [...oranli].filter((s) => s.oran >= 50).sort((a, b) => b.oran - a.oran || b.cevap - a.cevap || a.metin.localeCompare(b.metin, 'tr'))[0]

  const hizli = cevaplar.length >= EN_AZ_CEVAP ? cevaplar.filter((c) => c.sure_ms >= EN_KISA_MS).sort((a, b) => a.sure_ms - b.sure_ms || Number(b.dogru) - Number(a.dogru))[0] : undefined

  const hepsi = [...subeBazli].map(([ad, b]) => ({ ad, oran: yuzde(b.d, b.n), soru: b.sorular.size, cevap: b.n, kisi: b.kisiler.size }))
  const subeler = hepsi
    .filter((s) => s.kisi >= EN_AZ_KISI)
    .map(({ ad, oran, soru, cevap }) => ({ ad, oran, soru, cevap }))
    .sort((a, b) => b.oran - a.oran || a.ad.localeCompare(b.ad, 'tr', { numeric: true }))

  const dilim = new Map<number, number>()
  for (const o of g.sikildim) {
    const s = oturum.get(o.session_id)
    if (!s) continue
    const dk = (Date.parse(o.zaman) - Date.parse(s.basladi)) / 60_000
    if (!(dk >= 0 && dk < EN_GEC_DK)) continue
    const i = Math.floor(dk / DILIM_DK)
    dilim.set(i, (dilim.get(i) ?? 0) + 1)
  }
  const son = Math.max(-1, ...dilim.keys())
  const sikildim = Array.from({ length: son + 1 }, (_, i) => ({ bas: i * DILIM_DK, bitis: (i + 1) * DILIM_DK, n: dilim.get(i) ?? 0 }))

  return {
    cevap: cevaplar.length,
    kisi: kisiler.size,
    soru: soruBazli.size,
    oturum: oturumSorulari.size,
    sube: subeBazli.size,
    subeler,
    azKatilimliSube: hepsi.length - subeler.length,
    zorlar,
    enIyi: iyi ? yuvarla(iyi) : null,
    enHizli: hizli ? { saniye: Math.round(hizli.sure_ms / 100) / 10, dogru: hizli.dogru, metin: metin.get(hizli.question_id)?.soru ?? null } : null,
    sikildim,
    tamPuan: tam.size,
  }
}

export type SahneTuru = 'acilis' | 'sayilar' | 'sikildim' | 'hizli' | 'yaris' | 'rovans' | 'eniyi' | 'jenerik'

export interface FilmSahnesi {
  tur: SahneTuru
  baslik: string
  /** Hazır kalıp; hoca oynatmadan önce değiştirebilir */
  yorum: string
  /** Hocanın değiştiremediği not (ör. soru sayıları farklı) */
  not?: string
}

export const sayi = (n: number) => n.toLocaleString('tr-TR')

/** Verisi yeten sahneler, oynatma sırasıyla. Anlatacak sahne yoksa boş liste (yalnız perde ve jenerikle film olmaz). */
export function filmSahneleri(v: FilmVerisi): FilmSahnesi[] {
  const orta: FilmSahnesi[] = []
  if (v.cevap >= EN_AZ_CEVAP)
    orta.push({ tur: 'sayilar', baslik: 'Rakamlarla biz', yorum: v.oturum > 1 ? `${sayi(v.oturum)} derste ${sayi(v.soru)} ayrı soru soruldu.` : `Bir derste ${sayi(v.soru)} soru soruldu.` })
  const basis = v.sikildim.reduce((t, d) => t + d.n, 0)
  if (basis >= EN_AZ_BASIS) {
    const tepe = Math.max(...v.sikildim.map((d) => d.n))
    const zirve = v.sikildim.filter((d) => d.n === tepe)
    orta.push({
      tur: 'sikildim',
      baslik: 'Sıkıldım düğmesi',
      yorum: `Düğmeye ${sayi(basis)} kez basıldı. ` + (zirve.length === 1 ? `En çok basılan aralık ${zirve[0].bas} ile ${zirve[0].bitis}. dakika arası.` : 'Öne çıkan tek bir aralık yok.'),
    })
  }
  if (v.enHizli) orta.push({ tur: 'hizli', baslik: 'En hızlı parmak', yorum: v.enHizli.dogru ? 'Hem hızlı hem doğru.' : 'Hızlıydı ama doğru değildi.' })
  if (v.subeler.length > 1) {
    const once = v.subeler.filter((s) => s.oran === v.subeler[0].oran)
    const farkli = new Set(v.subeler.map((s) => s.soru)).size > 1
    orta.push({
      tur: 'yaris',
      baslik: 'Şube yarışı',
      yorum: once.length === 1 ? `İlk sırada ${once[0].ad} var.` : `İlk sırada beraberlik var: ${once.map((s) => s.ad).join(', ')}.`,
      ...(farkli ? { not: `Şubelere sorulan soru sayısı farklı: ${v.subeler.map((s) => `${s.ad} ${s.soru}`).join(', ')}.` } : {}),
    })
  }
  if (v.zorlar.length) orta.push({ tur: 'rovans', baslik: 'Rövanş', yorum: v.zorlar.length > 1 ? 'Bu sorularda doğru cevap yarının altında kalmıştı. Bir daha deneyelim.' : 'Bu soruda doğru cevap yarının altında kalmıştı. Bir daha deneyelim.' })
  if (v.enIyi) orta.push({ tur: 'eniyi', baslik: 'En iyi bildiğimiz soru', yorum: `${sayi(v.enIyi.cevap)} cevap geldi, doğru oranı %${v.enIyi.oran}.` })
  if (orta.length === 0) return []
  return [{ tur: 'acilis', baslik: 'Açılış perdesi', yorum: 'Başrolde bu sınıf var.' }, ...orta, { tur: 'jenerik', baslik: 'Jenerik', yorum: 'Bir sonraki derste görüşmek üzere.' }]
}

export interface Film {
  ders: string
  /** Ör. "6. hafta" ya da "2026-2027 Güz" */
  donem: string
  tarih: string
  veri: FilmVerisi
  sahneler: FilmSahnesi[]
}

/** Sahnede görünen metinlerden hangisinde bir öğrencinin tam adı ya da numarası geçiyor? İlk sahneyi döndürür. */
export function adGecenSahne(f: Film, ogrenciler: { ogrenci_no: string; ad_soyad: string }[]): FilmSahnesi | null {
  const duz = (s: string) => ` ${s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
  const aranan = ogrenciler.flatMap((o) => {
    const ad = duz(o.ad_soyad)
    const no = duz(o.ogrenci_no)
    // Kısa numara ("90") cevap sayısıyla karışır, tek kelimelik ad ("Barış") sıradan bir kelime olabilir
    return [...(ad.trim().includes(' ') ? [ad] : []), ...(no.trim().length >= 5 ? [no] : [])]
  })
  const soru = (s: FilmSorusu) => [s.metin, ...s.secenekler].join(' | ')
  for (const s of f.sahneler) {
    const ek = s.tur === 'rovans' ? f.veri.zorlar.map(soru) : s.tur === 'eniyi' && f.veri.enIyi ? [soru(f.veri.enIyi)] : s.tur === 'hizli' ? [f.veri.enHizli?.metin ?? ''] : []
    const metin = duz([s.yorum, s.not ?? '', ...ek].join(' | '))
    if (aranan.some((a) => metin.includes(a))) return s
  }
  return null
}
