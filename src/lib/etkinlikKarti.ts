// Etkinlik kartı: akışta tek adım olarak duran Zapoot, oyun, quiz ya da kare bulmaca. Soruları soru bankasındadır, kart kimliklerini
// taşır. Veritabanında metin kartıdır (adresi olmayan 'video' adımı): telefon ve kumanda metnini gösterir, perde etkinliği başlatır.
import { EN_AZ_KELIME, haftaninKelimeleri } from './bulmaca'
import { adaGoreHafta, bulmacaPaketiMi, KAHOOT_ISARETI, onerilenQuizSuresi, paketTuru } from './gecis'
import { OYUNLAR, TAKIM_SECILEBILIR, type OyunAnahtari } from './oyun'
import { paketAdi, paketleriGrupla, type PaketGrubu } from './paket'
import type { AdimAyari, KartEtkinligi, Soru } from './tipler'

export type KartTuru = KartEtkinligi['tur']
export const KART_TURLERI: Record<KartTuru, { ad: string; emoji: string; renk: string; nasil: string }> = {
  zapoot: { ad: 'Zapoot', emoji: '⚡', renk: '#ff4d9d', nasil: 'Sorular perdeye tek tek gelir, hızlı ve doğru bilen puan alır.' },
  oyun: { ad: 'Oyun', emoji: '🎮', renk: '#7c5cff', nasil: 'Sorular seçtiğin oyunun içinde sorulur.' },
  quiz: { ad: 'Quiz', emoji: '📝', renk: '#22e3d2', nasil: 'Herkes bütün soruları kendi telefonunda, kendi hızında çözer.' },
  bulmaca: { ad: 'Kare bulmaca', emoji: '🧩', renk: '#34d399', nasil: 'Tek kelimelik cevaplar bulmacaya dizilir, herkes telefonundan yazar.' },
}
/** Kumandadaki "Başlat": istek RPC'si yalnız bildiği türleri geçirir, kart bu paket adıyla istenir */
export const KART_ISTEGI = `${KAHOOT_ISARETI} etkinlik kartı`

const HEP_TAKIMLI: OyunAnahtari[] = ['takim', 'kule', 'kale', 'kavga']
/** Oyunda takım: 'hep' (sayısı seçilir), 'secmeli' (bireysel de olur), 'yok' (halat hep iki takımdır, ötekiler bireysel) */
export const takimDurumu = (oyun: OyunAnahtari): 'hep' | 'secmeli' | 'yok' => (HEP_TAKIMLI.includes(oyun) ? 'hep' : TAKIM_SECILEBILIR.includes(oyun) ? 'secmeli' : 'yok')

export const kartOyunu = (e: KartEtkinligi): OyunAnahtari | null =>
  e.tur !== 'oyun' ? (e.tur === 'zapoot' && e.grup ? 'takim' : null) : e.oyun && e.oyun in OYUNLAR ? (e.oyun as OyunAnahtari) : 'zombi'

/** "🏰 Kale Kuşatması", "⚡ Zapoot", "🗂️ Çengel bulmaca" */
export function kartAdi(e: KartEtkinligi): string {
  if (e.tur === 'oyun') {
    const o = OYUNLAR[kartOyunu(e)!]
    return `${o.emoji} ${o.ad}`
  }
  if (e.tur === 'bulmaca' && e.cengel) return '🗂️ Çengel bulmaca'
  return `${KART_TURLERI[e.tur].emoji} ${KART_TURLERI[e.tur].ad}`
}
/** Paket adından konu: "4. hafta: Âlem anlayışları | Zapoot" -> "Âlem anlayışları" */
export const kartKonusu = (paket: string): string =>
  paket
    .replace(/^\s*\d{1,2}\s*\.\s*hafta\s*:?\s*/i, '')
    .replace(/\s*\|[^|]*$/, '')
    .trim() || paket

export const kartSayisi = (e: KartEtkinligi): string => (e.tur === 'bulmaca' ? `${e.adet ?? 8} kelime` : `${e.sorular.length} soru`)

/** Kartın bütün ayarları tek satırda: "20 soru · 3 takım · soru başına 20 sn" */
export function kartOzeti(e: KartEtkinligi): string {
  return [
    kartSayisi(e),
    e.tur !== 'quiz' && (e.tur !== 'bulmaca' || e.cengel) && e.grup && `${e.grup} takım`,
    e.tur === 'quiz'
      ? `${e.sureDk ?? 15} dakika`
      : e.tur === 'bulmaca'
        ? e.cengel
          ? `${Math.max(1, Math.round((e.soruSure ?? 300) / 60))} dakika`
          : `kelime başına ${e.soruSure ?? 45} sn`
        : e.soruSure
          ? `soru başına ${e.soruSure} sn`
          : null,
    e.tur === 'oyun' && e.zorluk && e.zorluk !== 'orta' && e.zorluk,
  ]
    .filter(Boolean)
    .join(' · ')
}

const ONEK = 'Sırada: '
/** Adımın kaydı. `baslik` telefonda ve kumandada okunan metindir. */
export const kartAyari = (e: KartEtkinligi, not?: string): AdimAyari => ({ kart: true, baslik: `${ONEK}${kartAdi(e)}\n${kartKonusu(e.paket).slice(0, 200)}\n${kartSayisi(e)}`, etkinlik: e, ...(not ? { not } : {}) })

/** Kumandaya gelen adım (yalnız metni bilinir) etkinlik kartıysa adı ve konusu */
export function kartOku(adim: { tur: string; soru?: string | null; video?: string | null } | null | undefined): { ad: string; konu: string; sayi: string } | null {
  if (adim?.tur !== 'video' || adim.video) return null
  const m = /^Sırada: ([^\n]+)\n([^\n]*)\n(\d+ (?:soru|kelime))$/.exec(adim.soru ?? '')
  return m && { ad: m[1], konu: m[2], sayi: m[3] }
}

/** Kartın soruları, kartta duran sırayla. Hiçbiri bulunamazsa (içerik başka derse aktarıldıysa) aynı adlı paket kullanılır. */
export function kartSorulari(e: KartEtkinligi, sorular: Soru[]): Soru[] {
  const harita = new Map(sorular.map((s) => [s.id, s]))
  const benim = e.sorular.flatMap((id) => harita.get(id) ?? [])
  return benim.length > 0 ? benim : sorular.filter((s) => paketAdi(s) === e.paket).slice(0, e.sorular.length || undefined)
}

/** Bu etkinliğe uyan paketler: bulmacada yeterli tek kelimelik cevabı olanlar, ötekilerde bulmaca paketi dışındakiler */
export const kartPaketleri = (sorular: Soru[], tur: KartTuru): PaketGrubu[] =>
  paketleriGrupla(sorular).filter((g) => g.ad && (tur === 'bulmaca' ? haftaninKelimeleri(g.sorular, null).length >= EN_AZ_KELIME : !bulmacaPaketiMi(g.ad)))

/** Akıştaki soru adımlarını tek karta toplarken: en çok geçen paketin adı */
export function ortakPaket(sorular: Soru[]): string {
  const say = new Map<string, number>()
  for (const s of sorular) say.set(paketAdi(s), (say.get(paketAdi(s)) ?? 0) + 1)
  return [...say].sort((a, b) => b[1] - a[1])[0]?.[0] || 'Sorular'
}

/**
 * Haftanın hazır kartları: o haftanın bulmaca, Zapoot ve quiz paketlerinden birer kart (en çok sorusu olan). Akışta aynı türden kart
 * varsa o tür yinelenmez; akış haftasızsa ya da paketi yoksa boş döner.
 */
export function haftaninKartlari(akisAdi: string, sorular: Soru[], adimlar: { ayar: AdimAyari }[]): KartEtkinligi[] {
  const hafta = adaGoreHafta(akisAdi)
  if (hafta === null) return []
  const duran = new Set(adimlar.flatMap((a) => (a.ayar.etkinlik ? [a.ayar.etkinlik.tur] : [])))
  const enDolu = (tur: KartTuru, uyar: (ad: string) => boolean) =>
    kartPaketleri(sorular, tur)
      .filter((g) => adaGoreHafta(g.ad) === hafta && uyar(g.ad))
      .sort((a, b) => b.sorular.length - a.sorular.length)[0]
  const zapootVar = duran.has('zapoot') || duran.has('oyun')
  const secim: [KartTuru, PaketGrubu | undefined][] = [
    ['bulmaca', duran.has('bulmaca') ? undefined : enDolu('bulmaca', bulmacaPaketiMi)],
    ['zapoot', zapootVar ? undefined : enDolu('zapoot', (ad) => paketTuru(ad) === 'kahoot')],
    ['quiz', duran.has('quiz') ? undefined : enDolu('quiz', (ad) => paketTuru(ad) === 'quiz')],
  ]
  return secim.flatMap(([tur, g]) => (g ? [{ tur, paket: g.ad, sorular: g.sorular.map((s) => s.id), ...(tur === 'quiz' ? { sureDk: onerilenQuizSuresi(g.sorular.length) } : {}) }] : []))
}
