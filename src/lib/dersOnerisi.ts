// Şubenin bugünkü dersi için öneri: hangi akış, hangi yoklama haftası (saf fonksiyonlar).
// Akış numarası ile yoklama haftası ayrı kavramdır: bir akış iki hafta sürebilir, birbirine eşitlenmez.

import { adaGoreHafta, arsivMi, KAHOOT_ISARETI } from './gecis'
import type { DonusNotu } from './sahneNotuMantik'

export interface OneriOturumu {
  basladi: string
  lesson_id: string | null
  hafta_no: number | null
  /** Oturumun kaldığı adımın akıştaki sırası (1'den başlar); adım yoksa ya da silinmişse null */
  sira: number | null
  /** Akışın adım sayısı */
  toplam: number
  /** Derse katılan kişi sayısı (yoklama ya da oyun); bilinmiyorsa boş */
  katilan?: number
  bitti?: string | null
}

export interface OneriGirdisi {
  oturumlar: OneriOturumu[]
  /** Şubenin akışları, ders sırasıyla (gizli ⚡ akışlar olmadan) */
  akislar: { id: string; ad: string }[]
  /** Dönemin ilk günü (YYYY-AA-GG) */
  donemBaslangici: string | null
  yoklamaSayisi: number
  birim?: 'hafta' | 'ders'
  bugun?: Date
}

/** yarim: kaldığı adımdan; bastan: açılmış ama ilerlenmemiş; siradaki: önceki bitti; ilk: hiç ders yok; bitti: bütün akışlar tamam; akis-yok */
export type OneriNedeni = 'yarim' | 'bastan' | 'siradaki' | 'ilk' | 'bitti' | 'akis-yok'

export interface DersOnerisi {
  akisId: string | null
  akisAd: string | null
  /** Boş hafta kalmadıysa null */
  yoklamaHaftasi: number | null
  neden: OneriNedeni
  sira?: number
  toplam?: number
}

/** kalinanAdim ile aynı kural: ilk adımdan ileri gidilmişse yarımdır; son adıma varılmışsa akış bitmiştir. */
export function akisDurumu(o: { sira: number | null; toplam: number }): 'baslamadi' | 'yarim' | 'bitti' {
  if (o.sira === null || o.toplam === 0) return 'baslamadi'
  if (o.sira >= o.toplam) return 'bitti'
  return o.sira > 1 ? 'yarim' : 'baslamadi'
}

export interface AkisIlerlemesi {
  sira: number
  toplam: number
  durum: 'baslamadi' | 'yarim' | 'bitti'
}

/** Şubede her akışın kaldığı yer: kalinanAdim gibi, adımı bilinen en yeni oturuma bakar; boş deneme sayılmaz. Hiç açılmamış akış haritada yoktur. */
export function akisIlerlemeleri(oturumlar: Pick<OneriOturumu, 'basladi' | 'lesson_id' | 'sira' | 'toplam' | 'bitti' | 'katilan'>[]): Map<string, AkisIlerlemesi> {
  const m = new Map<string, AkisIlerlemesi>()
  for (const o of [...oturumlar].sort((a, b) => b.basladi.localeCompare(a.basladi)))
    if (o.lesson_id && o.sira !== null && !bosDeneme(o) && !m.has(o.lesson_id)) m.set(o.lesson_id, { sira: o.sira, toplam: o.toplam, durum: akisDurumu(o) })
  return m
}

/** Dönem başlangıcından bugüne takvim haftası (ilk 7 gün 1. hafta); başlangıçtan önce 0 ya da eksi. */
export function takvimHaftasi(donemBaslangici: string, bugun: Date): number {
  const [y, a, g] = donemBaslangici.slice(0, 10).split('-').map(Number)
  const gun = (Date.UTC(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()) - Date.UTC(y, a - 1, g)) / 86_400_000
  return Math.floor(gun / 7) + 1
}

/** Oyun ya da ara ekran sürerken kalan oturumun lesson_id'si gizli ⚡ akıştır; dersin yeri sahne notundaki dönüş noktasıdır. Öteki oturumlarda not eskimiş olabilir, bakılmaz. */
export function dersYeri(o: { lesson_id: string | null; aktif_adim: string | null; donus?: DonusNotu | null; lessons?: { ad: string } | null }): { lesson_id: string | null; aktif_adim: string | null } {
  if (!o.donus || !o.lessons?.ad.startsWith(KAHOOT_ISARETI)) return { lesson_id: o.lesson_id, aktif_adim: o.aktif_adim }
  return { lesson_id: o.donus.lesson_id, aktif_adim: o.donus.aktif_adim }
}

/** Bitmiş ve kimsenin katılmadığı oturum hocanın denemesidir: yoklama haftasını doldurmaz, akışın kaldığı yeri belirlemez. Katılım bilinmiyorsa deneme sayılmaz. */
export function bosDeneme(o: { bitti?: string | null; katilan?: number; attendance?: { count: number }[]; session_players?: { count: number }[] }): boolean {
  if (!o.bitti) return false
  if (o.attendance && o.session_players) return (o.attendance[0]?.count ?? 0) + (o.session_players[0]?.count ?? 0) === 0
  return o.katilan === 0
}

/** Yoklaması açılmamış (ya da yalnız denemesi yapılmış) haftalar */
export function bosHaftalar(oturumlar: ({ hafta_no?: number | null } & Parameters<typeof bosDeneme>[0])[], yoklamaSayisi: number): number[] {
  const dolu = new Set(oturumlar.filter((o) => !bosDeneme(o)).map((o) => o.hafta_no))
  return Array.from({ length: yoklamaSayisi }, (_, i) => i + 1).filter((n) => !dolu.has(n))
}

export function dersOnerisi(g: OneriGirdisi): DersOnerisi {
  const bos = bosHaftalar(g.oturumlar, g.yoklamaSayisi)
  // Birim "ders" ise (ör. haftada iki ders) takvim haftası ders numarası değildir: sıradaki boş ders alınır
  const takvim = g.donemBaslangici && g.birim !== 'ders' ? takvimHaftasi(g.donemBaslangici, g.bugun ?? new Date()) : null
  const yoklamaHaftasi = takvim !== null && bos.includes(takvim) ? takvim : (bos[0] ?? null)

  // Arşivdeki akış yalnız yarım kaldıysa sürdürülür, yeni ders olarak önerilmez
  const canli = g.akislar.filter((a) => !arsivMi(a.ad))
  if (canli.length === 0) return { akisId: null, akisAd: null, yoklamaHaftasi, neden: 'akis-yok' }
  const son = g.oturumlar.filter((o) => !bosDeneme(o) && g.akislar.some((a) => a.id === o.lesson_id)).sort((a, b) => b.basladi.localeCompare(a.basladi))[0]
  const sec = (a: { id: string; ad: string }, neden: OneriNedeni, ek: Partial<DersOnerisi> = {}): DersOnerisi => ({ akisId: a.id, akisAd: a.ad, yoklamaHaftasi, neden, ...ek })
  if (!son) return sec(canli[0], 'ilk')

  const sonAkis = g.akislar.find((a) => a.id === son.lesson_id)!
  const durum = akisDurumu(son)
  if (durum === 'yarim') return sec(sonAkis, 'yarim', { sira: son.sira!, toplam: son.toplam })
  const h = adaGoreHafta(sonAkis.ad)
  // Arşivlenen akışın yeri, aynı haftanın yeni akışıdır
  const yerine = arsivMi(sonAkis.ad) ? canli.find((a) => h !== null && adaGoreHafta(a.ad) === h) : sonAkis
  if (durum === 'baslamadi') return sec(yerine ?? canli[0], 'bastan')
  const sonraki = yerine ? canli[canli.indexOf(yerine) + 1] : canli.find((a) => h !== null && (adaGoreHafta(a.ad) ?? 0) > h)
  if (sonraki) return sec(sonraki, 'siradaki')
  return { akisId: null, akisAd: null, yoklamaHaftasi, neden: 'bitti' }
}

/** Düğmede okunur ad: "7. hafta: Varlık meselesi" -> "7. hafta, Varlık meselesi" */
export function akisDugmeAdi(ad: string): string {
  return ad.trim().replace(/^(\d{1,2}\s*\.\s*hafta)\s*[:\-–]\s*/i, '$1, ')
}

const AYRILMA = ["Ocak'tan", "Şubat'tan", "Mart'tan", "Nisan'dan", "Mayıs'tan", "Haziran'dan", "Temmuz'dan", "Ağustos'tan", "Eylül'den", "Ekim'den", "Kasım'dan", "Aralık'tan"]
/** "16 Aralık'tan" */
export function gundenBeri(iso: string): string {
  const d = new Date(iso)
  return `${d.getDate()} ${AYRILMA[d.getMonth()]}`
}
