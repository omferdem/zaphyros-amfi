#!/usr/bin/env node
// Arayüz görselleri testi (v0.77): panel, öğrenci bekleme ve soru ekranı, lobi, Kule ve Kale sahnesi, final.
// Her ekranda (a) /gorseller/ isteklerinde 404 yok, (b) kırık resim yok, (c) ağ yükü ölçülür; (e) görseller tamamen
// engellenince ekranlar emoji yedeğiyle açılır. Ekran görüntüleri denetim/<etiket>/gorsel-ui/.
//
// Kullanım: node scripts/gorsel-ui-testi.mjs [--etiket v0.77] [--adres https://.../]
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
const ADRES = arg('adres', '')
const BASE = ADRES || 'http://localhost:4188/'
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), ADRES ? 'gorsel-ui-canli' : 'gorsel-ui')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuc = []
const kontrol = (tamam, ad) => {
  sonuc.push({ tamam: !!tamam, ad })
  console.log(tamam ? 'GEÇTİ' : 'KALDI', ad)
}

async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT UI%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
}

let sunucu
if (!ADRES) {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  sunucu = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
}
let tarayici
let bot
try {
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT UI' }).select('id, subject_id').single()
  await sb.from('students').insert({ course_id: ders.id, ogrenci_no: '555', ad_soyad: 'Deneme Katilan' })
  const { data: sorular } = await sb
    .from('questions')
    .insert(Array.from({ length: 3 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Görsel sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'UI' } })))
    .select('id')
  const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'UI Akışı', sira: 0 }).select('id').single()
  const { data: adim } = await sb.from('lesson_steps').insert({ lesson_id: akis.id, sira: 0, tur: 'soru', question_id: sorular[0].id }).select('id').single()

  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`

  for (const engelli of [false, true]) {
    const on = engelli ? 'yedek-' : ''
    await sb.from('sessions').delete().eq('course_id', ders.id)
    const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: 'UI' }).select('id').single()
    await sb.from('sessions').update({ aktif_adim: null }).eq('id', o.id)
    const eksik = new Set()
    const hatalar = []
    const yuk = {}
    async function sayfa(ad, boyut, hoca) {
      const b = await tarayici.newContext({ viewport: boyut })
      if (hoca) await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
      const s = await b.newPage()
      yuk[ad] = new Map()
      s.on('pageerror', (e) => hatalar.push(`${ad}: ${e.message}`))
      if (engelli) await s.route('**/gorseller/**', (r) => r.abort())
      s.on('response', async (r) => {
        if (!r.url().includes('/gorseller/')) return
        const dosya = r.url().split('/gorseller/')[1].split('?')[0]
        if (r.status() >= 400 || (r.headers()['content-type'] ?? '').startsWith('text/html')) eksik.add(dosya)
        else yuk[ad].set(dosya, (await r.body().catch(() => Buffer.alloc(0))).length)
      })
      return s
    }
    async function cek(s, ad, ms = 3500) {
      await s.waitForTimeout(ms)
      await s.screenshot({ path: join(CIKTI, `${on}${ad}.png`) })
      // Kırık resim: yüklenmesi bitmiş ama boyutu olmayan, görünür img
      const kirik = await s.evaluate(() =>
        [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0 && getComputedStyle(i).visibility !== 'hidden' && Number(getComputedStyle(i).opacity) > 0).map((i) => i.getAttribute('src')),
      )
      kontrol(kirik.length === 0, `${on}${ad}: kırık resim yok ${kirik.slice(0, 4).join(', ')}`)
    }

    const panel = await sayfa('panel', { width: 1920, height: 1080 }, true)
    await panel.goto(`${BASE}#/panel`)
    await cek(panel, 'panel-1920', 5000)
    const telefon = await sayfa('telefon', { width: 390, height: 844 }, false)
    await telefon.goto(`${BASE}#/katil?s=${o.id}`)
    const perde = await sayfa('perde', { width: 1920, height: 1080 }, true)
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(3000)
    const { data: kod } = await sb.rpc('ders_kodu', { p_session: o.id }).then((r) => r, () => ({ data: null }))
    const kodMetni = typeof kod === 'string' ? kod : kod?.kod
    if (kodMetni) await telefon.goto(`${BASE}#/katil?kod=${String(kodMetni).replace(/\D/g, '')}`)
    await telefon.waitForTimeout(3000)
    await cek(telefon, 'telefon-giris-390', 1000)
    // Ders oturumu: numara yazılınca bekleme ekranı (maskot, düğmeler) açılır
    await telefon.getByPlaceholder('Öğrenci numarası').fill('555')
    await telefon.getByRole('button', { name: 'Katıl' }).click()
    await telefon.waitForTimeout(4000)
    await cek(telefon, 'telefon-katildi-390', 500)
    await telefon.getByRole('button', { name: /Parmak kaldır/ }).click({ timeout: 4000 }).catch(() => hatalar.push('el kaldırılamadı'))
    await cek(telefon, 'telefon-el-390', 2500)
    if (!engelli) kontrol((await telefon.locator('[data-maskot="el"]').count()) === 1, 'el kaldırınca maskot el')

    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '10', '--takim', '3', '--gecikme', '1-3'], { cwd: KOK, stdio: 'ignore' })
    const istek = (i) => sb.from('sessions').update({ kumanda_istek: { ...i, t: Date.now() } }).eq('id', o.id)
    for (const mod of ['kule', 'kale']) {
      await istek({ tur: 'kahoot', paket: 'UI', mod, adet: 3, zorluk: 'orta', sure: 0, lobi: true })
      await cek(perde, `lobi-${mod}-1920`, 7000)
      await perde.getByRole('button', { name: /Başlat/ }).first().click({ timeout: 5000 }).catch(() => hatalar.push(`${mod}: başlatılamadı`))
      if (mod === 'kule') {
      // Takıma yerleşme bildirimi düğmelerin üstünde durur; alttaki tepki şeridiyle çakışmaz
      const bildirim = await telefon.getByRole('status').filter({ hasText: 'takıma katıldın' }).boundingBox({ timeout: 14000 }).catch(() => null)
      const dugme = await telefon.getByRole('button', { name: /Parmak kaldır|Elini indir/ }).boundingBox({ timeout: 3000 }).catch(() => null)
      await telefon.screenshot({ path: join(CIKTI, `${on}telefon-takim-390.png`) })
      if (!engelli) kontrol(!!bildirim && !!dugme && bildirim.y + bildirim.height <= dugme.y + 1, 'takım bildirimi düğmelerin üstünde', JSON.stringify({ bildirim: bildirim && Math.round(bildirim.y), dugme: dugme && Math.round(dugme.y) }))
      }
      await cek(perde, `${mod}-soru-1920`, 9000)
      await perde.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 4000 }).catch(() => {})
      await cek(perde, `${mod}-sahne-1920`, 5000)
      await perde.locator('button[title^="Oyunu bitir"]').first().click({ timeout: 4000 }).catch(() => hatalar.push(`${mod}: final açılamadı`))
      await cek(perde, `${mod}-final-1920`, 9000)
      await istek({ tur: 'derse_don' })
      await perde.waitForTimeout(3000)
    }
    bot.kill()
    // Öğrenci soru ekranı (akıştaki soru)
    await sb.from('sessions').update({ aktif_adim: adim.id, soru_durum: null }).eq('id', o.id)
    await cek(telefon, 'telefon-soru-390', 5000)
    await sb.from('sessions').update({ aktif_adim: null }).eq('id', o.id)
    await cek(telefon, 'telefon-bekleme-390', 5000)
    await sb.from('sessions').update({ bitti: new Date().toISOString() }).eq('id', o.id)
    await cek(telefon, 'telefon-bitti-390', 5000)

    kontrol(hatalar.length === 0, `${on || 'görselli '}sayfa hatası yok ${hatalar.slice(0, 3).join(' | ')}`)
    if (!engelli) {
      kontrol(eksik.size === 0, `görsel isteklerinde 404 yok ${[...eksik].join(', ')}`)
      for (const [ad, m] of Object.entries(yuk)) {
        const yeni = [...m].filter(([d]) => d.startsWith('ui-'))
        const kb = Math.round(yeni.reduce((a, [, n]) => a + n, 0) / 1024)
        console.log(`  ${ad}: ${m.size} görsel, yeni arayüz görselleri ${kb} KB`)
        // İlk açılışta yalnız panel ve öğrenci telefonu sınırlanır; perde oyun boyunca daha çok görsel indirir
        if (ad !== 'perde') kontrol(kb <= 400, `${ad}: yeni arayüz görsellerinin yükü ${kb} KB (sınır 400)`)
      }
    }
    for (const b of tarayici.contexts()) await b.close()
  }
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuc, null, 2))
  const kaldi = sonuc.filter((r) => !r.tamam).length
  console.log(`\n${sonuc.length} kontrol, ${kaldi} kaldı`)
  process.exitCode = kaldi ? 1 : 0
} finally {
  bot?.kill()
  await tarayici?.close()
  await temizle().catch(() => {})
  if (sunucu) {
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
}
process.exit(process.exitCode ?? 0)
