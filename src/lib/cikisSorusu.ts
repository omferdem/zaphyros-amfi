// Çıkış sorusu ve ders sonu kartının saf hesapları (Supabase'e bağımlı değil, testli). Metinler dış servise gitmez.
import { KAHOOT_ISARETI } from './gecis'

/** Telefon çıkış sorusunu bu metinden tanır; tanımayan eski sayfa tek kutulu açık uçlu soru gösterir. */
export const CIKIS_SORUSU = 'Çıkış sorusu: Bugün aklında kalan tek şey ne, neresini anlamadın?'
export const CIKIS_SURESI = 120
/** İki alan tek katkıda, bu işaretle ayrılarak gider (katkı en çok 300 harf) */
const AYRAC = ' ‖ '
export const ALAN_SINIRI = 140

const ONEK = `${KAHOOT_ISARETI} Çıkış `
export const cikisAkisAdi = (oturumId: string) => ONEK + oturumId
export const cikisAkisiMi = (ad: string | null | undefined): boolean => !!ad && ad.startsWith(ONEK)
/** Kumandanın istek RPC'si yalnız bildiği türleri geçirir; çıkış sorusu bu paket adıyla istenir. */
export const CIKIS_ISTEGI = `${KAHOOT_ISARETI} çıkış sorusu`
export const cikisSorusuMu = (adim: { tur: string; soru?: string | null } | null | undefined): boolean => adim?.tur === 'fikir' && adim.soru === CIKIS_SORUSU

const alan = (m: string) => m.replace(/‖/g, ' ').replace(/\s+/g, ' ').trim().slice(0, ALAN_SINIRI).trim()
export const cikisYaz = (kalan: string, anlamadim: string): string => `${alan(kalan)}${AYRAC}${alan(anlamadim)}`.trim()
export function cikisOku(metin: string): { kalan: string; anlamadim: string } {
  const [kalan, ...gerisi] = metin.split('‖')
  return { kalan: kalan.trim(), anlamadim: gerisi.join(' ').trim() }
}

const sade = (m: string) =>
  m
    .toLocaleLowerCase('tr')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** "Yok" demenin yolları: anlaşılmayan bir yer bildirmez, sayılmaz */
const BOS = new Set(['yok', 'yoktu', 'hayır', 'hiç', 'hiçbiri', 'hiçbir şey', 'hiçbir yer', 'hiçbir yeri', 'anlamadığım yer yok', 'anlamadığım bir yer yok', 'anlamadığım bir şey yok', 'hepsini anladım', 'her şeyi anladım', 'anladım'])

export interface Sayili {
  metin: string
  sayi: number
}

/** En sık yazılan "anlamadım" cevapları: büyük küçük harf ve noktalama ayrımı yapılmaz; eşitlikte önce yazılan öndedir. */
export function sikAnlamadim(metinler: string[], kac = 3): Sayili[] {
  const grup = new Map<string, Sayili>()
  for (const m of metinler) {
    const a = cikisOku(m).anlamadim
    const k = sade(a)
    if (k.length < 2 || BOS.has(k)) continue
    const g = grup.get(k)
    if (g) g.sayi++
    else grup.set(k, { metin: a, sayi: 1 })
  }
  return [...grup.values()].sort((x, y) => y.sayi - x.sayi).slice(0, kac)
}

export interface OylamaDagilimi {
  soru: string
  secenekler: { ad: string; sayi: number }[]
}

/** Bundan az oyla sınıfın bölündüğü söylenmez */
export const EN_AZ_OY = 4

/** Oyların seçeneklere en dengeli dağıldığı oylama; hiç bölünmemişse (herkes aynı seçenekte) null. */
export function enBolunen(oylamalar: OylamaDagilimi[]): OylamaDagilimi | null {
  let secilen: OylamaDagilimi | null = null
  let enIyi: [number, number] = [0, 0]
  for (const o of oylamalar) {
    const toplam = o.secenekler.reduce((t, s) => t + s.sayi, 0)
    const n = o.secenekler.length
    if (toplam < EN_AZ_OY || n < 2) continue
    const bolunme = (1 - Math.max(...o.secenekler.map((s) => s.sayi)) / toplam) / (1 - 1 / n)
    if (bolunme > enIyi[0] || (bolunme === enIyi[0] && bolunme > 0 && toplam > enIyi[1])) {
      secilen = o
      enIyi = [bolunme, toplam]
    }
  }
  return secilen
}

interface Adim {
  id: string
  tur: string
  ayar: { soru?: string; mod?: string; etiketler?: string[]; secenekler?: { ad: string }[] } | null
}
interface Katki {
  step_id: string
  kisi: string
  taraf: number | null
  metin: string
  gizli?: boolean
}

export interface DersSonu {
  /** Fikir ya da oy gönderen telefon */
  katkiVeren: number
  bolunen: OylamaDagilimi | null
  /** Çıkış sorusu soruldu mu (cevap gelmemiş olabilir) */
  cikisSoruldu: boolean
  cikisCevabi: number
  anlamadim: Sayili[]
}

/** Oturumun katkılarından ders sonu özeti. Sıralama anketinde "bölünme" anlamsızdır, sayılmaz. */
export function dersSonu(adimlar: Adim[], katkilar: Katki[], cikisAdimi: string | null): DersSonu {
  const oylamalar = adimlar
    .filter((a) => a.tur === 'oylama' && a.ayar?.mod !== 'gorsel_siralama')
    .map((a) => {
      const adlar = a.ayar?.mod === 'gorsel_secim' && a.ayar.secenekler ? a.ayar.secenekler.map((s) => s.ad) : (a.ayar?.etiketler ?? ['Katılıyorum', 'Katılmıyorum'])
      return { soru: a.ayar?.soru ?? '', secenekler: adlar.map((ad, i) => ({ ad, sayi: katkilar.filter((k) => k.step_id === a.id && k.taraf === i).length })) }
    })
  const cikis = katkilar.filter((k) => k.step_id === cikisAdimi)
  return {
    katkiVeren: new Set(katkilar.map((k) => k.kisi)).size,
    bolunen: enBolunen(oylamalar),
    cikisSoruldu: cikisAdimi !== null,
    cikisCevabi: cikis.length,
    anlamadim: sikAnlamadim(cikis.filter((k) => !k.gizli).map((k) => k.metin)),
  }
}

/** Sonraki dersin ilk ekranı: perdeye yalnız oylama ve hocanın işaretlediği cevaplar gider. Gösterilecek bir şey yoksa null. */
export interface GecenDers {
  oylama: OylamaDagilimi | null
  anlamadim: string[]
}
export function gecenDers(ozet: DersSonu, isaretli: string[]): GecenDers | null {
  if (!ozet.cikisSoruldu || (!ozet.bolunen && isaretli.length === 0)) return null
  return { oylama: ozet.bolunen, anlamadim: isaretli }
}

/** Telefonda metin kartı olarak görünen karşılığı */
export function gecenDersMetni(g: GecenDers): string {
  const parca = ['Geçen ders']
  if (g.oylama) parca.push(`${g.oylama.soru}\n${g.oylama.secenekler.map((s) => `${s.ad}: ${s.sayi}`).join(' · ')}`)
  if (g.anlamadim.length) parca.push(`Anlaşılmayan yerler\n${g.anlamadim.map((a) => `• ${a}`).join('\n')}`)
  return parca.join('\n\n').slice(0, 1500)
}

/** Kumanda "Geçen ders" ekranını metin kartının ilk satırından tanır */
export const gecenDersMi = (adim: { tur: string; soru?: string | null } | null | undefined): boolean => adim?.tur === 'video' && !!adim.soru?.startsWith('Geçen ders\n')
