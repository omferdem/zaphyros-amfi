#!/usr/bin/env node
// Etkinliğe geri dönüş ve yük düzeltmeleri (v0.80): telefonda etkinlik kodu kartı, giriş sayfasından geri dönüş (aynı
// oyuncu), perdede küçük karekod ve büyütme, geride kalan telefon uyarısı ve yeniden yayın, sonuçta tek istek.
// Test hocasıyla geçici veri kurar ve siler. Kullanım: node scripts/donus-testi.mjs [--etiket v0.80]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.80'), 'donus')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4193/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
function denetle(ad, gecti, not = '') {
  sonuclar.push({ ad, gecti, not })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, not)
}
const DERS = 'Etkinlik: TEST-BOT Donus'
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}

async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4193', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
    const giris = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE }))
    await temizle()
    const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: '__etkinlik_donus', donem: '__etkinlik' }).select('id, subject_id').single())
    const sorular = tamam(
      await hoca
        .from('questions')
        .insert([1, 2].map((i) => ({ subject_id: ders.subject_id, soru: `Deneme sorusu ${i}`, dogru: 'Doğru', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 30 })))
        .select('id'),
    )
    const akis = tamam(await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Dönüş' }).select('id').single())
    const adimlar = tamam(
      await hoca
        .from('lesson_steps')
        .insert(sorular.map((q, i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: q.id })))
        .select('id, sira')
        .order('sira'),
    )
    const o = tamam(await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, yoklama_acik: false }).select('id, tur').single())
    denetle('oturum etkinlik türünde', o.tur === 'etkinlik', o.tur)
    const kod = tamam(await hoca.rpc('ders_kodu', { p_session: o.id })).kod

    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    const hatalar = []
    const sayfaAc = async (w, h, girisli = false) => {
      const b = await tarayici.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 })
      if (girisli) await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
      const s = await b.newPage()
      s.on('pageerror', (e) => hatalar.push(e.message))
      return s
    }
    const katil = async (ad) => {
      const t = await sayfaAc(360, 740)
      t.istekler = []
      t.yayinlar = []
      t.on('request', (r) => /\/realtime\/v1\/api\/broadcast\/varlik/.test(decodeURIComponent(r.url())) && t.yayinlar.push(Date.now()))
      // Telefon çevrimiçi sayacının kanalına abone olmamalı (başka telefonların haberi ona gelmemeli)
      t.varlikKanali = 0
      t.on('websocket', (w) => w.on('framesent', (c) => /phx_join/.test(String(c.payload)) && String(c.payload).includes('varlik:') && t.varlikKanali++))
      t.on('request', (r) => {
        const m = r.url().match(/\/rpc\/([a-z_]+)/)
        if (m) t.istekler.push({ ad: m[1], an: Date.now() })
      })
      await t.goto(`${BASE}#/katil?kod=${kod}`)
      await t.getByPlaceholder('2-16 harf').fill(ad)
      await t.getByRole('button', { name: 'Katıl', exact: true }).click()
      // Takma ad kaydedilene kadar beklenir (kod kartı giriş kartındayken de görünür)
      await t.locator('[data-denetim="girdin"]').waitFor({ timeout: 15000 })
      await t.locator('[data-denetim="etkinlik-kodu"]').waitFor({ timeout: 15000 })
      return t
    }
    const t1 = await katil('Deniz')
    const bicimli = `${kod.slice(0, 3)} ${kod.slice(3)}`
    denetle('telefonda etkinlik kodu kartı', (await t1.locator('[data-denetim="etkinlik-kodu"]').innerText()).includes(bicimli))
    await t1.screenshot({ path: join(CIKTI, '1-telefon-kod.png') })

    // Kod telefonda saklı değilse bir kez sorulur
    await t1.evaluate((s) => localStorage.removeItem(`amfi_kod_${s}`), o.id)
    t1.istekler.length = 0
    await t1.reload()
    await t1.locator('[data-denetim="etkinlik-kodu"]').waitFor({ timeout: 15000 })
    await t1.waitForTimeout(1500)
    denetle('saklı kod yoksa etkinlik_kodu bir kez sorulur', t1.istekler.filter((i) => i.ad === 'etkinlik_kodu').length === 1)

    // Giriş sayfasından geri dönüş: aynı oyuncu
    await t1.goto('about:blank')
    await t1.goto(`${BASE}#/katil`)
    const don = t1.getByRole('button', { name: /Etkinliğe geri dön: TEST-BOT Donus/ })
    await don.waitFor({ timeout: 15000 })
    await t1.screenshot({ path: join(CIKTI, '2-geri-don.png') })
    await don.click()
    await t1.locator('[data-denetim="girdin"]').waitFor({ timeout: 10000 })
    const oyuncular = tamam(await hoca.from('session_players').select('takma_ad').eq('session_id', o.id))
    denetle('geri dönünce aynı takma ad, tek oyuncu', /Deniz/.test(await t1.locator('[data-denetim="girdin"]').innerText()) && oyuncular.length === 1, JSON.stringify(oyuncular))

    const digerleri = []
    for (const ad of ['Ekin', 'Umut', 'Derya', 'Yağız', 'Sezen']) digerleri.push(await katil(ad))

    const perde = await sayfaAc(1366, 768, true)
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(5000)
    tamam(await hoca.from('sessions').update({ aktif_adim: adimlar[0].id }).eq('id', o.id).select('id'))
    await perde.getByText('Deneme sorusu 1').first().waitFor({ timeout: 15000 })
    const kucuk = perde.locator('[data-denetim="kodu-buyut"]')
    await kucuk.waitFor({ timeout: 8000 })
    denetle('perdede soru sürerken küçük karekod', await kucuk.isVisible())
    await perde.screenshot({ path: join(CIKTI, '3-perde-kucuk-karekod.png') })
    await kucuk.click()
    await perde.locator('[data-denetim="buyuk-kod"]').waitFor({ timeout: 5000 })
    await perde.screenshot({ path: join(CIKTI, '4-perde-buyuk-kod.png') })
    await perde.keyboard.press('Escape')
    await perde.waitForTimeout(500)
    denetle('büyük kod Esc ile kapanır', (await perde.locator('[data-denetim="buyuk-kod"]').count()) === 0)

    await t1.getByRole('radio').first().waitFor({ timeout: 15000 })
    await t1.screenshot({ path: join(CIKTI, '5-telefon-soru.png') })
    await t1.getByRole('radio').filter({ hasText: 'Doğru' }).click()
    // Sürenin yarısı geçince 6 telefondan 1 cevap: uyarı çıkar
    const uyari = perde.locator('[data-denetim="geride"]')
    await uyari.waitFor({ timeout: 30000 })
    await perde.screenshot({ path: join(CIKTI, '6-perde-geride.png') })
    const once = digerleri[0].istekler.filter((i) => i.ad === 'ders_durumu').length
    await uyari.getByRole('button', { name: 'Soruyu yeniden yayınla' }).click()
    await digerleri[0].waitForTimeout(2500)
    denetle('geride uyarısı ve yeniden yayın', (await uyari.innerText()).includes('Yeniden yayınlandı'))
    denetle('soruyu gösteren telefon yeniden yayında sunucuya sormaz', digerleri[0].istekler.filter((i) => i.ad === 'ders_durumu').length === once)

    const an = Date.now()
    t1.istekler.length = 0
    tamam(await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', o.id).select('id'))
    await t1.getByText('Toplam puanın').waitFor({ timeout: 10000 })
    const sureMs = Date.now() - an
    await t1.waitForTimeout(6000)
    const say = (ad) => t1.istekler.filter((i) => i.ad === ad).length
    denetle('sonuçta tek birleşik istek', say('telefon_sonucum') === 1 && say('benim_sonucum') === 0 && say('benim_enerjim') === 0, `telefon_sonucum ${say('telefon_sonucum')}, benim_sonucum ${say('benim_sonucum')}, benim_enerjim ${say('benim_enerjim')}, görünme ${sureMs} ms`)
    const serit = t1.locator('[data-denetim="telefon-enerji"]')
    const puan = await serit.locator('[data-puan]').getAttribute('data-puan')
    denetle('kimlik şeridi puanı ve enerjiyi birleşik yanıttan alır', Number(puan) > 0 && Number(await serit.getAttribute('data-enerji')) > 0, `puan ${puan}`)
    await t1.screenshot({ path: join(CIKTI, '7-telefon-sonuc.png') })
    const buradalar = t1.yayinlar.length
    denetle('telefon "buradayım" yollar, sayaç kanalına abone olmaz', buradalar >= 1 && [t1, ...digerleri].every((t) => t.varlikKanali === 0), `yayın ${buradalar}`)
    denetle('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '))
  } finally {
    await tarayici?.close()
    await temizle()
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    try {
      execSync(`taskkill /F /T /PID ${sunucu.pid}`, { stdio: 'ignore' })
    } catch {
      sunucu.kill()
    }
  }
  process.exit(sonuclar.some((s) => !s.gecti) ? 1 : 0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
