#!/usr/bin/env node
// "Hâlâ buradayım" uçtan uca testi: hoca ⋯ menüsünden ister, bir telefon basar, diğeri basmaz.
// Basanın kaydına doğrulama yazılır; basmayanın yoklaması durur.
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'

const AYAR = JSON.parse(readFileSync('public/ayarlar.json', 'utf8'))
const SIFRE = readFileSync('denetim/.gizli-sifre', 'utf8').trim()
const BASE = 'http://localhost:4194/'
const CIKTI = 'denetim/v0.70'
mkdirSync(CIKTI, { recursive: true })
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const temizle = async () => {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Burada%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
  await sb.from('terms').delete().eq('ad', 'TEST-BURADA')
}

if (!process.argv.includes('--hazir')) execSync('npm run build', { stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4194', '--strictPort'], { shell: true, stdio: 'ignore' })
for (let i = 0; i < 40; i++) {
  try {
    if ((await fetch(BASE)).ok) break
  } catch {
    /* bekle */
  }
  await bekle(500)
}
let cikis = 1
try {
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Burada', donem: 'TEST-BURADA' }).select('id').single()
  await sb.from('students').insert([
    { course_id: ders.id, ogrenci_no: '501', ad_soyad: 'Bot Basan' },
    { course_id: ders.id, ogrenci_no: '502', ad_soyad: 'Bot Basmayan' },
  ])
  const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, baslik: 'Burada' }).select('id').single()
  const cihazlar = ['burada-cihaz-0001', 'burada-cihaz-0002']
  for (const [i, c] of cihazlar.entries()) {
    const { data: t } = await sb.rpc('qr_token', { p_session: o.id })
    const { data: b } = await anon.rpc('katilim_bileti', { p_session: o.id, p_token: t.token, p_cihaz: c })
    const { data: k } = await anon.rpc('check_in', { p_session: o.id, p_bilet: b.bilet, p_cihaz: c, p_ogrenci_no: String(501 + i) })
    if (k?.hata) throw new Error('check_in ' + k.hata)
  }
  const tarayici = await chromium.launch()
  const telefonlar = []
  for (const [i, c] of cihazlar.entries()) {
    const b = await tarayici.newContext({ viewport: { width: 390, height: 844 } })
    await b.addInitScript(([s, cihaz, ad]) => {
      localStorage.setItem('amfi_cihaz', cihaz)
      localStorage.setItem(`amfi_katildi_${s}`, JSON.stringify({ ad, ders: 'TEST-BOT Burada' }))
      localStorage.setItem('amfi_son_oturum', JSON.stringify({ s, t: Date.now() }))
    }, [o.id, c, i === 0 ? 'Bot Basan' : 'Bot Basmayan'])
    const s = await b.newPage()
    await s.goto(`${BASE}#/katil?s=${o.id}`)
    telefonlar.push(s)
  }
  const hb = await tarayici.newContext({ viewport: { width: 1280, height: 800 } })
  await hb.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)])
  const hoca = await hb.newPage()
  await hoca.goto(`${BASE}#/sahne/${o.id}`)
  await hoca.waitForTimeout(6000)
  await hoca.locator('summary[title^="Yoklama, kod"]').click()
  await hoca.getByRole('button', { name: /Hâlâ buradayım/ }).click()
  const dugme = telefonlar[0].getByRole('button', { name: /Buradayım/ })
  const geldi = await dugme.waitFor({ timeout: 12000 }).then(() => true, () => false)
  await telefonlar[0].screenshot({ path: `${CIKTI}/buradayim-telefon.png` })
  if (geldi) await dugme.click()
  await hoca.waitForTimeout(8000)
  await hoca.screenshot({ path: `${CIKTI}/buradayim-hoca.png` })
  const { data: y } = await sb.from('attendance').select('cihaz_id, ara_dogrulama').eq('session_id', o.id)
  const basan = y.find((r) => r.cihaz_id === cihazlar[0])
  const basmayan = y.find((r) => r.cihaz_id === cihazlar[1])
  const t1 = geldi && !!basan?.ara_dogrulama
  const t2 = !!basmayan && !basmayan.ara_dogrulama && y.length === 2
  console.log(t1 ? 'GEÇTİ' : 'KALDI', `basan telefona pencere geldi (${geldi}) ve doğrulama yazıldı (${!!basan?.ara_dogrulama})`)
  console.log(t2 ? 'GEÇTİ' : 'KALDI', `basmayanın yoklaması duruyor, doğrulaması boş (kayıt ${y.length})`)
  cikis = t1 && t2 ? 0 : 1
  await tarayici.close()
} finally {
  await temizle().catch(() => {})
  try {
    execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
  } catch {
    /* kapandı */
  }
  process.exit(cikis)
}
