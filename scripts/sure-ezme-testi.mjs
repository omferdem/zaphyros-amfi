#!/usr/bin/env node
// Toplu süre ezme kabul testi (v0.89): hoca perdesi + 2 öğrenci telefonu. 20 sn'lik soru, 6. saniyede menüden 45 sn seçilir; telefon
// 3,5 sn içinde yeni süreyi ve "Hocan süreyi 45 sn yaptı" satırını göstermeli, perdede rozet görünmeli, soru 20. sn'de kapanmamalı,
// Sıfırla ayarı kaldırmalı, geçersiz değer ve yetkisiz çağrı reddedilmeli.
// Zapoot (bireysel) ve oyun (ejderha) için koşulur. Küçük ölçek (2 telefon); canlı veritabanını kullanır, ders saati dışında koşulur.
// Kullanım: node scripts/sure-ezme-testi.mjs [--oyun bireysel,ejderha] [--etiket v0.89.0]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const MODLAR = arg('oyun', 'bireysel,ejderha').split(',')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.89.0'), 'sure-ezme')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4207/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
const DERS = 'Etkinlik: TEST-BOT Ezme'
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

if (!process.argv.includes('--hazir')) execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4207', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
let tarayici
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  const giris = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE }))
  await temizle()
  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const hatalar = []
  for (const mod of MODLAR) {
    const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: `__etkinlik_ezme${mod}`, donem: '__etkinlik' }).select('id, subject_id').single())
    tamam(await hoca.from('questions').insert(Array.from({ length: 4 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Süre sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 20, ek: { paket: 'Sure' }, olusturuldu: new Date(Date.now() + i).toISOString() }))).select('id'))
    const o = tamam(await hoca.from('sessions').insert({ course_id: ders.id, yoklama_acik: false }).select('id').single())
    const SID = o.id
    const pb = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
    await pb.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
    await pb.addInitScript(() => {
      localStorage.setItem('amfi_oto_gec', '0')
      localStorage.setItem('amfi_oto_ileri', '0')
    })
    const perde = await pb.newPage()
    perde.on('pageerror', (e) => hatalar.push(e.message))
    await perde.goto(`${BASE}#/sahne/${SID}`)
    const telefonlar = []
    for (let i = 1; i <= 2; i++) {
      const cihaz = `sure-telefon-${mod}-00${i}`
      const { data: ad } = await anon.rpc('takma_ad_al', { p_session: SID, p_cihaz: cihaz, p_ad: `Bot ${i}` })
      if (ad?.hata) throw new Error(ad.hata)
      const b = await tarayici.newContext({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true })
      await b.addInitScript(([s, c, n, d]) => {
        localStorage.setItem('amfi_cihaz', c)
        localStorage.setItem(`amfi_takma_${s}`, `Bot ${n}`)
        localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: d }))
      }, [SID, cihaz, i, DERS])
      const s = await b.newPage()
      s.on('pageerror', (e) => hatalar.push(e.message))
      await s.goto(`${BASE}#/katil?s=${SID}`)
      telefonlar.push(s)
    }
    await perde.waitForTimeout(4000)
    if (mod === MODLAR[0]) {
      // Oyun sihirbazında "Soru süresi" satırı var ve seçilen süre kaydedilir
      await perde.locator('summary[title^="Etkinlik"]').click()
      await perde.getByRole('button', { name: /Oyunlar/ }).first().click()
      const sat = perde.locator('[data-denetim="sihirbaz-sure"]')
      await sat.waitFor({ timeout: 8000 }).catch(() => {})
      denetle('sihirbazda "Soru süresi" satırı görünür', (await sat.count()) === 1)
      await perde.screenshot({ path: join(CIKTI, 'sihirbaz.png') })
      await perde.keyboard.press('Escape')
      await perde.waitForTimeout(500)
    }
    tamam(await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Sure', mod, adet: 2, zorluk: 'orta', sure: mod === 'ejderha' ? 0 : 0, t: Date.now() } }).eq('id', SID).select('id'))
    // Soru açılana kadar bekle (başlama anı sunucudan okunur)
    let basladi = null
    for (let i = 0; i < 60 && !basladi; i++) {
      await bekle(500)
      const { data: s } = await hoca.from('sessions').select('soru_durum, soru_basladi').eq('id', SID).single()
      if (s?.soru_durum === 'acik' && s.soru_basladi) basladi = new Date(s.soru_basladi).getTime()
    }
    if (!basladi) throw new Error(`${mod}: soru açılmadı`)
    const kalanOku = async (t) => {
      const m = (await t.locator('.font-mono.font-bold.text-sm').first().innerText().catch(() => '')).match(/(\d+)s/)
      return m ? Number(m[1]) : null
    }
    await telefonlar[0].locator('[role="radiogroup"]').waitFor({ timeout: 15000 })
    // 6. saniyede menüden süre 45 sn yapılır (şimdiki soruya da uygula açık): kalan ~39 sn olmalı
    await bekle(Math.max(0, basladi + 6_000 - Date.now()))
    const once = await kalanOku(telefonlar[0])
    await perde.locator('summary[title^="Yoklama, kod"]').click()
    await perde.locator('[data-kume="ayarlar"] > summary').click()
    const tik = Date.now()
    await perde.locator('[data-denetim="sure-ayari"] select').selectOption('45')
    await perde.locator('[data-denetim="hoca-toast"]').waitFor({ timeout: 3000 }).catch(() => {})
    const toast = await perde.locator('[data-denetim="hoca-toast"]').first().innerText().catch(() => '')
    denetle(`${mod}: "Süre: 45 sn" geri bildirimi görünür`, /Süre: 45 sn/.test(toast), toast)
    let yeni = null
    for (let i = 0; i < 14 && Date.now() - tik < 3500; i++) {
      yeni = await kalanOku(telefonlar[0])
      if (yeni !== null && yeni >= 35) break
      await bekle(250)
    }
    denetle(`${mod}: telefon geri sayımı 3,5 sn içinde 45 sn ayarına geçer`, yeni !== null && yeni >= 35 && yeni <= 41, `önce ${once}s, sonra ${yeni}s, ${Date.now() - tik} ms`)
    denetle(`${mod}: ikinci telefon da yeni süreyi gösterir`, ((await kalanOku(telefonlar[1])) ?? 0) >= 35)
    const bilgi = await telefonlar[0].locator('[data-denetim="sure-bilgisi"]').first().innerText().catch(() => '')
    denetle(`${mod}: telefonda "Hocan süreyi 45 sn yaptı" yazar`, /Hocan süreyi 45 sn yaptı/.test(bilgi), bilgi)
    await perde.keyboard.press('Escape')
    await perde.waitForTimeout(600)
    const rozet = await perde.locator('[data-denetim="sure-rozeti"]').first().innerText({ timeout: 1500 }).catch(() => '')
    const aracRozeti = await perde.locator('[data-denetim="sure-rozeti-arac"]').first().innerText({ timeout: 1500 }).catch(() => '')
    denetle(`${mod}: araç çubuğunda "⏱ 45 sn" rozeti`, /45 sn/.test(aracRozeti), aracRozeti)
    if (mod === 'bireysel') denetle(`${mod}: soru panelinde "Süre: 45 sn (hoca ayarı)" rozeti`, /Süre: 45 sn \(hoca ayarı\)/.test(rozet), rozet)
    await perde.screenshot({ path: join(CIKTI, `${mod}-perde.png`) })
    await telefonlar[0].screenshot({ path: join(CIKTI, `${mod}-telefon.png`) })
    // Eski bitişten (20 sn) 3 sn sonra soru hâlâ açık ve cevap kabul ediliyor
    await bekle(Math.max(0, basladi + 23_000 - Date.now()))
    const { data: s2 } = await hoca.from('sessions').select('soru_durum, sure_ezme').eq('id', SID).single()
    denetle(`${mod}: soru 20 sn bitişinde kapanmadı, sure_ezme=45`, s2?.soru_durum === 'acik' && s2?.sure_ezme === 45, JSON.stringify(s2))
    // Sıfırla: ayar kalkar, telefonda bilgi satırı kaybolur
    await perde.locator('summary[title^="Yoklama, kod"]').click()
    // Küme açık kaldıysa yeniden tıklamak kapatır
    const kume = perde.locator('[data-kume="ayarlar"]')
    if (!(await kume.evaluate((e) => e.open))) await kume.locator('> summary').click()
    await perde.getByRole('button', { name: 'Sıfırla' }).click()
    await perde.waitForTimeout(2500)
    const { data: s3 } = await hoca.from('sessions').select('sure_ezme').eq('id', SID).single()
    denetle(`${mod}: Sıfırla ayarı kaldırır`, s3?.sure_ezme === null, String(s3?.sure_ezme))
    denetle(`${mod}: telefonda bilgi satırı kalkar`, (await telefonlar[0].locator('[data-denetim="sure-bilgisi"]').count()) === 0)
    // Hata yolu: geçersiz değer (RPC doğrudan) kırmızı etiket vermez ama reddedilir
    const { data: kotu } = await hoca.rpc('sure_ezme_ayarla', { p_session: SID, p_sn: 4, p_simdiki: true })
    denetle(`${mod}: 4 sn reddedilir`, kotu?.hata === 'sn_gecersiz', JSON.stringify(kotu))
    const { data: yetkisiz } = await anon.rpc('sure_ezme_ayarla', { p_session: SID, p_sn: 30, p_simdiki: true })
    denetle(`${mod}: girişsiz kullanıcı ayar yapamaz`, yetkisiz?.hata === 'yetki_yok', JSON.stringify(yetkisiz))
    await pb.close()
    await temizle()
  }
  denetle('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '))
} finally {
  await tarayici?.close()
  await temizle().catch(() => {})
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
  try {
    execSync(`taskkill /F /T /PID ${sunucu.pid}`, { stdio: 'ignore' })
  } catch {
    sunucu.kill()
  }
}
process.exit(sonuclar.some((x) => !x.gecti) ? 1 : 0)
