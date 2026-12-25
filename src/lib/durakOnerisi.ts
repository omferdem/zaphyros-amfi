// Slayt aralarına tek soruluk durak önerisi: yer, tür ve soru seçimi. Saf fonksiyonlar, dışarıya hiçbir istek gitmez.
import { etkilesimsizBolumler, NABIZ_ESIGI } from './akisNabzi'
import { adaGoreHafta, bulmacaPaketiMi, paketTuru } from './gecis'
import { paketAdi } from './paket'
import { slaytBasligi, slaytMetniniTemizle } from './slaytMetni'
import type { AdimAyari, AdimTuru, Soru } from './tipler'

export type DurakTuru = 'soru' | 'bulut' | 'oylama'
export const DURAK_TURLERI: DurakTuru[] = ['soru', 'bulut', 'oylama']
/** İki durak arasında en çok bu kadar slayt kalır */
const EN_COK_SLAYT = 7

/** Etkinlik adımının sorusu veritabanında 300 karakterle sınırlıdır */
const SINIR = 300

export interface DurakSatiri {
  /** Durak, akışın bu sıradaki adımının (0'dan başlar) arkasına girer */
  sonra: number
  tur: DurakTuru
  /** Bilgi sorusu durağında soru bankasındaki kimlik */
  soruId: string | null
  /** Kelime bulutu ve oylamada sorulan metin */
  metin: string
}

// ---------------------------------------------------------------------------
// Ortak kelime

const BOS_KELIMELER = new Set(
  (
    'acaba ama ancak arasında aslında aynı bana bazı bile birçok biri birkaç bizim böyle bunlar bunu bunun burada bütün çünkü daha değil değildir diğer dolayı fakat gibi göre ' +
    'hangi hangisi hangisidir hatta hepsi herhangi hiçbir için içinde ifade ilgili ilişkin itibaren kadar karşı kendi kendisi kimdir kimin konu konusu mıdır midir nasıl nasıldır neden nedir nelerdir ' +
    'nerede olan olarak olduğu olması olmayan olur olursa onlar onun orada önce sadece sonra şekilde şöyle tarafından üzerine üzerinde vardır veya yalnız yalnızca yani yoktur zaman aşağıdakilerden aşağıdaki ' +
    'doğru yanlış hafta slayt sayfa bölüm ders giriş özet the and'
  ).split(' '),
)

/**
 * Metnin anlamlı kelimelerinin kökleri. Türkçe sondan eklediği için kelimenin ilk 5 harfi kök sayılır:
 * "bilginin" ile "bilgiyi" eşleşir.
 */
export function anlamliKokler(metin: string): Set<string> {
  const kokler = new Set<string>()
  // Kesme işaretinden sonrası ektir: "Tanrı'nın" -> "Tanrı"
  for (const k of metin.toLocaleLowerCase('tr').replace(/['’]\p{L}+/gu, '').normalize('NFC').split(/[^\p{L}]+/u)) {
    if (k.length >= 4 && !BOS_KELIMELER.has(k)) kokler.add(k.slice(0, 5))
  }
  return kokler
}

const ortakSayisi = (a: Set<string>, b: Set<string>) => [...a].filter((k) => b.has(k)).length

const soruMetni = (s: Soru) => [s.soru, s.dogru, ...s.yanlislar].join(' ')

/**
 * Slaytla en çok ortak anlamlı kelimesi olan soru; eşitlikte bölümün geri kalanıyla ortak kelimesi çok olan, sonra paket sırası.
 * Slaytta yazı yoksa paketten sıradaki soru gelir. `kullanilan` sorular seçilmez.
 */
export function durakSorusuSec(slayt: string, bolum: string, adaylar: Soru[], kullanilan: ReadonlySet<string>): Soru | null {
  const uygun = adaylar.filter((s) => !kullanilan.has(s.id))
  const slaytKokleri = anlamliKokler(slaytMetniniTemizle(slayt))
  if (slaytKokleri.size === 0) return uygun[0] ?? null
  const bolumKokleri = anlamliKokler(slaytMetniniTemizle(bolum))
  let en: { soru: Soru; puan: number; ek: number } | null = null
  for (const soru of uygun) {
    const kokler = anlamliKokler(soruMetni(soru))
    const puan = ortakSayisi(slaytKokleri, kokler)
    const ek = ortakSayisi(bolumKokleri, kokler)
    if (!en || puan > en.puan || (puan === en.puan && ek > en.ek)) en = { soru, puan, ek }
  }
  return en?.soru ?? null
}

/** Haftanın Zapoot paketlerindeki sorular; Zapoot yoksa o haftanın quiz paketleri. */
export function haftaninSorulari(sorular: Soru[], hafta: number | null): Soru[] {
  if (hafta === null) return []
  const benim = sorular.filter((s) => adaGoreHafta(paketAdi(s)) === hafta && !bulmacaPaketiMi(paketAdi(s)))
  const zapoot = benim.filter((s) => paketTuru(paketAdi(s)) === 'kahoot')
  const secilen = zapoot.length ? zapoot : benim
  // Eskisinin yerine getirilen paket varsa yalnız o
  const yeni = secilen.filter((s) => s.ek?.oncelik)
  return yeni.length ? yeni : secilen
}

// ---------------------------------------------------------------------------
// Yerleştirme

/**
 * Durakların gireceği yerler: 8 ve daha uzun etkileşimsiz bölümler, hiçbir parça 7 slaytı geçmeyecek biçimde eşit bölünür.
 * Dönen sayılar, durağın arkasına gireceği slaytın akıştaki yeridir.
 */
export function durakYerleri(adimlar: { tur: AdimTuru }[]): number[] {
  return etkilesimsizBolumler(adimlar)
    .filter((b) => b.slaytlar.length >= NABIZ_ESIGI)
    .flatMap(({ slaytlar }) => {
      const parca = Math.ceil(slaytlar.length / EN_COK_SLAYT)
      return Array.from({ length: parca - 1 }, (_, i) => slaytlar[Math.round(((i + 1) * slaytlar.length) / parca) - 1])
    })
}

/** Oylanabilecek ilk düz cümle: 5-22 kelime, soru değil. */
function onermeBul(metin: string): string | null {
  const duz = slaytMetniniTemizle(metin).split('\n').slice(1).join(' ').replace(/\s+/g, ' ')
  for (const c of duz.match(/[^.!?]+[.!?]/g) ?? []) {
    const cumle = c.trim()
    const kelime = cumle.split(' ').length
    if (cumle.endsWith('.') && kelime >= 5 && kelime <= 22 && /^\p{Lu}/u.test(cumle)) return cumle
  }
  return null
}

const konuAdi = (akisAdi: string) => akisAdi.replace(/^\s*\d{1,2}\s*\.\s*hafta\s*[:\-–]?\s*/i, '').trim() || akisAdi.trim()

/** Kelime bulutu ve oylama durağının başlangıç metni; hoca önizlemede değiştirir. */
export function durakMetni(tur: Exclude<DurakTuru, 'soru'>, slayt: string, akisAdi: string): string {
  const baslik = (slaytMetniniTemizle(slayt).trim() ? slaytBasligi(slayt, null) : konuAdi(akisAdi)).replace(/[\s:.,;]+$/, '').slice(0, 150)
  if (tur === 'bulut') return `“${baslik}” deyince aklına gelen ilk kelime ne?`
  const onerme = onermeBul(slayt)
  return (onerme ? `Bu görüşe katılıyor musun? “${onerme}”` : `“${baslik}” konusunda anlatılanlara katılıyor musun?`).slice(0, SINIR)
}

export interface OneriGirdisi {
  adimlar: { tur: AdimTuru; question_id?: string | null }[]
  /** Akışın aynı sırasındaki slaytların yazısı (slayt olmayanda boş) */
  metinler: string[]
  /** Haftanın paketindeki sorular, paket sırasıyla */
  sorular: Soru[]
  akisAdi: string
}

/** Durak listesi: türler sırayla döner (soru, kelime bulutu, oylama); uygun soru kalmadıysa sıradaki tür gelir. */
export function duraklariOner({ adimlar, metinler, sorular, akisAdi }: OneriGirdisi): DurakSatiri[] {
  const kullanilan = new Set(adimlar.flatMap((a) => (a.question_id ? [a.question_id] : [])))
  let n = 0
  let onceki = -1
  return durakYerleri(adimlar).map((sonra): DurakSatiri => {
    const slayt = metinler[sonra] ?? ''
    const bolum = metinler.slice(onceki + 1, sonra + 1).join('\n')
    onceki = sonra
    let tur = DURAK_TURLERI[n++ % DURAK_TURLERI.length]
    if (tur === 'soru') {
      const soru = durakSorusuSec(slayt, bolum, sorular, kullanilan)
      if (soru) {
        kullanilan.add(soru.id)
        return { sonra, tur, soruId: soru.id, metin: '' }
      }
      tur = DURAK_TURLERI[n++ % DURAK_TURLERI.length]
    }
    return { sonra, tur, soruId: null, metin: durakMetni(tur as 'bulut' | 'oylama', slayt, akisAdi) }
  })
}

/** Satır akışa yazılacak adıma çevrilir; `durak` işareti sonradan "durakta kullanıldı" notu için durur. */
export function durakAdimi(d: DurakSatiri): { tur: AdimTuru; question_id?: string; ayar: AdimAyari } {
  if (d.tur === 'soru') return { tur: 'soru', question_id: d.soruId!, ayar: { durak: true } }
  return { tur: d.tur === 'bulut' ? 'fikir' : 'oylama', ayar: { soru: d.metin.trim().slice(0, SINIR), durak: true } }
}

export const durakTamMi = (d: DurakSatiri) => (d.tur === 'soru' ? !!d.soruId : !!d.metin.trim())

/** Yeni adımlar kendi slaytlarının arkasına girer; öteki adımların sırası değişmez. */
export function durakSirasi(mevcut: string[], duraklar: { sonra: number; id: string }[]): string[] {
  return mevcut.flatMap((id, i) => [id, ...duraklar.filter((d) => d.sonra === i).map((d) => d.id)])
}
