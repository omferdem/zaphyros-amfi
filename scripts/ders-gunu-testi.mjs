#!/usr/bin/env node
// Ders günü senaryoları (v0.98, hoca gözüyle 10 senaryo). Yerel üretim derlemesi + canlı veritabanı; test hocasıyla
// "TEST-BOT Gun" verisi kurar ve siler. DERS SAATİ DIŞINDA koşulur (10. senaryo 251 sanal oyuncu yazar).
// Kullanım: node scripts/ders-gunu-testi.mjs [--senaryo 1,2,5] [--hazir] [--etiket v0.98]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const SECILEN = arg('senaryo', '1,2,3,4,5,6,7,8,9,10').split(',').map(Number)
const ETIKET = arg('etiket', 'v0.98')
const CIKTI = join(KOK, 'denetim', ETIKET, 'ders-gunu')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const PORT = 4195
const BASE = `http://localhost:${PORT}/`
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}

const sonuclar = []
let senaryoNo = 0
function denetle(ad, gecti, not = '') {
  sonuclar.push({ senaryo: senaryoNo, ad, gecti: !!gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', `${senaryoNo}.`, ad, not)
}
/** Uygulamada olmayan bir yol: hata değil, rapora "yok" diye yazılır */
function yok(ad, not) {
  sonuclar.push({ senaryo: senaryoNo, ad, gecti: null, not })
  console.log('YOK  ', `${senaryoNo}.`, ad, not)
}

async function temizle() {
  const kalan = []
  const { data } = await hoca.from('courses').select('id').like('ad', 'TEST-BOT Gun%')
  for (const d of data ?? []) {
    const { error } = await hoca.from('courses').delete().eq('id', d.id)
    if (error) kalan.push(error.message)
  }
  // İçerikler ada göre aranır: yarıda kesilen koşuda dersi silinmiş, içeriği kalmış olabilir. Dosyalar içerikten önce silinir
  // (içerik silinince yetki kalmaz).
  const { data: icerikler } = await hoca.from('subjects').select('id').like('ad', 'TEST-BOT Gun%')
  for (const i of icerikler ?? []) {
    await dosyalariSil(i.id).catch((e) => kalan.push(e.message))
    const { error } = await hoca.from('subjects').delete().eq('id', i.id)
    if (error) kalan.push(error.message)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-GUN')
  if (kalan.length) console.log('TEMİZLİK EKSİK', kalan.slice(0, 3).join(' | '))
}

const BULMACA_KELIMELERI = ['MUCİZE', 'MERAK', 'KADER', 'ÂLEM', 'DELİL', 'İRADE']
const bekleKosul = async (kosul, ms) => {
  for (const son = Date.now() + ms; Date.now() < son; await bekle(500)) if (await kosul().catch(() => false)) return true
  return false
}
/** Test hocasının bulmaca bölümü: senaryo 62 kurar ve siler */
async function bulmacaBolumunuSil() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('kod', '__etkinlik_bulmaca')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

let tarayici
let girisOturumu
const sayfaHatalari = []
const acikBaglamlar = []
async function sayfaAc(w, h, { girisli = false, indirme = false } = {}) {
  const b = await tarayici.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, acceptDownloads: indirme })
  acikBaglamlar.push(b)
  if (girisli) {
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    await b.addInitScript(
      ([k, v]) => {
        // Film yalıtılmış çerçevede oynar; orada depoya erişilemez
        if (window !== window.top) return
        localStorage.setItem(k, v)
        localStorage.setItem('amfi_oto_ileri', '0')
        localStorage.setItem('amfi_oto_gec', '0')
      },
      [anahtar, JSON.stringify(girisOturumu)],
    )
  }
  const s = await b.newPage()
  s.on('pageerror', (e) => sayfaHatalari.push(`${senaryoNo}: ${e.message}`))
  return s
}

const gorunur = (yer, ms = 10000) =>
  yer
    .first()
    .waitFor({ state: 'visible', timeout: ms })
    .then(() => true)
    .catch(() => false)
const oturumOku = async (id) => tamam(await hoca.from('sessions').select('bitti, yoklama_acik, lesson_id, aktif_adim, soru_durum, aktif_tur').eq('id', id).single())
const yaz = async (id, degisiklik) => tamam(await hoca.from('sessions').update(degisiklik).eq('id', id).select('id'))
const kodAl = async (id) => tamam(await hoca.rpc('ders_kodu', { p_session: id })).kod
const yoklamaSayisi = async (id) => tamam(await hoca.from('attendance').select('student_id').eq('session_id', id)).length

/** Her senaryonun kendi şubesi: 4 öğrenci, 6 soruluk paket, 3 soru adımlı akış, bir oturum */
async function sahneKur(ek, oturumEk = {}) {
  const ders = tamam(await hoca.from('courses').insert({ ad: `TEST-BOT Gun ${ek}`, donem: 'TEST-GUN' }).select('id, subject_id').single())
  tamam(await hoca.from('students').insert([1, 2, 3, 4].map((i) => ({ course_id: ders.id, ogrenci_no: `90${i}`, ad_soyad: `Deneme Öğrenci${i}` }))).select('id'))
  const sorular = tamam(
    await hoca
      .from('questions')
      .insert(Array.from({ length: 6 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Gün sorusu ${i + 1}?`, dogru: `Doğru ${i + 1}`, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 90, ek: { paket: 'Gun' } })))
      .select('id'),
  )
  const akis = tamam(await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Gün Akışı', sira: 0 }).select('id').single())
  const adimlar = tamam(await hoca.from('lesson_steps').insert(sorular.slice(0, 3).map((q, i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: q.id }))).select('id, sira'))
  adimlar.sort((a, b) => a.sira - b.sira)
  const o = tamam(await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: `Gün ${ek}`, yoklama_acik: false, ...oturumEk }).select('id').single())
  return { ders, akis, adimlar, id: o.id }
}

/** Gerçek bir PDF ve (istenirse) sayfa görselleriyle sunum kurar */
async function sunumKur(icerik, ad, metinler, gorselSayisi) {
  const b = await tarayici.newContext({ viewport: { width: 960, height: 540 } })
  const s = await b.newPage()
  const sayfa = (m, i) => `<section style="height:540px;page-break-after:always;padding:48px;box-sizing:border-box;font:32px sans-serif;background:hsl(${i * 37} 60% 90%)"><h1>${m.split('\n')[0]}</h1><p>${m.split('\n')[1] ?? ''}</p></section>`
  await s.setContent(`<body style="margin:0">${metinler.map(sayfa).join('')}</body>`)
  const pdf = await s.pdf({ width: '960px', height: '540px', printBackground: true })
  const p = tamam(await hoca.from('presentations').insert({ subject_id: icerik, ad, sayfa_sayisi: metinler.length, metinler, gorseller_hazir: gorselSayisi > 0 }).select('id').single())
  const yukle = async (kova, yol, govde, contentType) => {
    const { error } = await hoca.storage.from(kova).upload(yol, govde, { contentType, upsert: true })
    if (error) throw error
  }
  await yukle('sunumlar', `${icerik}/${p.id}.pdf`, pdf, 'application/pdf')
  for (let i = 0; i < gorselSayisi; i++) {
    await s.setContent(`<body style="margin:0">${sayfa(metinler[i], i)}</body>`)
    await yukle('slayt-gorselleri', `${icerik}/${p.id}/${i + 1}`, await s.screenshot({ type: 'jpeg', quality: 60 }), 'image/jpeg')
  }
  await b.close()
  return p.id
}
/** İçeriğin denemede yüklenen dosyalarını siler */
async function dosyalariSil(icerik) {
  const pdfler = tamam(await hoca.storage.from('sunumlar').list(icerik, { limit: 100 }))
  if (pdfler.length) await hoca.storage.from('sunumlar').remove(pdfler.map((f) => `${icerik}/${f.name}`))
  for (const k of tamam(await hoca.storage.from('slayt-gorselleri').list(icerik, { limit: 100 }))) {
    const l = tamam(await hoca.storage.from('slayt-gorselleri').list(`${icerik}/${k.name}`, { limit: 200 }))
    if (l.length) await hoca.storage.from('slayt-gorselleri').remove(l.map((f) => `${icerik}/${k.name}/${f.name}`))
  }
}

/** Kumanda isteğiyle oyun başlatır; perde açık olmalı. Gizli oyun akışı yazılana kadar bekler. */
async function oyunBaslat(s, mod, grup = 0) {
  const once = await oturumOku(s.id)
  await yaz(s.id, { kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Gun', mod, adet: 6, zorluk: 'orta', sure: grup, t: Date.now() } })
  for (let i = 0; i < 30; i++) {
    await bekle(500)
    const o = await oturumOku(s.id)
    if (o.lesson_id !== once.lesson_id && o.aktif_adim) return o
  }
  throw new Error(`${mod} oyunu başlamadı`)
}

async function sanalOyuncular(oturum, n, eszamanli = 5) {
  const cihazlar = Array.from({ length: n }, () => randomUUID())
  let katilan = 0
  for (let i = 0; i < n; i += eszamanli) {
    await Promise.all(
      cihazlar.slice(i, i + eszamanli).map(async (c, k) => {
        const { data, error } = await anon.rpc('takma_ad_al', { p_session: oturum, p_cihaz: c, p_ad: `Sanal ${i + k + 1}` })
        if (!error && !data?.hata) katilan++
      }),
    )
  }
  return { cihazlar, katilan }
}
async function sanalCevaplar(oturum, cihazlar, eszamanli = 5) {
  const dogru = (await anon.rpc('test_dogru_index', { p_session: oturum })).data?.dogru_index ?? 0
  let kabul = 0
  const sonHata = []
  for (let i = 0; i < cihazlar.length; i += eszamanli) {
    await Promise.all(
      cihazlar.slice(i, i + eszamanli).map(async (c, k) => {
        const { data, error } = await anon.rpc('cevap_ver', { p_session: oturum, p_cihaz: c, p_secim: (i + k) % 3 ? dogru : (dogru + 1) % 4 })
        if (!error && !data?.hata) kabul++
        else sonHata[0] = error?.message ?? data?.hata
      }),
    )
  }
  return { kabul, hata: sonHata[0] }
}

/** Telefon: ders koduyla ve öğrenci numarasıyla girer */
async function telefonKatil(kod, no) {
  const t = await sayfaAc(390, 844)
  await t.goto(`${BASE}#/katil?kod=${kod}`)
  const kutu = t.getByPlaceholder('Öğrenci numarası')
  await kutu.waitFor({ timeout: 15000 })
  await kutu.fill(no)
  await t.getByRole('button', { name: 'Katıl', exact: true }).click()
  await t.getByText('olarak girdin').first().waitFor({ timeout: 15000 })
  return t
}
const gizle = (s, gizli) =>
  s.evaluate((g) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (g ? 'hidden' : 'visible') })
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => g })
    document.dispatchEvent(new Event('visibilitychange'))
  }, gizli)

const SENARYOLAR = {
  // 17 yalnız istenince koşar (--senaryo 17): duraklatma; perde, telefon, kumanda ve quiz
  async 17() {
    const s = await sahneKur('17')
    const tel = await telefonKatil(await kodAl(s.id), '901')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    const sayac = tel.locator('span', { hasText: /^\d+s$/ }).first()
    await sayac.waitFor({ timeout: 20000 })
    await perde.getByText('Gün sorusu 1?').first().waitFor({ timeout: 20000 })
    await bekle(2000)
    await perde.keyboard.press('p')
    denetle('P tuşu perdede duraklatır', await gorunur(perde.locator('[data-denetim="duraklatildi"]')))
    denetle('telefonda "Hocan duraklattı" yazar', await gorunur(tel.locator('[data-denetim="duraklatildi"]'), 15000))
    await bekle(1000)
    const ilk = await sayac.textContent()
    await bekle(3500)
    denetle('telefon sayacı durur', (await sayac.textContent()) === ilk, ilk)
    denetle('duraklamada şıklar kapalıdır', (await tel.locator('button:has-text("Doğru 1")').first().isDisabled()))
    await perde.screenshot({ path: join(CIKTI, '17-perde-duraklatildi.png') })
    await tel.screenshot({ path: join(CIKTI, '17-telefon-duraklatildi.png') })

    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const kumanda = await sayfaAc(390, 844)
    await kumanda.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    const dugme = kumanda.locator('[data-denetim="kumanda-duraklat"]')
    await dugme.waitFor({ timeout: 15000 })
    await dugme.click()
    await perde.locator('[data-denetim="duraklatildi"]').waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {})
    denetle('kumandadan Devam perdeyi sürdürür', (await perde.locator('[data-denetim="duraklatildi"]').count()) === 0)
    await tel.locator('[data-denetim="duraklatildi"]').waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {})
    await bekle(3000)
    denetle('devam edince telefon sayacı akar', (await sayac.textContent()) !== ilk)
    await tel.locator('button:has-text("Doğru 1")').first().click()
    await bekle(2000)
    const cevap = tamam(await hoca.from('responses').select('cihaz_id').eq('session_id', s.id))
    denetle('devam edince cevap alınır', cevap.length === 1)

    // Kalan süreden uzun duraklama soruyu kapatmaz
    await yaz(s.id, { aktif_adim: s.adimlar[1].id })
    // 20 saniye kalsın: sayfa yavaş yüklense de duraklatma süre bitmeden yetişir
    await yaz(s.id, { soru_basladi: new Date(Date.now() - 70000).toISOString() })
    await perde.reload()
    await perde.getByText('Gün sorusu 2?').first().waitFor({ timeout: 20000 })
    await bekle(1500)
    await perde.keyboard.press('p')
    await bekle(2000)
    const duraklarken = tamam(await hoca.from('sessions').select('soru_durum, duraklatildi').eq('id', s.id).single())
    await bekle(24000)
    const beklerken = tamam(await hoca.from('sessions').select('soru_durum, duraklatildi').eq('id', s.id).single())
    await perde.keyboard.press('p')
    await bekle(1500)
    const sonra = tamam(await hoca.from('sessions').select('soru_durum, duraklatildi').eq('id', s.id).single())
    denetle('kalan süreden uzun duraklama soruyu kapatmaz', !!duraklarken.duraklatildi && beklerken.soru_durum === 'acik' && sonra.soru_durum === 'acik' && !sonra.duraklatildi, JSON.stringify({ duraklarken, beklerken, sonra }))

    // Quiz
    await yaz(s.id, { aktif_adim: null })
    const sorular = tamam(await hoca.from('questions').select('id').eq('subject_id', s.ders.subject_id))
    tamam(await hoca.rpc('quiz_olustur', { p_course: s.ders.id, p_baslik: 'Durak quizi', p_sure_dk: 5, p_sorular: sorular.map((q) => q.id), p_sonuc_ogrenciye: false }))
    const quiz = tamam(await hoca.from('quizzes').select('id, kod').eq('course_id', s.ders.id).single())
    const q = await sayfaAc(390, 844)
    await q.goto(`${BASE}#/quiz?k=${quiz.kod}`)
    await q.getByRole('textbox').fill('902')
    await q.getByRole('button', { name: /Quize başla/ }).click()
    const qsayac = q.locator('header span', { hasText: /^\d+:\d\d$/ })
    await qsayac.waitFor({ timeout: 20000 })
    await bekle(2500)
    await kumanda.reload()
    await dugme.waitFor({ timeout: 15000 })
    await dugme.click()
    denetle('quiz ekranında "Hocan duraklattı" yazar', await gorunur(q.locator('[data-denetim="duraklatildi"]'), 15000))
    await bekle(3000)
    const qilk = await qsayac.textContent()
    await bekle(3500)
    denetle('quiz süresi durur', (await qsayac.textContent()) === qilk, qilk)
    await q.screenshot({ path: join(CIKTI, '17-quiz-duraklatildi.png') })
    await bekle(500)
    await dugme.click()
    await q.locator('[data-denetim="duraklatildi"]').waitFor({ state: 'hidden', timeout: 20000 }).catch(() => {})
    await bekle(3000)
    denetle('quiz devam eder', (await q.locator('[data-denetim="duraklatildi"]').count()) === 0 && (await qsayac.textContent()) !== qilk)
  },

  // 16 yalnız istenince koşar (--senaryo 16): yoklamasız derste oyun önce kod ve karekodlu lobiyle açılır
  async 16() {
    const s = await sahneKur('16')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(2500)
    await yaz(s.id, { kumanda_istek: { tur: 'kahoot', paket: 'Gun', mod: 'zombi', adet: 6, zorluk: 'orta', sure: 0, t: Date.now() } })
    await perde.getByRole('button', { name: /Başlat/ }).first().waitFor({ timeout: 20000 })
    await bekle(1500)
    denetle('ders lobisinde karekod ve kod görünür', await gorunur(perde.locator('[data-denetim="lobi-kod"] img')))
    denetle('lobide soru henüz açılmaz', !(await oturumOku(s.id)).aktif_adim)
    const kod = await kodAl(s.id)
    await telefonKatil(kod, '901')
    denetle('katılan öğrenci lobide görünür', await gorunur(perde.getByText('1 öğrenci katıldı'), 20000))
    denetle('katılan öğrenci lobide yüzü ve takma adıyla görünür', await gorunur(perde.locator('li [data-avatar]').first(), 15000))
    await perde.screenshot({ path: join(CIKTI, '16-ders-lobisi.png') })
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const kumanda = await sayfaAc(390, 844)
    await kumanda.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    const sonraki = kumanda.getByRole('button', { name: 'Sonraki ▶' })
    await sonraki.waitFor({ timeout: 15000 })
    await bekle(1500)
    await sonraki.click()
    await perde.getByRole('button', { name: /Başlat/ }).first().waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {})
    denetle('kumandadan Sonraki lobiden oyuna geçirir', !!(await oturumOku(s.id)).aktif_adim && (await perde.locator('[data-denetim="lobi-kod"]').count()) === 0)
  },

  // 15 yalnız istenince koşar (--senaryo 15): kalp gelince hocanın sevinmesi
  async 15() {
    const s = await sahneKur('15')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    const hoca_ = perde.locator('[data-hoca]')
    await hoca_.waitFor({ timeout: 15000 })
    await bekle(3000)
    const kanal = anon.channel(`tepki:${s.id}`)
    const kalp = (k) => kanal.httpSend('tepki', { e: '❤️', k })
    const durum = () => hoca_.getAttribute('data-hoca')
    const kare = async (ad) => {
      const k = await perde.evaluate(() => ({ w: innerWidth, h: innerHeight }))
      const r = await hoca_.boundingBox()
      await perde.screenshot({ path: join(CIKTI, ad), clip: { x: Math.max(0, k.w - 460), y: Math.max(0, r.y + r.height - 320), width: 460, height: 340 } })
    }
    await kare('15-sakin.png')
    await kalp('a')
    await perde.locator('[data-hoca="gulumse"]').waitFor({ timeout: 5000 }).catch(() => {})
    denetle('ilk kalpte hoca sevinir', (await durum()) === 'gulumse', await durum())
    await bekle(700)
    await kare('15-gulumse.png')
    await kalp('b')
    await kalp('c')
    await perde.locator('[data-hoca="ziplar"]').waitFor({ timeout: 5000 }).catch(() => {})
    denetle('üç kalpte coşar', (await durum()) === 'ziplar', await durum())
    await bekle(600)
    for (let i = 0; i < 6; i++) {
      await kare(`15-ziplar-${i}.png`)
      await bekle(190)
    }
    const patladi = await perde.locator('.hoca-kalpler').waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false)
    await bekle(300)
    await kare('15-patlama.png')
    denetle('kalp hocaya varınca etrafa kalp saçılır ve sevinç sürüyordur', patladi && (await durum()) !== 'sakin')
    await bekle(8000)
    denetle('sonra sakinleşir', (await durum()) === 'sakin', await durum())

    for (const [e, hal] of [['👏', 'selam'], ['🤔', 'dusun'], ['😂', 'gul'], ['😮', 'saskin'], ['👍', 'onay']]) {
      await kanal.httpSend('tepki', { e, k: `t-${hal}` })
      const oldu = await perde.locator(`[data-hoca="${hal}"]`).waitFor({ timeout: 5000 }).then(() => true, () => false)
      denetle(`${e} gelince hoca karşılık verir (${hal})`, oldu)
      await bekle(600)
      await kare(`15-${hal}.png`)
      await perde.locator('[data-hoca="sakin"]').waitFor({ timeout: 5000 }).catch(() => {})
    }

    // Ellinci kalp: sayaç 47'den başlatılır, üç gerçek kalp yollanır. Soru süresi işlerken sahne açılmaz.
    await perde.evaluate((id) => localStorage.setItem(`zapedu_kalp_${id}`, '47'), s.id)
    await perde.reload()
    await hoca_.waitFor({ timeout: 15000 })
    await bekle(3000)
    for (const k of ['y1', 'y2', 'y3']) await kalp(k)
    await bekle(7000)
    const cicek = perde.locator('[data-denetim="cicek"]')
    denetle('soru açıkken çiçek sahnesi bekler', (await cicek.count()) === 0)
    await yaz(s.id, { soru_durum: 'sonuc' })
    const acildi = await cicek.waitFor({ timeout: 12000 }).then(() => true, () => false)
    denetle('50. kalpte hoca ortada çiçek sunar', acildi)
    for (const [i, ms] of [600, 1800, 1500, 2000].entries()) {
      await bekle(ms)
      await perde.screenshot({ path: join(CIKTI, `15-cicek-${i}.png`) })
    }
    await bekle(7000)
    denetle('sahne kendiliğinden kapanır, küçük hoca döner', (await cicek.count()) === 0 && (await hoca_.count()) === 1)
    await perde.reload()
    await hoca_.waitFor({ timeout: 15000 })
    await bekle(8000)
    denetle('aynı derste ikinci kez açılmaz', (await cicek.count()) === 0)

    // Oyun ekranında da sevinen hoca öndedir
    await perde.setViewportSize({ width: 1024, height: 768 })
    await oyunBaslat(s, 'halat')
    await bekle(5000)
    for (const k of ['o1', 'o2', 'o3']) await kalp(k)
    await perde.locator('[data-hoca="ziplar"]').waitFor({ timeout: 5000 }).catch(() => {})
    await bekle(900)
    denetle('oyun sırasında sevinen hoca öne çıkar', (await hoca_.evaluate((el) => getComputedStyle(el).zIndex)) === '46')
    await perde.screenshot({ path: join(CIKTI, '15-oyunda.png') })
  },

  // 14 yalnız istenince koşar (--senaryo 14): takımlı okçulukta takım puanı üye başı yetenek + soru
  async 14() {
    const s = await sahneKur('14')
    const perde = await sayfaAc(1920, 1080, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const o = await oyunBaslat(s, 'okculuk', 2)
    const adimlar = tamam(await hoca.from('lesson_steps').select('id, sira').eq('lesson_id', o.lesson_id).order('sira'))
    const { cihazlar } = await sanalOyuncular(s.id, 5)
    // 1. takım 2 kişi, 2. takım 3 kişi: üye başı hesabı eşit olmayan takımlarda da denensin
    for (const [i, c] of cihazlar.entries()) await anon.rpc('takim_sec', { p_session: s.id, p_cihaz: c, p_takim: i < 2 ? 1 : 2 })
    for (let i = 0; i < 2; i++) {
      if (i > 0) await yaz(s.id, { aktif_adim: adimlar[i].id })
      await bekle(1200)
      const dogru = (await anon.rpc('test_dogru_index', { p_session: s.id })).data?.dogru_index ?? 0
      const bilenler = [cihazlar[0], cihazlar[2], cihazlar[3]]
      await Promise.all(cihazlar.map((c) => anon.rpc('cevap_ver', { p_session: s.id, p_cihaz: c, p_secim: bilenler.includes(c) ? dogru : (dogru + 1) % 4 })))
      await yaz(s.id, { soru_durum: 'sonuc' })
      for (const c of bilenler) await anon.rpc('hedef_baslat', { p_session: s.id, p_cihaz: c })
      await bekle(1500)
      for (const [k, c] of bilenler.entries()) await anon.rpc('hedef_at', { p_session: s.id, p_cihaz: c, p_ms: 600 + k * 400 + i * 150 })
      await bekle(1500)
    }
    await bekle(8000)
    const soru = tamam(await hoca.rpc('takim_goster', { p_session: s.id, p_anahtar: null })).takimlar
    const atis = tamam(await hoca.rpc('hedef_goster', { p_session: s.id, p_anahtar: null }))
    const beklenen = Object.fromEntries(soru.map((t) => [t.takim, Math.round((t.puan + atis.oyuncular.filter((p) => p.takim === t.takim).reduce((a, p) => a + Math.min(p.atis * 500, Math.round(p.puan * 5)), 0)) / t.uye)]))
    const baslik = await gorunur(perde.getByText('Takım puanı: üye başı yetenek + soru').first())
    denetle('sahnede takım puanının ne olduğu yazar', baslik)
    const tablo = {}
    for (const t of [1, 2]) tablo[t] = Number((await perde.locator(`[data-denetim="enerji"] [data-takim="${t}"] span`).last().innerText()).trim())
    denetle('yan tabloda takım toplamı üye başı yetenek + soru', tablo[1] === beklenen[1] && tablo[2] === beklenen[2], `tablo ${JSON.stringify(tablo)} beklenen ${JSON.stringify(beklenen)}`)
    await perde.screenshot({ path: join(CIKTI, '14-sahne.png') })
    await perde.getByRole('button', { name: 'Oyunu bitir' }).click()
    await bekle(11000)
    const satirlar = await perde.locator('li', { hasText: 'üye başı yetenek + soru' }).allInnerTexts()
    const finalde = satirlar.map((x) => Number(/yetenek \+ soru\s*(\d+)/.exec(x)?.[1]))
    const sirali = Object.values(beklenen).sort((a, b) => b - a)
    denetle('finalde takımlar yetenek + soru ile sıralanır', JSON.stringify(finalde) === JSON.stringify(sirali), satirlar.join(' | ').replace(/\n/g, ' '))
    await perde.screenshot({ path: join(CIKTI, '14-final.png') })
  },

  // 13 yalnız istenince koşar (--senaryo 13): klavye ve sunum kumandası tuşları
  async 13() {
    const s = await sahneKur('13')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await perde.getByText('Gün sorusu 1?').first().waitFor({ timeout: 15000 })
    const nerede = async () => {
      await bekle(1200)
      const o = await oturumOku(s.id)
      return s.adimlar.findIndex((a) => a.id === o.aktif_adim) + 1
    }
    for (const [tus, beklenen] of [['ArrowRight', 2], ['ArrowLeft', 1], ['PageDown', 2], ['PageUp', 1], ['Space', 2], ['ArrowLeft', 1]]) {
      await perde.keyboard.press(tus)
      const n = await nerede()
      denetle(`${tus} ${beklenen}. adıma götürür`, n === beklenen, `adım ${n}`)
    }

    // Videoya tıkladıktan sonra da tuşlar çalışır
    const video = tamam(await hoca.from('lesson_steps').insert({ lesson_id: s.akis.id, sira: 10, tur: 'video', ayar: { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', baslik: 'Deneme videosu' } }).select('id').single())
    await perde.reload()
    await yaz(s.id, { aktif_adim: video.id })
    const cerceve = perde.locator('iframe[title="Deneme videosu"]')
    await cerceve.waitFor({ timeout: 15000 })
    await bekle(2500)
    await cerceve.click({ position: { x: 40, y: 40 } })
    await bekle(1500)
    await perde.keyboard.press('PageUp')
    await bekle(1500)
    const o = await oturumOku(s.id)
    denetle('videoya tıkladıktan sonra kumanda çalışır', o.aktif_adim === s.adimlar[2].id)

    // Oyun lobisinde "ileri" oyundan çıkarmaz
    await yaz(s.id, { kumanda_istek: { tur: 'kahoot', paket: 'Gun', mod: 'zombi', adet: 6, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } })
    await perde.getByRole('button', { name: /Başlat/ }).first().waitFor({ timeout: 20000 })
    const once = await oturumOku(s.id)
    await perde.locator('body').press('PageDown')
    await perde.keyboard.press('ArrowRight')
    await bekle(2500)
    const sonra = await oturumOku(s.id)
    denetle('oyun lobisinde ileri tuşu oyundan çıkarmaz', sonra.lesson_id === once.lesson_id && sonra.aktif_tur === once.aktif_tur && sonra.aktif_adim === once.aktif_adim)

    // Demo / provada da kumanda tuşları çalışır
    await perde.goto(`${BASE}#/panel/akis/${s.akis.id}/onizle`)
    const onizleme = perde.frameLocator('iframe[data-cerceve="perde"]')
    await onizleme.getByText('Gün sorusu 1?').first().waitFor({ timeout: 30000 })
    await bekle(3000)
    for (const [tus, soru] of [['PageDown', 2], ['PageUp', 1], ['ArrowDown', 2], ['ArrowUp', 1]]) {
      await perde.keyboard.press(tus)
      const gorundu = await onizleme.getByText(`Gün sorusu ${soru}?`).first().waitFor({ timeout: 8000 }).then(() => true, () => false)
      denetle(`provada ${tus} ${soru}. adıma götürür`, gorundu)
    }
  },

  // 12 yalnız istenince koşar (--senaryo 12): hazırlık kontrolü, soru başı 3-2-1, FİNAL, lider bandı, final gerilimi, ses varsayılanı
  async 12() {
    const s = await sahneKur('12')
    const donem = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single()).term_id
    const panel = await sayfaAc(1366, 768, { girisli: true })
    await panel.addInitScript((d) => localStorage.setItem('amfi_secili_donem', d), donem)
    await panel.goto(`${BASE}#/panel`)
    await panel.getByRole('button', { name: /Hazırlık kontrolü/ }).click({ timeout: 15000 })
    const genel = panel.locator('[data-genel]')
    await genel.waitFor({ timeout: 20000 })
    const metin = await panel.locator('[data-denetim="hazirlik"]').innerText()
    denetle('hazırlık kontrolü: sunucu ve canlı bağlantı tamam, öğrenci ve paket sayılır', (await genel.getAttribute('data-genel')) !== 'kirmizi' && metin.includes('4 öğrenci, 1 soru paketi') && /kodu \d{6}/.test(metin), metin.replace(/\n/g, ' | ').slice(0, 400))
    denetle('yeni tarayıcıda ses ve müzik kapalı', metin.includes('Ses ve müzik kapalı'))
    await panel.screenshot({ path: join(CIKTI, '12-hazirlik.png') })

    await panel.goto(`${BASE}#/panel`)
    await panel.reload()
    const araclar = panel.locator('[data-denetim="araclar-dugmesi"]')
    await araclar.click({ timeout: 15000 })
    await panel.getByRole('button', { name: /Demo \/ prova/ }).click({ timeout: 15000 })
    const secici = panel.locator('[data-denetim="demo-secici"]')
    const akisBagi = secici.locator(`a[href*="${s.akis.id}"]`)
    denetle('ana sayfada "Demo / prova" içerik akışlarını listeler', await gorunur(akisBagi))
    await akisBagi.scrollIntoViewIfNeeded()
    await panel.screenshot({ path: join(CIKTI, '12-demo-secici.png') })
    await akisBagi.click()
    denetle('seçilen akış önizlemede açılır (oyunları izle ve adım listesi)', (await gorunur(panel.getByRole('button', { name: /Oyunları izle/ }))) && (await gorunur(panel.locator('[data-denetim="prova-adimlari"]'))))
    await panel.getByRole('button', { name: /Oyunları izle/ }).click()
    await panel.locator('[data-denetim="prova-kapat"]').waitFor({ timeout: 10000 })
    await bekle(1500)
    denetle('hızlı provada sahnenin "Küçült" düğmesi görünmez', (await panel.getByRole('button', { name: 'Küçült' }).count()) === 0)
    await panel.screenshot({ path: join(CIKTI, '12-oyun-izle.png') })
    await panel.keyboard.press('Escape')
    await bekle(1000)
    denetle('Esc yalnız provayı kapatır, önizlemede kalınır', (await panel.locator('[data-denetim="prova-kapat"]').count()) === 0 && (await gorunur(panel.locator('[data-denetim="prova-adimlari"]'), 3000)))
    await panel.screenshot({ path: join(CIKTI, '12-demo-onizleme.png') })
    await panel.getByRole('link', { name: '← Ana sayfa' }).click()
    denetle('önizlemeden ana sayfaya dönülür', await gorunur(araclar))

    const perde = await sayfaAc(1920, 1080, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const telefon = await telefonKatil(await kodAl(s.id), '901')
    const o = await oyunBaslat(s, 'roket')
    denetle('soru açılınca 3-2-1 çıkar', await gorunur(perde.locator('[data-soru-basi] b').first().locator('xpath=..'), 8000) || (await perde.locator('[data-soru-basi]').count()) > 0)
    const adimlar = tamam(await hoca.from('lesson_steps').select('id, sira').eq('lesson_id', o.lesson_id).order('sira'))
    const { cihazlar } = await sanalOyuncular(s.id, 13)
    // Gerçek bir telefon da oyuna girer; cevapları sanal oyuncularla birlikte gider
    cihazlar.push(await telefon.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => /cihaz/i.test(k)))))
    let bant = ''
    let final = false
    for (let i = 0; i < adimlar.length; i++) {
      if (i > 0) await yaz(s.id, { aktif_adim: adimlar[i].id })
      if (i === adimlar.length - 1) {
        // Perde soruyu en geç bir sonraki yoklamada (2 sn) görür; sabit süre yerine öğenin gelmesi beklenir
        final = await perde.locator('.soru-basi-final').waitFor({ state: 'attached', timeout: 6000 }).then(() => true, () => false)
        await bekle(2000)
        await perde.screenshot({ path: join(CIKTI, '12-final-soru.png') })
      } else await bekle(1200)
      // İlk soruda yalnız 1. oyuncu, sonrakilerde yalnız 2. oyuncu bilir: lider el değiştirir
      const dogru = (await anon.rpc('test_dogru_index', { p_session: s.id })).data?.dogru_index ?? 0
      const bilen = i === 0 ? 0 : 1
      await Promise.all(cihazlar.map((c, k) => anon.rpc('cevap_ver', { p_session: s.id, p_cihaz: c, p_secim: k === bilen ? dogru : (dogru + 1) % 4 })))
      await yaz(s.id, { soru_durum: 'sonuc' })
      // Bilen oyuncu turbo da atar; atış anı sorudan soruya değişir ki en az biri yeşile denk gelsin
      const hak = (await anon.rpc('beceri_baslat', { p_session: s.id, p_cihaz: cihazlar[bilen] })).data
      await bekle(1700)
      const atis = (await anon.rpc('beceri_at', { p_session: s.id, p_adim: hak?.adim ?? adimlar[i].id, p_cihaz: cihazlar[bilen], p_ms: 250 + i * 270, p_otomatik: false })).data
      console.log('      turbo', i + 1, atis?.guc ?? JSON.stringify(atis))
      if (i < adimlar.length - 1 && !bant) {
        const b = perde.getByText('oyunda öne geçti')
        if (await gorunur(b, 3500)) {
          bant = await b.first().innerText()
          await perde.screenshot({ path: join(CIKTI, '12-lider.png') })
        }
      } else if (i < adimlar.length - 1) await bekle(1500)
    }
    denetle('lider değişince bant çıkar', bant, bant)
    denetle('son soruda FİNAL yazısı çıkar', final)
    const gerilim = await gorunur(perde.locator('[data-final-gerilim]'), 20000)
    denetle('podyumdan önce gerilim anı çıkar', gerilim)
    await bekle(10000)
    denetle('gerilim kalkar, podyum görünür', (await perde.locator('[data-final-gerilim]').count()) === 0 && (await gorunur(perde.getByRole('heading', { name: 'Final' }))))
    await perde.screenshot({ path: join(CIKTI, '12-podyum.png') })
    denetle('podyumda yetenek + soru toplamı yazar', (await perde.locator('[data-toplam-puan]').count()) > 0)
    denetle('iki ayrı sıralama var', (await perde.locator('[data-final-liste="soru"]').count()) === 1 && (await perde.locator('[data-final-liste="toplam"]').count()) === 1)
    const telefonda = await gorunur(telefon.getByText('soru puanı').first(), 10000)
    await bekle(5000)
    await telefon.screenshot({ path: join(CIKTI, '12-telefon-final.png') })
    const telefonMetni = await telefon.locator('body').innerText()
    const satirlar = () => perde.locator('[data-final-liste="soru"] [data-final-satir]').count()
    const ilkOn = await satirlar()
    denetle('finalde sıralamanın ilk onu görünür', ilkOn === 10, `${ilkOn} satır`)
    const birinci = await perde.locator('[data-final-liste="toplam"] [data-final-satir]').first().innerText()
    const [, soruPuani, yetenek] = /(\d+) \+ (\d+)/.exec(birinci) ?? []
    denetle('turbo puanı toplamda soru puanına eklenir', Number(yetenek) > 0 && birinci.includes(String(Number(soruPuani) + Number(yetenek))), birinci.replace(/\n/g, ' '))
    await perde.getByRole('button', { name: /Tümünü göster/ }).click()
    const tumu = await satirlar()
    denetle('"Tümünü göster" herkesi gösterir', tumu === 14 && (await perde.locator('[data-final-liste="toplam"] [data-final-satir]').count()) === 14, `${tumu} satır`)
    await perde.locator('[data-final-liste="soru"]').scrollIntoViewIfNeeded()
    await perde.screenshot({ path: join(CIKTI, '12-tumu.png') })
    await perde.setViewportSize({ width: 1366, height: 768 })
    const dugme = await perde.getByRole('button', { name: 'Tamam' }).boundingBox()
    denetle('1366x768: uzun listede "Tamam" ekranda kalır', !!dugme && dugme.y + dugme.height <= 768, `alt kenar ${Math.round((dugme?.y ?? 0) + (dugme?.height ?? 0))}`)
    await perde.screenshot({ path: join(CIKTI, '12-tumu-1366.png') })
    await perde.getByRole('button', { name: 'Tamam' }).click()
    await bekle(15000)
    denetle('kapatılan final kendiliğinden geri gelmez', (await perde.getByRole('heading', { name: 'Final' }).count()) === 0)
    await perde.screenshot({ path: join(CIKTI, '12-kapandi.png') })
    denetle('telefonda sıra yetenek + soru toplamına göre yazar', telefonda && /Yetenek \+ Soru/.test(telefonMetni), telefonMetni.replace(/\n/g, ' | ').slice(0, 300))
  },

  // 11 yalnız istenince koşar (--senaryo 11): perdenin sunucuya kaç istek attığı. Sanal öğrenci yazmaz.
  async 11() {
    const s = await sahneKur('11', { yoklama_acik: true, lesson_id: null })
    const perde = await sayfaAc(1920, 1080, { girisli: true })
    let sayim = null
    perde.on('request', (r) => {
      if (!sayim || !r.url().startsWith(AYAR.supabaseUrl) || r.method() === 'OPTIONS') return
      const ad = new URL(r.url()).pathname.split('/v1/').pop()
      sayim[ad] = (sayim[ad] ?? 0) + 1
    })
    const olc = async (baslik) => {
      await bekle(5000)
      sayim = {}
      await bekle(60000)
      const toplam = Object.values(sayim).reduce((a, b) => a + b, 0)
      console.log('YÜK', baslik, toplam, JSON.stringify(sayim))
      sayim = null
    }
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await olc('yoklama ekranı')
    await yaz(s.id, { yoklama_acik: false })
    await oyunBaslat(s, 'roket')
    await olc('roket oyunu, soru açık')
    await yaz(s.id, { soru_durum: 'sonuc' })
    await olc('roket oyunu, sonuç açık')
    denetle('yük ölçümü alındı', true)
  },

  async 1() {
    const s = await sahneKur('1', { yoklama_acik: true, lesson_id: null })
    const perde = await sayfaAc(1920, 1080, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    const qr = perde.locator('img[alt="Yoklama QR kodu"]').locator('visible=true').first()
    await qr.waitFor({ timeout: 15000 })
    const ilk = await qr.getAttribute('src')
    await bekle(8000)
    denetle('karekod 8 sn içinde değişti (pencere 6 sn)', ilk !== (await qr.getAttribute('src')))
    await yaz(s.id, { yoklama_acik: false })
    const t = await telefonKatil(await kodAl(s.id), '901')
    await bekle(1500)
    denetle('yoklama kapalıyken kodla gelen derse girer', await gorunur(t.getByText('olarak girdin')))
    denetle('kodla gelen yoklamaya yazılmaz', (await yoklamaSayisi(s.id)) === 0)
  },

  async 2() {
    const s = await sahneKur('2', { yoklama_acik: true })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    await perde.reload()
    denetle('lobi (yoklama ekranı) yenilenince karekod görünür', await gorunur(perde.locator('img[alt="Yoklama QR kodu"]')))

    await yaz(s.id, { yoklama_acik: false, aktif_adim: s.adimlar[0].id })
    await bekle(2000)
    await perde.reload()
    let o = (await bekle(3000), await oturumOku(s.id))
    denetle('soru ortasında yenileme: aynı soru, süre sürüyor', (await gorunur(perde.getByText('Gün sorusu 1?'))) && o.aktif_adim === s.adimlar[0].id && o.soru_durum !== 'sonuc')

    await yaz(s.id, { soru_durum: 'sonuc' })
    await bekle(2000)
    await perde.reload()
    o = (await bekle(3000), await oturumOku(s.id))
    denetle('sonuç ekranında yenileme: sonuç açık kalır', (await gorunur(perde.getByText('✓'))) && o.soru_durum === 'sonuc')

    await oyunBaslat(s, 'roket')
    await bekle(3000)
    await perde.reload()
    await bekle(4000)
    const sahne = perde.locator('[data-denetim="sahne"]')
    denetle('oyun başında (oyuncu yok) yenileme: boş pist tam ekran açılmaz', (await sahne.count()) === 0)

    const { cihazlar } = await sanalOyuncular(s.id, 6)
    await sanalCevaplar(s.id, cihazlar)
    await yaz(s.id, { soru_durum: 'sonuc' })
    denetle('oyuncu gelince büyük sahne açılır', await gorunur(sahne, 15000))
    await perde.reload()
    denetle('oyun ortasında yenileme: sahne geri gelir', await gorunur(sahne, 15000))
    denetle('oyun modunda "Küçült" düğmesi görünmez', (await perde.getByRole('button', { name: 'Küçült' }).count()) === 0)

    await perde.getByRole('button', { name: 'Oyunu bitir' }).click()
    const podyum = perde.locator('[data-final-liste="soru"]')
    denetle('oyun bitirilince podyum açılır', await gorunur(podyum, 20000))
    await perde.screenshot({ path: join(CIKTI, '2-oyun-sonu.png') })
    const tamamKutu = await perde.getByRole('button', { name: 'Tamam' }).boundingBox()
    denetle('1366x768: podyumda "Tamam" düğmesi ekranda', !!tamamKutu && tamamKutu.y + tamamKutu.height <= 768, `alt kenar ${Math.round((tamamKutu?.y ?? 0) + (tamamKutu?.height ?? 0))}`)
    await perde.reload()
    denetle('oyun sonunda yenileme: podyum geri gelir', await gorunur(podyum, 20000))
    await perde.screenshot({ path: join(CIKTI, '2-oyun-sonu-yenileme.png') })
    o = await oturumOku(s.id)
    denetle('oyun sonunda yenileme: oyun durumu korunur', o.lesson_id !== s.akis.id)
  },

  async 3() {
    const s = await sahneKur('3')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const t = await telefonKatil(await kodAl(s.id), '901')
    const oyun = await oyunBaslat(s, 'ejderha')
    denetle('telefon soruyu görür', await gorunur(t.getByRole('radio'), 15000))
    await gizle(t, true)
    await t.context().setOffline(true)
    const adimlar = tamam(await hoca.from('lesson_steps').select('id, sira').eq('lesson_id', oyun.lesson_id).order('sira'))
    const sira = adimlar.findIndex((a) => a.id === oyun.aktif_adim)
    await yaz(s.id, { aktif_adim: adimlar[sira + 1].id, soru_durum: 'acik' })
    await bekle(5000)
    await t.context().setOffline(false)
    await gizle(t, false)
    const soruMetni = tamam(await hoca.from('lesson_steps').select('questions(soru)').eq('id', adimlar[sira + 1].id).single()).questions.soru
    denetle('kilit / sekme dönüşünde telefon güncel soruyu gösterir', soruMetni && (await gorunur(t.getByText(soruMetni), 20000)), soruMetni)
    await t.getByRole('radio').filter({ hasText: 'Doğru' }).first().click()
    await bekle(1500)
    await yaz(s.id, { soru_durum: 'sonuc' })
    const atis = t.locator('[data-denetim="ejderha-atis"]')
    denetle('doğru cevaptan sonra beceri (atış) ekranı açılır', await gorunur(atis, 20000))
    denetle('telefonun üst şeridinde puan ve doğru sayısı yazar', await gorunur(t.locator('[data-denetim="telefon-enerji"]').getByText(/puan · \d+ doğru/), 15000))
    await t.screenshot({ path: join(CIKTI, '3-telefon.png') })
    await gizle(t, true)
    await bekle(2000)
    await gizle(t, false)
    denetle('sekme dönüşünde atış ekranı ya da sonucu durur', await gorunur(t.locator('[data-denetim^="ejderha-"], [data-denetim^="atis-"]')))
    await t.reload()
    const geri = t.locator('[data-denetim^="ejderha-"], [data-denetim^="atis-"]')
    denetle('telefon yenilenince beceri aşaması doğru durumda döner', await gorunur(geri, 20000), await geri.first().getAttribute('data-denetim').catch(() => ''))
  },

  // 19: anasayfadaki "Ders" bölümü: yoklamasız, kodla girilen slaytlı ders eklenir ve başlatılır
  async 19() {
    const s = await sahneKur('19')
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel`)
    const kart = p.locator('a[href$="/panel/etkinlik/ders"]')
    denetle('anasayfada Ders kartı var', await gorunur(kart, 20000))
    await p.screenshot({ path: join(CIKTI, '19-panel.png') })
    await kart.click()
    await p.getByPlaceholder(/Yeni ders adı/).fill('Açık ders denemesi')
    await p.getByRole('button', { name: '+ Ders ekle' }).click()
    denetle('ders satırı eklenir', await gorunur(p.getByLabel('Etkinlik adı').first(), 15000))
    denetle('slayt akışı bağlantısı görünür', await gorunur(p.getByRole('link', { name: /Akışı düzenle/ }), 10000))
    await p.screenshot({ path: join(CIKTI, '19-ders-bolumu.png') })
    await p.getByRole('button', { name: /▶ Başlat/ }).first().click()
    await p.getByRole('button', { name: 'Açık etkinliğe dön' }).click({ timeout: 3000 }).catch(() => {})
    await p.waitForURL(/sahne/, { timeout: 20000 })
    denetle('ders perdesi açılır, kod ve karekod görünür', await gorunur(p.getByText('Giriş kodu').first(), 20000))
    await p.screenshot({ path: join(CIKTI, '19-ders-perdesi.png') })
    // Test hocasının etkinlik bölümünde satır birikmesin (oturum, satır ve akış)
    const bolum = tamam(await hoca.from('courses').select('id, subject_id').eq('kod', '__etkinlik_ders'))[0]
    await hoca.from('sessions').delete().eq('course_id', bolum.id).eq('baslik', 'Açık ders denemesi')
    await hoca.from('etkinlikler').delete().eq('course_id', bolum.id).eq('ad', 'Açık ders denemesi')
    await hoca.from('lessons').delete().eq('subject_id', bolum.subject_id).eq('ad', 'Açık ders denemesi')
    void s
  },

  // 58: derste geri sayım ders saatlerindeki bitişe göre yapılır; bitiş yazılı değilse süre uydurulmaz
  async 58() {
    const s = await sahneKur('58')
    const iki = (n) => String(n).padStart(2, '0')
    const saat = (t) => `${iki(t.getHours())}:${iki(t.getMinutes())}`
    const gun = new Date().getDay() || 7
    const simdi = new Date()
    if (simdi.getHours() * 60 + simdi.getMinutes() < 15 || simdi.getHours() >= 22) return denetle('gece yarısına yakın saatte bu senaryo koşulmaz', false)
    const bas = saat(new Date(simdi.getTime() - 10 * 60_000))
    const saatYaz = async (m) => tamam(await hoca.from('courses').update({ ders_saatleri: m }).eq('id', s.ders.id).select('id'))
    await saatYaz(`${gun} ${bas}`)
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    const sayac = perde.locator('button', { hasText: '⏱' }).first()
    await sayac.waitFor({ timeout: 20000 })
    await bekle(4000)
    denetle('bitiş yazılı değilse geri sayım yok, 50 ya da 90 dakika uydurulmaz', /Süre kur/.test(await sayac.innerText()), await sayac.innerText())
    const bitisYaz = async (dk) => {
      const b = new Date(Math.floor(Date.now() / 60_000) * 60_000 + dk * 60_000)
      await saatYaz(`${gun} ${bas}-${saat(b)}`)
      return b.getTime()
    }
    const kalanSn = async () => (await sayac.innerText()).replace(/[^\d:]/g, '').split(':').reduce((t, x) => t * 60 + Number(x), 0)
    const uyar = async (b) => Math.abs((await kalanSn()) - (b - Date.now()) / 1000) <= 3
    let b = await bitisYaz(37)
    await perde.reload()
    await bekle(5000)
    denetle('ders 10 dakika geç başlasa da sayaç yazılı bitişe sayar', await uyar(b), await sayac.innerText())
    const ilk = await kalanSn()
    await bekle(3000)
    denetle('geri sayım işler', (await kalanSn()) < ilk)
    await perde.screenshot({ path: join(CIKTI, '58-sahne.png') })
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const tel = await sayfaAc(390, 844)
    await tel.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    const kalan = tel.locator('[data-denetim="kumanda-kalan"]')
    denetle('kumandada aynı bitişe kalan dakika', (await gorunur(kalan, 20000)) && Math.abs(Number(/\d+/.exec(await kalan.innerText())?.[0]) - (b - Date.now()) / 60_000) <= 1.1, await kalan.innerText().catch(() => ''))
    await tel.screenshot({ path: join(CIKTI, '58-kumanda.png') })
    b = await bitisYaz(52)
    await perde.reload()
    await bekle(5000)
    denetle('bitiş sonradan değişirse sayaç da değişir', await uyar(b), await sayac.innerText())
    await sayac.click()
    await perde.getByRole('button', { name: '+5 dk', exact: true }).click()
    await perde.reload()
    await bekle(5000)
    denetle('elle eklenen 5 dakika yenileyince korunur', await uyar(b + 5 * 60_000), await sayac.innerText())
  },

  // 59 yalnız istenince koşar: kumandanın Dersler sekmesi başka şubenin dersini başlatır; perde ve telefon kendiliğinden geçer
  async 59() {
    const a = await sahneKur('59 A')
    const b = await sahneKur('59 B', { bitti: new Date().toISOString() })
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: a.id }))
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/sahne/${a.id}`)
    await p.locator('[data-denetim="arac"]').waitFor({ timeout: 20000 })
    const ogrenci = await telefonKatil(await kodAl(a.id), '901')
    const k = await sayfaAc(390, 844)
    await k.goto(`${BASE}#/kumanda?s=${a.id}&k=${anahtar}`)
    await k.getByRole('tab', { name: /Dersler/ }).click({ timeout: 20000 })
    const kart = k.locator('[data-denetim="kumanda-sube"]', { hasText: 'Gun 59 B' })
    denetle('Dersler sekmesi öteki şubeyi listeler', await gorunur(kart, 20000))
    await k.screenshot({ path: join(CIKTI, '59-dersler.png'), fullPage: true })
    await kart.getByRole('button', { name: /Dersi başlat/ }).click()
    await k.getByRole('button', { name: 'Bu dersi bitir ve geç' }).click({ timeout: 10000 })
    const ilk = k.getByRole('button', { name: /O derse devam et|Boş olan|yaz$/ }).first()
    let yeni = null
    for (let i = 0; i < 50 && !yeni; i++) {
      await bekle(500)
      if (await ilk.isVisible().catch(() => false)) await ilk.click().catch(() => {})
      yeni = tamam(await hoca.from('sessions').select('id').eq('course_id', b.ders.id).is('bitti', null))[0]?.id ?? null
    }
    denetle('öteki şubenin dersi açılır', !!yeni)
    denetle('perde yeni derse kendiliğinden geçer', await p.waitForURL((u) => u.href.includes(yeni), { timeout: 20000 }).then(() => true, () => false), p.url().split('#')[1])
    denetle('telefon yeni derse kendiliğinden geçer', await k.waitForURL((u) => u.href.includes(yeni), { timeout: 20000 }).then(() => true, () => false))
    denetle('eski ders kapanır', !!(await oturumOku(a.id)).bitti)
    denetle('eski dersin öğrencisi dersin bittiğini görür', await gorunur(ogrenci.getByText(/Ders bitti/i), 40000))
    await k.screenshot({ path: join(CIKTI, '59-yeni-ders.png') })
    await p.screenshot({ path: join(CIKTI, '59-perde.png') })
  },

  // 61: önizleme dersin kendisidir: akıştaki bulmaca ve Zapoot kartı kendi sorularıyla açılır, botlar katılır, iz kalmaz
  async 61() {
    const s = await sahneKur('61')
    const kelimeler = tamam(await hoca.from('questions').insert(BULMACA_KELIMELERI.map((k, i) => ({ subject_id: s.ders.subject_id, soru: `Bulmaca ipucu ${i + 1}`, dogru: k, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 60, ek: { paket: 'Gun | Kare bulmaca' } }))).select('id'))
    const gun = tamam(await hoca.from('questions').select('id').eq('subject_id', s.ders.subject_id).eq('ek->>paket', 'Gun'))
    const kartlar = tamam(
      await hoca
        .from('lesson_steps')
        .insert([
          { lesson_id: s.akis.id, sira: 9, tur: 'video', ayar: { kart: true, baslik: 'Sırada: 🧩 Kare bulmaca', etkinlik: { tur: 'bulmaca', paket: 'Gun | Kare bulmaca', sorular: kelimeler.map((q) => q.id), adet: 6, soruSure: 60 } } },
          { lesson_id: s.akis.id, sira: 10, tur: 'video', ayar: { kart: true, baslik: 'Sırada: ⚡ Zapoot', etkinlik: { tur: 'zapoot', paket: 'Gun', sorular: gun.map((q) => q.id), adet: 6 } } },
          { lesson_id: s.akis.id, sira: 11, tur: 'video', ayar: { kart: true, baslik: 'Sırada: 📝 Quiz', etkinlik: { tur: 'quiz', paket: 'Gun', sorular: gun.map((q) => q.id), adet: 6, sureDk: 5 } } },
        ])
        .select('id, sira'),
    )
    // Gerçek ders sürerken önizleme sanal öğrencisiz açılır: burada ders kapatılır
    await yaz(s.id, { bitti: new Date().toISOString() })
    const p = await sayfaAc(1600, 900, { girisli: true })
    await p.goto(`${BASE}#/panel/akis/${s.akis.id}/onizle`)
    const perde = p.frameLocator('iframe[data-cerceve="perde"]')
    const liste = p.locator('[data-denetim="prova-adimlari"]')
    denetle('önizleme gerçek perdeyi akışın ilk sorusuyla açar', await gorunur(perde.getByText('Gün sorusu 1?').first(), 30000))
    denetle('adım listesinde 6 adım var', (await liste.locator('li').count()) === 6)
    await bekle(4000)
    await p.screenshot({ path: join(CIKTI, '61-onizleme.png') })
    await p.getByRole('button', { name: 'Anladım' }).click({ timeout: 3000 }).catch(() => {})
    await liste.getByRole('button', { name: /Kare bulmaca/ }).click()
    const kart = perde.locator('[data-denetim="etkinlik-karti"]')
    denetle('listeden bulmaca kartına atlanır', await gorunur(kart, 15000))
    await kart.getByRole('button', { name: /Başlat/ }).click()
    const izgara = await gorunur(perde.locator('[data-denetim="bulmaca-izgara"]'), 20000)
    denetle('provada bulmaca kendi kelimeleriyle açılır, "soru yok" demez', izgara && /Bulmaca ipucu/.test(await perde.locator('[data-denetim="bulmaca-ipucu"]').innerText()))
    denetle('sanal öğrenciler kelime yazar', await bekleKosul(async () => /[1-9]\d* yazdı/.test(await perde.locator('[data-denetim="bulmaca-durum"]').innerText({ timeout: 1000 }).catch(() => '')) || (await perde.locator('[data-denetim="bulmaca-cevap"]').count()) > 0, 25000))
    await p.screenshot({ path: join(CIKTI, '61-bulmaca.png') })
    // Bulmaca sürerken listeden başka adım seçilir: prova o adımdan yeniden kurulur
    await liste.getByRole('button', { name: /Zapoot/ }).click()
    denetle('oyun içinden başka adıma atlanır', await gorunur(kart, 30000))
    await kart.getByRole('button', { name: /Başlat/ }).click()
    await perde.getByRole('button', { name: /▶ Başlat/ }).click({ timeout: 20000 })
    denetle('Zapoot kartı akışın kendi sorusunu sorar', await gorunur(perde.getByText(/Gün sorusu \d\?/).first(), 30000))
    await p.screenshot({ path: join(CIKTI, '61-zapoot.png') })
    await liste.getByRole('button', { name: /Quiz/ }).click()
    await gorunur(kart, 30000)
    await kart.getByRole('button', { name: /Başlat/ }).click()
    const pd = tamam(await hoca.from('courses').select('id').eq('kod', '__etkinlik_prova').single())
    denetle('quiz kartı provada açılır', await bekleKosul(async () => tamam(await hoca.from('quizzes').select('id').eq('course_id', pd.id).eq('durum', 'acik')).length === 1, 20000))
    denetle('sanal öğrenciler quize girer', await gorunur(perde.getByText(/^[1-8] \/ 20$/).first(), 25000))
    await p.screenshot({ path: join(CIKTI, '61-quiz.png') })
    await p.getByRole('button', { name: 'Provayı bitir' }).click()
    await bekle(4000)
    denetle('prova dersin içeriğinde iz bırakmaz', tamam(await hoca.from('lessons').select('ad').eq('subject_id', s.ders.subject_id)).length === 1 && tamam(await hoca.from('questions').select('id').eq('subject_id', s.ders.subject_id)).length === 6 + BULMACA_KELIMELERI.length && kartlar.length === 3)
    const telefon = await sayfaAc(390, 844, { girisli: true })
    await telefon.goto(`${BASE}#/panel/akis/${s.akis.id}/onizle`)
    await gorunur(telefon.getByLabel('Adıma git'), 20000)
    await bekle(5000)
    await telefon.screenshot({ path: join(CIKTI, '61-dar.png') })
    denetle('dar ekranda yatay taşma yok', (await telefon.evaluate(() => document.documentElement.scrollWidth)) <= 390)
  },

  // 62: etkinlikler listesinde Kare bulmaca: ders paketi çekilir, etkinlik lobiyle başlar, bitince kapanır
  async 62() {
    await bulmacaBolumunuSil()
    const s = await sahneKur('62')
    await yaz(s.id, { bitti: new Date().toISOString() })
    tamam(await hoca.from('questions').insert(BULMACA_KELIMELERI.map((k, i) => ({ subject_id: s.ders.subject_id, soru: `Bulmaca ipucu ${i + 1}`, dogru: k, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 60, ek: { paket: 'Gun62 | Kare bulmaca' } }))).select('id'))
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel`)
    const bag = p.locator('a[href*="etkinlik/bulmaca"]').first()
    denetle('ana sayfada Kare bulmaca etkinliği var', await gorunur(bag, 20000))
    await p.screenshot({ path: join(CIKTI, '62-ana-sayfa.png') })
    await bag.click()
    await p.getByRole('button', { name: /Başka dersten paket çek/ }).click({ timeout: 20000 })
    const kutu = p.locator('[data-denetim="baska-ders-paketleri"]')
    denetle('yalnız bulmaca kurulabilen paketler listelenir', (await gorunur(kutu.getByText('Gun62 | Kare bulmaca'), 15000)) && (await kutu.getByText(/^Gun /).count()) === 0)
    await kutu.getByRole('button', { name: 'Hepsini kopyala' }).first().click()
    denetle('paket gelince etkinlik hazır olur', await gorunur(p.getByLabel('Kelime sayısı'), 15000))
    await p.screenshot({ path: join(CIKTI, '62-liste.png'), fullPage: true })
    await p.getByRole('button', { name: /Başlat/ }).first().click()
    await p.waitForURL(/sahne/, { timeout: 20000 })
    denetle('bulmaca lobisi açılır', await gorunur(p.getByText('Kare bulmaca').first(), 20000))
    await bekle(2000)
    await p.screenshot({ path: join(CIKTI, '62-lobi.png') })
    const oturum62 = p.url().match(/sahne\/([\w-]+)/)[1]
    tamam(await anon.rpc('takma_ad_al', { p_session: oturum62, p_cihaz: 'deneme-62-telefon-0001', p_ad: 'Deneme' }))
    await p.getByRole('button', { name: /▶ Başlat/ }).click({ timeout: 20000 })
    denetle('ızgara açılır', await gorunur(p.locator('[data-denetim="bulmaca-izgara"]'), 20000))
    for (let i = 0; i < 20 && !(await p.locator('[data-denetim="bulmaca-skor"]').count()); i++) {
      await p.keyboard.press('PageDown')
      await bekle(900)
    }
    await p.screenshot({ path: join(CIKTI, '62-son.png') })
    await p.getByRole('button', { name: 'Etkinliği bitir' }).last().click()
    denetle('bitince etkinlik kapanır', await gorunur(p.getByText('Etkinlik bitti').first(), 15000))
    await p.screenshot({ path: join(CIKTI, '62-bitti.png') })
    await bulmacaBolumunuSil()
  },

  // 60 yalnız istenince koşar: akıştaki bulmaca kartı perdeden açılır, telefondan çözülür, sonunda derse dönülür; tekrar kartları
  async 60() {
    const s = await sahneKur('60')
    const kelimeler = [['MUCİZE', 'Tabiat düzenini aşan olay'], ['MERAK', 'Bilme isteği'], ['KADER', 'Olacakların önceden bilinmesi'], ['ÂLEM', 'Var olanların tümü'], ['DELİL', 'Kanıt'], ['İRADE', 'Seçme gücü']]
    const sorular = tamam(await hoca.from('questions').insert(kelimeler.map(([dogru, soru]) => ({ subject_id: s.ders.subject_id, soru, dogru, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 60, ek: { paket: 'Gun Bulmaca' } }))).select('id'))
    const kart = tamam(await hoca.from('lesson_steps').insert({ lesson_id: s.akis.id, sira: 9, tur: 'video', ayar: { kart: true, baslik: 'Sırada: 🧩 Kare bulmaca\nGun Bulmaca\n6 kelime', etkinlik: { tur: 'bulmaca', paket: 'Gun Bulmaca', sorular: sorular.map((q) => q.id), adet: 6, soruSure: 60 } } }).select('id').single()).id
    tamam(await hoca.from('lesson_steps').insert({ lesson_id: s.akis.id, sira: 10, tur: 'fikir', ayar: { soru: 'Son söz?', mod: 'metin' } }).select('id'))
    const t = await telefonKatil(await kodAl(s.id), '901')
    const p = await sayfaAc(1366, 768, { girisli: true })
    // Önce bir soru yanlış cevaplanır: ders sonunda tekrar kartına düşmeli
    await yaz(s.id, { aktif_adim: s.adimlar[0].id, soru_durum: 'acik' })
    await p.goto(`${BASE}#/sahne/${s.id}`)
    await t.locator('button:has-text("İki")').first().click({ timeout: 20000 })
    await bekle(1500)
    await yaz(s.id, { soru_durum: 'sonuc' })
    await bekle(4000)
    await yaz(s.id, { aktif_adim: kart })
    const perdeKarti = p.locator('[data-denetim="etkinlik-karti"]')
    denetle('perdede bulmaca kartı görünür', await gorunur(perdeKarti, 15000))
    await p.screenshot({ path: join(CIKTI, '60-kart.png') })
    await perdeKarti.getByRole('button', { name: '▶ Başlat' }).click()
    denetle('ızgara perdede açılır', await gorunur(p.locator('[data-denetim="bulmaca-izgara"]'), 20000))
    const form = t.locator('[data-denetim="bulmaca-formu"]')
    denetle('kelime telefona gelir', await gorunur(form, 15000))
    const kelimeOku = async () => {
      const o = await oturumOku(s.id)
      return tamam(await hoca.from('lesson_steps').select('ayar').eq('id', o.aktif_adim).single()).ayar.bulmaca?.kelime
    }
    denetle('telefona kelimenin kendisi gönderilmez', !(await form.innerText()).includes(await kelimeOku()))
    await form.getByLabel('Kelime', { exact: true }).fill('YANLIŞ')
    await form.getByRole('button', { name: 'Gönder' }).click()
    denetle('yanlış denemede kalan hak yazar', await gorunur(form.getByText(/değil\. 2 denemen kaldı/), 8000))
    await t.screenshot({ path: join(CIKTI, '60-telefon-yanlis.png') })
    await form.getByLabel('Kelime', { exact: true }).fill((await kelimeOku()).toLocaleLowerCase('tr'))
    await form.getByRole('button', { name: 'Gönder' }).click()
    denetle('küçük harfle yazılan doğru kelime kabul edilir', await gorunur(form.getByText(/Doğru!/), 8000))
    await bekle(3000)
    await p.screenshot({ path: join(CIKTI, '60-perde.png') })
    denetle('bilenin adı perdede yazar', await gorunur(p.locator('[data-denetim="bulmaca-bilenler"]'), 15000))
    // Sonuna kadar ilerle: her kelime açılır, sıradaki gelir, son kelimeden sonra karta dönülür
    for (let i = 0; i < 20 && (await oturumOku(s.id)).lesson_id !== s.akis.id; i++) {
      await p.keyboard.press('ArrowRight')
      await bekle(1500)
      if (await p.locator('[data-denetim="bulmaca-skor"]').isVisible().catch(() => false)) await p.screenshot({ path: join(CIKTI, '60-skor.png') })
    }
    const son = await oturumOku(s.id)
    denetle('bulmaca bitince derse, aynı karta dönülür', son.lesson_id === s.akis.id && son.aktif_adim === kart)
    denetle('oynanan kart "Derse devam" önerir', await gorunur(perdeKarti.getByRole('button', { name: /Derse devam/ }), 10000))
    await yaz(s.id, { bitti: new Date().toISOString() })
    const tekrar = t.locator('[data-denetim="tekrar-kartlari"]')
    denetle('ders bitince kaçırılan soru tekrar kartında', (await gorunur(tekrar, 40000)) && /1 tanesini kaçırdın/.test(await tekrar.innerText()), await tekrar.innerText().catch(() => ''))
    await t.screenshot({ path: join(CIKTI, '60-telefon-bitti.png'), fullPage: true })
    await tekrar.getByRole('button', { name: /Kaçırdıklarımı çalış/ }).click()
    await t.getByRole('button', { name: 'Cevabı göster' }).click()
    denetle('kart doğru cevabı ve derste verileni gösterir', /Doğru 1[\s\S]*İki/.test(await t.locator('[data-denetim="tekrar-cevap"]').innerText()))
    const o = await sayfaAc(1366, 768, { girisli: true })
    await o.goto(`${BASE}#/panel/oturum/${s.id}`)
    denetle('ders sayfasında bulmaca karnesi var', await gorunur(o.locator('[data-denetim="bulmaca-karnesi"]'), 20000))
    await o.locator('[data-denetim="bulmaca-karnesi"]').screenshot({ path: join(CIKTI, '60-karne.png') }).catch(() => {})
  },

  // 57: ana sayfanın alt kısmı: dört büyük etkinlik kartı, tek sıra yönetim kartları; sorusu biten ders içeriği arşivden çıkar
  async 57() {
    const s = await sahneKur('57')
    const donem = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single()).term_id
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.addInitScript((d) => localStorage.setItem('amfi_secili_donem', d), donem)
    await p.goto(`${BASE}#/panel`)
    const kartlar = p.locator('[data-denetim="serbest-etkinlik"] a')
    const yonetim = p.locator('[data-denetim="yonetim"]')
    await yonetim.waitFor({ timeout: 20000 })
    for (const [w, h, sutun] of [[1366, 768, 4], [1920, 1080, 4], [820, 1180, 2], [390, 844, 2]]) {
      await p.setViewportSize({ width: w, height: h })
      await bekle(400)
      const k = await kartlar.evaluateAll((l) => l.map((e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height) } }))
      denetle(`${w}: dört etkinlik kartı büyük, eşit ve ${sutun} sütun`, k.length === 4 && k.every((x) => x.h >= 140 && x.w >= 150) && Math.max(...k.map((x) => x.w)) - Math.min(...k.map((x) => x.w)) <= 1 && new Set(k.map((x) => x.x)).size === sutun, JSON.stringify(k))
      denetle(`${w}: yana taşma yok`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await p.screenshot({ path: join(CIKTI, `57-panel-${w}.png`), fullPage: true })
    }
    await p.setViewportSize({ width: 1366, height: 768 })
    const yeni = yonetim.getByRole('button', { name: /Yeni ders ekle/ })
    await yeni.click()
    denetle('Yeni ders ekle formu açılır', await gorunur(yonetim.getByRole('button', { name: 'Dersi ekle' })))
    await yonetim.locator('[data-denetim="araclar-dugmesi"]').click()
    await bekle(900)
    denetle('açılan araçlar ekranda görünür', await yonetim.locator('[data-denetim="araclar"]').evaluate((e) => e.getBoundingClientRect().top < innerHeight - 200).catch(() => false))
    await p.screenshot({ path: join(CIKTI, '57-araclar-ekran.png') })
    denetle('Araçlar açılınca ders formu kapanır', (await gorunur(yonetim.locator('[data-denetim="araclar"]'))) && (await yonetim.getByRole('button', { name: 'Dersi ekle' }).count()) === 0)
    await bekle(800)
    await p.screenshot({ path: join(CIKTI, '57-araclar.png'), fullPage: true })
    await p.setViewportSize({ width: 390, height: 844 })
    await bekle(300)
    await p.screenshot({ path: join(CIKTI, '57-araclar-390.png'), fullPage: true })
    await p.setViewportSize({ width: 1366, height: 768 })
    await yonetim.locator('[data-denetim="araclar-dugmesi"]').click()
    denetle('ikinci basış kapatır', (await yonetim.locator('[data-denetim="araclar"]').count()) === 0)

    const secenek = p.locator(`[data-denetim="arsiv-icerik"] option[value="${s.ders.subject_id}"]`)
    await yonetim.locator('[data-denetim="soru-arsivi"]').click()
    await secenek.waitFor({ state: 'attached', timeout: 20000 })
    await p.locator('[data-denetim="arsiv-icerik"]').selectOption(s.ders.subject_id)
    const sil = p.getByRole('button', { name: 'Paketi sil' }).first()
    await sil.waitFor({ timeout: 20000 })
    await sil.click()
    await p.locator('[role="dialog"], [role="alertdialog"]').getByRole('button', { name: /sil/i }).click()
    denetle('son paketi silinen ders içeriği arşiv listesinden çıkar', await secenek.waitFor({ state: 'detached', timeout: 15000 }).then(() => true, () => false))
    await p.screenshot({ path: join(CIKTI, '57-arsiv.png') })
  },

  // 56: soru paketi silinince arşivdeki sayı ve etkinlik satırı da gider
  async 56() {
    const kod = '__etkinlik_oyun'
    const ders = tamam(await hoca.from('courses').select('id, subject_id').eq('kod', kod).limit(1))[0] ?? tamam(await hoca.from('courses').insert({ ad: 'Etkinlik: Oyunlar', kod, donem: '__etkinlik' }).select('id, subject_id').single())
    const sifirla = async () => {
      await hoca.from('etkinlikler').delete().eq('course_id', ders.id)
      await hoca.from('questions').delete().eq('subject_id', ders.subject_id)
    }
    const satir = async () => tamam(await hoca.from('etkinlikler').select('ad, paket').eq('course_id', ders.id).order('sira'))
    await sifirla()
    try {
      const paket = (ad, n) => Array.from({ length: n }, (_, i) => ({ subject_id: ders.subject_id, soru: `${ad} ${i + 1}?`, dogru: 'Evet', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 20, ek: { paket: ad } }))
      tamam(await hoca.from('questions').insert([...paket('Birinci', 20), ...paket('İkinci', 8)]).select('id'))
      tamam(await hoca.from('etkinlikler').insert(['Birinci', 'İkinci', 'Yok'].map((ad, i) => ({ course_id: ders.id, ad: `${ad} satırı`, paket: ad, mod: 'ejderha', adet: 20, zorluk: 'orta', sira: i }))).select('id'))
      const pencere = (p) => p.locator('[data-denetim="pencere"]')
      const paketSil = async (p, ad) => {
        const kutu = p.locator('details').filter({ has: p.locator('summary', { hasText: ad }) }).last()
        await kutu.waitFor({ timeout: 15000 })
        if (!(await kutu.evaluate((d) => d.open))) await kutu.locator('summary').first().click()
        await kutu.getByRole('button', { name: 'Paketi sil' }).click({ timeout: 8000 })
      }
      const p = await sayfaAc(1366, 900, { girisli: true })
      await p.goto(`${BASE}#/panel/etkinlik/oyun`)
      denetle('sorusu olmayan satır bunu yazar ve başlatılamaz', (await gorunur(p.locator('[data-denetim="paketi-silinmis"]'), 20000)) && (await p.locator('[data-denetim="paketi-silinmis"]').count()) === 1 && (await p.locator('li', { has: p.locator('[data-denetim="paketi-silinmis"]') }).getByRole('button', { name: /Başlat/ }).isDisabled()))
      await p.screenshot({ path: join(CIKTI, '56-etkinlik.png'), fullPage: true })
      await paketSil(p, 'Birinci')
      denetle('onay, etkinlik satırının da kalkacağını söyler', await gorunur(pencere(p).getByText(/1 etkinlik de listeden kalkar/), 8000))
      await pencere(p).getByRole('button', { name: 'Paketi sil' }).click()
      let l = await satir()
      for (let i = 0; i < 20 && l.length > 2; i++) { await bekle(300); l = await satir() }
      denetle('paket silinince etkinlik satırı da silinir', l.length === 2 && !l.some((x) => x.paket === 'Birinci'), JSON.stringify(l))
      await bekle(2000)
      denetle('sayfadaki liste yenilenmeden güncellenir', (await p.getByLabel('Etkinlik adı').count()) === 2, await p.getByLabel('Etkinlik adı').count())
      await p.goto(`${BASE}#/panel/soru-arsivi`)
      const sec = p.locator('[data-denetim="arsiv-icerik"]')
      await sec.selectOption(ders.subject_id, { timeout: 20000 })
      const secenek = sec.locator(`option[value="${ders.subject_id}"]`)
      denetle('arşiv kalan soru sayısını yazar', /8 soru/.test(await secenek.textContent()), await secenek.textContent())
      await paketSil(p, 'İkinci')
      await pencere(p).getByRole('button', { name: 'Paketi sil' }).click({ timeout: 8000 })
      await secenek.waitFor({ state: 'detached', timeout: 10000 }).catch(() => {})
      denetle('son paketi silinen etkinlik bölümü arşiv listesinden çıkar', (await secenek.count()) === 0 && (await gorunur(p.getByText(/soru kalmadı, listeden çıkarıldı/), 3000)))
      await p.screenshot({ path: join(CIKTI, '56-arsiv.png') })
    } finally {
      await sifirla()
    }
  },

  // 22: yoklamasız Quiz bölümünden başlatılan etkinlik quiz olarak açılır (Zapoot değil)
  async 22() {
    let ders = tamam(await hoca.from('courses').select('id, subject_id').eq('kod', '__etkinlik_quiz').limit(1))[0]
    ders ??= tamam(await hoca.from('courses').insert({ ad: 'Etkinlik: Quiz', kod: '__etkinlik_quiz', donem: '__etkinlik' }).select('id, subject_id').single())
    await hoca.from('sessions').update({ bitti: new Date().toISOString() }).eq('course_id', ders.id).is('bitti', null)
    await hoca.from('etkinlikler').delete().eq('course_id', ders.id)
    await hoca.from('questions').delete().eq('subject_id', ders.subject_id)
    tamam(await hoca.from('questions').insert(Array.from({ length: 5 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Quiz sorusu ${i + 1}?`, dogru: 'Evet', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 60, ek: { paket: 'Deneme quizi' } }))).select('id'))
    tamam(await hoca.from('etkinlikler').insert({ course_id: ders.id, ad: 'Quiz denemesi', paket: 'Deneme quizi', mod: 'oneri', adet: 5, zorluk: 'orta' }).select('id'))
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel/etkinlik/quiz`)
    await p.getByRole('button', { name: /▶ Başlat/ }).first().click({ timeout: 20000 })
    await p.waitForURL(/sahne/, { timeout: 20000 })
    await p.getByText('İlk oyuncu bekleniyor').waitFor({ timeout: 20000 })
    denetle('quiz lobisinin başlığı Quiz', await gorunur(p.getByRole('heading', { name: 'Quiz' }), 5000))
    await p.screenshot({ path: join(CIKTI, '22-quiz-lobisi.png') })
    const oturumId = /sahne\/([0-9a-f-]+)/.exec(p.url())[1]
    const kod = await kodAl(oturumId)
    const telefon = await sayfaAc(390, 844)
    await telefon.goto(`${BASE}#/katil?kod=${kod}`)
    await telefon.locator('#kimlik').fill('Quizci', { timeout: 20000 })
    await telefon.getByRole('button', { name: 'Katıl', exact: true }).click()
    await bekle(3500)
    await p.getByRole('button', { name: /▶ Başlat/ }).first().click({ timeout: 20000 })
    await bekle(10000)
    await p.screenshot({ path: join(CIKTI, '22-quiz-basladi.png') })
    await telefon.screenshot({ path: join(CIKTI, '22-quiz-telefon.png') })
    const quizler = tamam(await hoca.from('quizzes').select('id, baslik').eq('course_id', ders.id))
    const o = await oturumOku(oturumId)
    denetle('Quiz bölümünden Başlat quiz açar', quizler.length > 0 && !o.aktif_tur, JSON.stringify({ quiz: quizler.length, aktif_tur: o.aktif_tur }))
    await yaz(oturumId, { bitti: new Date().toISOString() })
  },

  // 23: şubeyi yedeksiz silme (ad yazılmadan düğme pasif, indirme yok)
  async 23() {
    const s = await sahneKur('23')
    const p = await sayfaAc(1366, 768, { girisli: true, indirme: true })
    let indirme = 0
    p.on('download', () => indirme++)
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    await p.getByRole('button', { name: 'Yedeksiz sil' }).click({ timeout: 20000 })
    const kutu = p.getByRole('dialog')
    const onay = kutu.getByRole('button', { name: 'Yedeksiz sil' })
    await onay.waitFor({ timeout: 10000 })
    denetle('ad yazılmadan onay düğmesi pasif', await onay.isDisabled())
    denetle('kaybolacak veri sayıları yazılır', await gorunur(kutu.getByText(/4 öğrenci, 1 oturum ve 0 yoklama/), 5000))
    await kutu.locator('input').fill('yanlış ad')
    denetle('yanlış adla düğme pasif kalır', await onay.isDisabled())
    await kutu.locator('input').fill('TEST-BOT Gun 23')
    denetle('doğru adla düğme açılır', await onay.isEnabled())
    await onay.click()
    await p.waitForURL(/#\/panel$/, { timeout: 15000 })
    const kalan = tamam(await hoca.from('courses').select('id').eq('id', s.ders.id))
    denetle('şube silinir', kalan.length === 0)
    denetle('yedek indirilmez', indirme === 0)
  },

  // 24: görselli anket (seçim ve sıralama): 100 sanal öğrenci oy verir, sonuç perdede ve doğru sayılarla görünür
  async 24() {
    const s = await sahneKur('24')
    const secenekler = [{ ad: 'Minare' }, { ad: 'Kubbe' }, { ad: 'Mihrap' }]
    const [secim, siralama] = tamam(
      await hoca
        .from('lesson_steps')
        .insert([
          { lesson_id: s.akis.id, sira: 10, tur: 'oylama', ayar: { soru: 'En çok hangisi?', mod: 'gorsel_secim', secenekler } },
          { lesson_id: s.akis.id, sira: 11, tur: 'oylama', ayar: { soru: 'Sırala', mod: 'gorsel_siralama', secenekler } },
        ])
        .select('id, sira'),
    ).sort((a, b) => a.sira - b.sira)
    await hoca.from('sessions').update({ aktif_adim: secim.id, soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', s.id)
    const cihazlar = Array.from({ length: 100 }, (_, i) => `anketbot-${i}-${Date.now()}`)
    const oyla = (adim) => async (tur) => {
      for (let i = 0; i < cihazlar.length; i += 10)
        await Promise.all(cihazlar.slice(i, i + 10).map((c, k) => anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: c, p_metin: tur === 'siralama' ? ((i + k) % 2 ? '2,0,1' : '0,1,2') : '', p_taraf: tur === 'siralama' ? null : (i + k) % 5 === 0 ? 1 : 0 })))
    }
    await oyla(secim)('secim')
    const gecersiz = (await anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: 'anketbot-gecersiz-1', p_metin: '', p_taraf: 4 })).data
    denetle('aralık dışı seçim reddedilir', gecersiz?.hata === 'taraf_gecersiz')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    denetle('perdede seçenekler görünür', await gorunur(perde.locator('[data-denetim="anket-secenekleri-perde"]'), 20000))
    await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', s.id)
    const secimKutu = perde.locator('[data-denetim="anket-sonucu"]')
    const secimTamam = await perde.waitForFunction(() => /%80/.test(document.querySelector('[data-denetim="anket-sonucu"]')?.textContent ?? '') && /%20/.test(document.querySelector('[data-denetim="anket-sonucu"]')?.textContent ?? ''), null, { timeout: 20000 }).then(() => true, () => false)
    denetle('seçim sonucu: 80 ve 20 oy', secimTamam && (await secimKutu.count()) > 0)
    await perde.screenshot({ path: join(CIKTI, '24-anket-secim.png') })
    await hoca.from('sessions').update({ aktif_adim: siralama.id, soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', s.id)
    await oyla(siralama)('siralama')
    const bozuk = (await anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: 'anketbot-gecersiz-2', p_metin: '0,0,1', p_taraf: null })).data
    denetle('tekrarlı sıralama reddedilir', bozuk?.hata === 'siralama_gecersiz')
    await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', s.id)
    const kutu = perde.locator('[data-denetim="anket-sonucu"]')
    await perde.waitForFunction(() => /100 kişi/.test(document.querySelector('[data-denetim="anket-matris"]')?.closest('[data-denetim="anket-sonucu"]')?.textContent ?? ''), null, { timeout: 25000 }).catch(() => {})
    const metin = await kutu.innerText()
    // 50 kişi 2,0,1 (Mihrap 2, Minare 1, Kubbe 0), 50 kişi 0,1,2: Minare 100, Kubbe 50, Mihrap 100
    denetle('sıralama matrisi (seçenek x sıra) ve puan görünür', (await perde.locator('[data-denetim="anket-matris"] tbody tr').count()) === 3 && /50/.test(metin) && /Puan/.test(metin), metin.replace(/\s+/g, ' ').slice(0, 160))
    await perde.screenshot({ path: join(CIKTI, '24-anket-siralama.png') })
    const ozet = await sayfaAc(1366, 768, { girisli: true })
    await ozet.goto(`${BASE}#/panel/oturum/${s.id}`)
    const sonuclar = ozet.locator('[data-denetim="etkinlik-sonuclari"]')
    denetle('oturum özetinde anket sonuçları ve CSV düğmesi', (await gorunur(sonuclar, 20000)) && (await sonuclar.getByRole('button', { name: 'CSV indir' }).count()) === 2 && (await sonuclar.innerText()).includes('Minare'))
    const tel = await sayfaAc(390, 800)
    await hoca.from('sessions').update({ aktif_adim: secim.id, soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', s.id)
    const kod = await kodAl(s.id)
    await tel.goto(`${BASE}#/katil?kod=${kod}`)
    await tel.locator('#kimlik').fill('901', { timeout: 20000 })
    await tel.getByRole('button', { name: 'Katıl', exact: true }).click()
    await tel.screenshot({ path: join(CIKTI, '24-anket-telefon.png') })
    denetle('telefonda seçim formu açılır', await gorunur(tel.locator('[data-denetim="anket-formu"]'), 20000))
    const tasma = await tel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    denetle('telefonda yatay taşma yok', tasma <= 0, `taşma ${tasma}`)
  },

  // 25: ana sayfadaki "Soru arşivi" düğmesi paket merkezini açar
  async 25() {
    const s = await sahneKur('25')
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel`)
    await p.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 20000 })
    await p.locator('[data-denetim="soru-arsivi"]').click({ timeout: 20000 })
    await p.waitForURL(/soru-arsivi/, { timeout: 10000 })
    await p.locator('[data-denetim="arsiv-icerik"]').waitFor({ timeout: 20000 })
    await p.locator('[data-denetim="arsiv-icerik"]').selectOption(s.ders.subject_id)
    denetle('arşivde paket sekmeleri görünür', await gorunur(p.getByRole('tab', { name: /Quiz paketleri/ }), 15000))
    denetle('seçilen içeriğin paketi listelenir', await gorunur(p.getByText('Gun', { exact: true }).first(), 15000))
    await p.screenshot({ path: join(CIKTI, '25-soru-arsivi.png') })
  },

  // 26: dersi bitirince açık soru ve açık quiz kapanır; 12 saati geçen açık ders uyarılır
  async 26() {
    const s = await sahneKur('26')
    await hoca.from('sessions').update({ aktif_adim: s.adimlar[0].id, soru_durum: 'acik', soru_basladi: new Date().toISOString(), basladi: new Date(Date.now() - 13 * 3600 * 1000).toISOString() }).eq('id', s.id)
    const sorulariAl = tamam(await hoca.from('questions').select('id').eq('subject_id', s.ders.subject_id).limit(3)).map((x) => x.id)
    const quiz = tamam(await hoca.rpc('quiz_olustur', { p_course: s.ders.id, p_baslik: 'Açık quiz', p_sure_dk: 10, p_sorular: sorulariAl, p_sonuc_ogrenciye: false }))
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel/oturum/${s.id}`)
    denetle('12 saati geçen açık ders uyarılır', await gorunur(p.locator('[data-denetim="eski-acik"]'), 20000))
    await p.getByRole('button', { name: /Dersi bitir/ }).first().click()
    await p.getByRole('alertdialog').getByRole('button', { name: 'Dersi bitir' }).click()
    await p.locator('[data-denetim="eski-acik"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
    await bekle(1500)
    const o = tamam(await hoca.from('sessions').select('soru_durum, bitti').eq('id', s.id).single())
    const q = tamam(await hoca.from('quizzes').select('durum').eq('id', quiz.id).single())
    denetle('açık soru sonuç durumuna alınır', o.soru_durum === 'sonuc' && !!o.bitti)
    denetle('açık quiz kapanır', q.durum === 'kapali')
  },

  // 27: oyun bitmeden "Dersi bitir" denirse son skora göre podyum açılır; podyum kapanınca ders biter
  async 27() {
    const s = await sahneKur('27')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(2000)
    await oyunBaslat(s, 'roket')
    const { cihazlar } = await sanalOyuncular(s.id, 6)
    await sanalCevaplar(s.id, cihazlar)
    await yaz(s.id, { soru_durum: 'sonuc' })
    await bekle(3000)
    await perde.locator('button[title="Dersi bitir"]').click()
    await perde.getByRole('alertdialog').getByRole('button', { name: 'Podyumu göster' }).click()
    denetle('yarım oyunda "Dersi bitir" podyumu açar', await gorunur(perde.locator('[data-final-liste="soru"]'), 20000))
    denetle('podyum açıkken ders henüz bitmemiştir', !(await oturumOku(s.id)).bitti)
    await perde.getByRole('button', { name: 'Tamam' }).click()
    await perde.getByRole('alertdialog').getByRole('button', { name: 'Bitir', exact: true }).click()
    await bekle(3000)
    denetle('podyum kapanınca çıkış sorusu penceresi gelir, Bitir dersi bitirir', !!(await oturumOku(s.id)).bitti)
  },

  // 28: öğrenci düşmesi: telefon bağlantısı koparken hoca sonraki soruya geçer; bağlantı gelince telefon güncel soruya yetişir
  async 28() {
    const s = await sahneKur('28')
    await hoca.from('sessions').update({ aktif_adim: s.adimlar[0].id, soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', s.id)
    const kod = await kodAl(s.id)
    const tel = await sayfaAc(390, 800)
    await tel.goto(`${BASE}#/katil?kod=${kod}`)
    await tel.locator('#kimlik').fill('901', { timeout: 20000 })
    await tel.getByRole('button', { name: 'Katıl', exact: true }).click()
    denetle('telefon ilk soruyu gösterir', await gorunur(tel.getByText('Gün sorusu 1?'), 20000))
    await tel.context().setOffline(true)
    await bekle(2000)
    await hoca.from('sessions').update({ aktif_adim: s.adimlar[1].id, soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', s.id)
    await bekle(10000)
    denetle('bağlantı yokken telefon eski soruda kalır (çökmez)', await gorunur(tel.getByText('Gün sorusu 1?'), 3000))
    await tel.context().setOffline(false)
    denetle('bağlantı gelince telefon güncel soruya yetişir', await gorunur(tel.getByText('Gün sorusu 2?'), 40000))
    await tel.screenshot({ path: join(CIKTI, '28-dusme-donus.png') })
  },

  // 20: hoca görünümü seçimi ve klasik hocaya geri dönüş
  async 20() {
    const s = await sahneKur('20')
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel`)
    await p.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 20000 })
    await p.locator('[data-denetim="hoca-gorunumu"] summary').click({ timeout: 20000 })
    const kartlar = p.locator('[data-denetim="hoca-gorunumu"] button')
    await kartlar.first().waitFor({ timeout: 10000 })
    await bekle(2000)
    denetle('dört görünüm listelenir', (await kartlar.count()) === 4)
    denetle('seçili hoca ana sayfada görünür', await gorunur(p.locator('[data-denetim="hoca-secili"]')))
    const acik = await Promise.all([0, 1, 2, 3].map((i) => kartlar.nth(i).isEnabled()))
    denetle('dört görünümün dördü de seçilebilir', acik.every(Boolean), JSON.stringify(acik))
    await p.screenshot({ path: join(CIKTI, '20-hoca-gorunumu.png') })
    const secim = () => p.evaluate(() => localStorage.getItem('zapedu.hocaGorunumu'))
    await kartlar.nth(2).click()
    denetle('seçim bu bilgisayarda saklanır', (await secim()) === 'kadin-kapali')
    await p.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const adres = await p.locator('[data-hoca] img').first().getAttribute('src').catch(() => null)
    denetle('perdedeki hoca seçilen görünümü kullanır', !!adres && adres.includes('hoca-kadin-kapali'), String(adres))
    await p.goto(`${BASE}#/panel`)
    await p.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 20000 })
    await p.locator('[data-denetim="hoca-gorunumu"] summary').click({ timeout: 20000 })
    await bekle(1500)
    await kartlar.first().click({ timeout: 10000 })
    denetle('klasik hocaya geri dönülür', (await secim()) === 'klasik')
  },

  // 21: hızlı provada takımlı oyunun lobisinde takım sütunları
  async 21() {
    const s = await sahneKur('21')
    const panel = await sayfaAc(1366, 768, { girisli: true })
    await panel.goto(`${BASE}#/panel`)
    await panel.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 20000 })
    await panel.getByRole('button', { name: /Demo \/ prova/ }).click({ timeout: 15000 })
    await panel.locator('[data-denetim="demo-secici"]').locator(`a[href*="${s.akis.id}"]`).click({ timeout: 15000 })
    await panel.getByRole('button', { name: /Oyunları izle/ }).click({ timeout: 15000 })
    await panel.locator('[data-denetim="prova-kapat"]').waitFor({ timeout: 10000 })
    await panel.getByRole('button', { name: /Prova denetimlerini aç|🧪 Prova/ }).first().click({ timeout: 15000 })
    await panel.getByRole('button', { name: /Halat/ }).first().click({ timeout: 15000 })
    await bekle(6000)
    denetle('prova lobisinde takım sütunları ve üyeler görünür', await gorunur(panel.getByText(/[1-9][0-9]* kişi takımını seçti/), 20000))
    await panel.screenshot({ path: join(CIKTI, '21-prova-takim-lobisi.png') })
    // Prova çubuğu açıkken alt şeritler (varsa) çubuğun altında kalmaz
    const cakisma = await panel.evaluate(() => {
      const cubuk = [...document.querySelectorAll('div')].find((d) => d.firstElementChild?.textContent?.includes('Hızlı prova') && getComputedStyle(d).position === 'fixed')
      const alt = document.querySelector('[data-denetim="alt"]')
      if (!cubuk) return 'çubuk bulunamadı'
      if (!alt) return 'ok-alt-şerit-yok'
      return alt.getBoundingClientRect().bottom <= cubuk.getBoundingClientRect().top + 1 ? 'ok' : `çakışıyor: alt şerit alt kenarı ${Math.round(alt.getBoundingClientRect().bottom)}, çubuk üst kenarı ${Math.round(cubuk.getBoundingClientRect().top)}`
    })
    denetle('prova çubuğu alt şeritleri kapatmaz', cakisma.startsWith('ok'), cakisma)
    const provaAlt = await panel.evaluate(() => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--prova-alt') || '0', 10))
    denetle('prova çubuğu açıkken alt boşluk (--prova-alt) yayınlanır', provaAlt > 40, `${provaAlt}px`)
    // Lobinin kodu ve Başlat düğmesi prova çubuğunun altında kalmaz (gerçek ölçüm: çubuğun üst kenarı düğmenin alt kenarından yukarıda olmamalı)
    const lobiKutu = await panel.evaluate(() => {
      const cubuk = [...document.querySelectorAll('div')].find((d) => d.firstElementChild?.textContent?.includes('Hızlı prova') && getComputedStyle(d).position === 'fixed')
      const dugme = [...document.querySelectorAll('button')].find((b) => /Başlat/.test(b.textContent ?? '') && !cubuk?.contains(b))
      if (!cubuk || !dugme) return 'bulunamadı'
      const d = dugme.getBoundingClientRect()
      const c = cubuk.getBoundingClientRect()
      return d.bottom <= c.top + 1 ? 'ok' : `Başlat düğmesi alt kenarı ${Math.round(d.bottom)}, çubuk üst kenarı ${Math.round(c.top)}`
    })
    denetle('lobide Başlat düğmesi prova çubuğunun altında kalmaz', lobiKutu === 'ok', lobiKutu)
    // Oyun başlayınca (sahne alt şeritleri açılır) çubuk ile şeritler yine çakışmaz
    await panel.getByRole('button', { name: /Başlat/ }).first().click({ timeout: 15000 }).catch(() => {})
    await bekle(9000)
    await panel.screenshot({ path: join(CIKTI, '21-prova-oyun-alt.png') })
    const cakisma2 = await panel.evaluate(() => {
      const cubuk = [...document.querySelectorAll('div')].find((d) => d.firstElementChild?.textContent?.includes('Hızlı prova') && getComputedStyle(d).position === 'fixed')
      if (!cubuk) return 'çubuk bulunamadı'
      const ust = cubuk.getBoundingClientRect().top
      // Çubuğun üst kenarının altına inen, çubuğun parçası olmayan sabit konumlu öğeler
      const bindirenler = [...document.querySelectorAll('[data-denetim="alt"], [data-denetim="soru-seridi"], main, section')].filter((e) => !cubuk.contains(e) && getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().bottom > ust + 1 && e.getBoundingClientRect().top < ust).map((e) => e.getAttribute('data-denetim') ?? e.tagName)
      return bindirenler.length ? 'bindiren: ' + bindirenler.join(',') : 'ok'
    })
    denetle('oyun sahnesinde prova çubuğuna binen alt şerit yok', cakisma2 === 'ok', cakisma2)
  },

  // 29: oyun alanı oranı: Kale, Kule, Halat, Mahalle Kapışması, Orman sahnesinde oyun/harita alanı ekranın en az %60'ı;
  // her öğrencinin üstünde en fazla bir enerji çubuğu. Prova çubuğu gizlenerek ölçülür. Rapor: denetim/<etiket>/alan-orani.md
  async 29() {
    const s = await sahneKur('29')
    const OYUNLAR = [
      ['Kale kuşatması', 'Kale'],
      ['Kule yarışı', 'Kule'],
      ['Halat çekme', 'Halat'],
      ['Mahalle Kapışması', 'Kavga'],
      ["Orman'dan eve dönüş", 'Orman'],
    ]
    const EKRANLAR = [[1366, 768], [1920, 1080]]
    const SAYILAR = [30, 100]
    const satirlar = []
    for (const [w, h] of EKRANLAR) {
      const p = await sayfaAc(w, h, { girisli: true })
      await p.goto(`${BASE}#/panel`)
      await p.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 20000 })
      await p.getByRole('button', { name: /Demo \/ prova/ }).click({ timeout: 15000 })
      await p.locator('[data-denetim="demo-secici"]').locator(`a[href*="${s.akis.id}"]`).click({ timeout: 15000 })
      await p.getByRole('button', { name: /Oyunları izle/ }).click({ timeout: 15000 })
      await p.locator('[data-denetim="prova-kapat"]').waitFor({ timeout: 10000 })
      await p.getByRole('button', { name: /Prova denetimlerini aç|🧪 Prova/ }).first().click({ timeout: 15000 })
      for (const n of SAYILAR) {
        for (const [dugme, kisa] of OYUNLAR) {
          // Çubuk açıkken sayı ve oyun seçilir, sonra çubuk gizlenip sahne tam boyutta ölçülür
          if (!(await p.getByRole('button', { name: /Çubuğu gizle/ }).count())) await p.getByRole('button', { name: /Prova denetimlerini aç|🧪 Prova/ }).first().click({ timeout: 10000 }).catch(() => {})
          await p.getByRole('button', { name: new RegExp('^' + n + '$') }).first().click({ timeout: 10000 })
          await p.getByRole('button', { name: dugme }).first().click({ timeout: 15000 })
          await bekle(5000)
          await p.getByRole('button', { name: /Başlat/ }).first().click({ timeout: 15000 }).catch(() => {})
          await bekle(9000)
          await p.getByRole('button', { name: /Çubuğu gizle/ }).first().click({ timeout: 10000 }).catch(() => {})
          await bekle(1200)
          const o = await p.evaluate(() => {
            const e = document.querySelector('[data-denetim="oyun-alani"]') ?? document.querySelector('[data-denetim="sahne"]')
            const r = e ? e.getBoundingClientRect() : null
            const kisiler = [...document.querySelectorAll('[data-oyuncu], [data-kadro-hucre]')]
            const cubuklu = kisiler.filter((k) => k.querySelector('[data-denetim="enerji-cubugu"]'))
            const cift = kisiler.filter((k) => k.querySelectorAll('[data-denetim="enerji-cubugu"]').length > 1).length
            return { var: !!r, yuk: r ? Math.round(r.height) : 0, vh: window.innerHeight, kisi: kisiler.length, cubuklu: cubuklu.length, cift, kadro: !!document.querySelector('[data-denetim="kadro"]') }
          })
          const oran = o.var ? Math.round((100 * o.yuk) / o.vh) : 0
          await p.screenshot({ path: join(CIKTI, `29-${kisa}-${w}-${n}.png`) })
          satirlar.push({ w, h, n, kisa, oran, ...o })
          denetle(`${kisa} ${w}x${h} ${n} oyuncu: oyun alanı >= %60`, oran >= 60, `%${oran} (${o.yuk}/${o.vh} px)`)
          denetle(`${kisa} ${w}x${h} ${n} oyuncu: öğrenci başına en fazla bir enerji çubuğu`, o.cift === 0, `çift: ${o.cift}, çubuklu: ${o.cubuklu}/${o.kisi}`)
        }
      }
    }
    const md = [
      '# Oyun alanı oranı',
      '',
      '`node scripts/ders-gunu-testi.mjs --senaryo 29`: hızlı provada her oyun 30 ve 100 sahte öğrenciyle, prova çubuğu gizli; oyun alanı (data-denetim="oyun-alani", yoksa sahnenin kendisi) yüksekliği ekran yüksekliğinin yüzdesi olarak ölçülür. Hedef: en az %60.',
      '',
      '| Oyun | Ekran | Oyuncu | Alan yüksekliği | Oran | Öğrenci | Çubuklu | Çift çubuk | Alt şerit |',
      '|---|---|---|---|---|---|---|---|---|',
      ...satirlar.map((r) => `| ${r.kisa} | ${r.w}x${r.h} | ${r.n} | ${r.yuk} px | %${r.oran} ${r.oran >= 60 ? '✓' : '✗'} | ${r.kisi} | ${r.cubuklu} | ${r.cift} | ${r.kadro ? 'var' : 'yok'} |`),
      '',
    ].join('\n')
    mkdirSync(join(KOK, 'denetim', ETIKET), { recursive: true })
    writeFileSync(join(KOK, 'denetim', ETIKET, 'alan-orani.md'), md)
  },

  // 30: 10 seçenekli sıralama (100 sanal öğrenci): matris her satır ve sütunda kişi sayısına eşit, 10 x 10 perdede taşmaz,
  // telefonda 10 satır görünür, 11 elemanlı sıralama reddedilir. (0090 canlıda uygulanmış olmalı.)
  async 30() {
    const s = await sahneKur('30')
    const secenekler = Array.from({ length: 10 }, (_, i) => ({ ad: `Seçenek ${i + 1}` }))
    const [siralama] = tamam(
      await hoca
        .from('lesson_steps')
        .insert([{ lesson_id: s.akis.id, sira: 10, tur: 'oylama', ayar: { soru: 'On sırala', mod: 'gorsel_siralama', secenekler } }])
        .select('id, sira'),
    )
    await hoca.from('sessions').update({ aktif_adim: siralama.id, soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', s.id)
    const cihazlar = Array.from({ length: 100 }, (_, i) => `onbot-${i}-${Date.now()}`)
    // 10 dönüşümlü sıralama, her biri 10 kişi: her seçenek her sıraya tam 10 kez konur
    const dizi = (k) => Array.from({ length: 10 }, (_, i) => (i + k) % 10).join(',')
    let kabul = 0
    for (let i = 0; i < cihazlar.length; i += 10) {
      const sonuc = await Promise.all(cihazlar.slice(i, i + 10).map((c, k) => anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: c, p_metin: dizi((i + k) % 10), p_taraf: null })))
      kabul += sonuc.filter((r) => r.data?.durum === 'tamam').length
    }
    denetle('100 sanal öğrencinin 10 seçenekli sıralaması kabul edilir', kabul === 100, `${kabul}/100`)
    const on1 = (await anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: 'onbot-gecersiz-1', p_metin: '0,1,2,3,4,5,6,7,8,9,10', p_taraf: null })).data
    denetle('11 elemanlı sıralama reddedilir', on1?.hata === 'siralama_gecersiz', JSON.stringify(on1))
    const tekrar = (await anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: 'onbot-gecersiz-2', p_metin: '0,1,2,3,4,5,6,7,8,8', p_taraf: null })).data
    denetle('tekrarlı 10 elemanlı sıralama reddedilir', tekrar?.hata === 'siralama_gecersiz', JSON.stringify(tekrar))
    // Telefon: 10 satır, her ↑ ↓ düğmesi en az 44 px
    const tel = await sayfaAc(390, 800)
    const kod = await kodAl(s.id)
    await tel.goto(`${BASE}#/katil?kod=${kod}`)
    await tel.locator('#kimlik').fill('901', { timeout: 20000 })
    await tel.getByRole('button', { name: 'Katıl', exact: true }).click()
    const liste = tel.locator('[data-denetim="siralama-listesi"]')
    denetle('telefonda 10 satırlık sıralama listesi görünür', (await gorunur(liste, 20000)) && (await liste.locator('li').count()) === 10)
    const kutu = await liste.evaluate((ol) => ({ yuk: Math.round(ol.getBoundingClientRect().height), kucukDugme: [...ol.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).length, ornek: [...ol.querySelectorAll('button')].slice(0, 2).map((b) => { const r = b.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) }).join(',') }))
    denetle('telefonda 10 satır 600 px içinde ve düğmeler en az 44 px', kutu.yuk <= 600 && kutu.kucukDugme === 0, `${kutu.yuk}px, küçük düğme ${kutu.kucukDugme}, örnek ${kutu.ornek}`)
    // Sayfa sonuna kaydırınca son satır alttaki tepki çubuğunun ve sınıf düğmelerinin üstünde kalmalı
    const alt = await tel.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight)
      await new Promise((r) => setTimeout(r, 400))
      const son = [...document.querySelectorAll('[data-denetim="siralama-listesi"] li')].pop()
      const g = son.getBoundingClientRect()
      return { sonAlt: Math.round(g.bottom), pencere: window.innerHeight }
    })
    denetle('telefonda sayfa sonunda son sıralama satırı alt çubukların üstünde', alt.sonAlt <= alt.pencere - 56, `son satır alt ${alt.sonAlt}, pencere ${alt.pencere}`)
    await tel.screenshot({ path: join(CIKTI, '30-siralama-telefon.png') })
    const tasma = await tel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    denetle('telefonda yatay taşma yok', tasma <= 0, `taşma ${tasma}`)
    // Perde: sonuç matrisi
    await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', s.id)
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      const perde = await sayfaAc(w, h, { girisli: true })
      await perde.goto(`${BASE}#/sahne/${s.id}`)
      await perde.waitForFunction(() => /100 kişi/.test(document.querySelector('[data-denetim="anket-sonucu"]')?.textContent ?? ''), null, { timeout: 30000 }).catch(() => {})
      const m = await perde.evaluate(() => {
        const t = document.querySelector('[data-denetim="anket-matris"]')
        if (!t) return null
        const satirlar = [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].slice(1, -1).map((td) => Number(td.textContent)))
        const kutu = t.getBoundingClientRect()
        const sonuc = document.querySelector('[data-denetim="anket-sonucu"]').getBoundingClientRect()
        return {
          satir: satirlar.length,
          sutun: satirlar[0]?.length ?? 0,
          satirToplamlari: satirlar.map((r) => r.reduce((a, b) => a + b, 0)),
          sutunToplamlari: satirlar[0]?.map((_, j) => satirlar.reduce((a, r) => a + r[j], 0)) ?? [],
          sagTasma: Math.round(kutu.right - window.innerWidth),
          altTasma: Math.round(sonuc.bottom - window.innerHeight),
          genel: document.querySelectorAll('[data-denetim="genel-siralama"] span').length,
        }
      })
      denetle(`${w}x${h}: 10 x 10 matris görünür`, !!m && m.satir === 10 && m.sutun === 10, JSON.stringify(m)?.slice(0, 120))
      denetle(`${w}x${h}: her satır ve sütunun toplamı 100`, !!m && m.satirToplamlari.every((x) => x === 100) && m.sutunToplamlari.every((x) => x === 100))
      denetle(`${w}x${h}: matris ve genel sıralama ekrana sığar`, !!m && m.sagTasma <= 0 && m.altTasma <= 0 && m.genel >= 10, `sağ ${m?.sagTasma}, alt ${m?.altTasma}, genel ${m?.genel}`)
      await perde.screenshot({ path: join(CIKTI, `30-matris-${w}.png`) })
    }
  },

  // 31: telefonda slayt varsayılan olarak resimle görünür (0091 canlıda uygulanmış olmalı): yazısız sunumda resim (tasarruf kapalı ve açık),
  // yazılı sunumda resim, tasarrufta yazı, resim yüklenemezse yazı; bir ileri slayt önceden iner.
  async 31() {
    const s = await sahneKur('31')
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
    const sunum = async (ad, metinler, yukle) => {
      const p = tamam(await hoca.from('presentations').insert({ subject_id: s.ders.subject_id, ad, sayfa_sayisi: metinler.length, metinler, gorseller_hazir: true }).select('id').single())
      for (const no of yukle) {
        const { error } = await hoca.storage.from('slayt-gorselleri').upload(`${s.ders.subject_id}/${p.id}/${no}`, png, { contentType: 'image/png', upsert: true })
        if (error) throw error
      }
      return p.id
    }
    const yazisiz = await sunum('Yazısız sunum', ['', ''], [1, 2])
    const yazili = await sunum('Yazılı sunum', ['Birinci başlık\nBirinci satır', 'İkinci başlık\nİkinci satır'], [1])
    const adimlar = tamam(
      await hoca
        .from('lesson_steps')
        .insert([
          { lesson_id: s.akis.id, sira: 20, tur: 'slayt', presentation_id: yazisiz, sayfa_no: 1 },
          { lesson_id: s.akis.id, sira: 21, tur: 'slayt', presentation_id: yazili, sayfa_no: 1 },
          { lesson_id: s.akis.id, sira: 22, tur: 'slayt', presentation_id: yazili, sayfa_no: 2 },
        ])
        .select('id, sira'),
    ).sort((a, b) => a.sira - b.sira)
    const git = (a) => hoca.from('sessions').update({ aktif_adim: a.id, soru_durum: null }).eq('id', s.id)
    await git(adimlar[0])
    const kod = await kodAl(s.id)
    const tel = await sayfaAc(390, 800)
    const istekler = []
    tel.on('request', (r) => {
      if (r.url().includes('slayt-gorselleri')) istekler.push(r.url())
    })
    await tel.goto(`${BASE}#/katil?kod=${kod}`)
    await tel.locator('#kimlik').fill('901', { timeout: 20000 })
    await tel.getByRole('button', { name: 'Katıl', exact: true }).click()
    const resim = tel.locator('img[alt^="Slayt"]')
    denetle('yazısız sunumda resim görünür (tasarruf kapalı)', await gorunur(resim, 25000))
    let onceden = false
    for (let i = 0; i < 20 && !onceden; i++) {
      onceden = istekler.some((u) => u.endsWith(`/${yazisiz}/2`))
      if (!onceden) await bekle(500)
    }
    denetle('bir ileri slayt önceden iner', onceden, `${istekler.length} istek`)
    await tel.screenshot({ path: join(CIKTI, '31-yazisiz-resim.png') })
    await tel.getByRole('switch', { name: 'Veri tasarrufu' }).click()
    denetle('yazısız sunumda tasarruf açıkken de resim iner ve not çıkar', (await gorunur(resim, 10000)) && (await gorunur(tel.locator('[data-denetim="yazi-yok-notu"]'), 5000)))
    await tel.getByRole('switch', { name: 'Veri tasarrufu' }).click()
    await git(adimlar[1])
    denetle('yazılı sunumda varsayılan resim görünür', await gorunur(resim, 25000))
    await tel.getByRole('button', { name: 'Yazıyı göster' }).click()
    denetle('"Yazıyı göster" metni açar', await gorunur(tel.getByText('Birinci satır'), 5000))
    await git(adimlar[2])
    await tel.waitForFunction(() => /İkinci/.test(document.body.innerText) || !!document.querySelector('img[alt="Slayt 2"]'), null, { timeout: 25000 }).catch(() => {})
    denetle('resmi olmayan ikinci sayfada yazı görünür (resim yüklenemedi)', await gorunur(tel.getByText('İkinci satır'), 20000))
    await tel.screenshot({ path: join(CIKTI, '31-resim-yuklenemedi.png') })
    await git(adimlar[1])
    await gorunur(resim, 25000)
    await tel.getByRole('switch', { name: 'Veri tasarrufu' }).click()
    denetle('yazılı sunumda tasarruf açıkken yazı görünür, resim yok', (await gorunur(tel.getByText('Birinci satır'), 10000)) && (await resim.count()) === 0)
    await tel.screenshot({ path: join(CIKTI, '31-tasarruf-yazi.png') })
    await tel.evaluate(() => localStorage.removeItem('amfi_veri_tasarrufu'))
    await hoca.storage.from('slayt-gorselleri').remove([1, 2].map((n) => `${s.ders.subject_id}/${yazisiz}/${n}`).concat([`${s.ders.subject_id}/${yazili}/1`]))
  },

  // 32: ⋯ menüsü seçimden, dışarı tıklamadan ve Esc'den sonra kapanır; alt öğrenci şeridi anahtarı tercihi saklar
  async 32() {
    const s = await sahneKur('32')
    // Sahne araç çubuğu bilgisayar ve tablet içindir (telefonda hoca Kumanda'yı kullanır); 390 genişlikte çubuk yana kayar, o yüzden 768 denenir
    for (const [w, h] of [[1366, 768], [768, 1024]]) {
      const p = await sayfaAc(w, h, { girisli: true })
      await p.goto(`${BASE}#/sahne/${s.id}`)
      const ozet = p.locator('summary', { hasText: '⋯' }).first()
      const acikMi = () => ozet.evaluate((e) => e.parentElement.open)
      await ozet.waitFor({ timeout: 25000 })
      await ozet.click()
      denetle(`${w}: menü açılır`, await acikMi())
      const ayarlar = p.locator('[data-kume="ayarlar"]')
      denetle(`${w}: yoklama kümesi açık, ses ve oyun ayarları kapalı gelir`, (await p.locator('[data-kume="yoklama"]').evaluate((e) => e.open)) && !(await ayarlar.evaluate((e) => e.open)))
      if (w === 1366) {
        const olcu = await ozet.evaluate((e) => { const m = e.nextElementSibling; return [m.scrollHeight, m.clientHeight, Math.round(m.getBoundingClientRect().bottom)] })
        denetle('1366x768: menü ilk açıldığında kaydırma çubuğu yok', olcu[0] <= olcu[1] && olcu[2] <= h, olcu.join(' / '))
        await p.screenshot({ path: join(CIKTI, '32-menu-ilk-acilis.png') })
      }
      await ayarlar.locator('> summary').click()
      denetle(`${w}: küme açılınca menü açık kalır`, await acikMi())
      await p.getByRole('button', { name: /Ses efektleri/ }).click()
      denetle(`${w}: bir seçenek tıklanınca menü kapanır`, !(await acikMi()))
      await ozet.click()
      await p.mouse.click(40, Math.floor(h / 2))
      denetle(`${w}: dışarı tıklanınca menü kapanır`, !(await acikMi()))
      await ozet.click()
      await p.keyboard.press('Escape')
      denetle(`${w}: Esc ile menü kapanır`, !(await acikMi()))
      await ozet.click()
      // Ok tuşları sahnede adım değiştirir (sunum kumandası için kaydırıcı yazı alanı sayılmaz); kaydırıcı fareyle ayarlanır
      await p.locator('input[aria-label="Ses düzeyi"]').fill('45')
      await bekle(400)
      denetle(`${w}: ses kaydırıcısı kullanılırken menü açık kalır`, await acikMi())
      if (w === 1366) {
        const dugme = p.locator('[data-denetim="alt-serit-anahtari"]')
        const once = await dugme.innerText()
        await dugme.click()
        await ozet.click()
        const sonra = await p.locator('[data-denetim="alt-serit-anahtari"]').innerText()
        denetle('alt öğrenci şeridi anahtarı değişir ve tercih saklanır', once !== sonra && (await p.evaluate(() => localStorage.getItem('amfi_alt_serit'))) !== null, `${once} → ${sonra}`)
        await p.evaluate(() => localStorage.removeItem('amfi_alt_serit'))
      }
      if (w === 1366) {
        // ? tuşu rehberi açar ve kapatır (menü kapanmış olmalı: önce dışarı tıkla)
        await p.keyboard.press('Escape')
        await p.locator('body').click({ position: { x: 600, y: 400 } })
        await p.keyboard.press('?')
        const rehber = p.getByRole('dialog', { name: 'Ders günü rehberi' })
        denetle('? tuşu rehberi açar', await gorunur(rehber, 5000))
        denetle('rehberde L ve ? kısayolları yazar', /L: lazer/.test(await rehber.innerText().catch(() => '')))
        await p.keyboard.press('Escape')
        await bekle(300)
        denetle('Esc rehberi kapatır', (await rehber.count()) === 0)
        // S tuşu sade görünümü açar ve kapatır (anahtarın aria-pressed değeri menüden okunur)
        const sadeDurum = async () => {
          await ozet.click()
          const d = await p.locator('[data-denetim="sade-anahtari"]').getAttribute('aria-pressed')
          await ozet.click()
          return d
        }
        await p.keyboard.press('s')
        denetle('S tuşu sade görünümü açar', (await sadeDurum()) === 'true')
        await p.keyboard.press('s')
        denetle('S tuşu ikinci basışta sade görünümü kapatır', (await sadeDurum()) === 'false')
      }
      if (w === 1366) {
        // Açık soruda sınıf nabzı (dar çubukta gizlenir: Bitir düğmesini kesmesin) (cevap sayısı) üst çubukta görünür
        await p.keyboard.press('Escape')
        await p.locator('body').click({ position: { x: 300, y: 500 } })
        await p.keyboard.press('ArrowRight')
        await bekle(1500)
        await p.keyboard.press('ArrowRight')
        await bekle(1500)
        const nabiz = p.locator('[data-denetim="sinif-nabzi"]')
        denetle('açık soruda sınıf nabzı üst çubukta görünür', await gorunur(nabiz, 8000), await nabiz.innerText().catch(() => ''))
      }
      await p.screenshot({ path: join(CIKTI, `32-menu-${w}.png`) })
    }
  },

  // 33: soru bankasında geçmiş doğru oranı ve "çok kolay / çok zor" işareti
  async 33() {
    const s = await sahneKur('33')
    const { cihazlar } = await sanalOyuncular(s.id, 10)
    for (const [i, adim] of s.adimlar.slice(0, 2).entries()) {
      await yaz(s.id, { aktif_adim: adim.id, soru_durum: 'acik' })
      await bekle(800)
      const dogru = (await anon.rpc('test_dogru_index', { p_session: s.id })).data?.dogru_index ?? 0
      // 1. soruyu herkes bilir (çok kolay), 2. soruyu yalnız biri bilir (çok zor)
      await Promise.all(cihazlar.map((c, k) => anon.rpc('cevap_ver', { p_session: s.id, p_cihaz: c, p_secim: i === 0 || k === 0 ? dogru : (dogru + 1) % 4 })))
      await yaz(s.id, { soru_durum: 'sonuc' })
      await bekle(500)
    }
    const p = await sayfaAc(1366, 900, { girisli: true })
    await p.goto(`${BASE}#/panel/soru-arsivi`)
    await p.locator('[data-denetim="arsiv-icerik"]').selectOption(s.ders.subject_id, { timeout: 20000 })
    const paket = p.locator('summary').filter({ hasText: 'Gun' }).first()
    await paket.waitFor({ timeout: 20000 })
    const zorluklar = p.locator('[data-denetim="soru-zorluk"]')
    await zorluklar.first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
    if (!(await zorluklar.first().isVisible().catch(() => false))) await paket.click()
    denetle('cevaplanan iki soruda doğru oranı görünür', (await gorunur(zorluklar.first(), 15000)) && (await zorluklar.count()) === 2, `${await zorluklar.count()} satır`)
    const metin = (await zorluklar.allInnerTexts()).join(' | ')
    denetle('herkesin bildiği soru %100 ve "çok kolay"', /%100 doğru \(10 cevap\)[\s\S]*çok kolay/.test(metin), metin)
    denetle('tek kişinin bildiği soru %10 ve "çok zor"', /%10 doğru \(10 cevap\)[\s\S]*çok zor/.test(metin), metin)
    await p.screenshot({ path: join(CIKTI, '33-zorluk.png'), fullPage: false })
  },

  // 34: oyun sonunda telefonda kişisel özet: sıra, puan, doğru, seri ve o oturumda kazanılan rozet
  async 34() {
    const s = await sahneKur('34')
    const tel = await telefonKatil(await kodAl(s.id), '901')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id, soru_durum: 'acik' })
    const dogru = (await anon.rpc('test_dogru_index', { p_session: s.id })).data?.dogru_index ?? 0
    const cihaz = await tel.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => /cihaz/i.test(k))))
    await anon.rpc('cevap_ver', { p_session: s.id, p_cihaz: cihaz, p_secim: dogru })
    await yaz(s.id, { soru_durum: 'sonuc' })
    tamam(await hoca.rpc('rozetleri_hesapla', { p_session: s.id }))
    await bekle(1500)
    const kanal = anon.channel(`final:${s.id}`, { config: { broadcast: { ack: true } } })
    await new Promise((r) => kanal.subscribe((durum) => durum === 'SUBSCRIBED' && r()))
    await kanal.send({ type: 'broadcast', event: 'final', payload: {} })
    const kart = tel.getByRole('dialog', { name: 'Yarışma sonucun' })
    denetle('final kartı telefonda açılır', await gorunur(kart, 15000))
    denetle('kartta doğru sayısı ve en iyi seri yazar', /doğru[\s\S]*en iyi seri/.test(await kart.innerText().catch(() => '')))
    denetle('kartta kazanılan rozet görünür', await gorunur(kart.locator('[data-rozet="ilk-dogru"]'), 10000))
    await tel.screenshot({ path: join(CIKTI, '34-telefon-final.png') })
    await anon.removeChannel(kanal)
  },

  // 35: oyun sonrası hoca özeti Kumanda'da: yardım gereken, en çok gelişen ve en hızlı (perdede yok)
  async 35() {
    const s = await sahneKur('35')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const o = await oyunBaslat(s, 'zombi')
    const adimlar = tamam(await hoca.from('lesson_steps').select('id, sira').eq('lesson_id', o.lesson_id).order('sira'))
    const { cihazlar } = await sanalOyuncular(s.id, 6)
    for (const [i, adim] of adimlar.entries()) {
      await yaz(s.id, { aktif_adim: adim.id, soru_durum: 'acik' })
      await bekle(800)
      const dogru = (await anon.rpc('test_dogru_index', { p_session: s.id })).data?.dogru_index ?? 0
      // 1. oyuncu yalnız ikinci yarıda bilir (gelişen), 2. oyuncu her zaman bilir (hızlı), ötekiler bilmez
      await Promise.all(cihazlar.map((c, k) => anon.rpc('cevap_ver', { p_session: s.id, p_cihaz: c, p_secim: k === 1 || (k === 0 && i >= adimlar.length / 2) ? dogru : (dogru + 1) % 4 })))
      await yaz(s.id, { soru_durum: 'sonuc' })
      await bekle(500)
    }
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const k = await sayfaAc(390, 844)
    await k.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    await k.getByRole('tab', { name: /Etkinlik/ }).click({ timeout: 20000 })
    const kart = k.locator('[data-denetim="enerji-ozeti"]')
    denetle('Kumanda\'da özet kartı görünür', await gorunur(kart, 25000))
    denetle('en çok gelişen listesi çıkar', await gorunur(kart.locator('[data-denetim="ozet-gelisen"]'), 10000), await kart.innerText().catch(() => ''))
    denetle('en hızlı listesi çıkar', await gorunur(kart.locator('[data-denetim="ozet-hizli"]'), 10000))
    denetle('perdede özet yok', (await perde.locator('[data-denetim="enerji-ozeti"]').count()) === 0)
    await k.screenshot({ path: join(CIKTI, '35-kumanda-ozet.png'), fullPage: true })
  },

  // 36: oturum sayfasında ders raporu (indirilen HTML) ve zor soruyu akışa tekrar sorusu olarak ekleme
  async 36() {
    const s = await sahneKur('36')
    const { cihazlar } = await sanalOyuncular(s.id, 4)
    await yaz(s.id, { aktif_adim: s.adimlar[0].id, soru_durum: 'acik' })
    await bekle(800)
    const dogru = (await anon.rpc('test_dogru_index', { p_session: s.id })).data?.dogru_index ?? 0
    await Promise.all(cihazlar.map((c, k) => anon.rpc('cevap_ver', { p_session: s.id, p_cihaz: c, p_secim: k === 0 ? dogru : (dogru + 1) % 4 })))
    await yaz(s.id, { soru_durum: 'sonuc' })
    const hedef = tamam(await hoca.from('lessons').insert({ subject_id: s.ders.subject_id, ad: 'Sonraki hafta', sira: 1 }).select('id').single())
    const p = await sayfaAc(1366, 900, { girisli: true, indirme: true })
    await p.goto(`${BASE}#/panel/oturum/${s.id}`)
    const kart = p.locator('[data-denetim="ders-raporu"]')
    denetle('ders raporu kartı görünür', await gorunur(kart, 20000))
    denetle('zor soru listelenir ve seçili gelir', (await gorunur(kart.locator('[data-denetim="zor-sorular"]'), 15000)) && (await kart.locator('input[type="checkbox"]').count()) === 1 && (await kart.locator('input[type="checkbox"]').isChecked()))
    const bekleyen = p.waitForEvent('download', { timeout: 20000 })
    await kart.getByRole('button', { name: /Raporu indir/ }).click()
    const dosya = await bekleyen
    const yol = join(CIKTI, '36-ders-raporu.html')
    await dosya.saveAs(yol)
    const html = readFileSync(yol, 'utf8')
    denetle('raporda yoklama, sıralama, sorular ve tekrar listesi var', ['Yoklama:', 'Yarışma sıralaması', 'Sorular (zordan kolaya)', 'Tekrar edilmeye değer sorular'].every((x) => html.includes(x)))
    await kart.getByLabel('Tekrar soruları için akış').selectOption(hedef.id)
    await kart.getByRole('button', { name: /tekrar sorusu olarak ekle/ }).click()
    denetle('ekleme mesajı çıkar', await gorunur(kart.getByText(/1 soru "Sonraki hafta" akışının sonuna eklendi/), 10000))
    await kart.getByRole('button', { name: /tekrar sorusu olarak ekle/ }).click()
    denetle('ikinci kez eklenmez', await gorunur(kart.getByText(/zaten var/), 10000))
    const adimlar = tamam(await hoca.from('lesson_steps').select('question_id, tur').eq('lesson_id', hedef.id))
    denetle('akışta tek soru adımı var', adimlar.length === 1 && adimlar[0].tur === 'soru')
    await p.screenshot({ path: join(CIKTI, '36-oturum-sayfasi.png'), fullPage: true })
  },

  // 37: kalabalık takım lobisinde Başlat görünür kalır ve listeler üst üste binmez; hafta akışları sayısal sıralanır
  async 37() {
    const s = await sahneKur('37')
    // 10. hafta akışı önce açılır; liste yine de 1, 2, 10 sırasıyla gelmeli
    for (const [i, ad] of ['10. hafta: z', '1. hafta: a', '2. hafta: b'].entries()) tamam(await hoca.from('lessons').insert({ subject_id: s.ders.subject_id, ad, sira: 10 + i }).select('id').single())
    const { cihazlar } = await sanalOyuncular(s.id, 60)
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(2500)
    await yaz(s.id, { kumanda_istek: { tur: 'kahoot', paket: 'Gun', mod: 'okculuk', adet: 6, zorluk: 'orta', sure: 6, t: Date.now() } })
    const baslat = perde.getByRole('button', { name: /▶ Başlat/ }).first()
    denetle('takım lobisi açılır', await gorunur(baslat, 25000))
    await bekle(1500)
    // Takımlar açıldıktan sonra katılanların çoğu takımını seçer, bir kısmı seçmez
    for (const [i, c] of cihazlar.entries()) if (i % 9 !== 8) await anon.rpc('takim_sec', { p_session: s.id, p_cihaz: c, p_takim: (i % 6) + 1 })
    await bekle(5000)
    const kutu = await baslat.boundingBox()
    const gorunum = perde.viewportSize()
    denetle('Başlat düğmesi ekranda görünür', !!kutu && kutu.y >= 0 && kutu.y + kutu.height <= gorunum.height + 1, JSON.stringify(kutu))
    const taban = await perde.evaluate(() => {
      const sag = document.querySelector('[data-denetim="lobi-kod"]')?.closest('section')?.nextElementSibling
      const dugmeler = document.querySelector('[data-denetim="lobi-dugmeleri"]')
      if (dugmeler?.parentElement) dugmeler.parentElement.scrollTop = 1e6 // en alta kaydır: düğme çubuğu listenin üstünde kalmamalı
      const r = (e) => (e ? e.getBoundingClientRect() : null)
      const a = r(sag)
      const b = r(dugmeler)
      return { sagAlt: a?.bottom ?? null, dugmeUst: b?.top ?? null, tasma: sag ? sag.scrollHeight - sag.clientHeight : null }
    })
    denetle('sağ liste düğmelerin üstüne taşmaz', taban.sagAlt !== null && taban.dugmeUst !== null && taban.sagAlt <= taban.dugmeUst + 1, JSON.stringify(taban))
    await perde.screenshot({ path: join(CIKTI, '37-takim-lobisi.png') })
    // Hafta sırası: akış listesi sayısal
    const panel = await sayfaAc(1366, 900, { girisli: true })
    await panel.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    // Seçici ders açıkken çizilmez
    await yaz(s.id, { bitti: new Date().toISOString() })
    await panel.reload()
    await panel.locator('[data-denetim="baslat-secim"]').waitFor({ timeout: 20000 })
    const secici = panel.locator('select.giris-kutusu', { has: panel.locator('option', { hasText: '10. hafta: z' }) }).first()
    await secici.waitFor({ state: 'attached', timeout: 20000 }).catch(() => {})
    const secenekler = await secici.locator('option').allInnerTexts().catch(() => [])
    const i1 = secenekler.findIndex((x) => x.includes('1. hafta: a'))
    const i2 = secenekler.findIndex((x) => x.includes('2. hafta: b'))
    const i10 = secenekler.findIndex((x) => x.includes('10. hafta: z'))
    denetle('akış seçicide 10. hafta 2. haftadan sonra gelir', i1 > -1 && i2 > i1 && i10 > i2, secenekler.join(' | '))
  },

  // 38 yalnız istenince koşar (--senaryo 38): kumanda düğme taraması; hiç istek göndermeyen ve ekranı değiştirmeyen düğmeleri listeler
  async 38() {
    const s = await sahneKur('38')
    await sanalOyuncular(s.id, 6)
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(2500)
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const k = await sayfaAc(390, 844)
    let istek = 0
    k.on('request', (r) => {
      if (/supabase\.co|\/rest\/v1|\/rpc\//.test(r.url()) && r.method() !== 'GET') istek++
    })
    await k.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    await bekle(2500)
    const atla = /Dersi bitir|Etkinliği bitir|Kopyalandı|Kod:/
    async function tara(durum) {
      for (const sekme of [/^🎬 Ders$/, /Etkinlik/, /Ayarlar/]) {
        await k.getByRole('tab', { name: sekme }).click().catch(() => {})
        await bekle(700)
        const yer = k.locator('main button:visible')
        const n = await yer.count()
        const goruldu = new Set()
        for (let i = 0; i < n; i++) {
          const b = yer.nth(i)
          const ad = ((await b.innerText({ timeout: 1500 }).catch(() => '')) || (await b.getAttribute('aria-label').catch(() => '')) || '?').replace(/\s+/g, ' ').trim().slice(0, 50)
          if (!ad || atla.test(ad) || goruldu.has(ad) || /^(🎬|🎮|🔀|⚙️)/.test(ad)) continue
          goruldu.add(ad)
          if (!(await b.isEnabled().catch(() => false))) {
            console.log(`AUDIT ${durum} | ${sekme} | ${ad} -> devre dışı`)
            continue
          }
          const once = await k.locator('main').innerText()
          const i0 = istek
          const ok = await b.click({ timeout: 2000 }).then(() => true).catch(() => false)
          if (!ok) {
            console.log(`AUDIT ${durum} | ${sekme} | ${ad} -> TIKLANAMADI`)
            continue
          }
          await bekle(1300)
          const sonra = await k.locator('main').innerText()
          const etki = istek - i0
          const degisti = sonra !== once
          console.log(`AUDIT ${durum} | ${sekme} | ${ad} -> istek:${etki} ekran:${degisti ? 'değişti' : 'aynı'}${etki === 0 && !degisti ? '  <<< ETKİSİZ' : ''}`)
        }
      }
    }
    await tara('yoklama')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id, soru_durum: 'acik' })
    await bekle(2500)
    await tara('soru-acik')
    await yaz(s.id, { aktif_adim: s.adimlar[1].id, soru_durum: 'sonuc' })
    await bekle(2500)
    await tara('soru-sonuc')
    await oyunBaslat(s, 'halat').catch((e) => console.log('AUDIT oyun başlamadı', e.message))
    await bekle(3000)
    await tara('oyun')
    await k.screenshot({ path: join(CIKTI, '38-kumanda.png'), fullPage: true })
  },

  // 39: kumandanın yalnız Broadcast ile giden düğmeleri perdede gerçekten etki eder (emoji, ses, müzik, kalem, kod, lazer)
  async 39() {
    const s = await sahneKur('39')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const k = await sayfaAc(390, 844)
    await k.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    await bekle(2500)
    const ls = (ad) => perde.evaluate((a) => localStorage.getItem(a), ad)
    const kapa = async (sekme) => {
      await k.getByRole('tab', { name: sekme }).click()
      await bekle(600)
    }
    // Yoklama düğmesinin yazısı basınca hemen değişmeli (eskiden 30 saniyeye kadar eski kalıyordu)
    await k.getByRole('button', { name: 'Yoklamayı aç', exact: true }).click()
    denetle('"Yoklamayı aç" basınca yazı hemen "Yoklamayı kapat" olur', await gorunur(k.getByRole('button', { name: 'Yoklamayı kapat', exact: true }), 4000))
    await k.getByRole('button', { name: 'Yoklamayı kapat', exact: true }).click()
    denetle('"Yoklamayı kapat" basınca yazı hemen geri döner', await gorunur(k.getByRole('button', { name: /^Yoklamayı (yeniden )?aç$/ }), 4000))
    await kapa(/Ayarlar/)
    const emoji = k.locator('section', { hasText: 'Emoji tepkileri' })
    await emoji.getByRole('button', { name: 'Kapalı', exact: true }).click()
    await bekle(2500)
    denetle('emoji "Kapalı" perdede kapatır', (await ls('amfi_tepki')) === '0', String(await ls('amfi_tepki')))
    await emoji.getByRole('button', { name: 'Açık', exact: true }).click()
    await bekle(2500)
    denetle('emoji "Açık" perdede geri açar', (await ls('amfi_tepki')) === '1', String(await ls('amfi_tepki')))
    await k.getByRole('button', { name: '🔊 Efektler açık' }).click()
    await bekle(2500)
    const sesAnahtari = await perde.evaluate(() => Object.keys(localStorage).filter((x) => /ses/i.test(x) && !/muzik|duzey/i.test(x)))
    denetle('"Efektler açık" perdede sesi açar', sesAnahtari.length > 0 && (await ls(sesAnahtari[0])) === '1', JSON.stringify(sesAnahtari))
    await k.getByRole('button', { name: '🔇 Efektler kapalı' }).click()
    await bekle(2500)
    denetle('"Efektler kapalı" perdede sesi kapatır', sesAnahtari.length > 0 && (await ls(sesAnahtari[0])) === '0')
    await k.getByRole('button', { name: '🎵 Müzik açık' }).click()
    await bekle(2500)
    const muzikAnahtari = await perde.evaluate(() => Object.keys(localStorage).filter((x) => /muzik/i.test(x) && !/duzey/i.test(x)))
    denetle('"Müzik açık" perdede müziği açar', muzikAnahtari.length > 0 && (await ls(muzikAnahtari[0])) === '1', JSON.stringify(muzikAnahtari))
    // Ders sekmesi: kalem, kod gizle, lazer
    await kapa(/^🎬 Ders$/)
    const kalemBar = perde.locator('b', { hasText: /^✏️ Kalem$/ })
    denetle('çizim katmanı başta kapalı', (await kalemBar.count()) === 0)
    await k.getByRole('button', { name: /Kalem: kapalı/ }).click()
    denetle('kumandadaki Kalem perdede çizim araç çubuğunu açar', await gorunur(kalemBar, 8000))
    await k.getByRole('button', { name: /Kalem: açık/ }).click()
    await bekle(1500)
    denetle('Kaleme yeniden basmak perdedeki çizim katmanını kapatır', (await kalemBar.count()) === 0)
    denetle('dokunmatik yüzey lazer ve kalem kapalıyken görünmez', (await k.getByText('Dokunmatik yüzey').count()) === 0)
    // Kod şeridi: önce görünür, kumandadan gizlenir, tekrar gelir
    await yaz(s.id, { aktif_adim: s.adimlar[0].id, soru_durum: 'acik' })
    await bekle(2500)
    const kodSeridi = perde.locator('[data-denetim="kod"]')
    const once = await kodSeridi.count()
    await k.getByRole('button', { name: /Karekodu gizle \/ göster/ }).click()
    await bekle(2500)
    const sonra = await kodSeridi.count()
    denetle('"Karekodu gizle / göster" perdede kod şeridini değiştirir', once !== sonra, `${once} -> ${sonra}`)
    await k.getByRole('button', { name: /Karekodu gizle \/ göster/ }).click()
    await bekle(2500)
    denetle('ikinci basış kod şeridini geri getirir', (await kodSeridi.count()) === once)
  },

  // 40: sahne açıkken ekran uyku kilidi alınır, ders bitince bırakılır; oyundaki "Sahneyi büyüt" tarayıcıyı tam ekrana alır
  async 40() {
    const s = await sahneKur('40')
    await sanalOyuncular(s.id, 4)
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.context().grantPermissions(['screen-wake-lock']).catch(() => {})
    await perde.addInitScript(() => {
      window.__kilit = { istendi: 0, alindi: 0, birakildi: 0, hata: '' }
      const wl = navigator.wakeLock
      if (!wl) return
      const asil = wl.request.bind(wl)
      wl.request = async (t) => {
        window.__kilit.istendi++
        const k = await asil(t).catch((e) => {
          window.__kilit.hata = String(e)
          throw e
        })
        window.__kilit.alindi++
        const b = k.release.bind(k)
        k.release = () => {
          window.__kilit.birakildi++
          return b()
        }
        return k
      }
    })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const kilit = () => perde.evaluate(() => window.__kilit)
    const destek = await perde.evaluate(() => !!navigator.wakeLock)
    denetle('tarayıcı uyku kilidini destekliyor (yoksa bu sınama anlamsız)', destek)
    denetle('sahne açılınca uyku kilidi istenir', (await kilit()).istendi >= 1, JSON.stringify(await kilit()))
    await oyunBaslat(s, 'zombi')
    // Oyuncular varken büyük sahne kendiliğinden açılır; hoca küçültüp "Sahneyi büyüt"e basar
    const kucult = perde.getByRole('button', { name: /^Küçült$/ }).first()
    await kucult.waitFor({ timeout: 25000 }).catch(() => {})
    await kucult.click().catch(() => {})
    const buyut = perde.getByRole('button', { name: /(Piramidi|Sahneyi) büyüt/ }).first()
    denetle('oyunda büyüt düğmesi görünür', await gorunur(buyut, 20000))
    denetle('başta tam ekran değil', !(await perde.evaluate(() => !!document.fullscreenElement)))
    await buyut.click()
    await bekle(1500)
    denetle('büyüt düğmesi tarayıcıyı tam ekrana alır', await perde.evaluate(() => !!document.fullscreenElement))
    await perde.evaluate(() => document.exitFullscreen?.()).catch(() => {})
    // Ders bitince kilit bırakılır
    await yaz(s.id, { bitti: new Date().toISOString() })
    await bekle(4000)
    // Başsız tarayıcı kilidi reddedebilir; alındıysa bırakılması da gerekir
    const son = await kilit()
    denetle('ders bitince alınan uyku kilidi bırakılır', son.alindi === son.birakildi, JSON.stringify(son))
  },

  // 41: ana sayfadan tek düğmeyle ders: doğru akış ve hafta yazılır, ders sayfasında o hafta alınmış görünür; dolu hafta sorulur
  async 41() {
    const s = await sahneKur('41')
    const gunEkle = (n) => new Date(Date.now() - n * 86400_000)
    const { term_id } = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single())
    // Dönem 60 gün önce başladı: bugün 9. takvim haftası
    const bas = gunEkle(60)
    tamam(await hoca.from('terms').update({ baslangic: `${bas.getFullYear()}-${String(bas.getMonth() + 1).padStart(2, '0')}-${String(bas.getDate()).padStart(2, '0')}` }).eq('id', term_id).select('id'))
    // Aynı dersin 3 şubesi daha (gerçek ders gibi 4 şube) ve öğrencisiz bir hazırlık dersi
    tamam(await hoca.from('courses').update({ sube: 'A' }).eq('id', s.ders.id).select('id'))
    for (const sube of ['B', 'C', 'D']) {
      const d = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun 41', term_id, sube, subject_id: s.ders.subject_id }).select('id').single())
      tamam(await hoca.from('students').insert({ course_id: d.id, ogrenci_no: '901', ad_soyad: 'Deneme Öğrenci' }).select('id'))
    }
    tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun 41 bos', term_id }).select('id').single())
    // Akış adları: 1. hafta bitti, 2. hafta sırada. Geçen haftaki ders haftasız (eski usul) ve yoklamalı
    tamam(await hoca.from('lessons').update({ ad: '1. hafta: Bitmiş konu' }).eq('id', s.akis.id).select('id'))
    const iki = tamam(await hoca.from('lessons').insert({ subject_id: s.ders.subject_id, ad: '2. hafta: Varlık meselesi', sira: 1 }).select('id').single())
    const ikiAdim = tamam(await hoca.from('lesson_steps').insert([0, 1, 2].map((i) => ({ lesson_id: iki.id, sira: i, tur: 'fikir', ayar: { soru: `Varlık sorusu ${i + 1}`, mod: 'acik' } }))).select('id, sira'))
    await yaz(s.id, { aktif_adim: s.adimlar[2].id, basladi: gunEkle(7).toISOString() })
    await yaz(s.id, { bitti: gunEkle(6.9).toISOString() })
    const ogr = tamam(await hoca.from('students').select('id').eq('course_id', s.ders.id))
    tamam(await hoca.from('attendance').insert({ session_id: s.id, student_id: ogr[0].id, yontem: 'elle' }).select('session_id'))

    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.addInitScript((id) => localStorage.setItem('amfi_secili_donem', id), term_id)
    await p.goto(`${BASE}#/panel`)
    const dugmeler = p.getByRole('button', { name: /▶ Derse başla/ })
    await dugmeler.first().waitFor({ timeout: 20000 })
    await bekle(800)
    const gorunen = async (s) => {
      const h = s.viewportSize().height
      let n = 0
      for (const d of await s.getByRole('button', { name: /▶ Derse başla/ }).all()) {
        const k = await d.boundingBox()
        if (k && k.y >= 0 && k.y + k.height <= h) n++
      }
      return n
    }
    denetle('1366x768: en az iki "Derse başla" kaydırmadan görünür', (await gorunen(p)) >= 2, String(await gorunen(p)))
    await p.screenshot({ path: join(CIKTI, '41-panel-1366.png') })
    denetle('öğrencisiz ders Hazırlık başlığında ve kapalı', (await gorunur(p.getByText('Hazırlık (1)'), 3000)) && !(await p.getByRole('heading', { name: 'TEST-BOT Gun 41 bos' }).isVisible()))
    const tel = await sayfaAc(390, 844, { girisli: true })
    await tel.addInitScript((id) => localStorage.setItem('amfi_secili_donem', id), term_id)
    await tel.goto(`${BASE}#/panel`)
    await tel.getByRole('button', { name: /▶ Derse başla/ }).first().waitFor({ timeout: 20000 })
    await bekle(800)
    denetle('390x844: en az iki "Derse başla" kaydırmadan görünür', (await gorunen(tel)) >= 2, String(await gorunen(tel)))
    denetle('telefonda yatay taşma yok', (await tel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0)
    await tel.screenshot({ path: join(CIKTI, '41-panel-390.png') })

    const a = dugmeler.first()
    denetle('düğme biten akıştan sonrakini önerir', (await a.innerText()).includes('2. hafta, Varlık meselesi'), await a.innerText())
    denetle('yoklama haftası takvimden gelir (9)', await gorunur(p.getByText('Yoklama haftası 9').first(), 2000))
    denetle('işlenecek hafta ve yoklama haftası başlatmadan önce görünür', (await p.locator('[data-denetim="baslat-secim"]').first().locator('select').count()) === 2)
    await p.getByRole('button', { name: 'diğer ayarlar' }).first().click()
    denetle('"diğer ayarlar" yoklama alma ve projeksiyon yok seçeneklerini açar', (await p.locator('[data-denetim="baslat-ayar"] input[type="checkbox"]').count()) === 2)
    await p.screenshot({ path: join(CIKTI, '41-degistir.png') })
    await a.click()
    await p.waitForURL(/sahne/, { timeout: 20000 })
    denetle('onay penceresi çıkmadan sahne açılır, karekod görünür', await gorunur(p.getByAltText('Yoklama QR kodu'), 20000))
    const yeni = /sahne\/([0-9a-f-]+)/.exec(p.url())[1]
    const kayit = tamam(await hoca.from('sessions').select('lesson_id, hafta_no, aktif_adim, yoklama_acik').eq('id', yeni).single())
    denetle('oturuma hem akış hem hafta yazılır', kayit.lesson_id === iki.id && kayit.hafta_no === 9 && kayit.yoklama_acik, JSON.stringify(kayit))
    await p.screenshot({ path: join(CIKTI, '41-sahne-yoklama.png') })
    // Derse geçince doğru akışın ilk adımı gelir
    await p.getByRole('button', { name: 'Yoklamayı bitir ve derse geç' }).first().click({ timeout: 10000 })
    await bekle(3000)
    const sonra = await oturumOku(yeni)
    denetle('derse geçince doğru akışın ilk adımı açılır', sonra.lesson_id === iki.id && sonra.aktif_adim === ikiAdim.find((x) => x.sira === 0).id, JSON.stringify(sonra))
    await p.screenshot({ path: join(CIKTI, '41-sahne-ders.png') })
    tamam(await hoca.from('attendance').insert({ session_id: yeni, student_id: ogr[1].id, yontem: 'elle' }).select('session_id'))

    // Ders sayfası: 9. hafta alınmış, eski ders haftaya bağlı değil uyarısı ve bağlama
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    const hafta9 = p.locator('li', { has: p.locator('span', { hasText: /^9\.$/ }) })
    denetle('ders sayfasında 9. hafta alınmış görünür', await gorunur(hafta9.getByText('1 / 4 katıldı'), 20000))
    denetle('haftasız ders uyarısı', await gorunur(p.getByText('1 dersin yoklaması haftaya bağlı değil'), 5000))
    denetle('"Ek ders başlat" formu kalktı', (await p.getByText('Ek ders başlat').count()) === 0)
    await p.screenshot({ path: join(CIKTI, '41-ders-sayfasi.png'), fullPage: true })
    const bagla = p.getByLabel(/haftaya bağla/)
    denetle('seçicide yalnız boş haftalar var', !(await bagla.locator('option').allInnerTexts()).includes('9. hafta'))
    await bagla.selectOption('8')
    await p.getByText('1 dersin yoklaması haftaya bağlı değil').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {})
    denetle('haftaya bağla 8. haftaya yazar, uyarı kalkar', tamam(await hoca.from('sessions').select('hafta_no').eq('id', s.id).single()).hafta_no === 8 && (await p.locator('[data-denetim="bagsiz-ders"]').count()) === 0)

    // Dolu hafta: eski oturumun akışı ezilmez, hocaya sorulur
    await p.getByRole('button', { name: /yeni ders başlat/ }).click()
    await p.locator('[data-denetim="baslat-secim"] select').nth(1).selectOption('8')
    await p.getByRole('button', { name: /▶ Yeni ders/ }).click()
    denetle('dolu haftada "devam et / ilk boş haftaya yaz" sorulur', await gorunur(p.locator('[data-denetim="hafta-dolu"]'), 10000))
    await p.screenshot({ path: join(CIKTI, '41-hafta-dolu.png') })
    const eski = tamam(await hoca.from('sessions').select('lesson_id, bitti').eq('id', s.id).single())
    denetle('sorulurken hiçbir oturum değişmez', eski.lesson_id === s.akis.id && eski.bitti !== null && (await oturumOku(yeni)).bitti === null)
    await p.getByRole('button', { name: /İlk boş haftaya yaz/ }).click()
    await p.waitForURL((u) => /sahne/.test(u.href) && !u.href.includes(yeni), { timeout: 20000 })
    const ucuncu = tamam(await hoca.from('sessions').select('hafta_no, bitti').eq('course_id', s.ders.id).order('basladi', { ascending: false }).limit(1))[0]
    denetle('ilk boş haftaya yazılır, önceki açık ders kapanır', ucuncu.hafta_no === 1 && (await oturumOku(yeni)).bitti !== null, JSON.stringify(ucuncu))
  },

  // 42: unutulan oturum, dönem tarihi uyarısı, sıkışık ana sayfa araçları, hafta planı bağlantısı, akışı kullanılmış içeriğin silinmesi
  async 42() {
    const s = await sahneKur('42')
    const { term_id } = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single())
    const eskiAn = new Date(Date.now() - 30 * 3600_000)
    await yaz(s.id, { aktif_adim: s.adimlar[1].id, basladi: eskiAn.toISOString() })
    const donemAd = tamam(await hoca.from('terms').select('ad, baslangic').eq('id', term_id).single())
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.addInitScript((id) => localStorage.setItem('amfi_secili_donem', id), term_id)
    await p.goto(`${BASE}#/panel`)
    denetle('12 saatten eski açık ders "açık kalmış" diye yazar', await gorunur(p.getByText(/(tan|ten|dan|den) açık kalmış/), 20000))
    const kart42 = p.locator('section', { has: p.getByRole('heading', { name: 'TEST-BOT Gun 42' }) })
    denetle('"Devam" düğmesi çıkmaz, "O derse dön" vardır', (await kart42.getByRole('button', { name: /▶ Devam/ }).count()) === 0 && (await kart42.getByRole('button', { name: 'O derse dön' }).count()) === 1 && (await p.locator('[data-denetim="acik-ders"]', { hasText: 'Gun 42' }).count()) === 0)
    await p.screenshot({ path: join(CIKTI, '42-unutulan.png') })
    await p.getByRole('button', { name: /Kapat ve bugünün dersini başlat/ }).click()
    await p.waitForURL(/sahne/, { timeout: 20000 })
    const yeni = /sahne\/([0-9a-f-]+)/.exec(p.url())[1]
    const y = tamam(await hoca.from('sessions').select('lesson_id, hafta_no').eq('id', yeni).single())
    denetle('unutulan ders kapanır, yarım kalan akış yeni derste sürer', (await oturumOku(s.id)).bitti !== null && yeni !== s.id && y.lesson_id === s.akis.id && y.hafta_no !== null, JSON.stringify(y))
    denetle('hedef adım saklanır (kaldığı adım)', (await p.evaluate((k) => localStorage.getItem(k), `amfi_hedef_${yeni}`)) === s.adimlar[1].id)

    // Araçlar kapalı gelir; dönem tarihi düzenlenir, ad ile tutmayan tarih sorulur
    await p.goto(`${BASE}#/panel`)
    await p.locator('[data-denetim="araclar-dugmesi"]').waitFor({ timeout: 20000 })
    denetle('Araçlar kapalı gelir, afiş görseli yok', (await p.locator('[data-denetim="hoca-gorunumu"]').count()) === 0 && !(await p.content()).includes('ui-arka-panel'))
    denetle('açık ders en üstte', await gorunur(p.locator('[data-denetim="acik-ders"]').getByRole('button', { name: /▶ Devam/ }), 15000))
    await p.locator('[data-denetim="araclar-dugmesi"]').click()
    await p.getByRole('button', { name: 'Dönemin adını ve tarihini değiştir' }).click()
    await p.getByLabel('Dönem adı').fill('TEST-GUN 2026-2027 Bahar')
    await p.getByLabel('Dönemin başlangıç tarihi').fill('2027-10-18')
    denetle('uyuşmayan tarih yazarken uyarır', await gorunur(p.getByText("18.10.2027'de başlıyor, doğru mu?"), 3000))
    await p.screenshot({ path: join(CIKTI, '42-araclar.png'), fullPage: true })
    await p.getByRole('button', { name: 'Vazgeç' }).first().click()
    // Yeni dönem formu: ada göre tarih, kaydedilmez
    await p.getByRole('button', { name: '+ Yeni dönem planla' }).click()
    await p.getByPlaceholder(/Dönem adı/).fill('2027-2028 Bahar')
    denetle('yeni dönemde Bahar Şubat ortasını önerir', (await p.getByLabel('Başlangıç tarihi', { exact: true }).inputValue()) === '2028-02-14')
    await p.getByPlaceholder(/Dönem adı/).fill('2027-2028 Güz')
    denetle('yeni dönemde Güz Eylül sonunu önerir', (await p.getByLabel('Başlangıç tarihi', { exact: true }).inputValue()) === '2027-09-27')
    denetle('hiçbir şey kaydedilmedi', JSON.stringify(tamam(await hoca.from('terms').select('ad, baslangic').eq('id', term_id).single())) === JSON.stringify(donemAd))

    // Hafta planından gelince seçilen akış hazır; "yoklama alma" haftaya yazmaz
    await hoca.from('sessions').update({ bitti: new Date().toISOString() }).eq('id', yeni)
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}?akis=${s.akis.id}`)
    const secim = p.locator('[data-denetim="ders-baslat"] [data-denetim="baslat-secim"]')
    await secim.waitFor({ timeout: 20000 })
    const ayar = p.locator('[data-denetim="baslat-ayar"]')
    denetle('?akis= ile akış seçili gelir', (await secim.locator('select').first().inputValue()) === s.akis.id)
    await p.getByRole('button', { name: 'diğer ayarlar' }).click()
    await ayar.getByText('Yoklama alma').click()
    await p.getByRole('button', { name: /▶ Derse başla/ }).click()
    await p.waitForURL(/sahne/, { timeout: 20000 })
    const yoklamasiz = tamam(await hoca.from('sessions').select('hafta_no, yoklama_acik, aktif_adim').eq('id', /sahne\/([0-9a-f-]+)/.exec(p.url())[1]).single())
    denetle('yoklama alınmayan ders haftaya yazılmaz, doğrudan akış açılır', yoklamasiz.hafta_no === null && !yoklamasiz.yoklama_acik && yoklamasiz.aktif_adim !== null, JSON.stringify(yoklamasiz))
  },

  // 44: ders günü ve saati (bugünkü ders üstte), haftasız dersleri toplu bağlama, yedek hatırlatması
  // 46: lobide soru sayısı değişir; oyunda iki bitirme düğmesi ayrı adlıdır; sahne kapalıyken kumanda bunu söyler
  async 46() {
    const s = await sahneKur('46')
    tamam(await hoca.from('questions').insert(Array.from({ length: 25 }, (_, i) => ({ subject_id: s.ders.subject_id, soru: `Uzun sorusu ${i + 1}?`, dogru: `Doğru ${i + 1}`, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 90, ek: { paket: 'Uzun' } }))).select('id'))
    // Sahne kapalı: kumanda bekler, sahne açılınca öneriler kendiliğinden gelir
    const k = await sayfaAc(390, 844)
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    await k.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    await k.getByRole('tab', { name: /Etkinlik/ }).click({ timeout: 20000 })
    await k.getByRole('button', { name: /Oyun \/ Zapoot başlat/ }).click()
    denetle('sahne kapalıyken kumanda cevap gelmediğini söyler', await gorunur(k.locator('[data-denetim="kumanda-perde-yok"]'), 9000))
    await k.screenshot({ path: join(CIKTI, '46-kumanda-perde-yok.png') })
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/sahne/${s.id}`)
    await p.locator('summary[title^="Etkinlik"]').waitFor({ timeout: 20000 })
    denetle('sahne açılınca öneriler kendiliğinden gelir, uyarı kalkar', (await gorunur(k.locator('[data-denetim="kumanda-onerileri"] [data-oneri]'), 15000)) && (await k.locator('[data-denetim="kumanda-perde-yok"]').count()) === 0)
    const telefon = await telefonKatil(await kodAl(s.id), '901')
    // Dart: lobide kendi ayarları da olan en kalabalık durum
    await yaz(s.id, { kumanda_istek: { tur: 'kahoot', paket: 'Uzun', mod: 'dart', adet: 20, zorluk: 'orta', sure: 0, t: Date.now() } })
    const adet = p.locator('[data-denetim="lobi-adet"]')
    await adet.waitFor({ timeout: 15000 })
    denetle('lobide 10, 20 ve Hepsi (25) seçenekleri, 20 işaretli', (await adet.locator('button').allInnerTexts()).join('|') === '10|20|Hepsi (25)' && (await adet.locator('[aria-pressed="true"]').innerText()) === '20')
    const turSorulari = async () => {
      const o = await oturumOku(s.id)
      return tamam(await hoca.from('lesson_steps').select('id, question_id, sira').eq('lesson_id', o.lesson_id).eq('tur_id', o.aktif_tur).order('sira'))
    }
    const once = await turSorulari()
    for (const [w, h] of [[1920, 1080], [1366, 768]]) {
      await p.setViewportSize({ width: w, height: h })
      await bekle(600)
      await p.screenshot({ path: join(CIKTI, `46-lobi-${w}.png`) })
      const kutu = await p.locator('[data-denetim="lobi-dugmeleri"]').boundingBox()
      const [kod, sahip] = await p.locator('[data-denetim="lobi-kod"]').evaluate((e) => [e, e.closest('section')].map((x) => (({ top, bottom }) => ({ top, bottom }))(x.getBoundingClientRect())))
      denetle(`${w}: karekod ve kod panelin içinde`, kod.top >= sahip.top && kod.bottom <= sahip.bottom, `${Math.round(kod.top)}-${Math.round(kod.bottom)} / ${Math.round(sahip.top)}-${Math.round(sahip.bottom)}`)
      denetle(`${w}: lobi düğmeleri ekrana sığar`, kutu.y >= 0 && kutu.y + kutu.height <= h + 1, `${Math.round(kutu.y)}+${Math.round(kutu.height)}`)
    }
    const sec = async (ad, n) => {
      await adet.getByRole('button', { name: ad, exact: true }).click()
      return gorunur(p.getByText(`Uzun · ${n} soru`), 10000)
    }
    const artti = await sec('Hepsi (25)', 25)
    const hepsi = await turSorulari()
    denetle('Hepsi: 25 farklı soru, önceki 20 içinde', artti && hepsi.length === 25 && new Set(hepsi.map((x) => x.question_id)).size === 25 && once.length === 20 && once.every((x) => hepsi.some((y) => y.question_id === x.question_id)), `${once.length} -> ${hepsi.length}`)
    const azaldi = await sec('10', 10)
    const on = await turSorulari()
    denetle('10: turda yalnız 10 soru kalır', azaldi && on.length === 10, String(on.length))
    await p.getByRole('button', { name: /▶ Başlat/ }).click()
    denetle('telefonda ilk soru açılır', await gorunur(telefon.locator('[role="radiogroup"]'), 20000))
    denetle('oyun yeni seçimin ilk sorusuyla başlar', (await oturumOku(s.id)).aktif_adim === on[0].id)
    const cubuk = (await p.locator('[data-denetim="arac"]').innerText()).replace(/\s+/g, ' ')
    denetle('sahnede toplam 10 soru yazar', (await gorunur(p.getByText('Soru 1 / 10'), 8000)) && (await p.getByText('Biten soru 0 / 12').count()) === 0)
    denetle('çubukta "Oyunu bitir" ve "Dersi bitir" ayrı', /Oyunu bitir/.test(cubuk) && /Dersi bitir/.test(cubuk), cubuk)
    await p.screenshot({ path: join(CIKTI, '46-oyun-1366.png') })
    await telefon.screenshot({ path: join(CIKTI, '46-telefon.png') })
    await p.setViewportSize({ width: 768, height: 1024 })
    await bekle(600)
    const dar = await p.locator('button[title="Dersi bitir"]').boundingBox()
    denetle('768: bitirme düğmesi ekran içinde', dar.x + dar.width <= 768, String(Math.round(dar.x + dar.width)))
    await p.screenshot({ path: join(CIKTI, '46-oyun-768.png') })
  },

  // 45: Etkinlik > öneri > oyun lobisi iki tıklama; Araçlar'da açık olan çubukta görünür; tercih hatırlanır; "Sıkıldım" kuralı; kumanda önerisi
  async 45() {
    const s = await sahneKur('45')
    // Geçmiş: kule iki kez (eski), dart en son. Prova dersindeki daha yeni arena sayılmaz
    const once = (dk) => new Date(Date.now() - dk * 60_000).toISOString()
    const prova = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun 45 prova', kod: '__etkinlik_prova', donem: 'TEST-GUN' }).select('id').single())
    const provaOturumu = tamam(await hoca.from('sessions').insert({ course_id: prova.id, yoklama_acik: false }).select('id').single())
    tamam(
      await hoca.from('oyun_turlari').insert([
        { session_id: s.id, mod: 'kule', grup: 4, baslangic: once(300) },
        { session_id: s.id, mod: 'kule', grup: 4, baslangic: once(200) },
        { session_id: s.id, mod: 'dart', grup: null, baslangic: once(2) },
        { session_id: provaOturumu.id, mod: 'arena', grup: null, baslangic: once(1) },
      ]).select('id'),
    )
    const sunum = tamam(await hoca.from('presentations').insert({ subject_id: s.ders.subject_id, ad: 'Gün sunumu', sayfa_sayisi: 1, metinler: ['Örnek başlık'], gorseller_hazir: false }).select('id').single()).id
    const slayt = tamam(await hoca.from('lesson_steps').insert({ lesson_id: s.akis.id, sira: 9, tur: 'slayt', presentation_id: sunum, sayfa_no: 1 }).select('id').single()).id
    await yaz(s.id, { aktif_adim: slayt, basladi: once(20) })
    const telefon = await telefonKatil(await kodAl(s.id), '901')
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      const p = await sayfaAc(w, h, { girisli: true })
      await p.goto(`${BASE}#/sahne/${s.id}`)
      const etkinlik = p.locator('summary[title^="Etkinlik"]')
      await etkinlik.waitFor({ timeout: 20000 })
      await bekle(1500)
      await p.screenshot({ path: join(CIKTI, `45-cubuk-${w}.png`) })
      const ust = await p.locator('[data-denetim="arac"]').innerText()
      denetle(`${w}: çubukta Etkinlik ve Araçlar var, eski tekil düğmeler yok`, /Etkinlik/.test(ust) && /Araçlar/.test(ust) && !/Zapoot|Quiz|Tahta|Kalem/.test(ust), ust.replace(/\s+/g, ' ').slice(0, 160))
      const araclar = p.locator('summary[title^="Araçlar"]')
      await araclar.click()
      await bekle(300)
      await p.screenshot({ path: join(CIKTI, `45-araclar-${w}.png`) })
      await p.locator('button[title^="Kalem:"]').click()
      const acik = p.locator('[data-acik-arac="Kalem"]')
      denetle(`${w}: açılan kalem çubukta vurgulu görünür`, await gorunur(acik, 4000))
      await araclar.click()
      const ustte = await p.locator('button[title^="Lazer:"]').evaluate((e) => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) })
      denetle(`${w}: kalem açıkken Araçlar paneli çizim katmanının üstündedir`, ustte)
      await p.keyboard.press('Escape')
      await acik.click()
      denetle(`${w}: tek dokunuşla kapanır`, (await acik.count()) === 0 && (await p.locator('b', { hasText: /^✏️ Kalem$/ }).count()) === 0)
      if (w === 1366) {
        // En kalabalık açılış: yoklama açık, slaytta (karekod düğmesi de var)
        await yaz(s.id, { yoklama_acik: true })
        await p.reload()
        await etkinlik.waitFor({ timeout: 20000 })
        await bekle(2500)
        await p.locator('summary[title^="Yoklama, kod"]').click()
        const olcu = await p.locator('[data-kume="yoklama"]').evaluate((e) => [e.parentElement.scrollHeight, e.parentElement.clientHeight])
        denetle('1366x768: yoklama açıkken de menüde kaydırma çubuğu yok', (await p.getByRole('button', { name: /Karekodu göster/ }).count()) === 1 && olcu[0] <= olcu[1], olcu.join(' / '))
        await p.keyboard.press('Escape')
        await yaz(s.id, { yoklama_acik: false })
        // Ekran görüntüsü tercihi bu bilgisayarda kalır, yeni derste kendiliğinden uygulanır
        await p.locator('summary[title^="Yoklama, kod"]').click()
        await p.locator('[data-kume="ayarlar"] > summary').click()
        await p.getByRole('button', { name: /Ekran görüntüsü: açık/ }).click()
        await bekle(1200)
        const yeni = tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, yoklama_acik: false }).select('id').single()).id
        await p.goto(`${BASE}#/sahne/${yeni}`)
        await bekle(4000)
        denetle('kapatılan ekran görüntüsü ayarı yeni derste de kapalı gelir', tamam(await hoca.from('sessions').select('ekran_goruntusu').eq('id', yeni).single()).ekran_goruntusu === false)
        denetle('yeni bilgisayarda ses varsayılan olarak kapalıdır', (await p.evaluate(() => localStorage.getItem('amfi_ses'))) !== '1' && (await p.getByRole('button', { name: 'Bütün sesleri kapat' }).count()) === 0)
        await p.goto(`${BASE}#/sahne/${s.id}`)
        await etkinlik.waitFor({ timeout: 20000 })
        const dugmeler = telefon.locator('[data-denetim="sinif-dugmeleri"]')
        await gorunur(telefon.getByRole('button', { name: 'Sıkıldım' }), 15000)
        const sira = (await dugmeler.innerText()).split('\n').map((x) => x.trim()).filter(Boolean)
        denetle('slaytta "Soru sor" ilk sırada, 20. dakikada "Sıkıldım" görünür', sira[0] === 'Soru sor' && sira.includes('Sıkıldım'), sira.join(', '))
        const [kap, soru] = [await dugmeler.boundingBox(), await telefon.getByRole('button', { name: 'Soru sor' }).boundingBox()]
        denetle('"Soru sor" bütün genişliktedir', Math.abs(kap.width - soru.width) < 3)
        await telefon.screenshot({ path: join(CIKTI, '45-telefon-slayt.png') })
        await yaz(s.id, { aktif_adim: null })
        await bekle(2500)
        denetle('yoklama ekranında "Sıkıldım" görünmez, "Parmak kaldır" kalır', (await telefon.getByRole('button', { name: 'Sıkıldım' }).count()) === 0 && (await telefon.getByRole('button', { name: 'Parmak kaldır' }).count()) === 1)
        await telefon.screenshot({ path: join(CIKTI, '45-telefon-yoklama.png') })
        await yaz(s.id, { aktif_adim: s.adimlar[0].id })
        await bekle(2500)
        denetle('soruda "Sıkıldım" görünmez', (await telefon.getByRole('button', { name: 'Sıkıldım' }).count()) === 0)
        await yaz(s.id, { aktif_adim: slayt })
        await bekle(1500)
      }
      // Adım değişince açık paneller kapanır: önce perdenin slayta döndüğü görülür
      await p.waitForFunction(() => /4\s*\/\s*4/.test(document.querySelector('[data-denetim="arac"]')?.innerText ?? ''), null, { timeout: 15000 })
      // İki tıklama: Etkinlik, öneri
      await etkinlik.click()
      const oneriler = p.locator('[data-denetim="etkinlik-paneli"] [data-oneri]')
      await oneriler.first().waitFor({ timeout: 10000 })
      await bekle(700)
      await p.screenshot({ path: join(CIKTI, `45-etkinlik-${w}.png`) })
      const adlar = await oneriler.evaluateAll((l) => l.map((e) => e.dataset.oneri))
      if (w === 1366) denetle('öneriler: son oynatılan dart, en çok oynatılan kule, denenmemiş bir oyun; prova sayılmaz', adlar[0] === 'dart' && adlar[1] === 'kule' && adlar.length === 3 && !['dart', 'kule', 'arena'].includes(adlar[2]), adlar.join(', '))
      await p.locator('[data-oneri="kule"]').click()
      const lobide = await gorunur(p.getByRole('button', { name: /Başlat/ }), 12000)
      const tur = (await oturumOku(s.id)).aktif_tur
      const t = tur ? tamam(await hoca.from('oyun_turlari').select('mod, grup').eq('id', tur).single()) : null
      denetle(`${w}: Etkinlik > öneri iki tıklamada oyun lobisini açar`, lobide && t?.mod === 'kule' && t?.grup === 4, JSON.stringify(t))
      await bekle(1000)
      await p.screenshot({ path: join(CIKTI, `45-lobi-${w}.png`) })
      await yaz(s.id, { kumanda_istek: { tur: 'derse_don', t: Date.now() } })
      for (let i = 0; i < 20 && (await oturumOku(s.id)).aktif_tur; i++) await bekle(500)
      await bekle(1500)
      // Sihirbaz: öneriler üstte, bütün oyunlar kapalı
      await etkinlik.click()
      await p.getByRole('button', { name: /Oyunlar$/ }).click()
      const hepsi = p.locator('[data-denetim="butun-oyunlar"]')
      await gorunur(p.locator('[data-denetim="oyun-onerileri"]'))
      denetle(`${w}: oyun sihirbazında bütün oyunlar kapalı gelir`, !(await hepsi.evaluate((e) => e.open)))
      await p.screenshot({ path: join(CIKTI, `45-sihirbaz-${w}.png`) })
      await hepsi.locator('> summary').click()
      denetle(`${w}: üç başlık altında 15 oyun`, (await hepsi.locator('h4').count()) === 3 && (await hepsi.locator('button').count()) === 15)
      const resimler = await p
        .waitForFunction(() => [...document.querySelectorAll('[data-denetim="butun-oyunlar"] img')].slice(0, 8).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 })
        .then(() => true)
        .catch(() => false)
      denetle(`${w}: oyun resimleri yüklenir`, resimler)
      await p.screenshot({ path: join(CIKTI, `45-sihirbaz-acik-${w}.png`) })
      await p.getByRole('button', { name: 'Kapat', exact: true }).click()
      if (w === 1920) {
        const k = await sayfaAc(390, 844)
        const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
        await k.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
        await k.getByRole('tab', { name: /Etkinlik/ }).click({ timeout: 20000 })
        await k.getByRole('button', { name: /Oyun \/ Zapoot başlat/ }).click()
        const kOneri = k.locator('[data-denetim="kumanda-onerileri"] [data-oneri]')
        denetle('kumandada perdeden gelen üç öneri görünür', (await gorunur(kOneri, 8000)) && (await kOneri.count()) === 3)
        await k.screenshot({ path: join(CIKTI, '45-kumanda.png') })
        await k.locator('[data-oneri="dart"]').click()
        denetle('kumandada öneriye dokununca perdede lobi açılır', await gorunur(p.getByRole('button', { name: /▶ Başlat/ }), 12000))
      }
      await p.close()
    }
  },

  async 44() {
    const s = await sahneKur('44')
    const gunEkle = (n) => new Date(Date.now() - n * 86400_000)
    const { term_id } = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single())
    const donemAd = tamam(await hoca.from('terms').select('baslangic').eq('id', term_id).single()).baslangic
    const bas = gunEkle(60)
    tamam(await hoca.from('terms').update({ baslangic: `${bas.getFullYear()}-${String(bas.getMonth() + 1).padStart(2, '0')}-${String(bas.getDate()).padStart(2, '0')}` }).eq('id', term_id).select('id'))
    tamam(await hoca.from('courses').update({ sube: 'A' }).eq('id', s.ders.id).select('id'))
    const idler = { A: s.ders.id }
    for (const sube of ['B', 'C', 'D']) {
      idler[sube] = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun 44', term_id, sube, subject_id: s.ders.subject_id }).select('id').single()).id
      tamam(await hoca.from('students').insert({ course_id: idler[sube], ogrenci_no: '901', ad_soyad: 'Deneme Öğrenci' }).select('id'))
    }
    // A ve B'nin geçen haftaki dersi haftasız ve yoklamalı (A: 7 gün, B: 14 gün önce)
    await yaz(s.id, { basladi: gunEkle(7).toISOString() })
    await yaz(s.id, { bitti: gunEkle(6.9).toISOString() })
    const b = tamam(await hoca.from('sessions').insert({ course_id: idler.B, lesson_id: s.akis.id, baslik: 'B dersi', yoklama_acik: false, basladi: gunEkle(14).toISOString(), bitti: gunEkle(13.9).toISOString() }).select('id').single())
    for (const [ders, oturum] of [[idler.A, s.id], [idler.B, b.id]]) {
      const o = tamam(await hoca.from('students').select('id').eq('course_id', ders).limit(1))
      tamam(await hoca.from('attendance').insert({ session_id: oturum, student_id: o[0].id, yontem: 'elle' }).select('session_id'))
    }
    await hoca.auth.updateUser({ data: { son_yedek: gunEkle(35).toISOString() } })

    // 0093 canlıda yoksa sütunun okunup yazılması taklit edilir
    const sutunVar = !(await hoca.from('courses').select('ders_saatleri').limit(1)).error
    const sahte = {}
    const hazirla = async (sayfa) => {
      await sayfa.addInitScript((id) => localStorage.setItem('amfi_secili_donem', id), term_id)
      if (sutunVar) return
      await sayfa.route(/rest\/v1\/courses/, async (r) => {
        const ist = r.request()
        if (ist.method() === 'GET' && ist.url().includes('ders_saatleri')) return r.fulfill({ json: Object.values(idler).map((id) => ({ id, ders_saatleri: sahte[id] ?? null })), headers: { 'access-control-allow-origin': '*' } })
        if (ist.method() === 'PATCH' && (ist.postData() ?? '').includes('ders_saatleri')) {
          sahte[/id=eq\.([0-9a-f-]+)/.exec(ist.url())[1]] = JSON.parse(ist.postData()).ders_saatleri
          return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } })
        }
        return r.continue()
      })
    }
    const saatOku = async (id) => (sutunVar ? tamam(await hoca.from('courses').select('ders_saatleri').eq('id', id).single()).ders_saatleri : (sahte[id] ?? null))
    console.log(sutunVar ? 'ders_saatleri: gerçek sütun' : 'ders_saatleri: taklit (0093 canlıda yok)')

    const p = await sayfaAc(1366, 768, { girisli: true })
    await hazirla(p)
    await p.goto(`${BASE}#/panel`)
    const uyari = p.locator('[data-denetim="bagsiz-ders"]')
    denetle('ana sayfada haftasız ders uyarısı', await gorunur(uyari.getByText('2 dersin yoklaması haftaya bağlı değil'), 20000))
    const yedek = p.locator('[data-denetim="yedek-hatirlatma"]')
    denetle('35 günlük yedek hatırlatılır (tarih hesaptan gelir)', await gorunur(yedek.getByText('Son yedek 35 gün önce alındı.'), 10000))

    // Ders saatleri: öneri geçen dersten gelir, kaydedilince bugünkü şube üste çıkar
    await p.getByRole('button', { name: 'Ders saatleri' }).first().click()
    const form = p.locator('[data-denetim="ders-saatleri"]')
    const gun = new Date().getDay() || 7
    denetle('son dersin günü önerilir', (await form.getByLabel('A: ders günü').inputValue()) === String(gun) && /^\d{2}:(00|30)$/.test(await form.getByLabel('A: başlangıç saati').inputValue()))
    await form.getByLabel('A: başlangıç saati').fill('00:10')
    denetle('bitiş önerilmez, hoca yazar', (await form.getByLabel('A: bitiş saati').inputValue()) === '')
    await form.getByLabel('A: bitiş saati').fill('00:05')
    await form.getByLabel('B: bitiş saati').fill('23:59')
    await form.getByLabel('B: ders günü').selectOption(String((gun % 7) + 1))
    const satirC = form.locator('li', { hasText: '+ gün ekle' }).nth(2)
    await satirC.getByRole('button', { name: '+ gün ekle' }).click()
    await form.getByLabel('C: ders günü').selectOption(String(gun))
    await form.getByLabel('C: başlangıç saati').fill('23:50')
    await form.getByLabel('C: bitiş saati').fill('23:58')
    await form.getByRole('button', { name: 'Ders saatlerini kaydet' }).click()
    denetle('bitiş başlangıçtan önceyse kaydetmez', (await gorunur(form.getByText('A: bitiş saati başlangıçtan sonra olmalı.'), 5000)) && (await saatOku(idler.A)) === null)
    await form.getByLabel('A: bitiş saati').fill('01:40')
    denetle('süre yanında yazar', await gorunur(form.getByText('90 dk', { exact: true }).first(), 3000))
    await p.screenshot({ path: join(CIKTI, '44-ders-saatleri.png') })
    await form.getByRole('button', { name: 'Ders saatlerini kaydet' }).click()
    const gunun = p.locator('[data-denetim="gunun-dersleri"]')
    denetle('bugün dersi olan şubeler en üstte', await gorunur(gunun, 15000))
    denetle('saatler kaydedildi, saatsiz şube boş kaldı', (await saatOku(idler.A)) === `${gun} 00:10-01:40` && (await saatOku(idler.C)) === `${gun} 23:50-23:58` && (await saatOku(idler.D)) === null)
    const basliklar = await gunun.locator('h2').allInnerTexts()
    denetle('yalnız bugünküler, sıradaki ders önce', basliklar.length === 2 && basliklar.some((x) => x.includes('· C')) && basliklar.some((x) => x.includes('· A')) && (new Date().getHours() >= 2 ? basliklar[0].includes('· C') : true), JSON.stringify(basliklar))
    denetle('karttaki eş düğme kalkar, her şubenin tek düğmesi olur', (await p.getByRole('button', { name: /▶ Derse başla/ }).count()) === 4 && (await p.getByText(/● Bugün \d\d:\d\d, düğmesi yukarıda/).count()) === 2)
    await p.screenshot({ path: join(CIKTI, '44-panel-1366.png') })
    const tel = await sayfaAc(390, 844, { girisli: true })
    await hazirla(tel)
    await tel.goto(`${BASE}#/panel`)
    await tel.locator('[data-denetim="gunun-dersleri"]').waitFor({ timeout: 20000 })
    await bekle(800)
    let n = 0
    for (const d of await tel.getByRole('button', { name: /▶ Derse başla/ }).all()) {
      const k = await d.boundingBox()
      if (k && k.y >= 0 && k.y + k.height <= 844) n++
    }
    denetle('390x844: en az iki "Derse başla" kaydırmadan görünür, taşma yok', n >= 2 && (await tel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, String(n))
    await tel.screenshot({ path: join(CIKTI, '44-panel-390.png') })
    await tel.locator('[data-denetim="bagsiz-ders"]').getByRole('button', { name: 'Haftalarını bağla' }).click()
    await tel.getByRole('button', { name: 'Ders saatleri' }).first().click()
    await bekle(500)
    denetle('390: formlar açıkken taşma yok', (await tel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0)
    await tel.screenshot({ path: join(CIKTI, '44-formlar-390.png'), fullPage: true })

    // Toplu bağlama: öneri görünür, onaydan önce hiçbir şey yazılmaz
    const haftalar = async () => Object.fromEntries(tamam(await hoca.from('sessions').select('id, hafta_no').in('id', [s.id, b.id])).map((x) => [x.id, x.hafta_no]))
    await uyari.getByRole('button', { name: 'Haftalarını bağla' }).click()
    const secili = await uyari.locator('select').evaluateAll((l) => l.map((x) => x.value))
    denetle('haftalar tarihten önerilir, onaysız yazılmaz', secili.join() === '8,7' && Object.values(await haftalar()).every((x) => x === null), secili.join())
    await p.screenshot({ path: join(CIKTI, '44-hafta-baglama.png') })
    await uyari.getByRole('button', { name: '2 dersi haftasına bağla' }).click()
    await uyari.waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
    const h = await haftalar()
    denetle('tek düğmeyle ikisi de haftasına bağlanır, uyarı kalkar', h[s.id] === 8 && h[b.id] === 7 && (await uyari.count()) === 0, JSON.stringify(h))

    // Yedek hatırlatması: "Sonra" susturur; erteleme silinince yine çıkar ve indirince tarih hesaba yazılır
    await yedek.getByRole('button', { name: 'Sonra' }).click({ timeout: 10000 })
    denetle('"Sonra" hatırlatmayı kapatır', (await yedek.count()) === 0)
    await p.evaluate(() => localStorage.removeItem('zapedu_yedek_sonra'))
    await p.reload()
    const indirme = p.waitForEvent('download', { timeout: 40000 })
    await yedek.getByRole('button', { name: 'Yedeği indir' }).click({ timeout: 20000 })
    const dosya = await indirme
    await bekle(2500)
    const kayit = (await hoca.auth.getUser()).data.user.user_metadata.son_yedek
    denetle('yedek iner, tarihi hesaba yazılır', dosya.suggestedFilename().includes('tum-subeler') && Date.now() - Date.parse(kayit) < 60000, `${dosya.suggestedFilename()} ${kayit}`)
    await hoca.auth.updateUser({ data: { son_yedek: null } })
    await hoca.from('terms').update({ baslangic: donemAd }).eq('id', term_id)
  },

  // 43: derste kullanılmış (kaldığı adım dolu) akış silinebilir; oturum ve yoklama kalır
  async 43() {
    const s = await sahneKur('43')
    await yaz(s.id, { aktif_adim: s.adimlar[1].id })
    await yaz(s.id, { bitti: new Date().toISOString() })
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}/duzenle`)
    const satir = p.locator('li', { hasText: 'Gün Akışı' }).first()
    await satir.getByRole('button', { name: /Sil/ }).click({ timeout: 20000 })
    await p.locator('[data-denetim="pencere"]').getByRole('button', { name: /sil/i }).click()
    await bekle(3000)
    const kalan = tamam(await hoca.from('lessons').select('id').eq('id', s.akis.id)).length
    const o = tamam(await hoca.from('sessions').select('lesson_id, aktif_adim').eq('id', s.id))
    denetle('kullanılmış akış silinir, oturum kalır', kalan === 0 && o.length === 1 && o[0].lesson_id === null && o[0].aktif_adim === null, JSON.stringify({ kalan, o }))
  },

  // 18: duraklatma atış penceresini de dondurur (ejderha atışı)
  async 18() {
    const s = await sahneKur('18')
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const t = await telefonKatil(await kodAl(s.id), '901')
    await oyunBaslat(s, 'ejderha')
    await t.getByRole('radio').filter({ hasText: 'Doğru' }).first().click({ timeout: 20000 })
    await bekle(1500)
    await yaz(s.id, { soru_durum: 'sonuc' })
    const atis = t.locator('[data-denetim="ejderha-atis"]')
    denetle('atış ekranı açılır', await gorunur(atis, 20000))
    const sayac = atis.locator('p', { hasText: /^\d+s$/ }).first()
    await bekle(1500)
    const once = Number((await sayac.textContent()).replace(/\D/g, ''))
    tamam(await hoca.rpc('oyun_duraklat', { p_session: s.id, p_dur: true }))
    denetle('duraklamada atış ekranı kapanır, not görünür', await gorunur(t.locator('[data-denetim="atis-durdu"]'), 15000))
    await bekle(6000)
    tamam(await hoca.rpc('oyun_duraklat', { p_session: s.id, p_dur: false }))
    denetle('devamda atış ekranı geri gelir', await gorunur(atis, 15000))
    const sonra = Number((await sayac.textContent()).replace(/\D/g, ''))
    denetle('atış süresi duraklamada akmadı', once - sonra <= 1, `${once}s -> ${sonra}s`)
    await bekle(1500)
    await atis.getByRole("button", { name: /OK AT/ }).click()
    await bekle(2500)
    denetle('devamdan sonra atış kabul edilir', await gorunur(t.locator('[data-denetim="ejderha-sonuc"]'), 15000))
  },

  async 4() {
    const s = await sahneKur('4')
    await yaz(s.id, { aktif_adim: s.adimlar[1].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await perde.getByText('Gün sorusu 2?').first().waitFor({ timeout: 15000 })
    await perde.context().setOffline(true)
    const uyari = perde.getByRole('alert').filter({ hasText: 'İnternet bağlantısı yok' })
    denetle('internet kopunca uyarı bandı çıkar', await gorunur(uyari, 6000))
    await bekle(12000)
    await perde.screenshot({ path: join(CIKTI, '4-kopuk.png') })
    await perde.context().setOffline(false)
    await bekle(8000)
    await perde.screenshot({ path: join(CIKTI, '4-geri-geldi.png') })
    denetle('bağlantı gelince bant kaybolur', (await uyari.count()) === 0 && (await perde.getByText(/Bağlantı sorunu/).count()) === 0)
    denetle('aynı soru korunur', (await perde.getByText('Gün sorusu 2?').count()) > 0 && (await oturumOku(s.id)).aktif_adim === s.adimlar[1].id)
  },

  async 5() {
    const s = await sahneKur('5')
    await yaz(s.id, { aktif_adim: s.adimlar[1].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await perde.getByText('Gün sorusu 2?').first().waitFor({ timeout: 15000 })
    const bitir = perde.locator('button[title="Dersi bitir"]')
    await bitir.click()
    const pencere = perde.locator('[data-denetim="pencere"]')
    denetle('"Bitir" onay penceresi açar', await gorunur(pencere))
    await pencere.getByRole('button', { name: /Vazgeç|İptal/ }).click()
    await bekle(1000)
    denetle('vazgeçince ders açık kalır', (await oturumOku(s.id)).bitti === null)
    await bitir.click()
    await pencere.getByRole('button', { name: 'Bitir', exact: true }).click()
    const yeniden = perde.getByRole('button', { name: 'Dersi yeniden aç' })
    denetle('onaylayınca ders biter ve "Dersi yeniden aç" görünür', (await gorunur(yeniden)) && (await oturumOku(s.id)).bitti !== null)
    await yeniden.click()
    await bekle(2500)
    const o = await oturumOku(s.id)
    denetle('yeniden açınca kaldığı soruya döner', o.bitti === null && o.aktif_adim === s.adimlar[1].id && (await gorunur(perde.getByText('Gün sorusu 2?'))))

    await oyunBaslat(s, 'zombi')
    const geriAl = perde.getByRole('button', { name: /Geri al/ })
    const vardi = await gorunur(geriAl, 6000)
    if (vardi) await geriAl.click()
    await bekle(3000)
    const son = await oturumOku(s.id)
    const turlar = tamam(await hoca.from('oyun_turlari').select('id').eq('session_id', s.id))
    denetle('yanlış başlatılan oyun "↶ Geri al" ile kalkar, aynı adıma dönülür', vardi && son.lesson_id === s.akis.id && son.aktif_adim === s.adimlar[1].id && turlar.length === 0, `tur ${turlar.length}`)
  },

  async 6() {
    const s = await sahneKur('6')
    await yaz(s.id, { aktif_adim: s.adimlar[1].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    const oyunda = await oyunBaslat(s, 'zombi')
    const { cihazlar } = await sanalOyuncular(s.id, 4)
    const { kabul } = await sanalCevaplar(s.id, cihazlar)
    await bekle(5500)
    await perde.getByRole('button', { name: /Derse dön/ }).click()
    await bekle(3000)
    const o = await oturumOku(s.id)
    denetle('"Derse dön" kaldığı adıma döner', o.lesson_id === s.akis.id && o.aktif_adim === s.adimlar[1].id)
    const cevaplar = tamam(await hoca.from('responses').select('cihaz_id').eq('session_id', s.id))
    denetle('çıkılan oyunun cevapları saklanır', kabul > 0 && cevaplar.length === kabul, `${cevaplar.length}/${kabul}`)
    // v0.133'ten beri düğme Etkinlik panelinin içindedir
    const don = perde.locator('[data-oyuna-don]')
    const donGorunur = async () => {
      if (!(await don.first().isVisible())) await perde.locator('summary[title^="Etkinlik"]').click({ timeout: 6000 })
      return gorunur(don, 6000)
    }
    const vardi = await donGorunur()
    if (vardi) await don.click()
    await bekle(4000)
    const d = await oturumOku(s.id)
    denetle('"Oyuna dön" aynı turu aynı soruda açar', vardi && d.lesson_id === oyunda.lesson_id && d.aktif_adim === oyunda.aktif_adim && d.aktif_tur === oyunda.aktif_tur)
    denetle('dönüşte perdede oyun görünür, "Oyuna dön" düğmesi kalkar', (await gorunur(perde.getByRole('button', { name: /Derse dön/ }))) && (await don.count()) === 0)
    const sonra = tamam(await hoca.from('responses').select('cihaz_id').eq('session_id', s.id))
    denetle('dönüşte eski cevaplar yerinde', sonra.length === kabul, `${sonra.length}/${kabul}`)
    await perde.screenshot({ path: join(CIKTI, '6-oyuna-donus.png') })
    await perde.getByRole('button', { name: /Derse dön/ }).click()
    await bekle(3000)
    const e = await oturumOku(s.id)
    denetle('ikinci çıkışta yine kaldığı slayta döner', e.aktif_adim === s.adimlar[1].id && (await donGorunur()))
    for (const w of [1366, 1024]) {
      await perde.setViewportSize({ width: w, height: 768 })
      await bekle(800)
      await donGorunur()
      const kutu = await don.boundingBox()
      denetle(`"Oyuna dön" ${w} genişlikte ekrana sığar`, !!kutu && kutu.x >= 0 && kutu.x + kutu.width <= w)
      await perde.screenshot({ path: join(CIKTI, `6-oyuna-don-dugmesi-${w}.png`) })
    }
    await perde.setViewportSize({ width: 1366, height: 768 })

    // Takım oyunu: üyelikler çıkışta korunur (0083 uygulanmış kurulumda)
    const var0083 = !(await hoca.rpc('takim_beklet', { p_session: s.id, p_anahtar: null })).error
    const kuleOyunu = await oyunBaslat(s, 'kule')
    for (const c of cihazlar) await anon.rpc('takim_otomatik', { p_session: s.id, p_cihaz: c })
    const uye = async () => tamam(await hoca.from('takim_uyeleri').select('cihaz_id, takim').eq('session_id', s.id)).map((u) => `${u.cihaz_id}:${u.takim}`).sort().join()
    const once = await uye()
    await bekle(3000)
    await perde.getByRole('button', { name: /Derse dön/ }).click()
    await bekle(3000)
    if (!var0083) {
      denetle('0083 yokken takım oyununa dönüş önerilmez', (await don.count()) === 0)
      yok('takım oyununa geri dönme', '0083 bu veritabanına henüz uygulanmadı.')
      return
    }
    const gorundu = await donGorunur()
    if (gorundu) await don.click()
    await bekle(4000)
    const t = await oturumOku(s.id)
    denetle('takım oyununa aynı takımlarla dönülür', gorundu && t.aktif_tur === kuleOyunu.aktif_tur && once.length > 0 && (await uye()) === once)
  },

  async 7() {
    const bos = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun Bos', donem: 'TEST-GUN' }).select('id, term_id').single())
    const dolu = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun Dolu', donem: 'TEST-GUN' }).select('id').single())
    const ogrenciler = tamam(await hoca.from('students').insert(Array.from({ length: 250 }, (_, i) => ({ course_id: dolu.id, ogrenci_no: String(100001 + i), ad_soyad: `Deneme Kişi ${i + 1}` }))).select('id'))
    for (let h = 1; h <= 5; h++) {
      const o = tamam(await hoca.from('sessions').insert({ course_id: dolu.id, baslik: `Hafta ${h}`, hafta_no: h, yoklama_acik: false, bitti: new Date().toISOString() }).select('id').single())
      tamam(await hoca.from('attendance').insert(ogrenciler.map((g) => ({ session_id: o.id, student_id: g.id, yontem: 'elle' }))).select('student_id'))
    }
    const s = await sayfaAc(1366, 900, { girisli: true, indirme: true })
    const indir = async (dugme, ad) => {
      const [d] = await Promise.all([s.waitForEvent('download', { timeout: 30000 }), dugme.click()])
      const yol = join(CIKTI, ad)
      await d.saveAs(yol)
      return yol
    }
    const yukle = async (yol) => {
      await s.goto(`${BASE}#/panel`)
      await s.reload()
      await s.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 15000 })
      await s.getByText('📥 Şube yedeğini geri yükle').click({ timeout: 15000 })
      await s.getByLabel('Yedek dosyası').setInputFiles(yol)
      await s.getByLabel('Hangi döneme?').selectOption({ label: 'TEST-GUN' })
      await s.getByRole('button', { name: 'Yedeği yükle' }).click()
      await s.locator('[data-denetim="pencere"]').getByRole('button', { name: 'Yükle', exact: true }).click()
      const bilgi = s.getByText(/^Yüklendi:/)
      await bilgi.waitFor({ timeout: 60000 })
      return bilgi.innerText()
    }

    await s.goto(`${BASE}#/panel/ders/${bos.id}`)
    const bosDosya = await indir(s.getByRole('button', { name: /Şubeyi yedekle/ }), 'bos.amfi-yedek')
    const bosYedek = JSON.parse(readFileSync(bosDosya, 'utf8'))
    denetle('boş şube yedeği iner', bosYedek.subeler.length === 1 && bosYedek.subeler[0].ogrenciler.length === 0)
    await s.getByRole('button', { name: 'Yoklama raporu' }).click()
    denetle('boş şubede rapor açıklama gösterir, hata vermez', await gorunur(s.getByText('Rapor için en az bir oturum gerekli')))
    denetle('boş yedek geri yüklenir', /1 şube, 0 öğrenci/.test(await yukle(bosDosya)))

    await s.goto(`${BASE}#/panel/ders/${dolu.id}`)
    const doluDosya = await indir(s.getByRole('button', { name: /Şubeyi yedekle/ }), 'dolu.amfi-yedek')
    const y = JSON.parse(readFileSync(doluDosya, 'utf8')).subeler[0]
    const kayit = y.oturumlar.reduce((t, o) => t + o.yoklamalar.length, 0)
    denetle('250 öğrencili şube yedeği eksiksiz (1000 satırı aşan yoklama)', y.ogrenciler.length === 250 && y.oturumlar.length === 5 && kayit === 1250, `${y.ogrenciler.length} öğrenci, ${y.oturumlar.length} oturum, ${kayit} yoklama`)
    await s.getByRole('button', { name: 'Yoklama raporu' }).click()
    await s.getByRole('button', { name: "Excel'e aktar" }).waitFor({ timeout: 20000 })
    await bekle(3000)
    const excel = await indir(s.getByRole('button', { name: "Excel'e aktar" }), 'yoklama.xlsx')
    const { default: excelOku } = await import('read-excel-file/node')
    const okunan = await excelOku(excel)
    const satirlar = okunan[0]?.data ?? okunan
    denetle('Excel dışa aktarımında 250 öğrencinin hepsi var', satirlar.filter((r) => String(r[1] ?? r[0]).startsWith('Deneme Kişi')).length === 250, `${satirlar.length} satır`)
    const metin = await yukle(doluDosya)
    denetle('250 öğrencili yedek geri yüklenir', /250 öğrenci, 5 oturum, 1250 yoklama/.test(metin), metin)
  },

  async 8() {
    const s = await sahneKur('8', { yoklama_acik: true })
    await yaz(s.id, { aktif_adim: s.adimlar[0].id })
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    await oyunBaslat(s, 'zombi')
    await bekle(5500)
    await perde.getByRole('button', { name: 'Oyunu bitir' }).click()
    await bekle(2000)
    await perde.getByRole('button', { name: /Derse dön/ }).first().click()
    await bekle(3000)
    denetle('oyun bitirilip derse dönülür', (await oturumOku(s.id)).lesson_id === s.akis.id)
    const kod = await kodAl(s.id)
    await perde.locator('button[title="Dersi bitir"]').click()
    await perde.locator('[data-denetim="pencere"]').getByRole('button', { name: 'Bitir', exact: true }).click()
    await bekle(2000)
    let o = await oturumOku(s.id)
    denetle('ders bitince yoklama da kapanır', o.bitti !== null && o.yoklama_acik === false)
    const gec = (await anon.rpc('kodla_katil', { p_kod: kod, p_cihaz: randomUUID() })).data
    denetle('biten derse kodla girilemez', !gec?.oturum || !!gec?.hata, JSON.stringify(gec))
    const ertesi = await sayfaAc(1366, 768, { girisli: true })
    await ertesi.goto(`${BASE}#/sahne/${s.id}`)
    await ertesi.getByRole('button', { name: 'Dersi yeniden aç' }).click()
    await bekle(2500)
    o = await oturumOku(s.id)
    denetle('ertesi gün yeniden açılır, yoklama kapalı kalır', o.bitti === null && o.yoklama_acik === false)
    await ertesi.locator('summary[title^="Yoklama, kod"]').click()
    await ertesi.getByRole('button', { name: /Yoklamayı aç/ }).click()
    await bekle(2500)
    denetle('yoklama menüden yeniden açılır', (await oturumOku(s.id)).yoklama_acik === true)
  },

  // 47 yalnız istenince koşar (--senaryo 47): akış nabzı, Durak ekle ve geri al, sahnede ve kumandada hızlı durak
  async 47() {
    const s = await sahneKur('47')
    const icerik = s.ders.subject_id
    tamam(await hoca.from('lesson_steps').delete().eq('lesson_id', s.akis.id).select('id'))
    tamam(await hoca.from('lessons').update({ ad: '6. hafta: Bilgi' }).eq('id', s.akis.id).select('id'))
    const konular = ['Tanrı', 'Bilgi', 'Varlık', 'Ahlak', 'Kötülük', 'Mucize']
    const sorular = tamam(
      await hoca
        .from('questions')
        .insert(konular.map((k, i) => ({ subject_id: icerik, soru: `${k} hakkında hangisi söylenebilir?`, dogru: `${k} yanıtı`, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 90, ek: { paket: '6. hafta: Zapoot' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
        .select('id, soru'),
    )
    const metinler = Array.from({ length: 20 }, (_, i) => (i === 2 ? 'Kötülük problemi\nKötülük neden vardır.' : i === 6 ? 'Mucizenin imkânı\nMucize doğa yasalarını aşar.' : `Slayt başlığı ${i + 1}\nİnsan aklı bu alanda sınırlı kalabilir.`))
    const sunum = await sunumKur(icerik, 'Altıncı hafta', metinler, 0)
    tamam(await hoca.from('lesson_steps').insert([{ lesson_id: s.akis.id, sira: 0, tur: 'yoklama' }, ...metinler.map((_, i) => ({ lesson_id: s.akis.id, sira: i + 1, tur: 'slayt', presentation_id: sunum, sayfa_no: i + 1 }))]).select('id'))
    const adimlar = async (akis = s.akis.id) => tamam(await hoca.from('lesson_steps').select('id, tur, sayfa_no, ayar, question_id').eq('lesson_id', akis).order('sira').order('id'))

    const duzen = await sayfaAc(1366, 768, { girisli: true })
    await duzen.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    const kart = duzen.locator('[data-denetim="sube-baslat"]')
    const yeni = kart.getByRole('button', { name: 'Bunu kapatıp yeni ders başlat' })
    if (await gorunur(yeni)) await yeni.click()
    denetle('ders başlatma kartında akış nabzı', await gorunur(kart.locator('[data-denetim="akis-nabzi"]', { hasText: 'En uzun etkileşimsiz bölüm: 20 slayt (2-21)' })))
    await duzen.screenshot({ path: join(CIKTI, '47-baslat-karti.png') })
    await duzen.goto(`${BASE}#/panel/akis/${s.akis.id}`)
    const panel = duzen.locator('[data-denetim="durak-paneli"]')
    denetle('akış düzenlede nabız satırı', await gorunur(panel.getByText('20 slayt (2-21)'), 15000))
    await panel.getByRole('button', { name: '+ Durak ekle' }).click()
    const satir = panel.locator('[data-denetim="durak-satiri"]')
    await satir.first().waitFor()
    const turler = await satir.locator('select[aria-label="Durak türü"]').evaluateAll((l) => l.map((x) => x.value))
    denetle('iki durak önerilir: soru ve kelime bulutu', turler.join() === 'soru,bulut', turler.join())
    const secili = await satir.first().locator('select[aria-label="Durak sorusu"]').evaluate((x) => x.selectedOptions[0].textContent)
    denetle('soru slaytın yazısına göre seçilir', /Mucize/.test(secili), secili)
    await bekle(800)
    await duzen.screenshot({ path: join(CIKTI, '47-durak-onizleme.png') })
    await satir.nth(1).locator('select[aria-label="Durak türü"]').selectOption('oylama')
    await satir.nth(1).locator('textarea').fill('Akıl tek başına yeter mi?')
    denetle('önizleme akışa yazmaz', (await adimlar()).length === 21)
    await panel.getByRole('button', { name: 'Ekle (2 durak)' }).click()
    denetle('eklenince geri al çıkar', await gorunur(panel.getByRole('button', { name: /Geri al/ })))
    let a = await adimlar()
    denetle('duraklar slaytların arasına girer', a.length === 23 && a.filter((x) => x.ayar.durak).map((x) => x.tur).join() === 'soru,oylama' && a.every((x, i) => !x.ayar.durak || (a[i - 1]?.tur === 'slayt' && a[i + 1]?.tur === 'slayt')), a.map((x) => x.tur[0]).join(''))
    denetle('elle yazılan oylama metni kaydedilir', a.some((x) => x.ayar.soru === 'Akıl tek başına yeter mi?'))
    await duzen.screenshot({ path: join(CIKTI, '47-durak-eklendi.png') })
    await panel.getByRole('button', { name: /Geri al/ }).click()
    await gorunur(panel.getByRole('button', { name: '+ Durak ekle' }))
    a = await adimlar()
    denetle('tek dokunuşla geri alınır', a.length === 21 && a.every((x) => x.tur === 'slayt' || x.tur === 'yoklama'))
    await duzen.context().close()

    // Sahnede hızlı durak
    const slayt = a[3]
    await yaz(s.id, { aktif_adim: slayt.id, sure_ezme: 45 })
    const { cihazlar } = await sanalOyuncular(s.id, 3)
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await perde.locator('summary[title^="Etkinlik"]').waitFor({ timeout: 20000 })
    await bekle(2500)
    const telefon = await telefonKatil(await kodAl(s.id), '901')
    await perde.keyboard.press('d')
    denetle('D tuşu slayta yakın soruyu açar', await gorunur(perde.getByText('Kötülük hakkında')))
    let o = tamam(await hoca.from('sessions').select('lesson_id, aktif_adim, aktif_tur, soru_durum, sure_ezme').eq('id', s.id).single())
    denetle('süre 20 saniye, lobi ve oyun turu yok', o.sure_ezme === 20 && o.aktif_tur === null && (await perde.locator('[data-denetim="lobi-dugmeleri"]').count()) === 0, JSON.stringify(o))
    denetle('soru telefonda görünür', await gorunur(telefon.getByText('Kötülük hakkında')))
    await bekle(500)
    await perde.screenshot({ path: join(CIKTI, '47-hizli-durak.png') })
    await telefon.screenshot({ path: join(CIKTI, '47-telefon.png') })
    const { kabul, hata } = await sanalCevaplar(s.id, cihazlar)
    denetle('cevaplar kabul edilir', kabul === 3, hata ?? '')
    await gorunur(perde.getByRole('button', { name: /Slayta dönüş/ }), 30000)
    await perde.screenshot({ path: join(CIKTI, '47-durak-sonuc.png') })
    let dondu = false
    for (let i = 0; i < 40 && !dondu; i++) {
      await bekle(500)
      o = tamam(await hoca.from('sessions').select('lesson_id, aktif_adim, sure_ezme').eq('id', s.id).single())
      dondu = o.aktif_adim === slayt.id
    }
    denetle('sonuçtan sonra kendiliğinden aynı slayta döner, eski süre ayarı geri gelir', dondu && o.lesson_id === s.akis.id && o.sure_ezme === 45, JSON.stringify(o))
    await bekle(2500)
    denetle('dönünce podyum ve yarım oyun önerisi yok', (await perde.getByText(/Oyuna dön|Podyum/).count()) === 0)
    const puan = tamam(await hoca.rpc('puan_tablosu', { p_session: s.id, p_limit: 10 }))
    denetle('puan tablosuna yazılır', JSON.stringify(puan).includes('Sanal') && /"puan":\s*[1-9]/.test(JSON.stringify(puan)), JSON.stringify(puan).slice(0, 120))
    await perde.screenshot({ path: join(CIKTI, '47-donus.png') })

    // Etkinlik paneli, yenileme ve kumanda
    await perde.locator('summary[title^="Etkinlik"]').click()
    await perde.locator('[data-hizli-durak]').waitFor()
    await bekle(1500)
    await perde.screenshot({ path: join(CIKTI, '47-etkinlik-paneli.png') })
    await perde.locator('[data-hizli-durak]').click()
    denetle('Etkinlik panelinden açılır', await gorunur(perde.getByText('⏱ Hızlı durak').last()))
    await bekle(1500)
    await perde.reload()
    const don = perde.getByRole('button', { name: '↩ Slayta dön' })
    denetle('sayfa yenilense de durak sürer', await gorunur(don, 20000))
    const ikinci = await adimlar((await oturumOku(s.id)).lesson_id)
    denetle('aynı soru ikinci durakta gelmez', ikinci.length === 2 && ikinci[0].question_id !== ikinci[1].question_id)
    await don.first().click()
    await bekle(2500)
    denetle('yenilemeden sonra da slayta dönülür', (await oturumOku(s.id)).aktif_adim === slayt.id)
    const kumanda = await sayfaAc(390, 844)
    await kumanda.goto(`${BASE}#/kumanda?s=${s.id}&k=${tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))}`)
    const kd = kumanda.locator('[data-denetim="kumanda-durak"]')
    await kd.getByRole('button', { name: /Hızlı durak/ }).click({ timeout: 20000 })
    denetle('kumandadan durak açılır', await gorunur(don, 10000))
    denetle('kumandada Slayta dön çıkar', await gorunur(kd.getByRole('button', { name: /Slayta dön/ }), 10000))
    await kumanda.screenshot({ path: join(CIKTI, '47-kumanda.png') })
    await kd.getByRole('button', { name: /Slayta dön/ }).click()
    await bekle(4000)
    denetle('kumandadan slayta dönülür', (await oturumOku(s.id)).aktif_adim === slayt.id)

    // Durakta sorulan soru yarışma seçiminde işaretlenir, seçimden çıkmaz
    await perde.locator('summary[title^="Etkinlik"]').click()
    await perde.locator('[data-denetim="etkinlik-paneli"]').getByRole('button', { name: /Zapoot/ }).last().click()
    await perde.getByRole('button', { name: /Soruları tek tek seç/ }).click({ timeout: 15000 })
    denetle('soru seçiminde "durakta kullanıldı" işareti (3 soru)', (await gorunur(perde.locator('[data-denetim="durak-isareti"]'))) && (await perde.locator('[data-denetim="durak-isareti"]').count()) === 3)
    await perde.locator('[data-denetim="durak-isareti"]').first().scrollIntoViewIfNeeded()
    await perde.screenshot({ path: join(CIKTI, '47-isaret.png') })
    denetle('soru bankası değişmez', sorular.length === 6)
  },

  // 48 yalnız istenince koşar (--senaryo 48): başka içerikten hafta getirme; yarıda kesilme, yerine geçme, yanına ekleme, telefonda görsel
  async 48() {
    const s = await sahneKur('48')
    const hedef = s.ders.subject_id
    const kaynak = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun 48 kaynak', donem: 'TEST-GUN' }).select('subject_id').single()).subject_id
    tamam(await hoca.from('lessons').update({ ad: '6. hafta: Eski' }).eq('id', s.akis.id).select('id'))
    const paketli = tamam(await hoca.from('questions').insert(Array.from({ length: 5 }, (_, i) => ({ subject_id: kaynak, soru: `Kaynak sorusu ${i + 1}?`, dogru: 'Evet', yanlislar: ['Hayır'], ek: { paket: i < 4 ? '6. hafta: Yeni | Zapoot' : '7. hafta: Başka | Zapoot' } }))).select('id'))
    const metinler = Array.from({ length: 9 }, (_, i) => `Kaynak slayt ${i + 1}\nAçıklama satırı`)
    const sunum = await sunumKur(kaynak, 'Kaynak sunumu', metinler, 9)
    const akis = tamam(await hoca.from('lessons').insert({ subject_id: kaynak, ad: '6. hafta: Yeni', sira: 6 }).select('id').single()).id
    tamam(
      await hoca
        .from('lesson_steps')
        .insert([
          ...metinler.map((_, i) => ({ lesson_id: akis, sira: i + 1, tur: 'slayt', presentation_id: sunum, sayfa_no: i + 1, ayar: i ? {} : { not: 'Hoca notu' } })),
          { lesson_id: akis, sira: 20, tur: 'fikir', ayar: { soru: 'Çıkış bileti?' } },
          { lesson_id: akis, sira: 21, tur: 'soru', question_id: paketli[0].id, ayar: { durak: true } },
        ].map((x) => ({ presentation_id: null, sayfa_no: null, question_id: null, ayar: {}, ...x })))
        .select('id'),
    )
    const say = async (icerik) => {
      const [l, p, q] = await Promise.all([
        hoca.from('lessons').select('id, ad, sira, lesson_steps(tur, sayfa_no, ayar, presentation_id, question_id)').eq('subject_id', icerik).order('sira').then(tamam),
        hoca.from('presentations').select('id, metinler, gorseller_hazir').eq('subject_id', icerik).then(tamam),
        hoca.from('questions').select('id, ek').eq('subject_id', icerik).then(tamam),
      ])
      const gorsel = await Promise.all(p.map((x) => hoca.storage.from('slayt-gorselleri').list(`${icerik}/${x.id}`, { limit: 100 }).then(tamam)))
      const pdf = tamam(await hoca.storage.from('sunumlar').list(icerik, { limit: 100 }))
      return { l, p, q, gorsel: gorsel.flat().length, pdf: pdf.length }
    }
    try {
      const kaynakOnce = JSON.stringify(await say(kaynak))
      const p = await sayfaAc(1366, 900, { girisli: true })
      await p.goto(`${BASE}#/panel/ders/${s.ders.id}/duzenle`)
      const bolum = p.locator('[data-denetim="hafta-getir"]')
      await bolum.getByRole('button', { name: 'Hafta seç' }).click({ timeout: 20000 })
      const secenek = bolum.locator('select[aria-label="Kaynak içerik"]')
      await secenek.locator(`option[value="${kaynak}"]`).waitFor({ state: 'attached', timeout: 15000 })
      await secenek.selectOption(kaynak)
      await bolum.getByRole('checkbox').first().check({ timeout: 15000 })
      denetle('aynı hafta varsa karar istenir', (await gorunur(bolum.getByText('Bu hafta burada var: 6. hafta: Eski'))) && (await bolum.getByRole('button', { name: /karar ver/ }).isDisabled()))
      await bolum.getByRole('radio', { name: 'Yerine geçsin' }).click()
      const alan = bolum.locator('[data-denetim="dosya-alani"]')
      denetle('dosya alanı ve eklenecek boyut gösterilir', (await gorunur(alan, 15000)) && /\/ 1 GB\. Bu seçim \d.* ekler/.test(await alan.innerText()), await alan.innerText().catch(() => ''))
      await bolum.scrollIntoViewIfNeeded()
      await p.screenshot({ path: join(CIKTI, '48-secim.png') })

      // Görsellerin yarısında bağlantı kesilir
      let kopya = 0
      await p.route('**/storage/v1/object/copy', (r) => (++kopya > 5 ? r.abort() : r.continue()))
      await bolum.getByRole('button', { name: '1 haftayı getir' }).click()
      denetle('kesilince "Kaldığı yerden sürdür" çıkar', await gorunur(bolum.getByRole('button', { name: 'Kaldığı yerden sürdür' }), 30000))
      await p.screenshot({ path: join(CIKTI, '48-yarim.png') })
      const ara = await say(hedef)
      denetle('yarımken eski akış yerinde durur, eksik kayıt görünmez', ara.l.length === 1 && ara.l[0].ad === '6. hafta: Eski' && ara.p.length === 0, `görsel ${ara.gorsel}`)
      await p.unroute('**/storage/v1/object/copy')
      // İkinci kesilme: akış satırı yazıldı, adımlar yazılamadı; sayfa da kapandı
      await p.route('**/rest/v1/lesson_steps*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()))
      await bolum.getByRole('button', { name: 'Kaldığı yerden sürdür' }).click()
      await p.getByText(/Aktarma yarıda kaldı/).waitFor({ timeout: 30000 })
      await p.unroute('**/rest/v1/lesson_steps*')
      await p.reload()
      await bolum.getByRole('button', { name: 'Kaldığı yerden sürdür' }).click({ timeout: 20000 })
      denetle('sayfa yenilendikten sonra tamamlanır', await gorunur(p.getByText(/1 hafta getirildi/), 30000))
      await p.screenshot({ path: join(CIKTI, '48-bitti.png') })

      const h = await say(hedef)
      const yeni = h.l.find((x) => x.ad === '6. hafta: Yeni')
      const eski = h.l.find((x) => x.id === s.akis.id)
      const adet = (l, t) => l.lesson_steps.filter((x) => x.tur === t).length
      denetle('sayılar kaynakla aynı, kopya kayıt yok', h.l.length === 2 && h.p.length === 1 && h.gorsel === 9 && h.pdf === 1 && h.q.length === 6 + 4 && yeni?.lesson_steps.length === 11 && adet(yeni, 'slayt') === 9 && adet(yeni, 'soru') === 1, `akış ${h.l.length}, sunum ${h.p.length}, görsel ${h.gorsel}, pdf ${h.pdf}, soru ${h.q.length}, adım ${yeni?.lesson_steps.length}`)
      denetle('adımlar hedefin kendi kayıtlarını gösterir', yeni.lesson_steps.every((x) => (!x.presentation_id || x.presentation_id === h.p[0].id) && (!x.question_id || h.q.some((q) => q.id === x.question_id))) && yeni.lesson_steps.some((x) => x.ayar.not === 'Hoca notu'))
      denetle('eski akış arşiv ekiyle sonda, adımları duruyor', eski.ad === '6. hafta: Eski (Arşiv)' && eski.sira > yeni.sira && eski.lesson_steps.length === 3)
      denetle('geçmiş oturumun akış bağı bozulmaz', (await oturumOku(s.id)).lesson_id === s.akis.id)
      denetle('kaynak içerik değişmez', JSON.stringify(await say(kaynak)) === kaynakOnce)

      // Telefonda kopyalanan görsel açılır
      const adim = tamam(await hoca.from('lesson_steps').select('id').eq('lesson_id', yeni.id).eq('sayfa_no', 2).single()).id
      await yaz(s.id, { lesson_id: yeni.id, aktif_adim: adim })
      const tel = await telefonKatil(await kodAl(s.id), '902')
      const resim = tel.locator('img[alt^="Slayt"]')
      const acildi = await gorunur(resim, 20000)
      denetle('kopyalanan görsel telefonda açılır', acildi && (await resim.first().evaluate((x) => x.complete && x.naturalWidth > 100)))
      await tel.screenshot({ path: join(CIKTI, '48-telefon.png') })
      const perde = await sayfaAc(1366, 768, { girisli: true })
      await perde.goto(`${BASE}#/sahne/${s.id}`)
      await bekle(5000)
      denetle('kopyalanan PDF perdede çizilir', await perde.locator('canvas').first().evaluate((c) => c.width > 300).catch(() => false))
      await perde.screenshot({ path: join(CIKTI, '48-perde.png') })

      // Yanına ekle: dosya ve soru yinelenmez, akışın adına (yeni) gelir
      await bolum.getByRole('button', { name: 'Hafta seç' }).click()
      await secenek.locator(`option[value="${kaynak}"]`).waitFor({ state: 'attached', timeout: 15000 })
      await secenek.selectOption(kaynak)
      await bolum.getByRole('checkbox').first().check({ timeout: 15000 })
      await bolum.getByRole('radio', { name: 'Yanına ekle' }).click()
      await bolum.getByRole('button', { name: '1 haftayı getir' }).click()
      await bekle(1000)
      await p.waitForFunction(() => !document.querySelector('[data-denetim="hafta-getir"] [role="status"]'), null, { timeout: 30000 })
      const son = await say(hedef)
      denetle('yanına ekle: "(yeni)" adıyla ikinci akış, sunum ve sorular yinelenmez', son.l.some((x) => x.ad === '6. hafta: Yeni (yeni)' && x.lesson_steps.length === 11) && son.p.length === 1 && son.q.length === 10 && son.gorsel === 9)
    } finally {
      // temizle() yalnız kayıtları siler; denemenin dosyaları burada kalkar
      for (const icerik of [kaynak, hedef]) await dosyalariSil(icerik)
    }
  },

  async 9() {
    const s = await sahneKur('9')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id })
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      const perde = await sayfaAc(w, h, { girisli: true })
      await perde.goto(`${BASE}#/sahne/${s.id}`)
      await perde.getByText('Gün sorusu').first().waitFor({ timeout: 15000 })
      await bekle(1500)
      const bitir = await perde.locator('button[title="Dersi bitir"]').boundingBox()
      const tasma = await perde.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      denetle(`${w}x${h}: araç çubuğu ekrana sığar`, bitir && bitir.x + bitir.width <= w && tasma <= 0, `taşma ${tasma}px`)
      const kod = await kodAl(s.id)
      const kodDeseni = new RegExp(`${kod.slice(0, 3)}\\s*${kod.slice(3)}`)
      const kodGorunur = async () => kodDeseni.test(await perde.locator('body').innerText())
      const once = await kodGorunur()
      await perde.locator('summary[title^="Yoklama, kod"]').click()
      await perde.getByRole('button', { name: /Kodu gizle/ }).click()
      await bekle(1000)
      await perde.screenshot({ path: join(CIKTI, `9-${w}-kod-gizli.png`) })
      denetle(`${w}x${h}: "Kodu gizle" ders kodunu kaldırır`, once && !(await kodGorunur()))
      // Menü her seçimden sonra kapanır
      await perde.locator('summary[title^="Yoklama, kod"]').click()
      await perde.getByRole('button', { name: /Tam ekran/ }).click()
      await bekle(1000)
      denetle(`${w}x${h}: tam ekran düğmesi çalışır`, await perde.evaluate(() => !!document.fullscreenElement))
      await perde.evaluate(() => document.fullscreenElement && document.exitFullscreen())
      const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
      const kumanda = await sayfaAc(390, 844)
      await kumanda.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
      await kumanda.getByRole('button', { name: 'Sonraki ▶' }).click({ timeout: 15000 })
      denetle(`${w}x${h}: kumandadan ileri`, (await gorunur(perde.getByText('Gün sorusu 2?'))) && (await oturumOku(s.id)).aktif_adim === s.adimlar[1].id)
      await bekle(1000)
      await kumanda.getByRole('button', { name: '◀ Önceki' }).click()
      denetle(`${w}x${h}: kumandadan geri`, (await gorunur(perde.getByText('Gün sorusu 1?'))) && (await oturumOku(s.id)).aktif_adim === s.adimlar[0].id)
      await perde.context().close()
      await kumanda.context().close()
    }
  },

  // 49 yalnız istenince koşar (--senaryo 49): sınıf filmi; hafta planı ve dönem özetinden açma, gizlilik, düzenleme, oynatma, tek dosya
  // 50: hafta seçerek başlatma (kaldığın yerden / baştan / başka hafta) ve kumandanın ders açılmadan bağlanması
  async 50() {
    const s = await sahneKur('50', { bitti: new Date().toISOString() })
    tamam(await hoca.from('lessons').update({ ad: '1. hafta: Yarım kalan' }).eq('id', s.akis.id).select('id'))
    await yaz(s.id, { aktif_adim: s.adimlar[1].id, hafta_no: 1 })
    tamam(await hoca.from('attendance').insert({ session_id: s.id, student_id: tamam(await hoca.from('students').select('id').eq('course_id', s.ders.id).limit(1).single()).id, yontem: 'elle' }).select('session_id'))
    const iki = tamam(await hoca.from('lessons').insert({ subject_id: s.ders.subject_id, ad: '2. hafta: Yeni konu', sira: 1 }).select('id').single())
    const ikiAdim = tamam(await hoca.from('lesson_steps').insert({ lesson_id: iki.id, sira: 0, tur: 'fikir', ayar: { soru: 'Yeni konu?', mod: 'acik' } }).select('id').single())
    const p = await sayfaAc(1366, 768, { girisli: true })
    const adres = `${BASE}#/panel/ders/${s.ders.id}`
    await p.goto(adres)

    // Telefon dersten önce eşleşir
    await p.getByRole('button', { name: /Kumandayı bağla/ }).click({ timeout: 20000 })
    const esQr = p.getByAltText('Kumanda eşleştirme kodu')
    denetle('ders açılmadan eşleştirme karekodu çıkar', await gorunur(esQr, 15000))
    // Kart pencereyi kesmesin: karekodun ortası ve alt kenarı gerçekten en üstte görünür
    denetle('karekod kesilmeden görünür', await esQr.evaluate((x) => { const r = x.getBoundingClientRect(); return [0.05, 0.5, 0.95].every((o) => document.elementFromPoint(r.left + r.width / 2, r.top + r.height * o) === x) }))
    await p.screenshot({ path: join(CIKTI, '50-esle.png') })
    const es = tamam(await hoca.auth.getUser()).user.user_metadata.kumanda_es
    const t = await sayfaAc(390, 844)
    await t.goto(`${BASE}#/kumanda?e=${es}`)
    denetle('telefon girişsiz bağlanır ve dersi bekler', await gorunur(t.locator('[data-denetim="kumanda-bekliyor"]'), 15000))
    denetle('eşleşme kodu telefonun adres çubuğunda kalmaz', !t.url().includes(es))
    await t.screenshot({ path: join(CIKTI, '50-telefon-bekliyor.png') })
    denetle('bilgisayarda "Telefonun bağlı" yazar', await gorunur(p.getByText('✓ Telefonun bağlı'), 15000))
    await p.screenshot({ path: join(CIKTI, '50-esle-tamam.png') })
    await p.getByRole('button', { name: 'Kapat', exact: true }).click()

    const secim = p.locator('[data-denetim="ders-baslat"] [data-denetim="baslat-secim"]')
    const baslaDugmesi = p.getByRole('button', { name: /▶ (Derse başla|Yeni ders)/ })
    const kaldigi = secim.getByRole('button', { name: 'Kaldığın yerden (2/3)' })
    denetle('yarım hafta kaldığın yerden seçili gelir, "Baştan" da sunulur', (await kaldigi.getAttribute('aria-pressed')) === 'true' && (await secim.getByRole('button', { name: 'Baştan' }).count()) === 1)
    denetle('yeni yoklama haftası önerilir', (await secim.locator('select').nth(1).inputValue()) !== '1', await secim.locator('select').nth(1).inputValue())
    await p.screenshot({ path: join(CIKTI, '50-secim.png') })
    const baslat = async () => {
      await baslaDugmesi.click()
      await p.waitForURL(/sahne/, { timeout: 20000 })
      return /sahne\/([0-9a-f-]+)/.exec(p.url())[1]
    }
    const derse = async (id) => {
      await p.getByRole('button', { name: 'Yoklamayı bitir ve derse geç' }).first().click({ timeout: 15000 })
      for (let i = 0; i < 20 && !(await oturumOku(id)).aktif_adim; i++) await bekle(500)
      return oturumOku(id)
    }

    const bir = await baslat()
    denetle('ders başlayınca kumanda telefonda kendiliğinden açılır', (await gorunur(t.locator('[data-denetim="kumanda-yoklama"]'), 15000)) && t.url().includes(bir))
    await t.screenshot({ path: join(CIKTI, '50-telefon-kumanda.png') })
    await p.getByText('🧰 Araçlar').click()
    await p.getByRole('button', { name: 'Kumanda', exact: true }).click()
    denetle('yoklama sürerken perdede kumanda karekodu kendiliğinden belirmez', (await gorunur(p.locator('[data-denetim="kumanda-gizli"]'))) && (await p.getByAltText('Kumanda QR kodu').count()) === 0)
    await bekle(500)
    await p.screenshot({ path: join(CIKTI, '50-sahne-kumanda.png') })
    await p.getByRole('button', { name: 'Karekodu yine de göster' }).click()
    denetle('istenirse karekod gösterilir', await gorunur(p.getByAltText('Kumanda QR kodu')))
    await p.getByRole('button', { name: 'Kapat', exact: true }).last().click()
    // Telefondaki düğme gerçekten perdeyi yönetir
    await t.getByRole('button', { name: /Yoklamayı bitir ve derse geç/ }).click()
    for (let i = 0; i < 20 && !(await oturumOku(bir)).aktif_adim; i++) await bekle(500)
    denetle('kaldığın yerden: kumandadan 2. adıma geçilir', (await oturumOku(bir)).aktif_adim === s.adimlar[1].id)

    // Baştan: hem sahne ilk adıma gider hem telefon yeni derse geçer
    await yaz(bir, { bitti: new Date().toISOString(), yoklama_acik: false })
    denetle('ders bitince telefon sıradaki dersi beklediğini söyler', await gorunur(t.getByRole('heading', { name: 'Sıradaki dersi buradan başlat' }), 15000))
    await p.goto(adres)
    await secim.getByRole('button', { name: 'Baştan' }).click({ timeout: 20000 })
    const ikinci = await baslat()
    denetle('telefon sıradaki derse kendiliğinden geçer', (await gorunur(t.locator('[data-denetim="kumanda-yoklama"]'), 20000)) && t.url().includes(ikinci))
    denetle('baştan: ilk adım açılır', (await derse(ikinci)).aktif_adim === s.adimlar[0].id)

    // Başka hafta: yarım hafta dururken yeni konu; telefonda süren ders varken sorulur
    await p.goto(adres)
    await p.getByRole('button', { name: /yeni ders başlat/ }).click({ timeout: 20000 })
    await secim.locator('select').first().selectOption(iki.id)
    denetle('başka hafta seçilince düğme onu söyler', (await baslaDugmesi.innerText()).includes('2. hafta, Yeni konu'))
    await p.screenshot({ path: join(CIKTI, '50-baska-hafta.png') })
    const ucuncu = await baslat()
    const o = await derse(ucuncu)
    denetle('başka haftanın içeriğiyle başlar', o.lesson_id === iki.id && o.aktif_adim === ikiAdim.id)
    for (let i = 0; i < 20 && !t.url().includes(ucuncu); i++) {
      const d = t.getByRole('button', { name: 'O derse geç' })
      if (await d.count()) await d.click().catch(() => {})
      await bekle(500)
    }
    denetle('telefon üçüncü derse de geçer', t.url().includes(ucuncu))

    // Başka telefon bağlanınca eskisi yeni dersleri almaz
    await p.goto(`${BASE}#/panel`)
    await p.getByRole('button', { name: /Kumanda/ }).first().click({ timeout: 20000 })
    await p.getByRole('button', { name: /Başka telefon bağla/ }).click()
    denetle('başka telefon için yeni karekod çıkar', await gorunur(p.getByAltText('Kumanda eşleştirme kodu')))
    await bekle(1000)
    denetle('eşleşme kimliği değişir', tamam(await hoca.auth.getUser()).user.user_metadata.kumanda_es !== es)
  },

  // 52: sıralama matrisi akışa eklenir, başka telefondan gelen öğrenci serbest bırakılır, hafta kutusu seçilen akışı bağlar
  async 52() {
    const s = await sahneKur('52', { bitti: new Date().toISOString() })
    const p = await sayfaAc(1366, 768, { girisli: true })
    await p.goto(`${BASE}#/panel/akis/${s.akis.id}`)
    await p.getByText('+ Adım ekle (slayt, Zapoot, oyun, quiz, bulmaca, etkinlik)').click({ timeout: 20000 })
    const adimlar = async () => tamam(await hoca.from('lesson_steps').select('tur, ayar').eq('lesson_id', s.akis.id).order('sira'))
    const secenek = p.locator('[data-denetim="anket-secenekleri-metin"]')
    const ekle = p.getByRole('button', { name: 'Akışa ekle', exact: true })
    const gorusteMi = (l) => l.evaluate((x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })
    await p.getByRole('radio', { name: /Sıralama \(matrisli\)/ }).click()
    await secenek.fill('Tek seçenek')
    await ekle.click()
    const hata = p.locator('[data-denetim="etkinlik-hata"]')
    denetle('eksik bilgi uyarısı düğmenin yanında ve ekranda', (await gorunur(hata)) && (await gorusteMi(hata)), await hata.innerText())
    await p.screenshot({ path: join(CIKTI, '52-ekle-hata.png') })
    await secenek.fill('Kant\nHume\nGazali')
    await ekle.click()
    denetle('eklendi yazısı düğmenin yanında çıkar', await gorunur(p.locator('[data-denetim="etkinlik-eklendi"]'), 10000))
    await p.screenshot({ path: join(CIKTI, '52-ekle-tamam.png') })
    const son = (await adimlar()).at(-1)
    denetle('soru yazmadan sıralama matrisi akışa eklenir', son.ayar.mod === 'gorsel_siralama' && son.ayar.secenekler.length === 3 && !!son.ayar.soru, JSON.stringify(son.ayar))

    // Hafta kutusu: kartta seçilen akış bağlanır
    const iki = tamam(await hoca.from('lessons').insert({ subject_id: s.ders.subject_id, ad: '2. hafta: Kutudan', sira: 1 }).select('id').single())
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    await p.locator('[data-denetim="ders-baslat"] [data-denetim="baslat-secim"] select').first().selectOption(iki.id, { timeout: 20000 })
    denetle('kutuların açıklaması seçilen haftayı yazar', (await p.locator('[data-denetim="kutu-akisi"]').innerText()).includes('2. hafta: Kutudan'))
    await p.getByRole('button', { name: 'Yoklamayı aç', exact: true }).nth(3).click()
    await p.waitForURL(/sahne/, { timeout: 20000 })
    const id = /sahne\/([0-9a-f-]+)/.exec(p.url())[1]
    denetle('hafta kutusu seçilen haftayı bağlar', (await oturumOku(id)).lesson_id === iki.id)

    // Serbest bırakma
    await yaz(id, { yoklama_acik: false })
    const gir = async (t) => {
      await t.locator('#kimlik').fill('901', { timeout: 20000 })
      await t.getByRole('button', { name: 'Katıl', exact: true }).click()
    }
    const kod = await kodAl(id)
    const [t1, t2] = [await sayfaAc(390, 844), await sayfaAc(390, 844)]
    await t1.goto(`${BASE}#/katil?kod=${kod}`)
    await gir(t1)
    denetle('ilk telefon derse girer', await gorunur(t1.getByText('olarak girdin'), 15000))
    await t2.goto(`${BASE}#/katil?kod=${kod}`)
    await gir(t2)
    denetle('ikinci telefon reddedilir ve ne yapacağı yazar', await gorunur(t2.getByText('izin verince yeniden Katıl')))
    await t2.screenshot({ path: join(CIKTI, '52-telefon-engelli.png') })
    const kutu = p.locator('[data-denetim="engelli-giris"]')
    denetle('sahnede "başka telefondan girmek istiyor" çıkar', await gorunur(kutu, 15000))
    await bekle(500)
    await p.screenshot({ path: join(CIKTI, '52-sahne-engelli.png') })
    const anahtar = tamam(await hoca.from('session_players').select('cihaz_id').eq('session_id', id))
    await kutu.getByRole('button', { name: 'Serbest bırak' }).click()
    for (let i = 0; i < 20 && (await kutu.count()); i++) await bekle(500)
    denetle('serbest bırakınca bildirim kalkar', (await kutu.count()) === 0)
    await t2.getByRole('button', { name: 'Katıl', exact: true }).click()
    denetle('ikinci telefon derse girer', await gorunur(t2.getByText('olarak girdin'), 15000))
    const sonra = tamam(await hoca.from('session_players').select('cihaz_id').eq('session_id', id))
    denetle('kayıt ikiye çıkmaz, yeni telefona taşınır', sonra.length === 1 && sonra[0].cihaz_id !== anahtar[0].cihaz_id)
    await bekle(6000)
    await t1.screenshot({ path: join(CIKTI, '52-eski-telefon.png') })

    // Hoca karakteri telefonda çizilmez
    denetle('hoca karakteri bilgisayarda görünür', await gorunur(p.locator('[data-hoca]')))
    await p.setViewportSize({ width: 390, height: 844 })
    denetle('hoca karakteri dar ekranda gizli', !(await p.locator('[data-hoca]').isVisible()))
    await p.setViewportSize({ width: 844, height: 390 })
    denetle('hoca karakteri yatay telefonda gizli', !(await p.locator('[data-hoca]').isVisible()))
  },

  // 55: kimsenin katılmadığı bitmiş deneme akışın kaldığı yerini belirlemez; dar ekranda marka yazısı içeriğin üstüne gelmez
  async 55() {
    const s = await sahneKur('55')
    tamam(await hoca.from('lessons').update({ ad: '1. hafta: Deneme konusu' }).eq('id', s.akis.id).select('id'))
    tamam(await hoca.from('lesson_steps').insert(Array.from({ length: 53 - s.adimlar.length }, (_, i) => ({ lesson_id: s.akis.id, sira: 50 + i, tur: 'fikir', ayar: { soru: `Ek soru ${i + 1}`, mod: 'acik' } }))).select('id'))
    const adimlar = tamam(await hoca.from('lesson_steps').select('id').eq('lesson_id', s.akis.id).order('sira').order('id')).map((a) => a.id)
    const gun = (n) => new Date(Date.now() - n * 86400_000).toISOString()
    // Yalnız deneme: 51. adımda bitmiş, katılan yok
    await yaz(s.id, { aktif_adim: adimlar[50], basladi: gun(3) })
    await yaz(s.id, { bitti: gun(2.9), yoklama_acik: false })
    const p = await sayfaAc(1366, 768, { girisli: true })
    const secim = p.locator('[data-denetim="ders-baslat"] [data-denetim="baslat-secim"]')
    const ac = async () => {
      await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
      await p.reload()
      await gorunur(secim, 20000)
      await bekle(800)
    }
    const kaldigi = secim.getByRole('button', { name: /Kaldığın yerden/ })
    const baslat = async () => {
      await p.getByRole('button', { name: /▶ (Derse başla|Yeni ders)/ }).first().click()
      await p.waitForURL(/sahne/, { timeout: 20000 })
      const id = /sahne\/([0-9a-f-]+)/.exec(p.url())[1]
      const k = tamam(await hoca.rpc('kumanda_anahtari', { p_session: id }))
      const hedef = (await anon.rpc('kumanda_durumu', { p_session: id, p_anahtar: k })).data?.hedef_adim
      await p.getByRole('button', { name: 'Yoklamayı bitir ve derse geç' }).first().click({ timeout: 15000 })
      for (let i = 0; i < 20 && !(await oturumOku(id)).aktif_adim; i++) await bekle(500)
      const adim = (await oturumOku(id)).aktif_adim
      await hoca.from('sessions').delete().eq('id', id)
      return { adim: adimlar.indexOf(adim) + 1, kumanda: adimlar.indexOf(hedef) + 1 }
    }
    await ac()
    denetle('yalnız deneme varsa "Kaldığın yerden" çıkmaz', (await kaldigi.count()) === 0)
    await p.screenshot({ path: join(CIKTI, '55-yalniz-deneme.png') })
    let r = await baslat()
    denetle('yalnız deneme varsa ders 1. adımdan başlar, kumanda da', r.adim === 1 && r.kumanda === 1, JSON.stringify(r))

    // Denemeden önce 15. adımda kalmış katılımlı ders
    const ders = tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, lesson_id: s.akis.id, aktif_adim: adimlar[14], yoklama_acik: false, basladi: gun(9), bitti: gun(8.9), baslik: 'Katılımlı' }).select('id').single()).id
    const ogr = tamam(await hoca.from('students').select('id').eq('course_id', s.ders.id).limit(1).single()).id
    tamam(await hoca.from('attendance').insert({ session_id: ders, student_id: ogr, yontem: 'elle' }).select('session_id'))
    await ac()
    denetle('katılımlı dersin adımı önerilir', await gorunur(secim.getByRole('button', { name: 'Kaldığın yerden (15/53)' }), 5000))
    await p.screenshot({ path: join(CIKTI, '55-katilimli.png') })
    r = await baslat()
    denetle('yeni ders 15. adımdan sürer, kumanda da', r.adim === 15 && r.kumanda === 15, JSON.stringify(r))
    denetle('deneme kaydı değişmez', (await oturumOku(s.id)).aktif_adim === adimlar[50])

    // Oyun sürerken kumandadan bitirilmiş ders: oturum gizli akışta, dersin yeri sahne notunda
    const gizli = tamam(await hoca.from('lessons').insert({ subject_id: s.ders.subject_id, ad: '⚡ Deneme oyunu', sira: 999 }).select('id').single()).id
    const oyunAdimi = tamam(await hoca.from('lesson_steps').insert({ lesson_id: gizli, sira: 0, tur: 'fikir', ayar: { soru: 'Oyun', mod: 'acik' } }).select('id').single()).id
    const oyunlu = tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, lesson_id: gizli, aktif_adim: oyunAdimi, yoklama_acik: false, basladi: gun(2), bitti: gun(1.9), sahne_notu: { donus: { lesson_id: s.akis.id, aktif_adim: adimlar[21], ad: null } } }).select('id').single()).id
    tamam(await hoca.from('attendance').insert({ session_id: oyunlu, student_id: ogr, yontem: 'elle' }).select('session_id'))
    await ac()
    denetle('oyun sürerken biten dersin adımı önerilir', await gorunur(secim.getByRole('button', { name: 'Kaldığın yerden (22/53)' }), 5000))
    r = await baslat()
    denetle('oyun sürerken biten dersten sonra ders 22. adımdan sürer, kumanda da', r.adim === 22 && r.kumanda === 22, JSON.stringify(r))
    denetle('oyunlu oturumun kaydı değişmez', (await oturumOku(oyunlu)).aktif_adim === oyunAdimi)

    // Marka yazısı: telefonda hiçbir kaydırma konumunda düğmenin ya da bağlantının üstüne gelmez
    const tel = await sayfaAc(390, 844, { girisli: true })
    const { term_id } = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single())
    await tel.addInitScript((id) => localStorage.setItem('amfi_secili_donem', id), term_id)
    const acik = tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, lesson_id: s.akis.id, aktif_adim: adimlar[0], yoklama_acik: false, baslik: 'Açık' }).select('id').single()).id
    for (const [ad, yol] of [['Bugün', '#/panel'], ['ders sayfası', `#/panel/ders/${s.ders.id}`], ['katılım', '#/katil'], ['akış düzenleme', `#/panel/akis/${s.akis.id}`], ['kumanda', `#/kumanda?s=${acik}&k=${tamam(await hoca.rpc('kumanda_anahtari', { p_session: acik }))}`]]) {
      await tel.goto(BASE + yol)
      await bekle(4000)
      const binen = await tel.evaluate(async () => {
        const m = document.querySelector('[data-denetim="marka"] span')
        const cikti = new Set()
        for (let y = 0; ; y += 200) {
          scrollTo(0, y)
          await new Promise((c) => setTimeout(c, 60))
          const a = m.getBoundingClientRect()
          for (const e of document.querySelectorAll('button, a, input, select, p, h1, h2, h3, li')) {
            const b = e.getBoundingClientRect()
            if (b.width > 2 && b.height > 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.contains(m) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom && a.top < innerHeight) cikti.add((e.textContent || e.tagName).trim().slice(0, 30))
          }
          if (y + innerHeight >= document.documentElement.scrollHeight) break
        }
        return [...cikti]
      })
      denetle(`390 px ${ad}: marka yazısı içeriğin üstünde değil`, binen.length === 0, binen.join(' | '))
      await tel.screenshot({ path: join(CIKTI, `55-marka-${yol.split('?')[0].split('/').slice(1, 3).join('-')}.png`) })
    }
    denetle('geniş ekranda marka yazısı yerinde', await p.goto(`${BASE}#/panel`).then(() => p.locator('[data-denetim="marka"]').evaluate((m) => getComputedStyle(m).position === 'fixed')))
  },

  // 54: ders sonu ve ders başı köprüsü: çıkış sorusu, ders sonu kartı, sonraki derste "Geçen ders"
  async 54() {
    const s = await sahneKur('54')
    const icerik = s.ders.subject_id
    const oy = tamam(await hoca.from('lesson_steps').insert({ lesson_id: s.akis.id, sira: 30, tur: 'oylama', ayar: { soru: 'Akıl tek başına yeter mi?', etiketler: ['Yeter', 'Yetmez'] } }).select('id').single()).id
    const kod = await kodAl(s.id)
    const [t1, t2] = await Promise.all(['901', '902'].map((no) => telefonKatil(kod, no)))
    await yaz(s.id, { aktif_adim: oy })
    const { cihazlar } = await sanalOyuncular(s.id, 6)
    await Promise.all(cihazlar.map((c, i) => anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: c, p_metin: '', p_taraf: i % 2 })))
    await yaz(s.id, { aktif_adim: s.adimlar[1].id })
    const akislarOnce = tamam(await hoca.from('lesson_steps').select('id').eq('lesson_id', s.akis.id).order('sira')).map((a) => a.id)

    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    const bitir = perde.locator('button[title="Dersi bitir"]')
    const pencere = perde.locator('[data-denetim="pencere"]')
    await bitir.click({ timeout: 20000 })
    denetle('bitirmeden önce tek ekran: Sor ve Bitir', (await gorunur(pencere.getByText('Son 2 dakika: çıkış sorusu sorulsun mu?'))) && (await pencere.getByRole('button', { name: 'Sor', exact: true }).isVisible()) && (await pencere.getByRole('button', { name: 'Bitir', exact: true }).isVisible()))
    await bekle(500)
    await perde.screenshot({ path: join(CIKTI, '54-pencere.png') })
    await perde.keyboard.press('Escape')
    await bekle(800)
    denetle('Esc hiçbir şey yapmaz, ders sürer', (await oturumOku(s.id)).bitti === null && (await oturumOku(s.id)).aktif_adim === s.adimlar[1].id)
    await bitir.click()
    await pencere.getByRole('button', { name: 'Sor', exact: true }).click()
    denetle('perdede çıkış sorusu açılır', await gorunur(perde.locator('[data-denetim="cikis-sahnesi"]'), 15000))
    const form = (t) => t.locator('[data-denetim="cikis-formu"]')
    denetle('telefonda iki kısa alan açılır', (await gorunur(form(t1), 15000)) && (await form(t1).locator('input').count()) === 2)
    await form(t1).getByLabel('Bugün aklında kalan tek şey').fill('Kozmolojik kanıt')
    await form(t1).getByLabel('Anlamadığın yer').fill('Teodise Ahmet')
    await t1.screenshot({ path: join(CIKTI, '54-telefon-form.png') })
    await form(t1).getByRole('button', { name: 'Gönder' }).click()
    denetle('cevap gidince teşekkür yazar', await gorunur(form(t1).getByText('Cevabın gitti')))
    await form(t2).getByLabel('Anlamadığın yer').fill('İbn Sina')
    await form(t2).getByRole('button', { name: 'Gönder' }).click()
    await Promise.all(cihazlar.slice(0, 4).map((c, i) => anon.rpc('katki_gonder', { p_session: s.id, p_cihaz: c, p_metin: ['x ‖ ibn sina', 'x ‖ yok', 'x ‖ Teodise ahmet!', 'x ‖ İbn sina.'][i], p_taraf: null })))
    denetle('perdede yalnız sayı artar', await gorunur(perde.locator('[data-denetim="cikis-sahnesi"] b').getByText('6', { exact: true }), 15000))
    denetle('cevap metni perdeye ve telefonlara gitmez', !/Teodise|Sina/i.test(await perde.locator('body').innerText()) && !/Teodise|Sina/i.test(JSON.stringify((await anon.rpc('ders_durumu', { p_session: s.id })).data)))
    await perde.screenshot({ path: join(CIKTI, '54-perde-cikis.png') })

    // Kumanda aynı anda: cevaplar yazmaz, dersi bitirebilir
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: s.id }))
    const k = await sayfaAc(390, 844)
    await k.goto(`${BASE}#/kumanda?s=${s.id}&k=${anahtar}`)
    denetle('kumandada çıkış sorusu ve cevaplayan sayısı', (await gorunur(k.getByText('Cevaplar perdeye gelmez'), 20000)) && !/Teodise|Sina/i.test(await k.locator('body').innerText()))
    await k.screenshot({ path: join(CIKTI, '54-kumanda-cikis.png'), fullPage: true })
    await k.getByRole('tab', { name: /Ayarlar/ }).click()
    await k.getByRole('button', { name: /Dersi bitir/ }).click()
    await k.locator('[data-denetim="pencere"]').getByRole('button', { name: 'Dersi bitir' }).click()
    let o
    for (let i = 0; i < 30; i++) {
      o = await oturumOku(s.id)
      if (o.bitti && o.lesson_id === s.akis.id && o.soru_durum !== 'acik') break
      await bekle(500)
    }
    denetle('ders biter ve oturum kalınan adıma geri alınır', !!o.bitti && o.lesson_id === s.akis.id && o.aktif_adim === s.adimlar[1].id && o.soru_durum !== 'acik', JSON.stringify(o))
    denetle('hocanın akışı değişmez', JSON.stringify(tamam(await hoca.from('lesson_steps').select('id').eq('lesson_id', s.akis.id).order('sira')).map((a) => a.id)) === JSON.stringify(akislarOnce))
    denetle('perdede ders sonu kartına bağlantı var, cevap metni yok', (await gorunur(perde.getByRole('link', { name: 'Ders sonu kartı ve yoklama' }), 15000)) && !/Teodise|Sina/i.test(await perde.locator('body').innerText()))

    // Sahne kapalıyken: çıkış sorusu açık, dersi yalnız kumanda bitirir
    await perde.getByRole('button', { name: 'Dersi yeniden aç' }).click()
    await bekle(2500)
    await bitir.click()
    await pencere.getByRole('button', { name: 'Sor', exact: true }).or(pencere.getByRole('button', { name: 'Dersi bitir' })).first().waitFor()
    await perde.keyboard.press('Escape')
    await perde.goto('about:blank')
    const cikisAkisi = tamam(await hoca.from('lessons').select('id, lesson_steps(id)').eq('ad', `⚡ Çıkış ${s.id}`).single())
    const not = tamam(await hoca.from('sessions').select('sahne_notu').eq('id', s.id).single()).sahne_notu
    await yaz(s.id, { lesson_id: cikisAkisi.id, aktif_adim: cikisAkisi.lesson_steps[0].id, sahne_notu: { ...not, donus: { lesson_id: s.akis.id, aktif_adim: s.adimlar[1].id, ad: null } } })
    await anon.rpc('kumanda_komut', { p_session: s.id, p_anahtar: anahtar, p_komut: 'ders_bitir', p_adim: null })
    o = await oturumOku(s.id)
    denetle('sahne kapalıyken kumandadan biten ders de kalınan adıma döner', !!o.bitti && o.lesson_id === s.akis.id && o.aktif_adim === s.adimlar[1].id && o.soru_durum === 'sonuc', JSON.stringify(o))
    await perde.goto(`${BASE}#/sahne/${s.id}`)

    // Kart
    await perde.getByRole('link', { name: 'Ders sonu kartı ve yoklama' }).click()
    const kart = perde.locator('[data-denetim="ders-sonu-karti"]')
    await gorunur(kart, 20000)
    const yazi = (await kart.innerText()).replace(/\s+/g, ' ')
    denetle('kartta yoklama, katkı, bölünen oylama ve kalınan adım', /Yoklama \d+ \/ 4/.test(yazi) && /Fikir ya da oy veren telefon 8/.test(yazi) && /Akıl tek başına yeter mi\?/.test(yazi) && /3 oy · %50/.test(yazi) && /2 \/ 4\. adım/.test(yazi), yazi)
    denetle('en sık anlamadım cevapları sayıyla, "yok" sayılmadan', /[İi]bn Sina 3 kişi/i.test(yazi) && /Teodise Ahmet 2 kişi/i.test(yazi) && !/yok 1 kişi/i.test(yazi))
    const kutular = kart.locator('input[type="checkbox"]')
    denetle('başta hiçbiri işaretli değil', (await kutular.count()) === 2 && !(await kutular.nth(0).isChecked()) && !(await kutular.nth(1).isChecked()))
    await perde.screenshot({ path: join(CIKTI, '54-kart.png') })
    await perde.setViewportSize({ width: 390, height: 844 })
    denetle('kart telefonda yana taşmaz', await perde.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await kart.screenshot({ path: join(CIKTI, '54-kart-390.png') })
    await perde.setViewportSize({ width: 1366, height: 768 })

    // Sonraki ders: hiçbiri işaretli değilken yalnız oylama
    const yeni = async () => tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, lesson_id: s.akis.id, aktif_adim: null, yoklama_acik: true, baslik: 'Sonraki' }).select('id').single()).id
    const gecen = perde.locator('[data-denetim="gecen-ders"]')
    const ac = async (id) => {
      await perde.goto(`${BASE}#/sahne/${id}`)
      await perde.getByRole('button', { name: /derse geç/i }).first().waitFor({ timeout: 20000 })
      await bekle(2500)
      denetle('yoklama ekranında "Geçen ders" çıkmaz', (await gecen.count()) === 0)
    }
    const a = await yeni()
    await ac(a)
    await perde.keyboard.press('ArrowRight')
    denetle('yoklama kapanınca ilk ekran "Geçen ders"', await gorunur(gecen, 15000))
    denetle('işaretlenmeyen cevap perdeye gitmez', /Akıl tek başına/.test(await gecen.innerText()) && !/Teodise|Sina/i.test(await perde.locator('body').innerText()))
    await perde.screenshot({ path: join(CIKTI, '54-gecen-oylama.png') })
    await perde.keyboard.press('ArrowRight')
    denetle('sonraki tuşuyla kalınan adıma geçilir', (await gecen.waitFor({ state: 'detached', timeout: 10000 }).then(() => true, () => false)) && (await oturumOku(a)).aktif_adim === s.adimlar[1].id && (await oturumOku(a)).lesson_id === s.akis.id)
    await perde.reload()
    await bekle(4000)
    denetle('bir oturumda bir kez çıkar', (await gecen.count()) === 0)
    denetle('ekranın gizli akışı kalmaz', tamam(await hoca.from('lessons').select('id').eq('subject_id', icerik).like('ad', '⚡ Geçen ders%')).length === 0)
    await hoca.from('sessions').delete().eq('id', a)

    // Bir cevap işaretlenince
    await perde.goto(`${BASE}#/panel/oturum/${s.id}`)
    await gorunur(kart, 20000)
    await kart.getByLabel(/[İi]bn Sina/i).check()
    await bekle(1500)
    await perde.reload()
    await gorunur(kart, 20000)
    denetle('işaret saklanır', (await kart.getByLabel(/[İi]bn Sina/i).isChecked()) && !(await kart.getByLabel(/Teodise/i).isChecked()))
    const b = await yeni()
    await ac(b)
    // Bu kez kumandadan geçilir
    const k2 = await sayfaAc(390, 844)
    await k2.goto(`${BASE}#/kumanda?s=${b}&k=${tamam(await hoca.rpc('kumanda_anahtari', { p_session: b }))}`)
    await k2.getByRole('button', { name: /Yoklamayı bitir ve derse geç/ }).click({ timeout: 20000 })
    denetle('kumandadan geçince de çıkar, yalnız işaretlenen cevapla', (await gorunur(gecen, 15000)) && /[İi]bn Sina/i.test(await gecen.innerText()) && !/Teodise|Ahmet/i.test(await perde.locator('body').innerText()))
    await perde.screenshot({ path: join(CIKTI, '54-gecen-ders.png') })
    await gorunur(k2.getByText('Anlaşılmayan yerler'), 12000)
    await k2.screenshot({ path: join(CIKTI, '54-kumanda-gecen.png') })
    await k2.getByRole('button', { name: /Sonraki/ }).click()
    denetle('kumandanın Sonraki tuşu derse geçirir', (await gecen.waitFor({ state: 'detached', timeout: 12000 }).then(() => true, () => false)) && (await oturumOku(b)).aktif_adim === s.adimlar[1].id)
    // Çıkış sorusu sorulmayan dersten sonra ekran çıkmaz
    await sanalOyuncular(b, 2)
    await bitir.click()
    await pencere.getByRole('button', { name: 'Bitir', exact: true }).click()
    await gorunur(perde.getByRole('button', { name: 'Dersi yeniden aç' }), 15000)
    const c = await yeni()
    await ac(c)
    await perde.keyboard.press('ArrowRight')
    await bekle(4000)
    denetle('çıkış sorusu sorulmayan dersten sonra ekran çıkmaz', (await gecen.count()) === 0 && (await oturumOku(c)).lesson_id === s.akis.id && !!(await oturumOku(c)).aktif_adim)
  },

  // 53: ders hızı, çıkış sorusunu kopyalama, dönem tarihi uyarısı, cevaplayan telefon sayısı, hatırlatma, sessizlik satırı, içerikle birlikte dosya silme
  async 53() {
    const s = await sahneKur('53', { bitti: new Date().toISOString() })
    const icerik = s.ders.subject_id
    const kartlar = tamam(await hoca.from('lesson_steps').insert([...Array.from({ length: 36 }, (_, i) => ({ lesson_id: s.akis.id, sira: 10 + i, tur: 'video', ayar: { baslik: `Kart ${i + 4}`, kart: true } })), { lesson_id: s.akis.id, sira: 60, tur: 'fikir', ayar: { soru: '🎟 Çıkış bileti: Bugünden ne kaldı?', mod: 'acik' } }]).select('id, sira'))
    const adim = (n) => kartlar.find((k) => k.sira === n + 6).id // n: akıştaki sıra (4-39)
    const bilet = kartlar.find((k) => k.sira === 60).id
    const ogr = tamam(await hoca.from('students').select('id').eq('course_id', s.ders.id).limit(1).single()).id
    const gun = 86400_000
    const ders = async (once, n) => {
      const bas = Date.now() - once * gun
      const o = tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, lesson_id: s.akis.id, aktif_adim: adim(n), yoklama_acik: false, basladi: new Date(bas).toISOString(), bitti: new Date(bas + 75 * 60_000).toISOString() }).select('id').single())
      tamam(await hoca.from('attendance').insert({ session_id: o.id, student_id: ogr, yontem: 'elle' }).select('session_id'))
    }
    await hoca.from('sessions').delete().eq('id', s.id)
    const p = await sayfaAc(1366, 768, { girisli: true })
    const hizSatiri = p.locator('[data-denetim="ders-hizi"]')
    await ders(14, 13)
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    await p.locator('[data-denetim="baslat-secim"]').first().waitFor({ timeout: 20000 })
    await bekle(2000)
    denetle('tek dersle tahmin yazılmaz', (await hizSatiri.count()) === 0)
    await ders(7, 25)
    await p.reload()
    denetle('kartta kalan ders sayısı yazar', (await gorunur(hizSatiri, 20000)) && (await hizSatiri.first().innerText()) === 'Kalan 15 adım, senin hızınla yaklaşık 1-2 ders', await hizSatiri.first().innerText().catch(() => ''))
    await p.screenshot({ path: join(CIKTI, '53-kart.png') })
    await p.getByRole('button', { name: 'Baştan', exact: true }).first().click()
    denetle('"Baştan" seçilince kalan bütün akıştır', (await hizSatiri.first().innerText()).startsWith('Kalan 40 adım'), await hizSatiri.first().innerText())

    // Akış düzenleme
    const sirali = async () => tamam(await hoca.from('lesson_steps').select('id, tur, ayar').eq('lesson_id', s.akis.id).order('sira').order('id'))
    const once = (await sirali()).map((a) => a.id)
    await p.goto(`${BASE}#/panel/akis/${s.akis.id}`)
    const cizgi = p.locator('[data-denetim="ders-sonu"]')
    await gorunur(cizgi, 20000)
    denetle('ders sonları çizilir', (await cizgi.count()) === 3 && (await cizgi.first().innerText()).includes('1. ders burada biter') && (await cizgi.first().evaluate((x) => [...x.parentElement.querySelectorAll('li')].indexOf(x))) === 13)
    await cizgi.first().scrollIntoViewIfNeeded()
    await p.screenshot({ path: join(CIKTI, '53-cizgi.png') })
    await cizgi.first().getByRole('button', { name: 'Çıkış sorusunu buraya al' }).click()
    denetle('ne ekleneceği önce gösterilir', await gorunur(p.getByText(/Çıkış bileti: Bugünden ne kaldı.*13\. adım olarak kopyalanır; 40\. adımdaki aslı/)))
    await bekle(400)
    await p.screenshot({ path: join(CIKTI, '53-onay.png') })
    denetle('onaydan önce akış değişmez', (await sirali()).length === 40)
    await p.getByRole('button', { name: 'Buraya ekle' }).click()
    const geri = cizgi.first().getByRole('button', { name: /geri al/ })
    await gorunur(geri, 15000)
    const kopyali = await sirali()
    denetle('soru dersin son adımı olarak kopyalanır, aslı kalır', kopyali.length === 41 && /Çıkış bileti/.test(kopyali[12].ayar.soru) && kopyali[40].id === bilet)
    await p.screenshot({ path: join(CIKTI, '53-eklendi.png') })
    await p.setViewportSize({ width: 390, height: 844 })
    await cizgi.first().scrollIntoViewIfNeeded()
    denetle('telefonda yana taşma yok', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await bekle(800)
    await p.screenshot({ path: join(CIKTI, '53-cizgi-390.png') })
    await p.setViewportSize({ width: 1366, height: 768 })
    await geri.click()
    for (let i = 0; i < 20 && (await sirali()).length !== 40; i++) await bekle(400)
    denetle('geri al akışı eski hâline döndürür', JSON.stringify((await sirali()).map((a) => a.id)) === JSON.stringify(once))

    // Hafta planında dönem tarihi (yalnız ekranda değiştirilmiş veriyle)
    const { term_id } = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single())
    await p.route('**/rest/v1/terms*', (r) => r.fulfill({ json: { id: term_id, ad: '2026-2027 BAHAR', baslangic: '2027-10-18' } }))
    await p.goto(`${BASE}#/panel/plan/${term_id}/${icerik}`)
    denetle('ada uymayan dönem başlangıcı hafta planında sarı satırla yazar', await gorunur(p.locator('[data-denetim="donem-tarihi"]'), 15000), await p.locator('[data-denetim="donem-tarihi"]').innerText().catch(() => ''))
    await p.screenshot({ path: join(CIKTI, '53-donem.png') })
    await p.unroute('**/rest/v1/terms*')

    // Derste
    const o = tamam(await hoca.from('sessions').insert({ course_id: s.ders.id, lesson_id: s.akis.id, aktif_adim: bilet, yoklama_acik: false, baslik: 'Sessiz' }).select('id').single())
    const perde = await sayfaAc(1366, 768, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    const kod = await kodAl(o.id)
    const [t1, t2] = await Promise.all(['901', '902'].map((no) => telefonKatil(kod, no)))
    for (const t of [t1, t2]) await t.evaluate(() => (navigator.vibrate = (d) => ((window.__titredi = (window.__titredi ?? 0) + 1), !!d)))
    const anahtar = tamam(await hoca.rpc('kumanda_anahtari', { p_session: o.id }))
    const k = await sayfaAc(390, 844)
    let sessiz = null
    await k.route('**/rpc/kumanda_durumu', async (r) => {
      const c = await r.fetch()
      const v = await c.json()
      await r.fulfill({ response: c, json: sessiz === null ? v : { ...v, sessiz_sn: v.adim?.tur === 'slayt' ? sessiz : null } })
    })
    await k.goto(`${BASE}#/kumanda?s=${o.id}&k=${anahtar}`)
    const durum = k.locator('[data-denetim="cevap-durumu"]')
    denetle('payda derste görünen telefonlardır', await gorunur(durum.getByText('0 / 2 telefon cevapladı'), 30000), await durum.innerText().catch(() => ''))
    await t1.locator('textarea, input[type="text"], input:not([type])').first().fill('Bilginin kaynağı')
    await t1.getByRole('button', { name: /gönder|fikir ekle/i }).first().click()
    denetle('cevap gelince sayı artar', await gorunur(durum.getByText('1 / 2 telefon cevapladı'), 15000))
    await durum.scrollIntoViewIfNeeded()
    await k.screenshot({ path: join(CIKTI, '53-kumanda-cevap.png') })
    denetle('kumandada isim yazmaz', !/Deneme/.test(await durum.innerText()))
    await durum.getByRole('button', { name: 'Hatırlat', exact: true }).click()
    const not = (t) => t.locator('[data-denetim="hatirlatma"]')
    denetle('cevaplamayan telefonda yazı çıkar ve titrer', (await gorunur(not(t2), 8000)) && (await t2.evaluate(() => window.__titredi)) === 1)
    denetle('cevaplayan telefonda bir şey olmaz', (await not(t1).count()) === 0 && !(await t1.evaluate(() => window.__titredi)))
    denetle('perdede hatırlatma ve sayı yazmaz', !/Hocan cevabını bekliyor|telefon cevapladı/.test(await perde.locator('body').innerText()))
    await t2.screenshot({ path: join(CIKTI, '53-telefon-hatirlatma.png') })
    await durum.getByRole('button', { name: 'Bir kez daha hatırlat' }).click()
    denetle('adım başına en çok iki kez', await durum.getByRole('button', { name: 'Hatırlatıldı' }).isDisabled())
    await t2.locator('textarea, input[type="text"], input:not([type])').first().fill('İman ve akıl')
    await t2.getByRole('button', { name: /gönder|fikir ekle/i }).first().click()
    await not(t2).waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {})
    denetle('cevap verince yazı kalkar', (await not(t2).count()) === 0)

    // Sessizlik: 0097 canlıda yokken alan cevaba burada eklenir
    const sunum = await sunumKur(icerik, 'Sessiz sunum', ['Birinci slayt', 'İkinci slayt'], 2)
    const slayt = tamam(await hoca.from('lesson_steps').insert({ lesson_id: s.akis.id, sira: 70, tur: 'slayt', presentation_id: sunum, sayfa_no: 1 }).select('id').single())
    sessiz = 700
    await yaz(o.id, { aktif_adim: slayt.id })
    const satir = k.locator('[data-denetim="sessizlik"]')
    await gorunur(k.getByRole('button', { name: /Hızlı durak/ }), 15000)
    await bekle(1000)
    denetle('12 dakika dolmadan satır çıkmaz', (await satir.count()) === 0)
    sessiz = 725
    denetle('12 dakikada kumandada satır çıkar', (await gorunur(satir, 12000)) && (await satir.innerText()).includes('12 dakikadır sınıftan ses yok'))
    await satir.scrollIntoViewIfNeeded()
    await k.screenshot({ path: join(CIKTI, '53-kumanda-sessiz.png') })
    denetle('perdede çıkmaz', !(await perde.locator('body').innerText()).includes('ses yok'))
    await satir.getByRole('button', { name: 'Şimdi değil' }).click()
    denetle('"Şimdi değil" satırı kaldırır', (await satir.count()) === 0)
    await k.reload()
    await gorunur(k.getByRole('button', { name: /Hızlı durak/ }), 15000)
    await bekle(1000)
    denetle('sayfa yenilense de susar', (await satir.count()) === 0)

    // İçerik silinince dosyaları da gider
    tamam(await hoca.storage.from('etkinlik-fotograflari').upload(`${icerik}/deneme.jpg`, await perde.screenshot({ type: 'jpeg', quality: 30 }), { contentType: 'image/jpeg' }))
    const dosya = async () => (await Promise.all([hoca.storage.from('sunumlar').list(icerik), hoca.storage.from('slayt-gorselleri').list(`${icerik}/${sunum}`), hoca.storage.from('etkinlik-fotograflari').list(icerik)])).map((x) => tamam(x).length)
    const vardi = await dosya()
    await perde.close()
    tamam(await hoca.from('courses').delete().eq('id', s.ders.id).select('id'))
    const silinen = []
    p.on('response', async (r) => {
      if (r.request().method() === 'DELETE' && r.url().includes('/storage/v1/object/')) silinen.push(...(await r.json().catch(() => [])).map((x) => x.name))
    })
    await p.goto(`${BASE}#/panel`)
    await p.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 20000 })
    await p.locator('li', { hasText: 'TEST-BOT Gun 53' }).getByRole('button', { name: 'Sil' }).click()
    await p.getByRole('button', { name: 'İçeriği sil' }).click()
    for (let i = 0; i < 30 && tamam(await hoca.from('subjects').select('id').eq('id', icerik)).length; i++) await bekle(500)
    denetle('içerik silinince üç klasördeki dosyalar da silinir', tamam(await hoca.from('subjects').select('id').eq('id', icerik)).length === 0 && JSON.stringify(vardi) === '[1,2,1]' && silinen.length === 4, JSON.stringify({ vardi, silinen: silinen.length }))
  },

  // 51: dersten düşen öğrenci yoklama hatası görmeden derse döner
  async 51() {
    const s = await sahneKur('51', { yoklama_acik: true })
    await yaz(s.id, { aktif_adim: null })
    const jeton = async () => {
      const { data } = await hoca.rpc('qr_token', { p_session: s.id })
      return typeof data === 'string' ? data : (data?.token ?? data?.kod)
    }
    const ac = async (t, tk) => {
      await t.goto('about:blank')
      await t.goto(`${BASE}#/katil?s=${s.id}&t=${tk}`)
    }
    const hataYok = async (t) => (await t.getByText('Yoklamaya girilemedi').count()) === 0
    const alindi = (t) => gorunur(t.getByText('yoklama alındı'), 12000)
    const t = await sayfaAc(390, 844)
    await ac(t, await jeton())
    await t.locator('#ogrenci-no').fill('901')
    await t.getByRole('button', { name: /Yoklamamı ver/ }).click()
    denetle('ilk okutmada yoklama yazılır', (await alindi(t)) && (await yoklamaSayisi(s.id)) === 1)
    await ac(t, await jeton())
    denetle('yoklama açıkken yeniden okutan öğrenciye numara sorulmaz', (await alindi(t)) && (await t.locator('#ogrenci-no').count()) === 0)
    await ac(t, 'eskikod')
    denetle('süresi geçmiş kodla dönen derse girer', (await alindi(t)) && (await hataYok(t)))

    // Başka tarayıcı: yoklama açıkken
    const b = await sayfaAc(390, 844)
    await ac(b, await jeton())
    await b.locator('#ogrenci-no').fill('901')
    await b.getByRole('button', { name: /Yoklamamı ver/ }).click()
    denetle('başka tarayıcıdan dönene "yoklaman alınmış" denir', await gorunur(b.locator('[data-denetim="yoklama-zaten"]')))
    await bekle(500)
    await b.screenshot({ path: join(CIKTI, '51-zaten-alinmis.png') })
    await b.getByRole('button', { name: 'Derse dön' }).click()
    denetle('derse girer, yoklama uyarısı görmez', (await gorunur(b.getByText('yoklaman alınmış'))) && (await b.getByText('Yoklama şu an açık').count()) === 0)
    await bekle(2500)
    await b.screenshot({ path: join(CIKTI, '51-derse-dondu.png') })
    denetle('ikinci yoklama kaydı yazılmaz', (await yoklamaSayisi(s.id)) === 1)

    // Yoklama kapandıktan sonra
    await yaz(s.id, { yoklama_acik: false, aktif_adim: s.adimlar[0].id })
    await ac(t, 'eskikod')
    denetle('yoklama kapalıyken dönen derse girer', (await alindi(t)) && (await hataYok(t)))
    await t.screenshot({ path: join(CIKTI, '51-kapali-donus.png') })
    await ac(b, 'eskikod')
    denetle('başka tarayıcı kapalı yoklamada da derste kalır', (await gorunur(b.locator('main header'))) && (await hataYok(b)))
    const g = await sayfaAc(390, 844)
    await ac(g, 'eskikod')
    denetle('yoklama kapandıktan sonra ilk kez gelen hata yerine numara kartını görür', (await gorunur(g.locator('[data-denetim="kimlik"]'))) && (await hataYok(g)))
    await g.locator('#kimlik').fill('902')
    await g.getByRole('button', { name: 'Katıl', exact: true }).click()
    denetle('derse girer, yoklaması yazılmaz', (await gorunur(g.getByText('Gün sorusu').or(g.getByText('olarak girdin')))) && (await g.locator('[data-denetim="kimlik"]').count()) === 0 && (await yoklamaSayisi(s.id)) === 1)
    await g.screenshot({ path: join(CIKTI, '51-gec-gelen.png') })
  },
  async 49() {
    const s = await sahneKur('49')
    const { term_id } = tamam(await hoca.from('courses').select('term_id').eq('id', s.ders.id).single())
    tamam(await hoca.from('courses').update({ sube: 'A' }).eq('id', s.ders.id).select('id'))
    tamam(await hoca.from('lessons').update({ ad: '6. hafta: Film' }).eq('id', s.akis.id).select('id'))
    const kalanSorular = tamam(await hoca.from('questions').select('id').eq('subject_id', s.ders.subject_id).order('soru')).slice(3)
    s.adimlar.push(...tamam(await hoca.from('lesson_steps').insert(kalanSorular.map((q, i) => ({ lesson_id: s.akis.id, sira: 3 + i, tur: 'soru', question_id: q.id }))).select('id, sira')))
    const ogrenciler = []
    const derse = async (dersId, oturum, sube, n, soruSayisi) => {
      const l = Array.from({ length: n }, (_, i) => ({ course_id: dersId, ogrenci_no: `77${sube.charCodeAt(0)}00${String(i).padStart(2, '0')}`, ad_soyad: `Filmdeki${sube}${i} Gizlisoyad${sube}${i}` }))
      tamam(await hoca.from('students').insert(l).select('id'))
      ogrenciler.push(...l)
      const cihaz = l.map(() => randomUUID())
      const katil = await Promise.all(l.map((o, i) => anon.rpc('numarayla_katil', { p_session: oturum, p_cihaz: cihaz[i], p_numara: o.ogrenci_no })))
      if (katil.some((k) => k.error || k.data?.hata)) throw new Error('katılma: ' + JSON.stringify(katil.find((k) => k.error || k.data?.hata)))
      for (const [k, a] of s.adimlar.slice(0, soruSayisi).entries()) {
        await yaz(oturum, { aktif_adim: a.id, soru_durum: 'acik' })
        const dogru = (await anon.rpc('test_dogru_index', { p_session: oturum })).data.dogru_index
        // Açılır açılmaz gelen cevap ölçüm kayması sayılır (0,3 sn altı); biri insan hızında cevaplasın
        if (k === 0) await bekle(4000)
        // 0. öğrenci hepsini bilir; ilk soruyu başka bilen yoktur, sonuncuyu herkes bilir
        const y = await Promise.all(cihaz.map((c, i) => anon.rpc('cevap_ver', { p_session: oturum, p_cihaz: c, p_secim: i === 0 || i < k * 2 || k === 5 ? dogru : (dogru + 1) % 4 })))
        if (y.some((x) => x.error || x.data?.hata)) throw new Error('cevap: ' + JSON.stringify(y.find((x) => x.error || x.data?.hata)))
      }
      return cihaz
    }
    const ek = async (sube) => {
      const d = tamam(await hoca.from('courses').insert({ ad: 'TEST-BOT Gun 49', term_id, sube, subject_id: s.ders.subject_id }).select('id').single()).id
      return [d, tamam(await hoca.from('sessions').insert({ course_id: d, lesson_id: s.akis.id, yoklama_acik: false }).select('id').single()).id]
    }
    const [[dB, oB], [dC, oC]] = await Promise.all([ek('B'), ek('Cemo')])
    const [cA] = await Promise.all([derse(s.ders.id, s.id, 'A', 12, 6), derse(dB, oB, 'B', 10, 5), derse(dC, oC, 'Cemo', 3, 5)])
    await Promise.all(cA.slice(0, 4).map((c) => anon.rpc('sinif_gonder', { p_session: s.id, p_cihaz: c, p_tur: 'sikildim' })))

    const p = await sayfaAc(1366, 768, { girisli: true, indirme: true })
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    await p.getByRole('button', { name: /Dönem özeti/ }).click()
    denetle('Dönem özeti yoklamasız derste boş uyarısını korur', await gorunur(p.getByText('Henüz yoklaması alınmış bir ders yok')))
    await p.goto(`${BASE}#/panel/plan/${term_id}/${s.ders.subject_id}`)
    await p.getByRole('link', { name: 'Filmini oynat' }).click()
    denetle('Hafta planından film sayfası açılır', await gorunur(p.getByRole('heading', { name: '6. hafta filmi' }), 20000), p.url().split('#')[1])
    const sahneler = await p.locator('[data-sahne]').evaluateAll((l) => l.map((x) => x.dataset.sahne))
    denetle('verisi yeten sahneler listelenir', sahneler.join() === 'acilis,sayilar,sikildim,hizli,yaris,rovans,eniyi,jenerik', sahneler.join())
    denetle('az katılımlı şube hocaya söylenir', await gorunur(p.getByText('1 şube 8 kişiden az katıldığı için')))
    await p.screenshot({ path: join(CIKTI, '49-hazirlik.png'), fullPage: true })
    const hizli = p.getByLabel('En hızlı parmak cümlesi')
    await hizli.fill(`Aferin ${ogrenciler[2].ad_soyad}`)
    denetle('yoruma öğrenci adı yazılınca film oynamaz', (await gorunur(p.getByRole('alert'))) && (await p.getByRole('button', { name: '▶ Oynat' }).isDisabled()))
    await hizli.fill('Parmak var, parmak var.')
    await p.reload()
    denetle('düzenlenen cümle saklanır', (await gorunur(hizli, 20000)) && (await hizli.inputValue()) === 'Parmak var, parmak var.')
    const [inen] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Tek dosya indir' }).click()])
    const html = readFileSync(await inen.path(), 'utf8')
    const sizan = ogrenciler.flatMap((o) => [o.ad_soyad, o.ogrenci_no, ...o.ad_soyad.split(' ')]).filter((x) => html.includes(x))
    denetle('inen dosyada hiçbir öğrenci adı, soyadı ve numarası yok', ogrenciler.length === 25 && sizan.length === 0, `${inen.suggestedFilename()} ${html.length} bayt, ${sizan.length} sızıntı`)
    denetle('inen dosyada az katılımlı şube ve test dersi adı yok', !html.includes('Cemo'))
    denetle('sayılar doğru: 137 cevap, 25 kişi, tam puan', /data-say="137"/.test(html) && /data-say="25"/.test(html) && /Tam puan yapan \d+ kişi/.test(html), html.match(/data-say="\d+"/g)?.join(' '))
    denetle('soru sayısı farkı not olarak yazar', html.includes('Şubelere sorulan soru sayısı farklı'))
    denetle('düzenlenen cümle filmde', html.includes('Parmak var, parmak var.'))
    await p.getByRole('button', { name: '▶ Oynat' }).click()
    const f = p.frameLocator('iframe[title="Sınıf filmi"]')
    denetle('film açılır', await gorunur(f.getByText('Başrolde bu sınıf var.')))
    await bekle(3800)
    await p.screenshot({ path: join(CIKTI, '49-film.png') })
    await p.keyboard.press('PageDown')
    denetle('sunum kumandası tuşu sahne değiştirir', await gorunur(f.getByText('Rakamlarla biz')))
    denetle('Kapat düğmesi sahne sayacının üstüne binmez', await f.locator('.yer').evaluate((y) => { const b = document.querySelector('[data-is=kapat]').getBoundingClientRect(); return b.width > 0 && b.right <= y.getBoundingClientRect().left }))
    await p.keyboard.press('Escape')
    denetle('Esc hazırlık sayfasına döner', await p.locator('iframe').waitFor({ state: 'detached', timeout: 5000 }).then(() => gorunur(hizli), () => false))
    for (const [w, h] of [[390, 844], [1920, 1080]]) {
      await p.setViewportSize({ width: w, height: h })
      await bekle(300)
      denetle(`hazırlık sayfası ${w}x${h} yana taşmıyor`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await p.screenshot({ path: join(CIKTI, `49-hazirlik-${w}.png`), fullPage: true })
    }
    // Dönem özeti en az bir yoklama ister
    const ogr = tamam(await hoca.from('students').select('id').eq('course_id', s.ders.id).limit(1).single())
    tamam(await hoca.from('attendance').insert({ session_id: s.id, student_id: ogr.id, yontem: 'elle' }).select('session_id'))
    await p.setViewportSize({ width: 1366, height: 768 })
    await p.goto(`${BASE}#/panel/ders/${s.ders.id}`)
    await p.getByRole('button', { name: /Dönem özeti/ }).click()
    await p.getByRole('link', { name: 'Filmini oynat' }).click()
    denetle('Dönem özetinden dönem filmi açılır, yalnız o şube seçili gelir', (await gorunur(p.getByRole('heading', { name: 'TEST-GUN filmi' }), 20000)) && (await p.locator('summary input:checked').count()) === 1)
    const yabanci = await sayfaAc(1366, 768)
    await yabanci.goto(`${BASE}#/film/${s.ders.subject_id}?hafta=6`)
    denetle('girişsiz kişi filmi göremez', (await gorunur(yabanci.locator('input[type=password]'))) && (await yabanci.locator('[data-denetim="film"]').count()) === 0)
  },
  async 10() {
    const s = await sahneKur('10')
    await yaz(s.id, { aktif_adim: s.adimlar[0].id })
    const perde = await sayfaAc(1920, 1080, { girisli: true })
    await perde.goto(`${BASE}#/sahne/${s.id}`)
    await bekle(3000)
    await oyunBaslat(s, 'roket')
    const { cihazlar, katilan } = await sanalOyuncular(s.id, 251)
    denetle('251. öğrenci de katılabilir', katilan === 251, `${katilan}/251`)
    const { kabul, hata } = await sanalCevaplar(s.id, cihazlar)
    denetle('251 cevabın hepsi kabul edilir', kabul === 251, `${kabul}/251 ${hata ?? ''}`)
    await yaz(s.id, { soru_durum: 'sonuc' })
    denetle('perdede 250 sınırı uyarı bandı çıkar', await gorunur(perde.getByText('250 oyuncu sınırına ulaşıldı'), 30000))
    await bekle(3000)
    await perde.screenshot({ path: join(CIKTI, '10-250.png') })
  },
}

const BASLIKLAR = ['Ders açma, karekod, geç gelen', 'Hoca sayfasını yenileme', 'Telefon kilidi / sekme dönüşü', 'Hoca internetinin kopması', 'Yanlışlıkla Bitir / Geri al', 'Oyundan çıkıp derse dönme', 'Yedek ve yoklama dışa aktarımı', 'Kapatma sırası ve yeniden açma', 'Projeksiyon ve kumanda', '250 oyuncu sınırı']

function tabloYaz() {
  const say = (v) => sonuclar.filter((s) => s.gecti === v).length
  const satirlar = sonuclar.map((s) => `| ${s.senaryo}. ${BASLIKLAR[s.senaryo - 1]} | ${s.ad} | ${s.gecti === null ? 'yok' : s.gecti ? 'geçti' : '**kaldı**'} | ${String(s.not).replaceAll('|', '/')} |`)
  const metin = [
    '# Ders günü senaryoları',
    '',
    '`node scripts/ders-gunu-testi.mjs`: yerel üretim derlemesi, canlı veritabanı, test hocası, Chromium. Gerçek telefon ve gerçek sınıf denemesi değildir (ekran kilidi ve internet kopması benzetimdir).',
    '',
    `Sonuç: ${say(true)} geçti, ${say(false)} kaldı, ${say(null)} yol arayüzde yok; sayfa hatası ${sayfaHatalari.length}.`,
    '',
    '| Senaryo | Kontrol | Sonuç | Not |',
    '|---|---|---|---|',
    ...satirlar,
    '',
  ].join('\n')
  writeFileSync(join(KOK, 'denetim', ETIKET, 'ders-gunu.md'), metin)
}

// Ctrl+C ya da zaman aşımıyla kesilse de kurduğunu siler
for (const i of ['SIGINT', 'SIGTERM', 'SIGBREAK'])
  process.once(i, () => {
    console.log('kesildi, temizleniyor')
    void temizle().finally(() => process.exit(130))
  })
process.once('unhandledRejection', (e) => {
  console.error(e)
  void temizle().finally(() => process.exit(1))
})

async function main() {
  if (!process.argv.includes('--hazir')) execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  try {
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(BASE)).ok) break
      } catch {
        /* bekle */
      }
      await bekle(500)
    }
    girisOturumu = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })).session
    await temizle()
    tarayici = await chromium.launch()
    for (const no of SECILEN) {
      senaryoNo = no
      try {
        await SENARYOLAR[no]()
      } catch (e) {
        denetle('senaryo tamamlandı', false, String(e.message).split('\n')[0])
        let i = 0
        for (const b of acikBaglamlar) for (const p of b.pages()) await p.screenshot({ path: join(CIKTI, `hata-${no}-${i++}.png`) }).catch(() => {})
      }
      for (const b of acikBaglamlar.splice(0)) await b.close().catch(() => {})
      // Önceki senaryonun dersleri ve açık oturumları sonrakinin Bugün sayfasını ve kumanda eşleşmesini bozmasın
      await temizle()
    }
  } finally {
    await tarayici?.close().catch(() => {})
    await temizle().catch((e) => console.log('TEMİZLİK EKSİK', e.message))
    try {
      execSync(`taskkill /F /T /PID ${sunucu.pid}`, { stdio: 'ignore' })
    } catch {
      sunucu.kill()
    }
  }
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify({ sonuclar, sayfaHatalari }, null, 2))
  // Denemede inen yedek ve Excel dosyaları saklanmaz
  for (const ad of ['bos.amfi-yedek', 'dolu.amfi-yedek', 'yoklama.xlsx']) rmSync(join(CIKTI, ad), { force: true })
  // Tablo yalnız 10 senaryonun hepsi koşulunca yazılır; kısmi koşu tam raporu ezmez
  if (SECILEN.length === Object.keys(SENARYOLAR).length) tabloYaz()
  const kalan = sonuclar.filter((s) => s.gecti === false).length
  console.log(`\n${sonuclar.filter((s) => s.gecti).length} geçti, ${kalan} kaldı, ${sonuclar.filter((s) => s.gecti === null).length} yok; sayfa hatası ${sayfaHatalari.length}`)
  if (sayfaHatalari.length) console.log(sayfaHatalari.slice(0, 5).join('\n'))
  process.exit(kalan ? 1 : 0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
