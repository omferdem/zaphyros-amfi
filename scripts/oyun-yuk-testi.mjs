#!/usr/bin/env node
// Atış oyunu yük testi (v0.84): gerçek tarayıcı telefonları canlı sitede bir atış oyununu (Dart, Okçuluk ya da Nişancı)
// oynar: soruyu cevaplar, doğru bilen atış yapar; perde oyunu kendiliğinden ilerletir. 50 ve 100 telefon kademeleri
// birbiri ardına koşar. Canlı veritabanını kullanır.
// KOŞMA KOŞULLARI: ders saati dışında, başka hiçbir test çalışmıyorken, hocanın "şimdi test yapabilirsin" onayıyla.
// Toplam süre en çok 5 dakika (betik kendini keser). Öncesinde ve sonrasında pg_stat_activity ile bağlantı sayısına bakılır;
// kalan veri scripts/bot-temizle.sql ile denetlenir. Sunucu zorlanırsa test hemen durur.
// Kullanım: node scripts/oyun-yuk-testi.mjs --onayli [--oyun dart|okculuk|nisan] [--kademe 50,100] [--soru 3,4] [--etiket v0.84.0]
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
const OYUN = arg('oyun', 'dart')
const KADEMELER = arg('kademe', '50,100').split(',').map(Number)
const SORULAR = arg('soru', '3,4').split(',').map(Number)
const BASE = arg('adres', 'https://zapedu.app/')
const EN_COK_MS = 5 * 60_000
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.84.0'), `oyun-yuk-${OYUN}`)
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const yuzdelik = (l, p) => (l.length ? Math.round([...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor((p / 100) * l.length))]) : null)
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const DERS = 'Etkinlik: TEST-BOT Oyun Yuku'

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

/** Sayfanın içindeki öğrenci: soruyu görünce 1,5-9 saniyede cevaplar; atış ekranı açılınca atar */
function ogrenciRobotu() {
  window.__kayit = { sorular: {}, atis: 0 }
  let sonSoru = null
  let atisBekliyor = false
  const rastgele = (a, b) => a + Math.random() * (b - a)
  setInterval(() => {
    const radyolar = [...document.querySelectorAll('[role="radiogroup"] [role="radio"], [role="radiogroup"] button')]
    const baslik = document.querySelector('[role="radiogroup"]')?.parentElement?.querySelector('h1')?.textContent
    if (radyolar.length && baslik && baslik !== sonSoru) {
      sonSoru = baslik
      window.__kayit.sorular[baslik] = { gorundu: Date.now(), cevap: false }
      setTimeout(() => {
        const l = [...document.querySelectorAll('[role="radiogroup"] [role="radio"], [role="radiogroup"] button')]
        if (!l.length) return
        const dogru = l.find((r) => r.textContent.includes('Doğru yanıt'))
        const sec = Math.random() < 0.65 && dogru ? dogru : l[Math.floor(Math.random() * l.length)]
        if (sec && !sec.disabled) {
          sec.click()
          window.__kayit.sorular[baslik].cevap = true
        }
      }, rastgele(1500, 9000))
    }
    const katman = document.querySelector('[data-denetim="hedef-nisan"], [data-denetim="nisan"]')
    if (katman && !atisBekliyor) {
      atisBekliyor = true
      setTimeout(() => {
        const k = document.querySelector('[data-denetim="hedef-nisan"], [data-denetim="nisan"]')
        if (k?.dataset.denetim === 'hedef-nisan') {
          const d = [...k.querySelectorAll('button')].at(-1)
          d?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
          window.__kayit.atis++
        } else if (k) {
          const alan = k.querySelector('[data-denetim="durbun"]')
          const r = alan.getBoundingClientRect()
          const o = { bubbles: true, pointerId: 1, clientX: r.x + r.width / 2 + rastgele(-20, 20), clientY: r.y + r.height / 2 }
          alan.dispatchEvent(new PointerEvent('pointerdown', o))
          setTimeout(() => {
            alan.dispatchEvent(new PointerEvent('pointerup', o))
            window.__kayit.atis++
          }, 450)
        }
        setTimeout(() => (atisBekliyor = false), 1500)
      }, rastgele(800, 5000))
    }
  }, 400)
}

const istekler = []
const iletiler = []
let acikKanal = 0
let enCokKanal = 0
const rapor = { oyun: OYUN, adres: BASE, basladi: new Date().toISOString(), kademeler: [], durduruldu: null }
const tarayicilar = []
let dur = null
const durdur = (neden) => {
  if (dur) return
  dur = neden
  rapor.durduruldu = neden
  log('DURDURULUYOR:', neden)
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
      if (/"phoenix"|phx_reply|phx_join|phx_leave|access_token|"system"/.test(m)) return
      iletiler.push({ t: Date.now(), yon, tur: /presence/.test(m) ? 'varlik' : 'yayin' })
    }
    ws.on('framereceived', say('gelen'))
    ws.on('framesent', say('giden'))
  })
}

function ozet(bas, son, telefon) {
  const sn = Math.max(1, (son - bas) / 1000)
  const i = istekler.filter((x) => x.t >= bas && x.t < son)
  const w = iletiler.filter((x) => x.t >= bas && x.t < son)
  const kova = (l) => {
    const k = new Map()
    for (const x of l) k.set(Math.floor(x.t / 1000), (k.get(Math.floor(x.t / 1000)) ?? 0) + 1)
    return [...k.values()]
  }
  const hata = i.filter((x) => x.kod >= 400 || x.kod === 0)
  const sayac = (f) => Object.entries(i.filter(f).reduce((a, x) => ((a[`${x.yol} ${x.kod}`] = (a[`${x.yol} ${x.kod}`] ?? 0) + 1), a), {}))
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
    hataTurleri: sayac((x) => x.kod >= 400 || x.kod === 0).slice(0, 8),
    atisIstekleri: sayac((x) => /hedef_at|nisan_gonder/.test(x.yol)),
    iletiSaniye: Math.round((w.length / sn) * 10) / 10,
    iletiSaniyeEnCok: Math.max(0, ...kova(w)),
    yollar: Object.entries(i.reduce((a, x) => ((a[x.yol] ??= []).push(x.ms), a), {}))
      .map(([y, l]) => [y, l.length, yuzdelik(l, 95)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10),
  }
}

async function main() {
  const giris = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE }))
  await temizle()
  const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: '__etkinlik_oyunyuk', donem: '__etkinlik' }).select('id, subject_id').single())
  const enCokSoru = Math.max(...SORULAR)
  const sorular = Array.from({ length: enCokSoru }, (_, i) => ({ subject_id: ders.subject_id, soru: `Yük sorusu ${i + 1}: hangisi doğru?`, dogru: 'Doğru yanıt', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 20, ek: { paket: 'Yuk' }, olusturuldu: new Date(Date.now() + i).toISOString() }))
  tamam(await hoca.from('questions').insert(sorular).select('id'))
  const o = tamam(await hoca.from('sessions').insert({ course_id: ders.id, yoklama_acik: false }).select('id').single())
  const SID = o.id

  const hazirla = async (args = []) => {
    const t = await chromium.launch({ args })
    tarayicilar.push(t)
    return t
  }
  const pb = await (await hazirla()).newContext({ viewport: { width: 1280, height: 720 } })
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
  for (let k = 0; k < KADEMELER.length && !dur; k++) {
    const hedef = KADEMELER[k]
    const adet = SORULAR[Math.min(k, SORULAR.length - 1)]
    log(`kademe ${hedef}: telefonlar açılıyor (boş bellek ${(freemem() / 2 ** 30).toFixed(1)} GB)`)
    while (telefonlar.length < hedef && !dur) {
      if (freemem() < 1.5 * 2 ** 30) {
        durdur(`bu bilgisayarda bellek yetmedi: ${telefonlar.length} telefon`)
        break
      }
      const tur = Date.now()
      await Promise.all(
        Array.from({ length: Math.min(5, hedef - telefonlar.length) }, async (_, j) => {
          const no = telefonlar.length + j + 1
          const cihaz = `oyunyuk-telefon-${String(no).padStart(3, '0')}`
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
          await b.addInitScript(ogrenciRobotu)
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
    await bekle(8000)

    // Oyun: hoca kumandası isteği gönderir, perde lobiyi açar, Başlat'a basılır
    const t0 = Date.now()
    log(`kademe ${hedef}: ${OYUN}, ${adet} soru`)
    tamam(await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Yuk', mod: OYUN, adet, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } }).eq('id', SID).select('id'))
    const basla = perde.getByRole('button', { name: /Başlat/ }).first()
    if (!(await basla.waitFor({ timeout: 30000 }).then(() => true, () => false))) {
      durdur('perdede lobi açılmadı')
      break
    }
    await bekle(3000)
    await basla.click()
    const t1 = Date.now()
    const acilan = new Map()
    let imza = ''
    let sonDegisim = Date.now()
    let sonuc = 'bitti'
    while (!dur) {
      await bekle(2000)
      const { data: s } = await hoca.from('sessions').select('aktif_adim, soru_durum').eq('id', SID).maybeSingle()
      if (!s) continue
      const yeni = `${s.aktif_adim}|${s.soru_durum}`
      if (yeni !== imza) {
        imza = yeni
        sonDegisim = Date.now()
        if (s.aktif_adim && !acilan.has(s.aktif_adim)) acilan.set(s.aktif_adim, Date.now())
      }
      if (acilan.size >= adet && s.soru_durum === 'sonuc' && Date.now() - sonDegisim > 14000) break
      if (Date.now() - sonDegisim > 60000) {
        sonuc = `takıldı: soru ${acilan.size}/${adet}, ${s.soru_durum}, 60 saniye ilerlemedi`
        await perde.screenshot({ path: join(CIKTI, `takildi-${hedef}.png`) }).catch(() => {})
        break
      }
    }
    const t2 = Date.now()
    await perde.screenshot({ path: join(CIKTI, `perde-${hedef}.png`) }).catch(() => {})
    await telefonlar[0].screenshot({ path: join(CIKTI, `telefon-${hedef}.png`) }).catch(() => {})
    const kayitlar = await Promise.all(telefonlar.map((x) => x.evaluate(() => window.__kayit).catch(() => null)))
    const gecikmeler = []
    let gordu = 0
    let cevapladi = 0
    // Oyun soru havuzundan rastgele seçer: bütün havuz sorularına bakılır
    for (let q = 1; q <= enCokSoru; q++) {
      const anlar = kayitlar.map((r) => Object.entries(r?.sorular ?? {}).find(([b]) => b.startsWith(`Yük sorusu ${q}:`))?.[1]).filter((x) => x && x.gorundu >= t0)
      if (!anlar.length) continue
      const ilk = Math.min(...anlar.map((x) => x.gorundu))
      gecikmeler.push(...anlar.map((x) => x.gorundu - ilk))
      gordu += anlar.length
      cevapladi += anlar.filter((x) => x.cevap).length
    }
    const atis = kayitlar.reduce((a, r) => a + (r?.atis ?? 0), 0)
    await Promise.all(telefonlar.map((x) => x.evaluate(() => (window.__kayit = { sorular: {}, atis: 0 })).catch(() => {})))
    const kademe = {
      telefon: telefonlar.length,
      soru: `${acilan.size}/${adet}`,
      sonuc,
      oyunSaniye: Math.round((t2 - t1) / 1000),
      soruGoren: `${gordu}/${telefonlar.length * acilan.size}`,
      cevaplayan: cevapladi,
      atisTiklamasi: atis,
      ulasmaP50: yuzdelik(gecikmeler, 50),
      ulasmaP95: yuzdelik(gecikmeler, 95),
      ulasmaEnGec: Math.max(0, ...gecikmeler),
      oyun: ozet(t1, t2, telefonlar.length),
      butun: ozet(t0, t2, telefonlar.length),
      esZamanliBaglanti: acikKanal,
    }
    rapor.kademeler.push(kademe)
    log('KADEME', hedef, JSON.stringify({ sonuc, soruGoren: kademe.soruGoren, cevap: cevapladi, atis, ulasmaP95: kademe.ulasmaP95, ulasmaEnGec: kademe.ulasmaEnGec, istekSaniye: kademe.oyun.istekSaniye, enCok: kademe.oyun.istekSaniyeEnCok, p95: kademe.oyun.p95, hata: kademe.oyun.hata, zaman: kademe.oyun.zamanAsimi, ileti: kademe.oyun.iletiSaniye, baglanti: acikKanal }))
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
    if (sonuc !== 'bitti') durdur(`${hedef} telefonda oyun ${sonuc}`)
    if (kademe.oyun.zamanAsimi > 0 || kademe.oyun.hata > kademe.oyun.istek * 0.02) durdur(`${hedef} telefonda ${kademe.oyun.hata} hata, ${kademe.oyun.zamanAsimi} zaman aşımı`)
    if (dur) break
    tamam(await hoca.from('sessions').update({ kumanda_istek: { tur: 'derse_don', t: Date.now() } }).eq('id', SID).select('id'))
    await bekle(6000)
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
