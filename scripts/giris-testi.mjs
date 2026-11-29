#!/usr/bin/env node
// Giriş ekranı ve karekod kuralı kabul testi (Bölüm B). Test hocasıyla geçici veri kurar ve siler.
//   (a) ders yoklama ekranında tam 1 karekod; (b) dersten açılan oyun lobisinde karekod yok;
//   (c) etkinlik lobisinde tam 1 karekod, oyuncu gelmeden Başlat kapalı, hoca Başlat deyince soru açılır;
//   (d) hoca bitirince öğrenci telefonu kapanır.
// Kullanım: node scripts/giris-testi.mjs [--adres https://zapedu.app/] [--etiket v0.69] (adres verilmezse yerel derleme)
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const ADRES = arg('adres', null)
const ETIKET = arg('etiket', 'v0.69')
const BASE = ADRES || 'http://localhost:4198/'
const CIKTI = join(KOK, 'denetim', ETIKET, 'giris')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = process.env.GORSEL_DENETIM_SIFRE || (existsSync(join(KOK, 'denetim', '.gizli-sifre')) ? readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim() : '')
const sonuclar = []
const yaz = (ad, gecti, not = '') => {
  sonuclar.push({ ad, gecti })
  console.log(`${gecti ? 'GEÇTİ' : 'KALDI'}  ${ad}${not ? ' · ' + not : ''}`)
}

async function temizle(sb) {
  for (const desen of ['TEST-BOT Giris%', 'Etkinlik: TEST-BOT%']) {
    const { data } = await sb.from('courses').select('id, subject_id').like('ad', desen)
    for (const d of data ?? []) {
      await sb.from('courses').delete().eq('id', d.id)
      await sb.from('subjects').delete().eq('id', d.subject_id)
    }
  }
  await sb.from('terms').delete().in('ad', ['TEST-GIRIS', '__etkinlik'])
}

let sunucu
async function main() {
  if (!ADRES) {
    execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
    sunucu = spawn('npx', ['vite', 'preview', '--port', '4198', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(BASE)).ok) break
      } catch {
        /* bekle */
      }
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw new Error('giris: ' + error.message)
  await temizle(sb)

  const kur = async (alanlar, soruSayisi) => {
    const { data: d, error: e } = await sb.from('courses').insert(alanlar).select('id, subject_id').single()
    if (e) throw e
    await sb.from('questions').insert(
      Array.from({ length: soruSayisi }, (_, i) => ({ subject_id: d.subject_id, soru: `Soru ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Giris Paketi' }, olusturuldu: new Date(Date.now() + i).toISOString() })),
    )
    return d
  }
  const ders = await kur({ ad: 'TEST-BOT Giris Dersi', donem: 'TEST-GIRIS' }, 4)
  const etk = await kur({ ad: 'Etkinlik: TEST-BOT', kod: '__etkinlik_zapoot', donem: '__etkinlik' }, 4)
  const { data: dersOturum } = await sb.from('sessions').insert({ course_id: ders.id, baslik: 'Giris' }).select('id').single()
  const { data: etkinlik } = await sb.from('etkinlikler').insert({ course_id: etk.id, ad: 'Giris etkinligi', paket: 'Giris Paketi', mod: 'bireysel', adet: 4 }).select('id').single()
  const { data: etkOturum } = await sb.from('sessions').insert({ course_id: etk.id, baslik: 'Etkinlik', yoklama_acik: false }).select('id').single()

  const tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const hocaBaglam = async (w, h) => {
    const b = await tarayici.newContext({ viewport: { width: w, height: h } })
    await b.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
    return b.newPage()
  }
  const qrSayisi = (s) => s.evaluate(() => [...document.querySelectorAll('img')].filter((i) => /karekod|QR/i.test(i.alt) && i.getBoundingClientRect().width > 0).length)

  // (a) ders yoklama ekranı
  for (const [ad, w, h] of [['projeksiyon', 1920, 1080], ['telefon', 390, 844]]) {
    const s = await hocaBaglam(w, h)
    await s.goto(`${BASE}#/sahne/${dersOturum.id}`)
    await s.waitForTimeout(4000)
    const n = await qrSayisi(s)
    await s.screenshot({ path: join(CIKTI, `a-yoklama-${ad}.png`) })
    yaz(`(a) ders yoklama ekranında tam 1 karekod (${ad})`, n === 1, `bulunan ${n}`)
    await s.context().close()
  }

  // (b) dersten açılan takım oyunu lobisi
  {
    const s = await hocaBaglam(1920, 1080)
    await s.goto(`${BASE}#/sahne/${dersOturum.id}`)
    await s.waitForTimeout(3000)
    await sb.from('sessions').update({ yoklama_acik: false }).eq('id', dersOturum.id)
    await s.waitForTimeout(1000)
    await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Giris Paketi', mod: 'kale', adet: 4, zorluk: 'orta', sure: 3, lobi: true, t: Date.now() } }).eq('id', dersOturum.id)
    await s.waitForTimeout(6000)
    const n = await qrSayisi(s)
    const lobiVar = (await s.getByText('Başlat').count()) > 0
    await s.screenshot({ path: join(CIKTI, 'b-ders-oyun-lobisi.png') })
    yaz('(b) dersten açılan oyun lobisinde karekod yok', n === 0 && lobiVar, `karekod ${n}, lobi ${lobiVar}`)
    await s.context().close()
  }

  // (c) etkinlik lobisi
  const hoca = await hocaBaglam(1920, 1080)
  await hoca.goto(`${BASE}#/sahne/${etkOturum.id}?etkinlik=${etkinlik.id}`)
  await hoca.waitForTimeout(6000)
  const n = await qrSayisi(hoca)
  const kapali = await hoca.getByRole('button', { name: /İlk oyuncu bekleniyor/ }).isDisabled().catch(() => false)
  await hoca.screenshot({ path: join(CIKTI, 'c-etkinlik-lobisi-bos.png') })
  const kodMetni = await hoca.locator('[data-denetim="lobi-kod"]').innerText().catch(() => '')
  const kod = (kodMetni.match(/\d{3}\s?\d{3}/) || [''])[0].replace(/\s/g, '')
  yaz('(c1) etkinlik lobisinde tam 1 karekod, oyuncu yokken Başlat kapalı', n === 1 && kapali, `karekod ${n}, kapalı ${kapali}, kod ${kod}`)
  const ogrenciB = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const ogrenci = await ogrenciB.newPage()
  // Karekod okutulur: telefon hemen takma ad sormalı; ad yazılmadan Başlat açılmamalı
  await ogrenci.goto(`${BASE}#/katil?kod=${kod}`)
  const kutu = ogrenci.getByPlaceholder('2-16 harf')
  const soruldu = await kutu.waitFor({ timeout: 10000 }).then(() => true, () => false)
  await ogrenci.screenshot({ path: join(CIKTI, 'c-ogrenci-takma-ad.png') })
  await hoca.waitForTimeout(3500)
  const adsizKapali = await hoca.getByRole('button', { name: /İlk oyuncu bekleniyor/ }).isDisabled().catch(() => false)
  yaz('(c2) karekod okutulunca telefon hemen takma ad sorar; ad yazılmadan Başlat kapalı', soruldu && adsizKapali, `soruldu ${soruldu}, kapalı ${adsizKapali}`)
  await kutu.fill('Kaplan')
  await ogrenci.getByRole('button', { name: 'Katıl', exact: true }).click()
  const t0 = Date.now()
  const yansidi = await hoca.getByText('Kaplan', { exact: true }).locator('visible=true').first().waitFor({ timeout: 10000 }).then(() => true, () => false)
  const gecikme = Date.now() - t0
  const sayi = await hoca.locator('[data-denetim="katilan-sayisi"]').locator('visible=true').first().innerText().catch(() => '')
  await hoca.screenshot({ path: join(CIKTI, 'c-etkinlik-lobisi-1-oyuncu.png') })
  await ogrenci.screenshot({ path: join(CIKTI, 'c-ogrenci-bekliyor.png') })
  yaz('(c3) takma ad perdeye yansır ve katılan sayısı 1 olur', yansidi && sayi.trim() === '1', `yansıdı ${yansidi} (${gecikme} ms), sayı ${sayi}`)
  const yoklamaSozu = /yoklama|Ders kodu/i.test(await hoca.locator('body').innerText())
  const telefonSozu = /yoklama|Derse|Ders akışı/i.test(await ogrenci.locator('body').innerText())
  yaz('(c4) etkinlik lobisinde ve telefonda yoklama/ders sözü yok', !yoklamaSozu && !telefonSozu, `perde ${yoklamaSozu}, telefon ${telefonSozu}`)
  const basla = hoca.getByRole('button', { name: /▶ Başlat/ })
  const acildi = await basla.isEnabled().catch(() => false)
  if (acildi) await basla.click()
  await hoca.waitForTimeout(6000)
  const soruVar = (await hoca.getByText('Soru 1').count()) > 0
  await hoca.screenshot({ path: join(CIKTI, 'c-etkinlik-soru.png') })
  yaz('(c5) hoca Başlat deyince soru gelir', acildi && soruVar, `açıldı ${acildi}, soru ${soruVar}`)

  // (d) bitirme
  await sb.from('sessions').update({ bitti: new Date().toISOString(), yoklama_acik: false }).eq('id', etkOturum.id)
  await ogrenci.waitForTimeout(7000)
  const bitti = (await ogrenci.getByText('Etkinlik bitti').count()) > 0
  await ogrenci.screenshot({ path: join(CIKTI, 'd-ogrenci-bitti.png') })
  yaz('(d) etkinlik bitince öğrenci telefonu kapanır (7 sn içinde)', bitti)

  await tarayici.close()
  await temizle(sb)
  sunucu?.kill()
  try {
    if (sunucu) execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
  } catch {
    /* kapandı */
  }
  if (sonuclar.some((r) => !r.gecti)) process.exit(1)
}
main().catch((e) => {
  console.error(e)
  process.exit(2)
})
