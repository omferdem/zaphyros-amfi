#!/usr/bin/env node
// Telefon yükü: bekleyen tek bir telefonun sunucuya dakikada kaç istek yolladığını ölçer. Sınıftaki yük bunun öğrenci
// sayısıyla çarpımıdır. Sunucuya yük bindirmez (tek telefon). Kullanım: node scripts/telefon-yuku-testi.mjs [--sure 90]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const i = process.argv.indexOf('--sure')
const SURE = i > -1 ? Number(process.argv[i + 1]) : 90
/** Dakikada izin verilen en çok istek */
const SINIR = 24
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4197/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4197', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
let tarayici
let ders
let kod = 2
try {
  await bekle(5000)
  const { error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  ders = (await hoca.from('courses').insert({ ad: 'TEST-BOT Yuk', donem: 'TEST-YUK' }).select('id, subject_id').single()).data
  const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'yuk', yoklama_acik: false }).select('id').single()
  tarayici = await chromium.launch()
  const b = await tarayici.newContext({ viewport: { width: 390, height: 844 } })
  await b.addInitScript(
    (s) => {
      localStorage.setItem('amfi_cihaz', 'yuk-telefonu-0001')
      localStorage.setItem(`amfi_takma_${s}`, 'Ölçüm')
      localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: 'TEST-BOT Yuk' }))
    },
    o.id,
  )
  const s = await b.newPage()
  const istekler = []
  await s.goto(`${BASE}#/katil?s=${o.id}`)
  await bekle(10000)
  s.on('request', (r) => r.url().includes('/rest/v1/') && r.method() !== 'OPTIONS' && istekler.push(r.url().split('/rest/v1/')[1].split('?')[0]))
  await bekle(SURE * 1000)
  const dakikada = Math.round((istekler.length * 60) / SURE)
  const dagilim = istekler.reduce((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {})
  console.log(dakikada <= SINIR ? 'GEÇTİ' : 'KALDI', `bekleyen telefon dakikada ${dakikada} istek (sınır ${SINIR})`, JSON.stringify(dagilim))
  kod = dakikada <= SINIR ? 0 : 1
} finally {
  await tarayici?.close()
  if (ders) {
    await hoca.from('courses').delete().eq('id', ders.id)
    await hoca.from('subjects').delete().eq('id', ders.subject_id)
    await hoca.from('terms').delete().eq('ad', 'TEST-YUK')
  }
  try {
    execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
  } catch {
    /* kapandı */
  }
}
process.exit(kod)
