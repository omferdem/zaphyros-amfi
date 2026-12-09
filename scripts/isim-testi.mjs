#!/usr/bin/env node
// İsim kuralı kabul testi (v0.88.1): her avatarın altında ad yazıyor mu? Hızlı prova ile 20/40/60/100 sahte öğrenci, iki ekran
// boyutu (1920x1080 ve 1366x768). Veri yazmaz (prova yalnızca tarayıcıdadır); yalnız test hocasıyla bir geçici ders açar.
// Denetlenenler: şeritte görünen avatar sayısı = dolu ad sayısı, sahnedeki [data-oyuncu] sayısı = [data-oyuncu-ad] sayısı,
// en küçük punto 11 px, adların hücreden taşmaması, 73+ kişide şeridin sayfalanması (36 kişi, nokta sayısı, sayfa geçişi).
// Kullanım: node scripts/isim-testi.mjs [--oyun zombi,orman] [--n 20,40,60,100] [--etiket v0.88.1]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.88.1'), 'isim')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4206/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const OYUNLAR = ['orman', 'zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'halat', 'merdiven', 'hoca', 'okculuk', 'dart', 'nisan', 'kavga']
const secili = arg('oyun', 'orman,zombi,roket,ejderha,arena,kule,kale,halat').split(',')
const SAYILAR = arg('n', '20,40,60,100').split(',').map(Number)
const EKRANLAR = [
  [1920, 1080],
  [1366, 768],
]
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
const DERS = 'TEST-BOT Isim'
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

/** Sayfada çalışır: şerit ve sahne adı ölçümleri */
function olc() {
  const punto = (e) => parseFloat(getComputedStyle(e).fontSize)
  const kirpik = (e) => e.scrollWidth > e.clientWidth + 1
  const sonuc = { serit: null, sahne: null }
  const serit = document.querySelector('[data-denetim="kadro"]')
  if (serit) {
    const hucre = [...serit.querySelectorAll('[data-kadro-hucre]')]
    const adlar = [...serit.querySelectorAll('[data-kadro-ad]')]
    sonuc.serit = {
      kisi: Number(serit.getAttribute('data-kadro-kisi')),
      gorunen: Number(serit.getAttribute('data-kadro-gorunen')),
      avatar: hucre.length,
      ad: adlar.filter((a) => a.textContent.trim().length > 0).length,
      enKucukPunto: Math.min(...adlar.map(punto)),
      kirpik: adlar.filter(kirpik).length,
      kirpikAd: adlar.filter(kirpik).map((a) => a.textContent),
      sayfa: serit.getAttribute('data-kadro-sayfa'),
      nokta: serit.querySelectorAll('[data-kadro-sayfalar] button').length,
      boy: Math.round(serit.getBoundingClientRect().height),
      ornek: adlar.slice(0, 4).map((a) => a.textContent),
    }
  }
  const sahneAv = [...document.querySelectorAll('[data-oyuncu]')]
  const sahneAd = [...document.querySelectorAll('[data-oyuncu-ad]')]
  if (sahneAv.length || sahneAd.length) {
    sonuc.sahne = {
      avatar: sahneAv.length,
      ad: sahneAd.filter((a) => a.textContent.trim().length > 0).length,
      enKucukPunto: sahneAd.length ? Math.min(...sahneAd.map(punto)) : null,
      kirpik: sahneAd.filter(kirpik).length,
    }
  }
  // Kale: adlar SVG metni; ekrandaki gerçek punto = yazı boyutu x ölçek
  const kaleMetin = [...document.querySelectorAll('svg text')].filter((t) => t.textContent.trim().length > 0 && t.getAttribute('font-size') === '1.7')
  if (kaleMetin.length) sonuc.kale = { ad: kaleMetin.length, enKucukPunto: Math.min(...kaleMetin.map((t) => t.getBoundingClientRect().height * 0.8)) }
  return sonuc
}

execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
const sunucu = spawn('npx', ['vite', 'preview', '--port', '4206', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await hoca.from('courses').insert({ ad: DERS, donem: 'TEST-ISIM' }).select('id').single()
  const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'İsim', yoklama_acik: false }).select('id').single()
  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  for (const [w, h] of EKRANLAR) {
    const b = await tarayici.newContext({ viewport: { width: w, height: h } })
    await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
    const s = await b.newPage()
    const hatalar = []
    s.on('pageerror', (e) => hatalar.push(e.message))
    await s.goto(`${BASE}#/sahne/${o.id}`)
    await s.waitForTimeout(3500)
    await s.locator('summary[title^="Yoklama, kod"]').click()
    await s.getByRole('button', { name: /Hızlı prova/ }).first().click()
    await s.getByText('🧪 Hızlı prova').last().waitFor()
    // Prova lobiyle açılır; oyun değiştikçe yeniden lobiye döner
    const provaBaslat = async () => {
      await s.getByRole('button', { name: '▶ Başlat' }).click({ force: true, timeout: 15000 }).catch(() => {})
      await s.waitForTimeout(6500)
    }
    // Araç menüsü açık kalmasın (ekran görüntülerinde sahneyi örtmesin)
    await s.locator('summary[title^="Yoklama, kod"]').click({ force: true }).catch(() => {})
    for (const oyun of secili) {
      for (const n of SAYILAR) {
        const ad = `${oyun} ${n} oyuncu ${w}x${h}`
        // Oyun ve sahte öğrenci sayısını seç
        await s.evaluate(
          ([i, n]) => {
            const panel = [...document.querySelectorAll('.cam-panel')].find((e) => e.textContent.includes('Hızlı prova'))
            panel.querySelectorAll('.flex.flex-wrap.gap-1')[0].children[i].click()
            ;[...panel.querySelectorAll('[aria-label="Sahte öğrenci sayısı"] button')].find((x) => x.textContent.trim() === String(n)).click()
          },
          [OYUNLAR.indexOf(oyun), n],
        )
        await provaBaslat()
        await s.waitForTimeout(2500)
        await s.evaluate(() => [...document.querySelectorAll('.cam-panel')].find((e) => e.textContent.includes('Hızlı prova'))?.classList.add('!hidden'))
        const m = await s.evaluate(olc)
        const eksik = []
        if (m.serit) {
          if (m.serit.kisi !== n) eksik.push(`şeritte kişi ${m.serit.kisi}/${n}`)
          if (m.serit.avatar !== m.serit.gorunen) eksik.push(`şerit avatar ${m.serit.avatar} / görünen ${m.serit.gorunen}`)
          if (m.serit.ad !== m.serit.avatar) eksik.push(`şeritte avatar ${m.serit.avatar} ad ${m.serit.ad}`)
          if (m.serit.enKucukPunto < 11) eksik.push(`şerit punto ${m.serit.enKucukPunto}`)
          if (m.serit.kirpik > 0) eksik.push(`şeritte ${m.serit.kirpik} ad hücreden taşıyor: ${m.serit.kirpikAd.join(', ')}`)
          if (n > 72 && (m.serit.gorunen !== 36 || m.serit.nokta !== Math.ceil(n / 36))) eksik.push(`sayfalama: görünen ${m.serit.gorunen}, nokta ${m.serit.nokta}`)
          if (n <= 72 && m.serit.nokta !== 0) eksik.push('72 kişiye kadar sayfa noktası olmamalı')
        }
        if (m.sahne) {
          if (m.sahne.avatar !== m.sahne.ad) eksik.push(`sahnede avatar ${m.sahne.avatar} ad ${m.sahne.ad}`)
          if (m.sahne.enKucukPunto !== null && m.sahne.enKucukPunto < 11) eksik.push(`sahne punto ${m.sahne.enKucukPunto}`)
          if (m.sahne.kirpik > 0) eksik.push(`sahnede ${m.sahne.kirpik} ad taşıyor`)
        }
        if (m.kale && m.kale.enKucukPunto < 11) eksik.push(`kale kamp adı punto ~${m.kale.enKucukPunto.toFixed(1)}`)
        if (!m.serit && !m.sahne && !m.kale) eksik.push('ölçülecek avatar bulunamadı')
        sonuclar.push({ ad, gecti: eksik.length === 0, olcum: m, eksik })
        console.log(eksik.length ? 'KALDI' : 'GEÇTİ', ad, JSON.stringify({ serit: m.serit && { g: m.serit.gorunen, a: m.serit.avatar, ad: m.serit.ad, p: m.serit.enKucukPunto, boy: m.serit.boy, sayfa: m.serit.sayfa }, sahne: m.sahne, kale: m.kale }), eksik.join(' | '))
        if (n === 100 || n === 40) await s.screenshot({ path: join(CIKTI, `${oyun}-${n}-${w}x${h}.png`) })
        await s.evaluate(() => [...document.querySelectorAll('.cam-panel')].find((e) => e.textContent.includes('Hızlı prova'))?.classList.remove('!hidden'))
      }
    }
    // Sayfalama: 100 kişide şerit 8 sn sonra bir sonraki sayfaya geçer; noktaya tıklayınca sabitlenir
    if (secili.includes('kule') && SAYILAR.includes(100)) {
      await s.evaluate(() => {
        const panel = [...document.querySelectorAll('.cam-panel')].find((e) => e.textContent.includes('Hızlı prova'))
        panel.querySelectorAll('.flex.flex-wrap.gap-1')[0].children[5].click()
        ;[...panel.querySelectorAll('[aria-label="Sahte öğrenci sayısı"] button')].find((x) => x.textContent.trim() === '100').click()
      })
      await s.waitForTimeout(1500)
      const a = await s.evaluate(() => [document.querySelector('[data-denetim="kadro"]')?.getAttribute('data-kadro-sayfa'), document.querySelector('[data-kadro-ad]')?.textContent])
      await s.waitForTimeout(9000)
      const bs = await s.evaluate(() => [document.querySelector('[data-denetim="kadro"]')?.getAttribute('data-kadro-sayfa'), document.querySelector('[data-kadro-ad]')?.textContent])
      const gecti = a[0] !== bs[0] && a[1] !== bs[1]
      sonuclar.push({ ad: `sayfa otomatik geçiş ${w}x${h}`, gecti, olcum: { once: a, sonra: bs }, eksik: gecti ? [] : [`sayfa değişmedi ${a} -> ${bs}`] })
      console.log(gecti ? 'GEÇTİ' : 'KALDI', `sayfa otomatik geçiş ${w}x${h}`, JSON.stringify({ a, bs }))
      await s.locator('[data-kadro-sayfalar] button').nth(2).click()
      await s.waitForTimeout(9500)
      const c = await s.evaluate(() => document.querySelector('[data-denetim="kadro"]')?.getAttribute('data-kadro-sayfa'))
      const sabit = c === '3/3'
      sonuclar.push({ ad: `nokta tıklaması sayfayı sabitler ${w}x${h}`, gecti: sabit, olcum: { c }, eksik: sabit ? [] : [`sayfa ${c}`] })
      console.log(sabit ? 'GEÇTİ' : 'KALDI', `nokta tıklaması sayfayı sabitler ${w}x${h}`, c)
    }
    sonuclar.push({ ad: `sayfa hatası yok ${w}x${h}`, gecti: hatalar.length === 0, eksik: hatalar.slice(0, 3) })
    console.log(hatalar.length === 0 ? 'GEÇTİ' : 'KALDI', `sayfa hatası yok ${w}x${h}`, hatalar.slice(0, 2).join(' | '))
    await b.close()
  }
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
