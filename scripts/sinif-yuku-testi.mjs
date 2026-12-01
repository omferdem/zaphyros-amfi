#!/usr/bin/env node
// Sınıf yük testi: N sanal öğrenci gerçek tarayıcıda canlı siteyi açar ve oyunları oynar (soru cevaplar, atış yapar);
// perde gerçek derste olduğu gibi kendiliğinden ilerler. Ölçülen: oyun takılıyor mu, sorular telefonlara ne kadar sürede
// ulaşıyor, sunucu hata veriyor mu. Sunucu hata vermeye başlarsa test kendini durdurur.
// DİKKAT: canlı veritabanını kullanır; ders saatinde koşulmaz.
// Kullanım: node scripts/sinif-yuku-testi.mjs [--n 80] [--oyun dart,nisan,okculuk,kavga,kule] [--soru 6] [--adres https://zapedu.app/] [--etiket v0.79.1]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { freemem } from 'node:os'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const N = Number(arg('n', 80))
const OYUNLAR = arg('oyun', 'dart,nisan,okculuk,kavga,kule').split(',')
const SORU = Number(arg('soru', 6))
const BASE = arg('adres', 'https://zapedu.app/')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.79.1'), 'sinif-yuku')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const yuzdelik = (l, p) => (l.length ? Math.round([...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor((p / 100) * l.length))]) : 0)
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Sinif Yuku%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-SINIF')
}

/** Sayfanın içinde çalışan öğrenci: soruyu görünce bekleyip cevaplar, atış ekranı açılınca atar */
function ogrenciRobotu() {
  window.__kayit = { sorular: {}, atis: 0 }
  let sonSoru = null
  let atisBekliyor = false
  const rastgele = (a, b) => a + Math.random() * (b - a)
  setInterval(async () => {
    const radyolar = [...document.querySelectorAll('[role="radiogroup"] [role="radio"], [role="radiogroup"] button')]
    const baslik = document.querySelector('[role="radiogroup"]')?.parentElement?.querySelector('h1')?.textContent
    if (radyolar.length && baslik && baslik !== sonSoru) {
      sonSoru = baslik
      window.__kayit.sorular[baslik] = { gorundu: Date.now(), cevap: false }
      setTimeout(async () => {
        const dogru = await window.__dogruSik?.(baslik)
        const l = [...document.querySelectorAll('[role="radiogroup"] [role="radio"], [role="radiogroup"] button')]
        if (!l.length) return
        const i = typeof dogru === 'number' && Math.random() < 0.65 ? dogru : Math.floor(Math.random() * l.length)
        if (l[i] && !l[i].disabled) {
          l[i].click()
          window.__kayit.sorular[baslik].cevap = true
        }
      }, rastgele(1500, 9000))
    }
    const katman = document.querySelector('[data-denetim="hedef-nisan"], [data-denetim="kavga"], [data-denetim="nisan"]')
    if (katman && !atisBekliyor) {
      atisBekliyor = true
      setTimeout(() => {
        const k = document.querySelector('[data-denetim="hedef-nisan"], [data-denetim="kavga"], [data-denetim="nisan"]')
        if (k?.dataset.denetim === 'hedef-nisan') {
          const d = [...k.querySelectorAll('button')].at(-1)
          d?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
          window.__kayit.atis++
        } else if (k?.dataset.denetim === 'kavga') {
          const d = [...k.querySelectorAll('button')].find((b) => /Yumruk|tekme|Salto|Ayağa/i.test(b.textContent))
          d?.click()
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
  }, 600)
}

const rapor = { n: N, adres: BASE, basladi: new Date().toISOString(), oyunlar: [], durduruldu: null }
let tarayicilar = []

async function main() {
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Sinif Yuku', donem: 'TEST-SINIF' }).select('id, subject_id').single()
  const sorular = Array.from({ length: SORU }, (_, i) => ({ subject_id: ders.subject_id, soru: `Yük sorusu ${i + 1}: iki kere ${i + 2} kaç eder?`, dogru: String(2 * (i + 2)), yanlislar: [String(2 * (i + 2) + 1), String(2 * (i + 2) + 2), String(2 * (i + 2) - 1)], sure_sn: 30, ek: { paket: 'Yuk' }, olusturuldu: new Date(Date.now() + i).toISOString() }))
  await hoca.from('questions').insert(sorular)
  const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Sınıf yük testi', yoklama_acik: false }).select('id').single()
  const SID = o.id

  // Sunucu ölçümü: bütün telefonların ve perdenin veritabanı istekleri
  const olcum = []
  const izle = (baglam, kim) => {
    baglam.on('requestfinished', async (r) => {
      if (!r.url().includes('/rest/v1/')) return
      const y = await r.response()
      olcum.push({ t: Date.now(), kim, yol: r.url().split('/rest/v1/')[1].split('?')[0], kod: y?.status() ?? 0, ms: r.timing().responseEnd })
    })
    baglam.on('requestfailed', (r) => r.url().includes('/rest/v1/') && olcum.push({ t: Date.now(), kim, yol: r.url().split('/rest/v1/')[1].split('?')[0], kod: 0, ms: 0 }))
  }

  const perdeTarayici = await chromium.launch()
  tarayicilar.push(perdeTarayici)
  const pb = await perdeTarayici.newContext({ viewport: { width: 1280, height: 720 } })
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  await pb.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
  izle(pb, 'perde')
  const perde = await pb.newPage()
  const perdeHatalari = []
  perde.on('pageerror', (e) => perdeHatalari.push(e.message))
  await perde.goto(`${BASE}#/sahne/${SID}`)

  // Telefonlar iki tarayıcıya bölünür; görseller indirilmez (bellek), sunucu istekleri aynen yapılır
  const telefonlar = []
  const dogrular = new Map(sorular.map((s) => [s.soru, s.dogru]))
  for (let t = 0; t < 2; t++) tarayicilar.push(await chromium.launch({ args: ['--disable-gpu', '--disable-dev-shm-usage', '--mute-audio'] }))
  log(`${N} telefon açılıyor (boş bellek ${(freemem() / 2 ** 30).toFixed(1)} GB)`)
  for (let i = 0; i < N; i += 5) {
    await Promise.all(
      Array.from({ length: Math.min(5, N - i) }, async (_, j) => {
        const no = i + j + 1
        const cihaz = `sinif-yuku-telefon-${String(no).padStart(3, '0')}`
        const { data: ad } = await anon.rpc('takma_ad_al', { p_session: SID, p_cihaz: cihaz, p_ad: `Öğrenci ${no}` })
        if (ad?.hata) throw new Error(`katılamadı: ${ad.hata}`)
        const b = await tarayicilar[1 + (no % 2)].newContext({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
        await b.route(/\.(webp|png|jpg|woff2?)(\?|$)/, (r) => r.abort())
        await b.addInitScript(
          ([s, c, n]) => {
            localStorage.setItem('amfi_cihaz', c)
            localStorage.setItem(`amfi_takma_${s}`, `Öğrenci ${n}`)
            localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: 'TEST-BOT Sinif Yuku' }))
          },
          [SID, cihaz, no],
        )
        await b.addInitScript(ogrenciRobotu)
        izle(b, 'telefon')
        const s = await b.newPage()
        const hatalar = []
        s.on('pageerror', (e) => hatalar.push(e.message))
        await s.exposeFunction('__dogruSik', async (soru) => {
          const dogru = dogrular.get(soru.trim())
          const l = await s.locator('[role="radiogroup"]').first().innerText().catch(() => '')
          const siklar = l.split('\n').map((x) => x.trim()).filter((x) => /^\d+$/.test(x))
          const k = siklar.indexOf(dogru)
          return k >= 0 ? k : null
        })
        await s.goto(`${BASE}#/katil?s=${SID}`)
        telefonlar.push({ no, s, hatalar })
      }),
    )
    if (freemem() < 1.5 * 2 ** 30) {
      rapor.durduruldu = `bellek yetmedi: ${telefonlar.length} telefon açıldı`
      break
    }
  }
  log(`${telefonlar.length} telefon açık (boş bellek ${(freemem() / 2 ** 30).toFixed(1)} GB)`)
  await bekle(15000)

  // Güvenlik: son 30 saniyede isteklerin %5'inden fazlası hata ise test durur
  let dur = false
  const nobetci = setInterval(() => {
    const son = olcum.filter((x) => x.t > Date.now() - 30000)
    const hata = son.filter((x) => x.kod >= 500 || x.kod === 0).length
    if (son.length > 100 && hata > son.length * 0.05) {
      dur = true
      rapor.durduruldu = `sunucu hata veriyor: son 30 saniyede ${son.length} isteğin ${hata} tanesi`
    }
  }, 5000)

  for (const oyun of OYUNLAR) {
    if (dur) break
    const t0 = Date.now()
    log('oyun', oyun)
    const takim = oyun === 'kavga' || oyun === 'kule' ? 3 : 0
    await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Yuk', mod: oyun, adet: SORU, zorluk: 'orta', sure: takim, lobi: true, t: Date.now() } }).eq('id', SID)
    const basla = perde.getByRole('button', { name: /Başlat/ }).first()
    if (!(await basla.waitFor({ timeout: 40000 }).then(() => true, () => false))) {
      rapor.oyunlar.push({ oyun, sonuc: 'lobi açılmadı' })
      continue
    }
    await bekle(8000)
    await basla.click()
    // Sunucudaki ilerleme izlenir: hangi soru, ne zaman açıldı; 75 saniye kımıldamazsa takıldı sayılır
    const acilan = new Map()
    let sonDegisim = Date.now()
    let imza = ''
    let takildi = null
    while (!dur) {
      await bekle(2500)
      const { data: s } = await hoca.from('sessions').select('aktif_adim, soru_durum').eq('id', SID).maybeSingle()
      if (!s) continue
      const yeni = `${s.aktif_adim}|${s.soru_durum}`
      if (yeni !== imza) {
        imza = yeni
        sonDegisim = Date.now()
        if (s.aktif_adim && !acilan.has(s.aktif_adim)) acilan.set(s.aktif_adim, Date.now())
        log(`  ${oyun}: soru ${acilan.size}/${SORU} ${s.soru_durum}`)
      }
      if (acilan.size >= SORU && s.soru_durum === 'sonuc' && Date.now() - sonDegisim > 16000) break
      if (Date.now() - sonDegisim > 75000) {
        takildi = `soru ${acilan.size}/${SORU}, durum ${s.soru_durum}, 75 saniye ilerlemedi`
        await perde.screenshot({ path: join(CIKTI, `${oyun}-takildi.png`) })
        break
      }
      if (Date.now() - t0 > 12 * 60000) {
        takildi = 'oyun 12 dakikada bitmedi'
        break
      }
    }
    await perde.screenshot({ path: join(CIKTI, `${oyun}-perde.png`) })
    await telefonlar[0].s.screenshot({ path: join(CIKTI, `${oyun}-telefon.png`) })
    // Her telefon kaç soruyu gördü ve cevapladı; soru telefonlara ne kadar farkla ulaştı
    const kayitlar = await Promise.all(telefonlar.map((x) => x.s.evaluate(() => window.__kayit).catch(() => null)))
    const metinler = sorular.map((q) => q.soru)
    const gecikmeler = []
    let gordu = 0
    let cevapladi = 0
    for (const m of metinler) {
      const anlar = kayitlar.map((k) => k?.sorular[m]).filter((x) => x && x.gorundu >= t0)
      if (!anlar.length) continue
      const ilk = Math.min(...anlar.map((x) => x.gorundu))
      gecikmeler.push(...anlar.map((x) => x.gorundu - ilk))
      gordu += anlar.length
      cevapladi += anlar.filter((x) => x.cevap).length
    }
    const atis = kayitlar.reduce((a, k) => a + (k?.atis ?? 0), 0)
    await Promise.all(telefonlar.map((x) => x.s.evaluate(() => (window.__kayit = { sorular: {}, atis: 0 })).catch(() => {})))
    const bu = olcum.filter((x) => x.t >= t0)
    const hata = bu.filter((x) => x.kod >= 500 || x.kod === 0)
    const sureDk = (Date.now() - t0) / 60000
    const satir = {
      oyun,
      sonuc: takildi ?? (dur ? 'durduruldu' : 'bitti'),
      soru: `${acilan.size}/${SORU}`,
      sureDk: Math.round(sureDk * 10) / 10,
      soruGorme: `${gordu}/${telefonlar.length * acilan.size}`,
      cevap: cevapladi,
      atis,
      ulasmaP50: yuzdelik(gecikmeler, 50),
      ulasmaP95: yuzdelik(gecikmeler, 95),
      istekDakika: Math.round(bu.length / sureDk),
      telefonBasiDakika: Math.round(bu.filter((x) => x.kim === 'telefon').length / sureDk / telefonlar.length),
      hata: hata.length,
      yanitP50: yuzdelik(bu.map((x) => x.ms), 50),
      yanitP95: yuzdelik(bu.map((x) => x.ms), 95),
      enYavas: Object.entries(
        bu.reduce((a, x) => {
          ;(a[x.yol] ??= []).push(x.ms)
          return a
        }, {}),
      )
        .map(([yol, l]) => [yol, yuzdelik(l, 95), l.length])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6),
    }
    rapor.oyunlar.push(satir)
    log('SONUÇ', JSON.stringify(satir))
    writeFileSync(join(CIKTI, `rapor-${N}.json`), JSON.stringify(rapor, null, 2))
    await hoca.from('sessions').update({ kumanda_istek: { tur: 'derse_don', t: Date.now() } }).eq('id', SID)
    await bekle(20000)
  }
  clearInterval(nobetci)
  rapor.sayfaHatalari = [...new Set([...perdeHatalari, ...telefonlar.flatMap((x) => x.hatalar)])].slice(0, 10)
}

main()
  .catch((e) => {
    rapor.durduruldu = e.message
    log('HATA', e.message)
  })
  .finally(async () => {
    writeFileSync(join(CIKTI, `rapor-${N}.json`), JSON.stringify(rapor, null, 2))
    log('BİTTİ', rapor.durduruldu ?? 'tamamlandı', JSON.stringify(rapor.sayfaHatalari ?? []))
    await Promise.all(tarayicilar.map((t) => t.close().catch(() => {})))
    await temizle().catch(() => {})
    process.exit(0)
  })
