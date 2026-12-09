#!/usr/bin/env node
// Enerji kabul testi: botlarla her oyunda perdedeki takım toplamı, üye barlarının sayısal toplamına eşit mi?
// Kullanım: node scripts/enerji-testi.mjs [--oyun kule,kale,...] [--etiket v0.74] [--takimsiz 2]
// --takimsiz: takımlı oyunlarda takım seçmeyen bot sayısı; perdede "N kişi takımsız" yazmalı ve toplama girmemeli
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
// [oyun, takım sayısı (0 bireysel), bot sayısı]
const DURUMLAR = [
  ['kule', 3, 21],
  ['kale', 3, 21],
  ['halat', 2, 14],
  ['ejderha', 3, 21],
  ['orman', 0, 12],
  ['zombi', 0, 12],
  ['merdiven', 3, 21],
  ['hoca', 0, 12],
  ['okculuk', 3, 21],
  ['kule', 3, 40],
]
const secili = arg('oyun', null)?.split(',')
const TAKIMSIZ = Number(arg('takimsiz', 0))
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.74'), 'enerji')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4190/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Enerji%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
  await sb.from('terms').delete().eq('ad', 'TEST-ENERJI')
}
const sonuclar = []
async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4190', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  let tarayici
  let bot
  try {
    const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    for (const [oyun, takim, n] of DURUMLAR) {
      if (secili && !secili.includes(oyun)) continue
      const ad = `${oyun}-${takim || 'bireysel'}-${n}`
      const { data: ders } = await sb.from('courses').insert({ ad: `TEST-BOT Enerji ${ad}`, donem: 'TEST-ENERJI' }).select('id, subject_id').single()
      await sb.from('questions').insert(Array.from({ length: 6 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Enerji sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Enerji' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
      const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, baslik: ad, yoklama_acik: false }).select('id').single()
      const b = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
      await b.addInitScript(
        ([k, v]) => {
          localStorage.setItem(k, v)
          localStorage.setItem('amfi_oto_ileri', '0')
        },
        [anahtar, JSON.stringify(giris.session)],
      )
      const s = await b.newPage()
      const hatalar = []
      s.on('pageerror', (e) => hatalar.push(e.message))
      await s.goto(`${BASE}#/sahne/${o.id}`)
      await s.waitForTimeout(3500)
      await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Enerji', mod: oyun, adet: 6, zorluk: 'orta', sure: takim || 0, t: Date.now() } }).eq('id', o.id)
      await s.waitForTimeout(3000)
      bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', String(n), '--takim', String(takim), '--takimsiz', String(takim ? TAKIMSIZ : 0), '--basari', '0.65', '--gecikme', '1-3'], { cwd: KOK, stdio: ['ignore', 'pipe', 'ignore'] })
      // Cevap perdede açılmadan önce botların o soruyu bitirmesi beklenir (sabit süre yavaş açılışta yetmiyordu)
      let biten = 0
      bot.stdout.on('data', (d) => (biten += (String(d).match(/ cevap, /g) ?? []).length))
      const botlarBitirsin = async (q) => {
        for (let i = 0; i < 60 && biten < q; i++) await bekle(500)
      }
      await s.waitForTimeout(6000)
      for (let q = 1; q <= 2; q++) {
        await botlarBitirsin(q)
        const goster = s.getByRole('button', { name: 'Cevabı göster' })
        if (await goster.count()) await goster.first().click().catch(() => {})
        await s.waitForTimeout(5000)
        if (q < 2) {
          await s.getByRole('button', { name: /Sonraki soru/ }).first().click().catch(() => {})
          await s.waitForTimeout(5000)
        }
      }
      await s.waitForTimeout(3500)
      const olcum = await s.evaluate(() => ({
        takimlar: [...document.querySelectorAll('[data-takim-enerji]')].map((t) => ({
          toplam: Number(t.getAttribute('data-takim-enerji')),
          uyeler: [...t.querySelectorAll('[data-enerji]')].map((u) => Number(u.getAttribute('data-enerji'))),
          gizli: !!t.querySelector('button[aria-expanded="false"]'),
        })),
        ortalama: document.querySelector('[data-sinif-ortalamasi]')?.getAttribute('data-sinif-ortalamasi') ?? null,
        tasan: (() => {
          const p = document.querySelector('[data-denetim="enerji"]')
          const sahne = document.querySelector('.perde-alan[data-sahne="oyun"]')
          return p && sahne ? sahne.getBoundingClientRect().right > p.getBoundingClientRect().left + 1 : false
        })(),
      }))
      // Kalabalıkta liste açılır ve toplam bütün üyelerle karşılaştırılır
      const kapali = s.locator('[data-takim-enerji] button[aria-expanded="false"]')
      for (let i = 0; i < 12 && (await kapali.count()); i++) await kapali.first().click().catch(() => {})
      await s.waitForTimeout(400)
      const acik = await s.evaluate(() => [...document.querySelectorAll('[data-takim-enerji]')].map((t) => ({ toplam: Number(t.getAttribute('data-takim-enerji')), uyeToplami: [...t.querySelectorAll('[data-enerji]')].reduce((a, u) => a + Number(u.getAttribute('data-enerji')), 0), uye: t.querySelectorAll('[data-enerji]').length })))
      await s.screenshot({ path: join(CIKTI, `${ad}-acik.png`) })
      const acikDugme = s.locator('[data-takim-enerji] button[aria-expanded="true"]')
      for (let i = 0; i < 12 && (await acikDugme.count()); i++) await acikDugme.first().click().catch(() => {})
      await s.waitForTimeout(300)
      await s.screenshot({ path: join(CIKTI, `${ad}.png`) })
      const cip = await s.evaluate(() => document.querySelector('[data-takimsiz]')?.textContent?.trim() ?? null)
      const cipDogru = takim && TAKIMSIZ ? cip === `${TAKIMSIZ} kişi takımsız` : cip === null
      const gecti = takim
        ? acik.length === takim && acik.every((t) => t.toplam === t.uyeToplami) && acik.reduce((a, t) => a + t.uye, 0) === n - TAKIMSIZ && cipDogru && !olcum.tasan
        : olcum.takimlar.length === 0 && olcum.ortalama !== null
      sonuclar.push({ ad, gecti: gecti && hatalar.length === 0, takimlar: acik, ortalama: olcum.ortalama, hatalar })
      console.log(gecti && !hatalar.length ? 'GEÇTİ' : 'KALDI', ad, takim ? acik.map((t) => `${t.toplam}=${t.uyeToplami} (${t.uye})`).join(' | ') : `ortalama ${olcum.ortalama}`, cip ?? '', olcum.tasan ? 'SAHNE PANELE TAŞIYOR' : '', hatalar.join(' '))
      bot.kill()
      await b.close()
    }
  } finally {
    bot?.kill()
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
