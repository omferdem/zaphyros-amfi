#!/usr/bin/env node
// Oyun süresi ölçümü: perde gerçek tarayıcıda, öğrenciler scripts/bot.mjs ile (takımlı). Başlat tuşundan finale kadar
// geçen gerçek süreyi ve her sorunun süresini ölçer; oyun takılırsa (120 sn ilerlemezse) bunu yazar.
// DİKKAT: canlı veritabanını kullanır; ders saatinde koşulmaz.
// Kullanım: node scripts/oyun-sure-olcumu.mjs --adres https://zapedu.app/ --oyun kale --takim 8 --n 40 --soru 20 [--sure 20] [--etiket v0.124.0]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const BASE = arg('adres', 'https://zapedu.app/')
const OYUN = arg('oyun', 'kale')
const TAKIM = Number(arg('takim', 8))
const N = Number(arg('n', 40))
const SORU = Number(arg('soru', 20))
const SURE = Number(arg('sure', 20))
// Gerçek tarayıcıda açık telefon sayısı: perdenin "çevrimiçi öğrenci" saymasını ve kendiliğinden ilerlemesini sağlar (botlar bağlantı kurmaz)
const TELEFON = Number(arg('telefon', 3))
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.124.0'), 'sure-olcumu')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))

async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Sure%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
}

let tarayici
let bot
try {
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Sure' }).select('id, subject_id').single()
  await sb.from('questions').insert(Array.from({ length: SORU }, (_, i) => ({ subject_id: ders.subject_id, soru: `Süre sorusu ${i + 1}: iki kere ${i + 2} kaç eder?`, dogru: String(2 * (i + 2)), yanlislar: [String(2 * (i + 2) + 1), String(2 * (i + 2) + 2), String(2 * (i + 2) + 3)], sure_sn: SURE, ek: { paket: 'Sure' } })))
  const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Süre Akışı', sira: 0 }).select('id').single()
  const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: OYUN }).select('id').single()
  tarayici = await chromium.launch()
  const b = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
  await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)])
  const s = await b.newPage()
  const hatalar = []
  s.on('pageerror', (e) => hatalar.push(e.message))
  await s.goto(`${BASE}#/sahne/${o.id}`)
  await s.waitForTimeout(3000)
  bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', String(N), '--takim', String(TAKIM), '--gecikme', '1-8'], { cwd: KOK, stdio: 'ignore' })
  await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Sure', mod: OYUN, adet: SORU, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } }).eq('id', o.id)
  const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
  const telefonlar = []
  for (let i = 1; i <= TELEFON; i++) {
    const cihaz = `sure-olcumu-telefon-${i}`
    await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: cihaz, p_ad: `Telefon ${i}` })
    const pb = await tarayici.newContext({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
    await pb.route(/\.(webp|png|jpg|woff2?)(\?|$)/, (x) => x.abort())
    await pb.addInitScript(([sid, c, n]) => { localStorage.setItem('amfi_cihaz', c); localStorage.setItem(`amfi_takma_${sid}`, `Telefon ${n}`); localStorage.setItem(`amfi_ders_${sid}`, JSON.stringify({ ders: 'TEST-BOT Sure' })) }, [o.id, cihaz, i])
    const tp = await pb.newPage()
    await tp.goto(`${BASE}#/katil?s=${o.id}`)
    telefonlar.push(tp)
  }
  await s.waitForTimeout(15000)
  const t0 = Date.now()
  await s.getByRole('button', { name: /Başlat/ }).first().click({ timeout: 10000 }).catch(() => hatalar.push('başlatılamadı'))
  log(`${OYUN}: başladı (${N} bot, ${TAKIM} takım, ${SORU} soru, ${SURE} sn)`)
  // Sunucudaki ilerleme izlenir: aktif adım değişimi = yeni soru; final listesi görününce bitti
  const adimlar = []
  let sonAdim = null
  let sonIlerleme = Date.now()
  let sonuc = 'zaman aşımı'
  const SINIR = 40 * 60 * 1000
  while (Date.now() - t0 < SINIR) {
    const { data: d } = await sb.from('sessions').select('aktif_adim, soru_durum, bitti').eq('id', o.id).single()
    const final = await s.locator('[data-final-liste]').count()
    if (d?.aktif_adim !== sonAdim) {
      sonAdim = d?.aktif_adim
      adimlar.push({ t: Math.round((Date.now() - t0) / 1000), adim: sonAdim })
      sonIlerleme = Date.now()
      log(`soru ${adimlar.length}/${SORU}`)
    }
    if (final > 0) {
      sonuc = 'bitti'
      break
    }
    if (Date.now() - sonIlerleme > 120000) {
      sonuc = `takıldı: soru ${adimlar.length}/${SORU}, durum ${d?.soru_durum}, 120 sn ilerlemedi`
      await s.screenshot({ path: join(CIKTI, `${OYUN}-takildi.png`) })
      break
    }
    await bekle(2000)
  }
  const toplam = Math.round((Date.now() - t0) / 1000)
  const gecisler = adimlar.slice(1).map((a, i) => a.t - adimlar[i].t)
  const ort = gecisler.length ? Math.round(gecisler.reduce((t, x) => t + x, 0) / gecisler.length) : 0
  await s.screenshot({ path: join(CIKTI, `${OYUN}-son.png`) })
  const rapor = { oyun: OYUN, takim: TAKIM, bot: N, soru: SORU, soruSuresi: SURE, sonuc, toplamSn: toplam, toplamDk: +(toplam / 60).toFixed(1), soruBasinaOrtSn: ort, gorulenSoru: adimlar.length, sayfaHatalari: hatalar.slice(0, 5) }
  writeFileSync(join(CIKTI, `${OYUN}-${TAKIM}x${SORU}.json`), JSON.stringify(rapor, null, 2))
  log('SONUÇ', JSON.stringify(rapor))
} finally {
  bot?.kill()
  await tarayici?.close()
  await temizle().catch(() => {})
}
process.exit(0)
