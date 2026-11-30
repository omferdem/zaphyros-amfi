#!/usr/bin/env node
// Etkinlik silme testi: arayüzde "Sil"e basınca etkinliğin içeriği de silinir, başka etkinliğin kullandığı paket korunur.
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const AYAR = JSON.parse(readFileSync('public/ayarlar.json', 'utf8'))
const SIFRE = readFileSync('denetim/.gizli-sifre', 'utf8').trim()
const BASE = 'http://localhost:4195/'
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const temizle = async () => {
  const { data } = await sb.from('courses').select('id, subject_id').like('kod', '__etkinlik%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
  await sb.from('terms').delete().eq('ad', '__etkinlik')
}
execSync('npm run build', { stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4195', '--strictPort'], { shell: true, stdio: 'ignore' })
for (let i = 0; i < 40; i++) {
  try { if ((await fetch(BASE)).ok) break } catch { /* bekle */ }
  await new Promise((r) => setTimeout(r, 500))
}
const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
if (error) throw error
await temizle()
const { data: d } = await sb.from('courses').insert({ ad: 'Etkinlik: Zapoot', kod: '__etkinlik_zapoot', donem: '__etkinlik' }).select('id, subject_id').single()
const soru = (p, i) => ({ subject_id: d.subject_id, soru: `${p} ${i}?`, dogru: 'D', yanlislar: ['Y'], ek: { paket: p } })
await sb.from('questions').insert([soru('Tek', 1), soru('Tek', 2), soru('Ortak', 1)])
await sb.from('etkinlikler').insert([
  { course_id: d.id, ad: 'A tek', paket: 'Tek', sira: 1 },
  { course_id: d.id, ad: 'B ortak', paket: 'Ortak', sira: 2 },
  { course_id: d.id, ad: 'C ortak', paket: 'Ortak', sira: 3 },
])
const tarayici = await chromium.launch()
const baglam = await tarayici.newContext({ viewport: { width: 1280, height: 900 } })
await baglam.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)])
const s = await baglam.newPage()
// Tarayıcı penceresi açılırsa test kırmızıdır: onaylar uygulama içi kutudan verilir
let yerel = 0
s.on('dialog', (x) => { yerel++; void x.dismiss() })
await s.goto(`${BASE}#/panel/etkinlik/zapoot`)
await s.waitForTimeout(5000)
const say = async (p) => (await sb.from('questions').select('id', { count: 'exact', head: true }).eq('subject_id', d.subject_id).eq('ek->>paket', p)).count
for (const ad of ['A tek', 'B ortak']) {
  const satir = s.locator('li', { has: s.locator(`input[aria-label="Etkinlik adı"]`) })
  const n = await satir.count()
  for (let i = 0; i < n; i++) {
    if ((await satir.nth(i).locator('input[aria-label="Etkinlik adı"]').inputValue()) === ad) {
      await satir.nth(i).getByRole('button', { name: 'Sil', exact: true }).click()
      await s.locator('[data-denetim="pencere"] button[type="submit"]').click()
      break
    }
  }
  await s.waitForTimeout(4000)
}
const tek = await say('Tek')
const ortak = await say('Ortak')
console.log(tek === 0 ? 'GEÇTİ' : 'KALDI', 'tek kullanılan paket silindi, kalan soru', tek)
console.log(ortak === 1 ? 'GEÇTİ' : 'KALDI', 'ortak paket korundu, soru', ortak)
await tarayici.close()
await temizle()
try { execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' }) } catch { /* kapandı */ }
console.log(yerel === 0 ? 'GEÇTİ' : 'KALDI', 'tarayıcı penceresi sayısı', yerel)
process.exit(tek === 0 && ortak === 1 && yerel === 0 ? 0 : 1)
