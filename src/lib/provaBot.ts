// Prova sanal öğrencileri: tek bir döngü ders durumunu sorar, botlar gerçek öğrencilerin kullandığı fonksiyonlarla
// katılır, cevaplar ve atış yapar. Realtime kullanılmaz. Prova da canlı veritabanını kullandığı için istekler seyrek
// tutulur: bütün botlar birlikte saniyede en çok 5 istek yollar, yalnız oynanan oyunun atış fonksiyonu çağrılır, takım
// seçimi birkaç turda bir yinelenir.
import { createClient } from '@supabase/supabase-js'
import { ayarlar } from './ayarlar'
import { BOT_NUMARALARI } from './prova'
import { supabase } from './supabase'
import { hizSiniri } from './hizSiniri'
import { HAMLELER } from './kavga'
import { KALE_HAMLELERI } from './kaleKusatma'
import { NISAN_BOY, NISAN_EN, NISAN_SURESI_MS, nisanHedefleri } from './nisan'
import { CENGEL_KANALI } from './cengel'
import { gelismisKip, pinYaz, type PinAlani } from './etkinlikTurleri'
import type { AnketSecenegi } from './anket'

const BASARI = 0.6
const TUR = 2000
/** Takıma giremeyen bot kaç turda bir yeniden dener */
const TAKIM_DENEMESI = 3
/** İki istek arasında en az bu kadar süre geçer (saniyede 5) */
const ISTEK_ARALIGI = 200
const rastgele = (a: number, b: number) => a + Math.random() * (b - a)

export interface BotDongusu {
  durdur: () => void
}

/** Botların yazdıkları: kelime bulutu, beyin fırtınası ve açık uçlu soru için */
const KELIMELER = ['akıl', 'iman', 'vahiy', 'özgürlük', 'ahlak', 'hakikat', 'şüphe', 'bilgi', 'anlam', 'varlık']
const CUMLELER = ['Örnek cevap: bence iki görüş birbirini tamamlıyor.', 'Örnek cevap: önce kavramı tanımlamak gerekir.', 'Örnek cevap: buna günlük hayattan örnek verilebilir.', 'Örnek cevap: karşı görüşün de haklı yanı var.', 'Örnek cevap: emin değilim, kanıtı zayıf buluyorum.']
const sec = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]

interface BotAdimi {
  id: string
  tur: string
  soru_durum?: string | null
  secenekler?: string[]
  elenen?: number[]
  mod?: string
  anket?: string
  anket_secenekleri?: unknown[]
}

/**
 * `takim`: oyunun takım sayısı; 'ders' ise akış provasıdır. O zaman takım, bulmaca kelimesi ve açık quiz hocanın oturumundan
 * okunur: botlar hoca hangi etkinliği açarsa ona katılır.
 */
export function provaBotlari(oturum: string, sayi: number, takim: number | 'ders'): BotDongusu {
  if (sayi <= 0) return { durdur: () => {} }
  const { supabaseUrl, supabaseKey } = ayarlar()
  // Hoca oturumunu taşımayan ayrı istemci: botlar öğrenci gibi (anon) davranır
  const sb = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'amfi-prova-bot' } })
  const sira = hizSiniri(ISTEK_ARALIGI)
  const rpc = (ad: string, p: Record<string, unknown>) => sira.sirayla(() => sb.rpc(ad, p))
  const onek = Math.random().toString(36).slice(2, 8)
  const botlar = Array.from({ length: sayi }, (_, i) => ({ ad: `Bot ${i + 1}`, cihaz: `bot-${onek}-${String(i + 1).padStart(4, '0')}`, takimda: false }))
  let dur = false
  let zamanlayici: ReturnType<typeof setTimeout>
  const bekleyenler = new Set<ReturnType<typeof setTimeout>>()
  const sonra = (ms: number, is: () => Promise<unknown>) => {
    const t = setTimeout(() => {
      bekleyenler.delete(t)
      if (!dur) void is().catch(() => {})
    }, ms)
    bekleyenler.add(t)
  }
  const cevaplanan = new Set<string>()
  const atilan = new Set<string>()
  const cengelKanallari: ReturnType<typeof sb.channel>[] = []

  async function katil() {
    for (let i = 0; i < botlar.length && !dur; i += 10) await Promise.all(botlar.slice(i, i + 10).map((b) => rpc('takma_ad_al', { p_session: oturum, p_cihaz: b.cihaz, p_ad: b.ad })))
  }

  let turNo = 0
  let takimSayisi = takim === 'ders' ? 0 : takim
  let oyunTuru: string | null = null
  async function takimlar() {
    if (turNo++ % TAKIM_DENEMESI !== 0) return
    if (takim === 'ders') {
      const [{ data: o }, { data: t }] = await Promise.all([supabase.from('sessions').select('aktif_tur').eq('id', oturum).maybeSingle(), supabase.from('takim_ayar').select('sayi').eq('session_id', oturum).maybeSingle()])
      const yeni = (t?.sayi as number | undefined) ?? 0
      // Her oyunda takımlar baştan kurulur
      if (yeni !== takimSayisi || o?.aktif_tur !== oyunTuru) for (const b of botlar) b.takimda = false
      takimSayisi = yeni
      oyunTuru = (o?.aktif_tur as string | undefined) ?? null
    }
    if (!takimSayisi) return
    const bekleyen = botlar.filter((b) => !b.takimda)
    for (let i = 0; i < bekleyen.length && !dur; i += 10)
      await Promise.all(
        bekleyen.slice(i, i + 10).map(async (b) => {
          const { data, error } = await rpc('takim_sec', { p_session: oturum, p_cihaz: b.cihaz, p_takim: (botlar.indexOf(b) % takimSayisi) + 1 })
          if (!error && !(data as { hata?: string } | null)?.hata) b.takimda = true
        }),
      )
  }

  async function atisYap(b: (typeof botlar)[number], mod: string) {
    const p = { p_session: oturum, p_cihaz: b.cihaz }
    if (mod === 'okculuk' || mod === 'dart') {
      const hedef = (await rpc('hedef_baslat', p)).data as { hata?: string; atildi?: boolean; gecen_ms?: number } | null
      if (!hedef || hedef.hata || hedef.atildi) return
      const basla = Date.now() - (hedef.gecen_ms ?? 0)
      // Geçen süre istek sırası geldiğinde hesaplanır (sırada bekleme atışın zamanını bozmaz)
      sonra(rastgele(600, 6000), async () => sira.sirayla(() => sb.rpc('hedef_at', { ...p, p_ms: Math.min(8000, Date.now() - basla) })))
    } else if (mod === 'nisan') {
      const nisan = (await rpc('nisan_baslat', p)).data as { hata?: string; bitti?: boolean; gecen_ms?: number; mermi?: number; tohum?: number; zorluk?: string; sure_ms?: number } | null
      if (!nisan || nisan.hata || nisan.bitti || nisan.tohum === undefined) return
      const basla = Date.now() - (nisan.gecen_ms ?? 0)
      const tohum = nisan.tohum
      const zorluk = nisan.zorluk ?? 'orta'
      const sureMs = typeof nisan.sure_ms === 'number' && nisan.sure_ms > 0 ? nisan.sure_ms : NISAN_SURESI_MS
      sonra(rastgele(1500, 5000), async () =>
        sira.sirayla(() => {
          const ms = Math.min(sureMs, Date.now() - basla)
          const hedefler = nisanHedefleri(tohum, ms, zorluk)
          const liste = Array.from({ length: nisan.mermi ?? 1 }, () => {
            const h = hedefler[Math.floor(Math.random() * hedefler.length)]
            return { ms, x: Math.max(0, Math.min(NISAN_EN, (h?.x ?? 80) + rastgele(-12, 12))), y: Math.max(0, Math.min(NISAN_BOY, (h?.y ?? 45) + rastgele(-12, 12))), otomatik: false }
          })
          return sb.rpc('nisan_gonder', { ...p, p_atislar: liste })
        }),
      )
    } else if (mod === 'kavga') {
      const kavga = (await rpc('kavga_baslat', p)).data as { hata?: string; atildi?: boolean; takim?: number; takim_sayisi?: number } | null
      if (!kavga || kavga.hata || kavga.atildi || !kavga.takim || !kavga.takim_sayisi) return
      const rakipler = Array.from({ length: kavga.takim_sayisi }, (_, i) => i + 1).filter((t) => t !== kavga.takim)
      sonra(rastgele(600, 6000), async () => rpc('kavga_hamle', { ...p, p_hamle: HAMLELER[Math.floor(Math.random() * HAMLELER.length)], p_hedef: rakipler[Math.floor(Math.random() * rakipler.length)] }))
    } else if (mod === 'kale') {
      const kale = (await rpc('kale_baslat', p)).data as { hata?: string; atildi?: boolean; takim?: number; takim_sayisi?: number } | null
      if (!kale || kale.hata || kale.atildi || !kale.takim || !kale.takim_sayisi) return
      const rakipler = Array.from({ length: kale.takim_sayisi }, (_, i) => i + 1).filter((t) => t !== kale.takim)
      const hamle = KALE_HAMLELERI[Math.floor(Math.random() * KALE_HAMLELERI.length)]
      const hedef = hamle === 'savunma' ? kale.takim : rakipler[Math.floor(Math.random() * rakipler.length)]
      const guc = hamle === 'mancinik' ? Math.round(rastgele(40, 100)) : 100
      sonra(rastgele(800, 6500), async () => rpc('kale_hamle', { ...p, p_hamle: hamle, p_hedef: hedef, p_guc: guc }))
    } else if (mod === 'ejderha' || mod === 'roket' || mod === 'zombi') {
      // 0074'ten beri sunucu bölgeyi ve gücü kendisi hesaplar: bot yalnız atış anını (ms) gönderir
      const bk = (await rpc('beceri_baslat', p)).data as { hata?: string; atildi?: boolean; adim?: string; gecen_ms?: number } | null
      if (!bk || bk.hata || bk.atildi || !bk.adim) return
      const basla = Date.now() - (bk.gecen_ms ?? 0)
      sonra(rastgele(800, 9000), async () => rpc('beceri_at', { ...p, p_adim: bk.adim, p_ms: Math.min(12000, Date.now() - basla), p_otomatik: false }))
    }
  }

  /** Fikir, oylama, görselli anket ve bulmaca kelimesi: hepsi aynı fonksiyonla gönderilir */
  async function katkilar(adim: BotAdimi) {
    const { data } = adim.tur === 'fikir' || adim.tur === 'oylama' ? await supabase.from('lesson_steps').select('ayar').eq('id', adim.id).maybeSingle() : { data: null }
    const ayar = data?.ayar as {
      cengel?: { kelimeler: { kelime: string }[] }
      bulmaca?: { kelime: string }
      pin?: PinAlani
      dogruSira?: number[]
      secenekler?: AnketSecenegi[]
    } | undefined
    const cengel = ayar?.cengel
    if (cengel?.kelimeler?.length) {
      const k = sb.channel(CENGEL_KANALI(oturum)).subscribe((s) => {
        if (s !== 'SUBSCRIBED') return
        cengel.kelimeler.forEach((w, idx) => {
          if (Math.random() > BASARI) return
          const b = botlar[idx % botlar.length]
          sonra(rastgele(2200, 18000), async () => k.send({ type: 'broadcast', event: 'coz', payload: { idx, kelime: w.kelime, kisi: b.ad, cihaz: b.cihaz } }))
        })
      })
      cengelKanallari.push(k)
      return
    }
    const kelime = ayar?.bulmaca?.kelime
    const kip = gelismisKip(ayar?.secenekler ?? (adim.anket_secenekleri as AnketSecenegi[] | undefined))
    const n = adim.anket_secenekleri?.length ?? 2
    for (const b of botlar) {
      const metin =
        kip === 'pin' && ayar?.pin
          ? pinYaz(
              Math.random() < BASARI
                ? { x: ayar.pin.x + rastgele(1, Math.max(2, ayar.pin.g - 1)), y: ayar.pin.y + rastgele(1, Math.max(2, ayar.pin.yk - 1)) }
                : { x: rastgele(2, 98), y: rastgele(2, 98) },
            )
          : (kip === 'eslestir' || kip === 'dogru_sira') && ayar?.dogruSira?.length === n && Math.random() < BASARI
            ? ayar.dogruSira.join(',')
            : adim.anket === 'siralama'
              ? Array.from({ length: n }, (_, i) => ({ i, r: Math.random() })).sort((x, y) => x.r - y.r).map((x) => x.i).join(',')
              : adim.tur === 'oylama'
                ? (adim.anket && kip !== 'barometre') || Math.random() < 0.6
                  ? ''
                  : 'Örnek gerekçe'
                : kelime
                  ? Math.random() < BASARI
                    ? kelime
                    : 'BİLMEM'
                  : sec(adim.mod === 'acik' || adim.mod === 'firtina' ? CUMLELER : KELIMELER)
      const taraf = kip === 'pin' ? 0 : adim.tur === 'oylama' && adim.anket !== 'siralama' ? Math.floor(Math.random() * n) : null
      sonra(rastgele(2000, 14000), async () => rpc('katki_gonder', { p_session: oturum, p_cihaz: b.cihaz, p_metin: metin, p_taraf: taraf }))
    }
  }

  /** Açık quize birkaç bot kendi numarasıyla girer ve sırayla cevaplar */
  const girilenQuiz = new Set<string>()
  async function quizeGir() {
    const { data: o } = await supabase.from('sessions').select('course_id').eq('id', oturum).maybeSingle()
    const { data } = await supabase.from('quizzes').select('id, kod').eq('course_id', o?.course_id as string).eq('durum', 'acik').limit(1).maybeSingle()
    if (!data || girilenQuiz.has(data.id as string)) return
    girilenQuiz.add(data.id as string)
    botlar.slice(0, BOT_NUMARALARI.length).forEach((b, i) =>
      sonra(rastgele(500, 4000), async () => {
        const p = (await rpc('quiz_baslat', { p_kod: data.kod, p_ogrenci_no: BOT_NUMARALARI[i], p_cihaz: b.cihaz })).data as { attempt?: string; sorular?: { id: string; secenekler: string[] }[] } | null
        if (!p?.attempt) return
        for (const s of p.sorular ?? []) {
          if (dur) return
          await rpc('quiz_cevapla', { p_attempt: p.attempt, p_cihaz: b.cihaz, p_soru: s.id, p_secim: Math.floor(Math.random() * s.secenekler.length) })
          await new Promise((r) => setTimeout(r, rastgele(800, 2500)))
        }
        if (!dur) await rpc('quiz_bitir', { p_attempt: p.attempt, p_cihaz: b.cihaz })
      }),
    )
  }

  async function tur() {
    if (dur) return
    try {
      const { data } = await rpc('ders_durumu', { p_session: oturum })
      const d = data as { bitti?: boolean; adim?: BotAdimi | null } | null
      if (d?.bitti) return
      await takimlar()
      if (takim === 'ders' && turNo % 3 === 0) await quizeGir()
      const adim = d?.adim
      if ((adim?.tur === 'fikir' || adim?.tur === 'oylama') && adim.soru_durum === 'acik' && !cevaplanan.has(adim.id)) {
        cevaplanan.add(adim.id)
        await katkilar(adim)
      }
      if (adim?.tur === 'soru' && adim.soru_durum === 'acik' && !cevaplanan.has(adim.id)) {
        cevaplanan.add(adim.id)
        const dogru = ((await rpc('test_dogru_index', { p_session: oturum })).data as { dogru_index?: number } | null)?.dogru_index
        const secenek = adim.secenekler?.length ?? 4
        const elenen = new Set(adim.elenen ?? [])
        for (const b of botlar) {
          const yanlislar = Array.from({ length: secenek }, (_, i) => i).filter((i) => i !== dogru && !elenen.has(i))
          const secim = typeof dogru === 'number' && Math.random() < BASARI ? dogru : (yanlislar[Math.floor(Math.random() * yanlislar.length)] ?? 0)
          sonra(rastgele(1500, 9000), async () => rpc('cevap_ver', { p_session: oturum, p_cihaz: b.cihaz, p_secim: secim }))
        }
      }
      if (adim?.tur === 'soru' && adim.soru_durum === 'sonuc' && !atilan.has(adim.id)) {
        atilan.add(adim.id)
        const kural = (await rpc('oyun_kurali', { p_session: oturum })).data as { mod?: string; zb?: boolean } | null
        const mod = kural?.mod === 'zombi' && !kural.zb ? undefined : kural?.mod
        if (mod) for (const b of botlar) sonra(rastgele(200, 3000), () => atisYap(b, mod))
      }
    } catch {
      /* bağlantı aksarsa sonraki turda yeniden denenir */
    }
    if (!dur) zamanlayici = setTimeout(() => void tur(), TUR)
  }

  void katil().then(() => tur())
  return {
    durdur: () => {
      dur = true
      sira.durdur()
      clearTimeout(zamanlayici)
      bekleyenler.forEach(clearTimeout)
      bekleyenler.clear()
      cengelKanallari.splice(0).forEach((k) => void sb.removeChannel(k))
    },
  }
}
