#!/usr/bin/env node
// Süre uzatma kabul testi (v0.88): hoca perdesi + 2 öğrenci telefonu. 20 sn'lik soru, 12. saniyede +10; telefondaki geri sayım 3 sn
// içinde yeni süreyi göstermeli ve soru eski bitişte kapanmamalı. Hata yolunda kırmızı etiket görünmeli.
// Zapoot (bireysel) ve oyun (ejderha) için koşulur. Küçük ölçek (2 telefon); canlı veritabanını kullanır, ders saati dışında koşulur.
// Kullanım: node scripts/sure-uzatma-testi.mjs [--oyun bireysel,ejderha] [--etiket v0.88.0]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.88.0'), 'sure-uzatma')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4203/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
const DERS = 'Etkinlik: TEST-BOT Sure'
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

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4203', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
    const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: `__etkinlik_sure${mod}`, donem: '__etkinlik' }).select('id, subject_id').single())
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
    // 12. saniyeye kadar bekle, +10 bas
    await bekle(Math.max(0, basladi + 12_000 - Date.now()))
    const once = await kalanOku(telefonlar[0])
    const tik = Date.now()
    await perde.getByRole('button', { name: /\+10/ }).first().click()
    await perde.locator('[data-denetim="hoca-toast"]').waitFor({ timeout: 3000 }).catch(() => {})
    const toast = await perde.locator('[data-denetim="hoca-toast"]').first().innerText().catch(() => '')
    denetle(`${mod}: "+10 sn" geri bildirimi görünür`, /\+10 sn/.test(toast), toast)
    // Telefon 3 sn içinde yeni süreyi göstermeli (bitişe göre en az 16 sn kalmış olmalı)
    let yeni = null
    for (let i = 0; i < 12 && Date.now() - tik < 3000; i++) {
      yeni = await kalanOku(telefonlar[0])
      if (yeni !== null && yeni >= 16) break
      await bekle(250)
    }
    const gecen = Date.now() - tik
    denetle(`${mod}: telefon geri sayımı 3 sn içinde uzar`, yeni !== null && yeni >= 16 && gecen <= 3200, `önce ${once}s, sonra ${yeni}s, ${gecen} ms`)
    const ikinci = await kalanOku(telefonlar[1])
    denetle(`${mod}: ikinci telefon da uzar`, ikinci !== null && ikinci >= 15, `${ikinci}s`)
    await perde.screenshot({ path: join(CIKTI, `${mod}-perde.png`) })
    await telefonlar[0].screenshot({ path: join(CIKTI, `${mod}-telefon.png`) })
    // Eski bitişten 2 sn sonra soru hâlâ açık olmalı
    await bekle(Math.max(0, basladi + 22_000 - Date.now()))
    const { data: s2 } = await hoca.from('sessions').select('soru_durum').eq('id', SID).single()
    denetle(`${mod}: soru eski bitişte kapanmadı`, s2?.soru_durum === 'acik', s2?.soru_durum)
    // Hata yolu: soru kapanınca uzatma kırmızı etiket verir
    tamam(await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', SID).select('id'))
    await perde.waitForTimeout(2500)
    const dugme = perde.getByRole('button', { name: /\+10/ })
    if (await dugme.count()) {
      await dugme.first().click({ timeout: 2000 }).catch(() => {})
      const kirmizi = await perde.locator('[data-denetim="hoca-toast"][data-tur="hata"]').count()
      denetle(`${mod}: kapalı soruda uzatma hata etiketi verir (ya da düğme gizlenir)`, kirmizi === 1)
    } else denetle(`${mod}: sonuçta süre düğmesi gizli`, true)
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
