#!/usr/bin/env node
// Kademeli yük testi (v0.80): 20, 50, 100 gerçek tarayıcı telefonu, her kademede 5 soru geçişi. Canlı veritabanını kullanır.
// KOŞMA KOŞULLARI: ders saati dışında, başka hiçbir test çalışmıyorken, hocanın açık onayıyla. Toplam süre en çok 5 dakika
// (betik kendini keser). Öncesinde ve sonrasında pg_stat_activity ile bağlantı sayısına bakılır; kalan veri
// scripts/bot-temizle.sql ile denetlenir. Sunucu zorlanırsa (hata oranı ya da sağlık yoklaması) test hemen durur.
// Kullanım: node scripts/kademeli-yuk-testi.mjs --onayli [--kademe 20,50,100] [--etiket v0.80]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { freemem } from 'node:os'

if (!process.argv.includes('--onayli')) {
  console.error('Bu test canlı veritabanını yükler. Hocanın onayı olmadan koşulmaz (--onayli).')
  process.exit(2)
}
const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const KADEMELER = arg('kademe', '20,50,100').split(',').map(Number)
const BEKLEME = arg('bekleme', '20,25,40').split(',').map(Number)
const GECIS = Number(arg('gecis', 5))
const BASE = arg('adres', 'https://zapedu.app/')
const EN_COK_MS = 5 * 60_000
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.80'), 'yuk')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const yuzdelik = (l, p) => (l.length ? Math.round([...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor((p / 100) * l.length))]) : null)
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const DERS = 'Etkinlik: TEST-BOT Kademe'

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}

/** Telefonun içindeki öğrenci: soruyu ve sonucu ilk gördüğü anı yazar, 0,5-3 saniyede cevaplar */
function robot() {
  window.__gorulen = {}
  window.__sonuc = {}
  setInterval(() => {
    const m = document.body?.innerText.match(/Yük sorusu (\d+):/)
    if (!m) return
    const n = m[1]
    const radyolar = [...document.querySelectorAll('[role="radiogroup"] [role="radio"]')]
    if (radyolar.length && !window.__gorulen[n]) {
      window.__gorulen[n] = Date.now()
      setTimeout(() => {
        const l = [...document.querySelectorAll('[role="radiogroup"] [role="radio"]')]
        const dogru = l.find((r) => r.textContent.includes('Doğru yanıt'))
        ;(Math.random() < 0.65 && dogru ? dogru : l[Math.floor(Math.random() * l.length)])?.click()
      }, 500 + Math.random() * 2500)
    }
    if (!window.__sonuc[n] && /Toplam puanın/.test(document.body.innerText)) window.__sonuc[n] = Date.now()
  }, 150)
}

const istekler = []
const iletiler = []
let acikKanal = 0
let enCokKanal = 0
const rapor = { adres: BASE, basladi: new Date().toISOString(), kademeler: [], durduruldu: null }
const tarayicilar = []
let dur = null
const durdur = (neden) => {
  if (dur) return
  dur = neden
  rapor.durduruldu = neden
  log('DURDURULUYOR:', neden)
  // Yük hemen kesilir
  for (const t of tarayicilar) void t.close().catch(() => {})
}

function izle(sayfa, kim) {
  const yol = (r) => r.url().split('/rest/v1/')[1].split('?')[0]
  sayfa.on('requestfinished', async (r) => {
    if (!r.url().includes('/rest/v1/') || r.method() === 'OPTIONS') return
    const y = await r.response().catch(() => null)
    const kod = y?.status() ?? 0
    const govde = kod >= 500 ? await y.text().catch(() => '') : ''
    istekler.push({ t: Date.now(), kim, yol: yol(r), kod, ms: r.timing().responseEnd, zaman: /57014|PGRST003|timeout/i.test(govde) })
  })
  sayfa.on('requestfailed', (r) => {
    if (dur || !r.url().includes('/rest/v1/') || r.method() === 'OPTIONS') return
    const neden = r.failure()?.errorText ?? ''
    // Sayfanın kendi iptalleri (yenileme, kapanma) hata sayılmaz
    if (/ERR_ABORTED/.test(neden)) return
    istekler.push({ t: Date.now(), kim, yol: yol(r), kod: 0, ms: 0, zaman: /TIMED_OUT/.test(neden) })
  })
  sayfa.on('websocket', (ws) => {
    if (!ws.url().includes('/realtime/')) return
    acikKanal++
    enCokKanal = Math.max(enCokKanal, acikKanal)
    ws.on('close', () => acikKanal--)
    const say = (yon) => (c) => {
      const m = typeof c.payload === 'string' ? c.payload : c.payload.toString('latin1')
      // Kalp atışı ve katılma yanıtları ileti sayılmaz
      if (/"phoenix"|phx_reply|phx_join|phx_leave|access_token|"system"/.test(m)) return
      iletiler.push({ t: Date.now(), yon, tur: /presence/.test(m) ? 'varlik' : 'yayin' })
    }
    ws.on('framereceived', say('gelen'))
    ws.on('framesent', say('giden'))
  })
}

function ozet(bas, son, telefon) {
  const sn = (son - bas) / 1000
  const i = istekler.filter((x) => x.t >= bas && x.t < son)
  const w = iletiler.filter((x) => x.t >= bas && x.t < son)
  const kova = (l) => {
    const k = new Map()
    for (const x of l) k.set(Math.floor(x.t / 1000), (k.get(Math.floor(x.t / 1000)) ?? 0) + 1)
    return [...k.values()]
  }
  const hata = i.filter((x) => x.kod >= 400 || x.kod === 0)
  return {
    saniye: Math.round(sn),
    istek: i.length,
    istekSaniye: Math.round((i.length / sn) * 10) / 10,
    istekSaniyeEnCok: Math.max(0, ...kova(i)),
    telefonBasiDakika: Math.round((i.filter((x) => x.kim === 'telefon').length / sn / telefon) * 60 * 10) / 10,
    p50: yuzdelik(i.map((x) => x.ms).filter((m) => m > 0), 50),
    p95: yuzdelik(i.map((x) => x.ms).filter((m) => m > 0), 95),
    hata: hata.length,
    zamanAsimi: i.filter((x) => x.zaman).length,
    hataTurleri: Object.entries(hata.reduce((a, x) => ((a[`${x.yol} ${x.kod}`] = (a[`${x.yol} ${x.kod}`] ?? 0) + 1), a), {})).slice(0, 8),
    iletiSaniye: Math.round((w.length / sn) * 10) / 10,
    iletiSaniyeEnCok: Math.max(0, ...kova(w)),
    varlikIletiSaniye: Math.round((w.filter((x) => x.tur === 'varlik').length / sn) * 10) / 10,
    varlikIletiSaniyeEnCok: Math.max(0, ...kova(w.filter((x) => x.tur === 'varlik'))),
    yollar: Object.entries(i.reduce((a, x) => ((a[x.yol] ??= []).push(x.ms), a), {}))
      .map(([y, l]) => [y, l.length, yuzdelik(l, 95)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10),
  }
}

async function main() {
  const giris = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE }))
  await temizle()
  const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: '__etkinlik_kademe', donem: '__etkinlik' }).select('id, subject_id').single())
  const toplamSoru = KADEMELER.length * GECIS
  const sorular = tamam(
    await hoca
      .from('questions')
      .insert(Array.from({ length: toplamSoru }, (_, i) => ({ subject_id: ders.subject_id, soru: `Yük sorusu ${i + 1}: hangisi doğru?`, dogru: 'Doğru yanıt', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 60, olusturuldu: new Date(Date.now() + i).toISOString() })))
      .select('id, soru'),
  )
  sorular.sort((a, b) => Number(a.soru.match(/\d+/)[0]) - Number(b.soru.match(/\d+/)[0]))
  const akis = tamam(await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Kademe' }).select('id').single())
  const adimlar = tamam(
    await hoca.from('lesson_steps').insert(sorular.map((q, i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: q.id }))).select('id, sira').order('sira'),
  )
  const o = tamam(await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, yoklama_acik: false }).select('id').single())
  const SID = o.id

  const hazirla = async (args = []) => {
    const t = await chromium.launch({ args })
    tarayicilar.push(t)
    return t
  }
  const perdeTarayici = await hazirla()
  const pb = await perdeTarayici.newContext({ viewport: { width: 1280, height: 720 } })
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  await pb.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
  const perde = await pb.newPage()
  izle(perde, 'perde')
  const sayfaHatalari = []
  perde.on('pageerror', (e) => sayfaHatalari.push(e.message))
  const telefonTarayicilari = []
  for (let i = 0; i < 3; i++) telefonTarayicilari.push(await hazirla(['--disable-gpu', '--disable-dev-shm-usage', '--mute-audio']))
  await perde.goto(`${BASE}#/sahne/${SID}`)

  const basladi = Date.now()
  const sureSiniri = setTimeout(() => durdur('5 dakikalık süre sınırı'), EN_COK_MS)
  // Nöbetçi: sağlık yoklaması ve hata oranı
  let kotu = 0
  const saglik = []
  const nobetci = setInterval(async () => {
    const t = Date.now()
    const yanit = await Promise.race([anon.rpc('saglik'), bekle(4000).then(() => ({ error: new Error('yanıt yok') }))])
    const ms = Date.now() - t
    saglik.push(ms)
    kotu = yanit.error || ms > 2500 ? kotu + 1 : 0
    if (kotu >= 2) durdur(`sunucu yavaş ya da yanıtsız (${ms} ms)`)
    const son = istekler.filter((x) => x.t > Date.now() - 15000)
    const hata = son.filter((x) => x.kod >= 500 || x.kod === 0).length
    if (son.length > 40 && hata > son.length * 0.05) durdur(`son 15 saniyede ${son.length} isteğin ${hata} tanesi hatalı`)
    if (son.filter((x) => x.zaman).length >= 5) durdur('zaman aşımları başladı')
  }, 4000)

  const telefonlar = []
  let soruNo = 0
  for (let k = 0; k < KADEMELER.length && !dur; k++) {
    const hedef = KADEMELER[k]
    const kademeBas = Date.now()
    log(`kademe ${hedef}: telefonlar açılıyor (boş bellek ${(freemem() / 2 ** 30).toFixed(1)} GB)`)
    while (telefonlar.length < hedef && !dur) {
      if (freemem() < 1.5 * 2 ** 30) {
        durdur(`bu bilgisayarda bellek yetmedi: ${telefonlar.length} telefon`)
        break
      }
      // Sınıftaki gibi yayılarak: saniyede yaklaşık 5 telefon
      const tur = Date.now()
      await Promise.all(
        Array.from({ length: Math.min(5, hedef - telefonlar.length) }, async (_, j) => {
          const no = telefonlar.length + j + 1
          const cihaz = `kademe-telefon-${String(no).padStart(3, '0')}`
          const { data: ad, error } = await anon.rpc('takma_ad_al', { p_session: SID, p_cihaz: cihaz, p_ad: `Bot ${no}` })
          if (error || ad?.hata) throw new Error(`katılamadı: ${error?.message ?? ad.hata}`)
          const b = await telefonTarayicilari[no % 3].newContext({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
          await b.route(/\.(webp|png|jpg|woff2?|mp3|ogg)(\?|$)/, (r) => r.abort())
          await b.addInitScript(
            ([s, c, n, d]) => {
              localStorage.setItem('amfi_cihaz', c)
              localStorage.setItem(`amfi_takma_${s}`, `Bot ${n}`)
              localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: d }))
            },
            [SID, cihaz, no, DERS],
          )
          await b.addInitScript(robot)
          const s = await b.newPage()
          izle(s, 'telefon')
          s.on('pageerror', (e) => sayfaHatalari.push(e.message))
          await s.goto(`${BASE}#/katil?s=${SID}`, { waitUntil: 'domcontentloaded' })
          telefonlar.push(s)
        }),
      )
      await bekle(Math.max(0, 1000 - (Date.now() - tur)))
    }
    if (dur) break
    const katilmaSon = Date.now()
    // Açılış dalgası geçsin, sonra bekleyen telefonların yükü ölçülür
    await bekle(10000)
    const bekBas = Date.now()
    log(`kademe ${hedef}: bekleme ölçümü ${BEKLEME[k]} sn`)
    await bekle(BEKLEME[k] * 1000)
    const bekSon = Date.now()
    if (dur) break

    const gecisler = []
    const gecisBas = Date.now()
    for (let g = 0; g < GECIS && !dur; g++) {
      const n = ++soruNo
      const t0 = Date.now()
      tamam(await hoca.from('sessions').update({ aktif_adim: adimlar[n - 1].id }).eq('id', SID).select('id'))
      const topla = async (alan) => Promise.all(telefonlar.map((s) => s.evaluate(([a, no]) => window[a]?.[no] ?? null, [alan, String(n)]).catch(() => null)))
      let gorulme = []
      for (let i = 0; i < 12 && !dur; i++) {
        await bekle(500)
        gorulme = await topla('__gorulen')
        if (gorulme.every(Boolean)) break
      }
      await bekle(Math.max(0, 4200 - (Date.now() - t0)))
      const t1 = Date.now()
      tamam(await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', SID).select('id'))
      let sonuc = []
      for (let i = 0; i < 10 && !dur; i++) {
        await bekle(700)
        sonuc = await topla('__sonuc')
        if (sonuc.every(Boolean)) break
      }
      const sorusu = gorulme.filter(Boolean).map((x) => x - t0)
      const sonucu = sonuc.filter(Boolean).map((x) => x - t1)
      const { count } = await hoca.from('responses').select('cihaz_id', { count: 'exact', head: true }).eq('session_id', SID).eq('step_id', adimlar[n - 1].id)
      const satir = { soru: n, alan: `${sorusu.length}/${telefonlar.length}`, uc_sn_icinde: sorusu.filter((x) => x <= 3000).length, soruP95: yuzdelik(sorusu, 95), soruEnGec: Math.max(0, ...sorusu), cevap: count, sonucGoren: `${sonucu.length}/${telefonlar.length}`, sonucP95: yuzdelik(sonucu, 95), sonucEnGec: Math.max(0, ...sonucu) }
      gecisler.push(satir)
      log(JSON.stringify(satir))
    }
    const gecisSon = Date.now()
    const kademe = { telefon: telefonlar.length, katilma: ozet(kademeBas, katilmaSon, telefonlar.length), bekleme: ozet(bekBas, bekSon, telefonlar.length), gecis: ozet(gecisBas, gecisSon, telefonlar.length), butun: ozet(kademeBas, gecisSon, telefonlar.length), gecisler, esZamanliBaglanti: acikKanal }
    rapor.kademeler.push(kademe)
    log('KADEME', hedef, JSON.stringify({ bekleme: kademe.bekleme.istekSaniye, gecis: kademe.gecis.istekSaniye, p95: kademe.butun.p95, hata: kademe.butun.hata, zaman: kademe.butun.zamanAsimi, ileti: kademe.butun.iletiSaniye, iletiEnCok: kademe.butun.iletiSaniyeEnCok, varlik: kademe.butun.varlikIletiSaniye, varlikEnCok: kademe.butun.varlikIletiSaniyeEnCok, baglanti: acikKanal }))
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
    // Sonraki kademeye yalnız bu kademe sağlıklıysa geçilir
    if (kademe.butun.zamanAsimi > 0 || kademe.butun.hata > kademe.butun.istek * 0.02) durdur(`${hedef} telefonda ${kademe.butun.hata} hata, ${kademe.butun.zamanAsimi} zaman aşımı`)
    if (k === KADEMELER.length - 1 && !dur) await perde.screenshot({ path: join(CIKTI, 'perde.png') }).catch(() => {})
    if (k === KADEMELER.length - 1 && !dur) await telefonlar[0].screenshot({ path: join(CIKTI, 'telefon.png') }).catch(() => {})
  }
  clearTimeout(sureSiniri)
  clearInterval(nobetci)
  rapor.toplamSaniye = Math.round((Date.now() - basladi) / 1000)
  rapor.saglik = { p50: yuzdelik(saglik, 50), enCok: Math.max(0, ...saglik) }
  rapor.enCokBaglanti = enCokKanal
  rapor.sayfaHatalari = [...new Set(sayfaHatalari)].slice(0, 10)
}

main()
  .catch((e) => {
    rapor.durduruldu ??= e.message
    log('HATA', e.message)
  })
  .finally(async () => {
    await Promise.all(tarayicilar.map((t) => t.close().catch(() => {})))
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
    await temizle().catch((e) => log('temizlik hatası', e.message))
    log('BİTTİ', rapor.durduruldu ?? 'tamamlandı', `${rapor.toplamSaniye ?? '?'} sn`, JSON.stringify(rapor.sayfaHatalari ?? []))
    process.exit(0)
  })
