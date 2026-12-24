#!/usr/bin/env node
// Tek ekran kuralı testi: perdede her geçişten sonra üst üste kaç tam ekran sahne etkin, kaç zamanlayıcı ve ses kaynağı var.
// "Tam ekran sahne": ekranın en az %55'ini kaplayan, görünür, inert olmayan sabit katman ya da ders içeriği alanı.
// Birden fazlası etkinse test kırmızıdır. Kullanım: node scripts/sahne-testi.mjs [--etiket v0.72] [--asama once]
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
const ASAMA = arg('asama', 'sonra')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.72'), `sahne-${ASAMA}`)
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4192/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Sahne%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
  await sb.from('terms').delete().eq('ad', 'TEST-SAHNE')
}

/** Sayfaya konan sayaçlar: etkin setInterval'lar ve başlatılan ses kaynakları */
function olcum() {
  // Tarayıcının confirm / alert / prompt pencereleri hiç çağrılmamalı
  window.__yerel = 0
  for (const ad of ['confirm', 'alert', 'prompt']) {
    window[ad] = () => {
      window.__yerel++
      return null
    }
  }
  const zaman = new Set()
  const asil = window.setInterval.bind(window)
  const asilSil = window.clearInterval.bind(window)
  window.setInterval = (...a) => {
    const id = asil(...a)
    zaman.add(id)
    return id
  }
  window.clearInterval = (id) => {
    zaman.delete(id)
    asilSil(id)
  }
  const sesler = []
  for (const tur of ['OscillatorNode', 'AudioBufferSourceNode']) {
    const p = window[tur]?.prototype
    if (!p) continue
    const basla = p.start
    p.start = function (...a) {
      sesler.push(performance.now())
      return basla.apply(this, a)
    }
  }
  window.__olcum = () => ({ zaman: zaman.size, ses3: sesler.filter((t) => performance.now() - t < 3000).length })
}

/** Ekranda etkin tam ekran sahneler (9 noktanın en az birinde en üstte ya da altta görünür durumda olanlar dahil) */
function sahneler() {
  const alan = innerWidth * innerHeight
  const aday = [...document.querySelectorAll('.perde-alan, .fixed.inset-0, [data-denetim="icerik"], [data-sahne]')]
  const gorunur = (e) => {
    if (e.closest('[inert]')) return false
    for (let x = e; x; x = x.parentElement) {
      const s = getComputedStyle(x)
      if (s.display === 'none' || Number(s.opacity) < 0.05) return false
    }
    return getComputedStyle(e).visibility !== 'hidden'
  }
  const liste = aday.filter((e) => {
    const r = e.getBoundingClientRect()
    const s = getComputedStyle(e)
    // Konfeti, tepki gibi süs katmanları tıklanmaz ve sahne sayılmaz
    if (s.pointerEvents === 'none') return false
    return r.width * r.height >= alan * 0.55 && gorunur(e)
  })
  // Taban içerik (perde-alan olmayan ders ekranı): sabit sahnelerin dışında yazı ya da görsel gösteriyorsa sayılır
  const taban = document.querySelector('[data-taban]') ?? [...document.querySelectorAll('div.h-dvh')].at(0)
  if (taban && gorunur(taban)) {
    const icerik = [...taban.querySelectorAll('h1, h2, canvas, img')].some((e) => !e.closest('.perde-alan, .fixed') && gorunur(e) && e.getBoundingClientRect().width > 40)
    if (icerik && !liste.some((e) => taban.contains(e) && e.matches('[data-denetim="icerik"]'))) liste.push(taban)
  }
  // İç içe olanlar tek sahnedir
  const tekil = liste.filter((e) => !liste.some((d) => d !== e && d.contains(e)))
  return tekil.map((e) => (e.querySelector('h1, h2')?.textContent || e.getAttribute('data-denetim') || e.className.toString()).trim().slice(0, 40))
}

async function main() {
  if (!process.argv.includes('--hazir')) execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4192', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  const sonuclar = []
  let tarayici
  let bot
  try {
    const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Sahne', donem: 'TEST-SAHNE' }).select('id, subject_id').single()
    const { data: sorular } = await sb
      .from('questions')
      .insert(Array.from({ length: 5 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Sahne sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Sahne' } })))
      .select('id')
    const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Sahne Akışı', sira: 0 }).select('id').single()
    const { data: adimlar } = await sb
      .from('lesson_steps')
      .insert([
        { lesson_id: akis.id, sira: 0, tur: 'soru', question_id: sorular[0].id },
        { lesson_id: akis.id, sira: 1, tur: 'soru', question_id: sorular[1].id },
      ])
      .select('id, sira')
    adimlar.sort((a, b) => a.sira - b.sira)
    const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: 'Sahne' }).select('id').single()
    tarayici = await chromium.launch()
    const b = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
    await b.addInitScript(
      ([k, v]) => {
        localStorage.setItem(k, v)
        localStorage.setItem('amfi_oto_ileri', '0')
      },
      [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)],
    )
    await b.addInitScript(olcum)
    const s = await b.newPage()
    const hatalar = []
    s.on('pageerror', (e) => hatalar.push(e.message))
    await s.goto(`${BASE}#/sahne/${o.id}`)
    await s.waitForTimeout(4000)
    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '8', '--takim', '3', '--gecikme', '1-3'], { cwd: KOK, stdio: 'ignore' })

    let no = 0
    async function olc(ad, bekleme = 1500) {
      await s.waitForTimeout(bekleme)
      const liste = await s.evaluate(sahneler)
      const m = await s.evaluate(() => window.__olcum())
      sonuclar.push({ gecis: ad, sahne: liste.length, sahneler: liste, zamanlayici: m.zaman, ses3sn: m.ses3 })
      await s.screenshot({ path: join(CIKTI, `${String(++no).padStart(2, '0')}.png`) })
      console.log(liste.length > 1 ? 'KIRMIZI' : 'tamam  ', ad, '| sahne', liste.length, JSON.stringify(liste), '| zamanlayıcı', m.zaman, '| ses', m.ses3)
    }
    const tikla = async (rol, ad) => {
      const d = s.getByRole(rol, { name: ad }).first()
      if (await d.count()) await d.click({ timeout: 4000 }).catch((e) => console.log('tıklanamadı', String(ad), e.message.split('\n')[0]))
      else console.log('bulunamadı', String(ad))
    }
    const istek = (i) => sb.from('sessions').update({ kumanda_istek: { ...i, t: Date.now() } }).eq('id', o.id)

    await sb.from('sessions').update({ aktif_adim: null }).eq('id', o.id)
    await olc('yoklama')
    await sb.from('sessions').update({ aktif_adim: adimlar[0].id, soru_durum: null }).eq('id', o.id)
    await olc('yoklama → soru', 2500)
    await s.locator('summary[title^="Etkinlik"]').click()
    await tikla('button', /Zapoot$/)
    await olc('soru → Zapoot sihirbazı')
    await tikla('button', 'Kapat')
    await istek({ tur: 'kahoot', paket: 'Sahne', mod: '', adet: 5, zorluk: 'orta', sure: 0, lobi: true })
    await olc('soru → Zapoot lobisi', 5000)
    await tikla('button', /Başlat/)
    await olc('lobi → Zapoot sorusu', 6000)
    await istek({ tur: 'derse_don' })
    await s.waitForTimeout(3000)
    await istek({ tur: 'kahoot', paket: 'Sahne', mod: 'orman', adet: 5, zorluk: 'orta', sure: 0, lobi: true })
    await olc('ders → oyun lobisi', 5000)
    await tikla('button', /Başlat/)
    await olc('lobi → oyun', 6000)
    await tikla('button', 'Cevabı göster')
    await olc('oyun → oyun sonucu', 3000)
    await s.locator('button[title^="Oyunu bitir"]').first().click({ timeout: 4000 }).catch(() => console.log('final düğmesi yok'))
    await olc('oyun → final', 8000)
    await istek({ tur: 'derse_don' })
    await olc('final → ders', 4000)
    await istek({ tur: 'kahoot', paket: 'Sahne', mod: 'halat', adet: 5, zorluk: 'orta', sure: 0, lobi: true })
    await s.waitForTimeout(5000)
    await tikla('button', /Başlat/)
    await olc('lobi → halat', 6000)
    await tikla('button', 'Cevabı göster')
    await olc('halat sonucu', 3000)
    await istek({ tur: 'derse_don' })
    await olc('halat → ders', 4000)
    await istek({ tur: 'kahoot', lobi: false, paket: 'Sahne', mod: 'merdiven', adet: 5, zorluk: 'orta', sure: 0 })
    await olc('ders → merdiven', 7000)
    await istek({ tur: 'derse_don' })
    await s.waitForTimeout(3000)
    await istek({ tur: 'quiz', paket: 'Sahne', mod: '', adet: 5, zorluk: 'orta', sure: 5 })
    await olc('ders → quiz', 6000)
    await tikla('button', /Gizle|Kapat/)
    // Dersi bitir düğmesi (oyunu ya da quizi bitiren düğmelerle karışmasın)
    await s.locator('button[title="Dersi bitir"]').click({ timeout: 4000 })
    // Bitirme uygulama içi kutudan: Sor odakta, Esc kapatır, kırmızı düğme bitirir
    const kutu = s.locator('[data-denetim="pencere"]')
    await kutu.waitFor({ timeout: 3000 })
    const odak = await s.evaluate(() => document.activeElement?.textContent?.trim())
    await s.keyboard.press('Escape')
    const escKapatti = (await kutu.count()) === 0
    // Dersi bitir düğmesi (oyunu ya da quizi bitiren düğmelerle karışmasın)
    await s.locator('button[title="Dersi bitir"]').click({ timeout: 4000 })
    await kutu.getByRole('button', { name: 'Bitir', exact: true }).click()
    const yerel = await s.evaluate(() => window.__yerel)
    console.log(`onay kutusu: odak "${odak}", Esc ${escKapatti ? 'kapattı' : 'KAPATMADI'}, tarayıcı penceresi çağrısı ${yerel}`)
    if (odak !== 'Sor' || !escKapatti || yerel !== 0) hatalar.push(`onay kutusu: odak ${odak}, esc ${escKapatti}, yerel ${yerel}`)
    await olc('ders → bitiş', 4000)
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify({ asama: ASAMA, sonuclar, hatalar }, null, 2))
    const kirmizi = sonuclar.filter((r) => r.sahne > 1).length
    console.log(`\n${sonuclar.length} geçiş, ${kirmizi} geçişte birden fazla sahne, sayfa hatası ${hatalar.length}`)
    process.exitCode = kirmizi || hatalar.length ? 1 : 0
  } finally {
    bot?.kill()
    await tarayici?.close()
    await temizle().catch(() => {})
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
  process.exit(process.exitCode ?? 0)
}
main().catch((e) => {
  console.error(e)
  process.exit(2)
})
