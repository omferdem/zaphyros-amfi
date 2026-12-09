#!/usr/bin/env node
// Geç gelen ve "kim kayıp?" testi: takım oyunu sürerken derse numarayla gelen öğrenci en az kişili takıma yerleşir;
// listede olmayan numara hocanın yoklama listesinde görünür ve tek seçimle doğru öğrenciye "Var" yazılır.
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const CIKTI = join(KOK, 'denetim', 'v0.75', 'gec')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4189/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
const denetle = (ad, gecti, not = '') => {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Gec%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-GEC')
}
async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  let tarayici
  try {
    const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Gec', donem: 'TEST-GEC' }).select('id, subject_id').single()
    await hoca.from('students').insert([
      { course_id: ders.id, ogrenci_no: '901', ad_soyad: 'Geç Gelen' },
      { course_id: ders.id, ogrenci_no: '902', ad_soyad: 'Yanlış Yazan' },
    ])
    await hoca.from('questions').insert(Array.from({ length: 4 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Soru ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'Gec' } })))
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Gec', yoklama_acik: false }).select('id').single()
    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    const hb = await tarayici.newContext({ viewport: { width: 1280, height: 800 } })
    await hb.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
    const perde = await hb.newPage()
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(3500)
    await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Gec', mod: 'kule', adet: 4, zorluk: 'orta', sure: 3, t: Date.now() } }).eq('id', o.id)
    await perde.waitForTimeout(6000)
    // 1. takım 2 kişi, 2. takım 1 kişi: geç gelen 3. takıma gitmeli
    for (const [c, ad, t] of [['gec-bot-00001', 'Bot Bir', 1], ['gec-bot-00002', 'Bot İki', 1], ['gec-bot-00003', 'Bot Üç', 2]]) {
      await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: c, p_ad: ad })
      await anon.rpc('takim_sec', { p_session: o.id, p_cihaz: c, p_takim: t })
    }
    const kod = (await hoca.rpc('ders_kodu', { p_session: o.id })).data.kod
    const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
    const tel = await tb.newPage()
    await tel.goto(`${BASE}#/katil?kod=${kod}`)
    await tel.getByPlaceholder('Öğrenci numarası').waitFor({ timeout: 10000 })
    await tel.getByPlaceholder('Öğrenci numarası').fill('999')
    await tel.getByRole('button', { name: 'Katıl', exact: true }).click()
    await tel.getByText('Bu numara bu derste kayıtlı değil').waitFor({ timeout: 8000 })
    await tel.getByPlaceholder('Öğrenci numarası').fill('901')
    await tel.getByRole('button', { name: 'Katıl', exact: true }).click()
    await tel.waitForTimeout(6000)
    await tel.screenshot({ path: join(CIKTI, 'telefon-gec.png'), fullPage: true })
    const cihaz = await tel.evaluate(() => localStorage.getItem('amfi_cihaz'))
    const { data: u } = await hoca.rpc('takim_goster', { p_session: o.id, p_anahtar: null })
    const { data: durumum } = await anon.rpc('takim_durumum', { p_session: o.id, p_cihaz: cihaz })
    denetle('geç gelen en az kişili takıma (3.) kendiliğinden yerleşir', durumum?.takim === 3, JSON.stringify(u?.takimlar?.map((t) => t.uye)))
    denetle('telefonda takımına katıldığı yazar', (await tel.getByText(/takıma katıldın|takımdasın/).count()) > 0)
    const hoca2 = await hb.newPage()
    await hoca2.goto(`${BASE}#/panel/oturum/${o.id}`)
    const kayip = hoca2.locator('[data-denetim="kayip"]')
    const gorundu = await kayip.waitFor({ timeout: 12000 }).then(() => true, () => false)
    await hoca2.screenshot({ path: join(CIKTI, 'kim-kayip.png') })
    denetle('hoca listesinde yanlış numara görünür', gorundu && /999/.test(await kayip.innerText()))
    await kayip.locator('select').selectOption({ label: '902 · Yanlış Yazan' })
    await hoca2.waitForTimeout(3000)
    const { data: y } = await hoca.from('attendance').select('yontem, students(ogrenci_no)').eq('session_id', o.id)
    denetle('seçilen öğrenciye "elle" Var yazılır ve deneme kalkar', y.some((r) => r.students.ogrenci_no === '902' && r.yontem === 'elle') && (await kayip.count()) === 0, JSON.stringify(y))
  } finally {
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    await tarayici?.close()
    await temizle().catch(() => {})
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
  process.exit(sonuclar.every((s) => s.gecti) ? 0 : 1)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
