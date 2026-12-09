#!/usr/bin/env node
// Oyun bütünlüğü testi: botlarla bir oyunu baştan sona oynar, her soruda perdede "Sonraki soru"ya basar ve
// oyunun birikerek ilerlediğini (başa dönmediğini) ve sonunda bir sonuç açıklandığını denetler.
// Kullanım: node scripts/oyun-butunlugu-testi.mjs [--oyun merdiven,orman,ejderha] [--adet 6] [--etiket v0.69]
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
const OYUNLAR = arg('oyun', 'merdiven,orman,ejderha').split(',')
const ADET = Number(arg('adet', 6))
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.69'), 'butunluk')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4196/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))

const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Butun%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
  await sb.from('terms').delete().eq('ad', 'TEST-BUTUN')
}

async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4196', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const rapor = []
  for (const oyun of OYUNLAR) {
    const { data: ders } = await sb.from('courses').insert({ ad: `TEST-BOT Butun ${oyun}`, donem: 'TEST-BUTUN' }).select('id, subject_id').single()
    await sb.from('questions').insert(Array.from({ length: ADET }, (_, i) => ({ subject_id: ders.subject_id, soru: `Soru ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Butun' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
    const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, baslik: oyun, yoklama_acik: false }).select('id').single()
    const baglam = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
    await baglam.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
    const sayfa = await baglam.newPage()
    await sayfa.goto(`${BASE}#/sahne/${o.id}`)
    await sayfa.waitForTimeout(3000)
    const bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '10', '--takim', '3', '--basari', arg('basari', '0.75'), '--gecikme', '1-3'], { cwd: KOK, stdio: 'ignore' })
    await sayfa.waitForTimeout(2000)
    await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Butun', mod: oyun, adet: ADET, zorluk: 'orta', sure: 0, t: Date.now() } }).eq('id', o.id)
    await sayfa.waitForTimeout(8000)
    const adimlar = []
    for (let q = 1; q <= ADET; q++) {
      const goster = sayfa.getByRole('button', { name: 'Cevabı göster' })
      if (await goster.count()) await goster.first().click().catch(() => {})
      await sayfa.waitForTimeout(3500)
      const metin = (await sayfa.locator('body').innerText()).replace(/\s+/g, ' ')
      const sahneSayaci = [...metin.matchAll(/Soru (\d+) ?\/ ?(\d+)/gi)].map((m) => m[0])
      const durum = await sb.rpc('zombi_goster', { p_session: o.id, p_anahtar: null }).then((r) => r.data)
      const oyuncular = durum?.oyuncular ?? []
      const oynanan = Math.max(0, ...oyuncular.map((x) => x.sonuc.filter((v) => v !== null).length))
      adimlar.push({ q, sayac: sahneSayaci.join(' | '), oyuncu: oyuncular.length, birikenSonuc: oynanan })
      await sayfa.screenshot({ path: join(CIKTI, `${oyun}-${q}.png`) })
      if (q < ADET) {
        const ileri = sayfa.getByRole('button', { name: /Sonraki soru/ })
        if (await ileri.count()) await ileri.first().click().catch(() => {})
        await sayfa.waitForTimeout(5000)
        await sayfa.screenshot({ path: join(CIKTI, `${oyun}-${q + 1}-baslangic.png`) })
      }
    }
    await sayfa.waitForTimeout(11000)
    await sayfa.screenshot({ path: join(CIKTI, `${oyun}-son.png`) })
    // Kule kabulü: final kapatılınca işçiler perdede ve telefon boyunda görünür kalmalı
    if (oyun === 'kule') {
      const tamam = sayfa.getByRole('button', { name: 'Tamam' })
      if (await tamam.count()) await tamam.first().click().catch(() => {})
      for (const [ad, w, h] of [['projeksiyon', 1920, 1080], ['telefon', 390, 844]]) {
        await sayfa.setViewportSize({ width: w, height: h })
        await sayfa.waitForTimeout(3000)
        await sayfa.screenshot({ path: join(CIKTI, `kule-isciler-${ad}.png`) })
        const gorunen = await sayfa.evaluate(() => [...document.querySelectorAll('[data-denetim="isciler"] img')].filter((i) => { const r = i.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 1 }).length)
        console.log(`kule işçileri (${ad}): görünen ${gorunen}`)
      }
    }
    const sonMetin = (await sayfa.locator('body').innerText()).replace(/\s+/g, ' ')
    const sonuc = /kazand|yenildi|zirve|podyum|şampiyon|tümünü göster|eve varan|birinci/i.test(sonMetin)
    const birikti = adimlar.every((a, i) => i === 0 || a.birikenSonuc >= adimlar[i - 1].birikenSonuc) && adimlar.at(-1).birikenSonuc === ADET
    rapor.push({ oyun, birikti, sonuc, adimlar })
    console.log(oyun, 'birikti:', birikti, 'sonuç açıklandı:', sonuc, adimlar.map((a) => `${a.q}:${a.birikenSonuc}`).join(' '))
    bot.kill()
    await baglam.close()
  }
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
  await tarayici.close()
  await temizle()
  try {
    execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
  } catch {
    /* kapandı */
  }
  process.exit(0)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
