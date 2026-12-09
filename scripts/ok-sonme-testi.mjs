#!/usr/bin/env node
// Ok sönmesi kabul testi (v0.88): Dart oyununda 20 bot doğru bilir ve atış yapar (3 soru, 30'dan çok atış). Tahtadaki ok sayısı
// hiçbir an 12'yi geçmez, son atıştan 9 saniye sonra tahta boş olur; sayfa yenilenince eski atışlar yığılmaz (en çok 3 ok).
// Küçük ölçek (en çok 20 bot), canlı veritabanı: ders saati dışında koşulur.
// Kullanım: node scripts/ok-sonme-testi.mjs [--etiket v0.88.0]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.88.0'), 'ok-sonme')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4204/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
const DERS = 'TEST-BOT Ok Sonme'
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-OKSONME')
}

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4204', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
let tarayici
let bot
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await hoca.from('courses').insert({ ad: DERS, donem: 'TEST-OKSONME' }).select('id, subject_id').single()
  await hoca.from('questions').insert(Array.from({ length: 3 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Ok sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Ok' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
  const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Ok', yoklama_acik: false }).select('id').single()
  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const b = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
  await b.addInitScript(
    ([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('amfi_oto_ileri', '0')
      localStorage.setItem('amfi_oto_gec', '0')
    },
    [anahtar, JSON.stringify(giris.session)],
  )
  const perde = await b.newPage()
  const hatalar = []
  perde.on('pageerror', (e) => hatalar.push(e.message))
  await perde.goto(`${BASE}#/sahne/${o.id}`)
  await perde.waitForTimeout(3500)
  await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Ok', mod: 'dart', adet: 3, zorluk: 'orta', sure: 0, t: Date.now() } }).eq('id', o.id)
  await perde.waitForTimeout(3000)
  bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '20', '--basari', '1', '--gecikme', '1-3'], { cwd: KOK, stdio: ['ignore', 'ignore', 'ignore'] })
  const say = () => perde.evaluate(() => document.querySelectorAll('svg [data-ok]').length)
  await perde.waitForTimeout(9000)
  await perde.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 8000 }).catch(() => {})
  let enCok = 0
  let sonGorulen = 0
  let ilkAtis = null
  const t0 = Date.now()
  for (let i = 0; i < 200 && Date.now() - t0 < 40_000; i++) {
    const n = await say()
    enCok = Math.max(enCok, n)
    if (n > 0) {
      sonGorulen = Date.now()
      ilkAtis ??= Date.now()
    }
    if (ilkAtis && n === 0 && Date.now() - sonGorulen > 1500) break
    await bekle(200)
  }
  denetle('atış yapıldı ve oklar tahtada göründü', ilkAtis !== null && enCok >= 3, `en çok ${enCok}`)
  denetle('hiçbir an 12 oktan fazla çizilmedi', enCok <= 12, `en çok ${enCok}`)
  await perde.screenshot({ path: join(CIKTI, '1-tahta.png') })
  await bekle(Math.max(0, sonGorulen + 9000 - Date.now()))
  const bos = await say()
  denetle('son okun üstünden 9 saniye sonra tahtada 0 ok var', bos === 0, String(bos))
  await perde.reload()
  await perde.waitForTimeout(2500)
  const yenilenmis = await say()
  denetle('sayfa yenilenince en çok 3 ok görünür', yenilenmis <= 3, String(yenilenmis))
  await perde.waitForTimeout(3600)
  denetle('yenilemeden 3 sn sonra tahta boş', (await say()) === 0)
  denetle('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '))
} finally {
  bot?.kill()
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
