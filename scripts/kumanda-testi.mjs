#!/usr/bin/env node
// Telefon kumandası ve perde maddeleri: alta sabit geçiş düğmeleri, gönderildi bildirimi, kalan süre, aç/kapat durumları,
// kumanda karekodu açıkken tek karekod, sekme öne gelince karekod tazeleme, akış yokken yönlendirme, oyun finalinde
// rozet şeridi.
//
// Kullanım: node scripts/kumanda-testi.mjs --adres https://.../ [--etiket v0.77]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const BASE = arg('adres', '')
if (!BASE) throw new Error('--adres verin')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), 'kumanda')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuc = []
const kontrol = (tamam, ad, not = '') => {
  sonuc.push({ tamam: !!tamam, ad, not })
  console.log(tamam ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', '%TEST-BOT Kumanda%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
}

let tarayici
let bot
try {
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Kumanda' }).select('id, subject_id').single()
  const { data: bos } = await sb.from('sessions').insert({ course_id: ders.id, baslik: 'Akışsız', yoklama_acik: true }).select('id').single()
  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const pb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
  await pb.addInitScript(
    ([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('amfi_oto_ileri', '0')
      localStorage.setItem('amfi_oto_gec', '0')
    },
    [anahtar, JSON.stringify(giris.session)],
  )
  const perde = await pb.newPage()
  const hatalar = []
  perde.on('pageerror', (e) => hatalar.push(e.message))
  let qrIstek = 0
  perde.on('request', (r) => r.url().includes('rpc/qr_token') && qrIstek++)
  await perde.goto(`${BASE}#/sahne/${bos.id}`)
  await perde.locator('[data-denetim="akis-yok"]').waitFor({ timeout: 20000 }).catch(() => {})
  await perde.waitForTimeout(1500)
  kontrol((await perde.locator('[data-denetim="akis-yok"]').count()) === 1, '#14 akış yokken yönlendirici mesaj')
  await perde.screenshot({ path: join(CIKTI, '1-akis-yok.png') })

  // #18: sekme öne gelince karekod hemen istenir (pencere 6 sn; olaydan sonra 700 ms içinde yeni istek beklenir)
  let tazelendi = 0
  for (let i = 0; i < 4; i++) {
    const once = qrIstek
    await perde.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await perde.waitForTimeout(700)
    if (qrIstek > once) tazelendi++
    await perde.waitForTimeout(900)
  }
  kontrol(tazelendi === 4, '#18 sekme görünür olunca karekod hemen istenir', `${tazelendi}/4`)

  const { data: sorular } = await sb
    .from('questions')
    .insert(Array.from({ length: 3 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Kumanda sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'Kumanda' } })))
    .select('id')
  const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Kumanda Akışı', sira: 0 }).select('id').single()
  const { data: adimlar } = await sb.from('lesson_steps').insert(sorular.map((q, i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: q.id }))).select('id, sira')
  adimlar.sort((a, b) => a.sira - b.sira)
  const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: 'Kumanda', yoklama_acik: true }).select('id').single()
  await sb.from('sessions').update({ aktif_adim: adimlar[0].id }).eq('id', o.id)
  await perde.goto(`${BASE}#/sahne/${o.id}`)
  await perde.reload()
  await perde.waitForTimeout(5000)

  // #11: kumanda karekodu açıkken sağ şeritteki karekod görünmez
  const yoklamaQr = perde.locator('img[alt="Yoklama QR kodu"]:visible')
  const goster = perde.getByRole('button', { name: 'karekodu göster' })
  if (await goster.count()) await goster.first().click()
  await perde.waitForTimeout(2000)
  const onceQr = await yoklamaQr.count()
  await perde.getByText('🧰 Araçlar').click()
  await perde.getByRole('button', { name: 'Kumanda', exact: true }).click()
  await perde.waitForTimeout(2000)
  kontrol(onceQr >= 1 && (await yoklamaQr.count()) === 0, '#11 kumanda penceresi açıkken ikinci karekod gizli', `önce ${onceQr}`)
  await perde.screenshot({ path: join(CIKTI, '2-kumanda-qr.png') })

  const { data: kAnahtar } = await sb.rpc('kumanda_anahtari', { p_session: o.id })
  const kb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const k = await kb.newPage()
  k.on('pageerror', (e) => hatalar.push(e.message))
  await k.goto(`${BASE}#/kumanda?s=${o.id}&k=${kAnahtar}`)
  await k.waitForTimeout(5000)
  const metin = (await k.locator('[data-denetim="kumanda-soru"]').innerText()).replace(/\s+/g, ' ')
  kontrol(/\d+ cevap ?· \d+ sn kaldı/.test(metin), '#4 kumandada cevap sayısı ve kalan süre', metin)
  const cubuk = k.locator('[data-denetim="kumanda-gecis"]')
  const alt = async () => { const r = await cubuk.boundingBox(); return r.y + r.height }
  const y1 = await alt()
  await k.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2))
  await k.waitForTimeout(500)
  const y2 = await alt()
  // Kaydırmadan önce ve sonra çubuk ekranın alt kenarına yakın ve görünür kalır
  kontrol([y1, y2].every((y) => y > 780 && y <= 846), '#7 geçiş düğmeleri alta sabit', `alt kenar ${Math.round(y1)} / ${Math.round(y2)}`)
  await k.getByRole('button', { name: /Sonraki ▶/ }).click()
  const bildirim = await cubuk
    .getByText(/Perdeye gönderildi: adım 2 \/ 3/)
    .waitFor({ timeout: 6000 })
    .then(() => true, () => false)
  kontrol(bildirim, '#5 Sonraki geri bildirimi')
  await k.screenshot({ path: join(CIKTI, '3-kumanda-ders.png') })
  await k.getByRole('tab', { name: /Ayarlar/ }).click()
  const acikDugme = k.getByRole('button', { name: 'Açık', exact: true }).first()
  await acikDugme.click()
  await k.getByRole('button', { name: /Müzik kapalı/ }).click()
  kontrol((await acikDugme.getAttribute('aria-pressed')) === 'true' && (await k.getByRole('button', { name: /Müzik kapalı/ }).getAttribute('aria-pressed')) === 'true', '#16 aç/kapat durumu işaretli')
  const ana = await k.getByRole('link', { name: /Ana sayfa/ }).boundingBox()
  const bitir = await k.getByRole('button', { name: /Dersi bitir/ }).boundingBox()
  kontrol(bitir.y - (ana.y + ana.height) >= 16, '"Dersi bitir" ana sayfadan ayrı', `${Math.round(bitir.y - ana.y - ana.height)} px`)
  await k.screenshot({ path: join(CIKTI, '4-kumanda-ayar.png'), fullPage: true })
  await k.getByRole('button', { name: /Dersi bitir/ }).click()
  await k.locator('[data-denetim="pencere"]').waitFor({ timeout: 4000 })
  await k.waitForTimeout(600)
  await k.screenshot({ path: join(CIKTI, '5-kumanda-onay.png') })
  await k.getByRole('button', { name: 'Vazgeç' }).click()
  kontrol((await k.locator('[data-denetim="pencere"]').count()) === 0, 'onay kutusu telefonda alttan açılır ve Vazgeç kapatır')

  // Oyun finalinde rozet şeridi (ara hesap). Takma adlı botların rozeti yalnız etkinlikte olur (derste kayıtlı öğrenci gerekir)
  const { data: e } = await sb.from('courses').insert({ ad: 'Etkinlik: TEST-BOT Kumanda', kod: '__etkinlik_testkumanda', donem: '__etkinlik' }).select('id, subject_id').single()
  await sb.from('questions').insert(Array.from({ length: 3 }, (_, i) => ({ subject_id: e.subject_id, soru: `Final sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'Final' } })))
  const { data: ea } = await sb.from('lessons').insert({ subject_id: e.subject_id, ad: 'Final Akışı', sira: 0 }).select('id').single()
  const { data: eo } = await sb.from('sessions').insert({ course_id: e.id, lesson_id: ea.id, baslik: 'Final' }).select('id').single()
  await perde.goto(`${BASE}#/sahne/${eo.id}`)
  await perde.reload()
  await perde.waitForTimeout(3000)
  bot = spawn('node', ['scripts/bot.mjs', '--oturum', eo.id, '--n', '8', '--takim', '3', '--basari', '1', '--gecikme', '1-2'], { cwd: KOK, stdio: 'ignore' })
  await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Final', mod: 'takim', adet: 3, zorluk: 'orta', sure: 0, t: Date.now() } }).eq('id', eo.id)
  await perde.waitForTimeout(12000)
  await perde.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 4000 }).catch(() => {})
  await perde.waitForTimeout(2000)
  await perde.locator('button[title^="Oyunu bitir"]').first().click({ timeout: 4000 })
  const serit = perde.locator('[data-denetim="rozet-seridi"]')
  const geldi = await serit.waitFor({ timeout: 15000 }).then(() => true, () => false)
  kontrol(geldi, 'oyun finalinde rozet şeridi')
  if (geldi) await serit.scrollIntoViewIfNeeded()
  await perde.waitForTimeout(800)
  await perde.screenshot({ path: join(CIKTI, '6-final-rozet.png') })
  kontrol(hatalar.length === 0, 'sayfa hatası yok', hatalar.join(' | '))
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuc, null, 2))
  const kaldi = sonuc.filter((r) => !r.tamam).length
  console.log(`\n${sonuc.length} kontrol, ${kaldi} kaldı`)
  process.exitCode = kaldi ? 1 : 0
} finally {
  bot?.kill()
  await tarayici?.close()
  await temizle().catch(() => {})
}
process.exit(process.exitCode ?? 0)
