#!/usr/bin/env node
// "Keskin Nişancı" uçtan uca testi: takımlar, 12 bot ve ekrandan oynayan bir telefon. Telefon dürbünü sürükleyip
// bırakarak atar; mermi birikmesi, otomatik atış, teselli, puan formülü, ilk vuran kuralı ve final denetlenir.
// Kullanım: node scripts/nisan-testi.mjs [--bireysel evet] [--etiket v0.77] [--adres https://zapedu.app/]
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
const BIREYSEL = arg('bireysel', null) !== null
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), BIREYSEL ? 'nisan-bireysel' : 'nisan')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const ADRES = arg('adres', null)
const BASE = ADRES ?? 'http://localhost:4194/'
const ADET = 5
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Nisan%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-NISAN')
}

const sonuclar = []
function denetle(ad, gecti, ayrinti = '') {
  sonuclar.push({ ad, gecti, ayrinti })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, ayrinti)
}

async function main() {
  let sunucu
  if (!ADRES) {
    execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
    sunucu = spawn('npx', ['vite', 'preview', '--port', '4194', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch(BASE)).ok) break
      } catch {
        /* bekle */
      }
      await bekle(500)
    }
  }
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  let bot
  try {
    const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Nisan', donem: 'TEST-NISAN' }).select('id, subject_id').single()
    await hoca.from('questions').insert(
      Array.from({ length: ADET }, (_, i) => ({ subject_id: ders.subject_id, soru: `Nişan sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['Birinci', 'İkinci', 'Üçüncü'], sure_sn: 60, ek: { paket: 'Nisan', zorluk: i === 0 ? 'zor' : 'orta' }, olusturuldu: new Date(Date.now() + i).toISOString() })),
    )
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Nişan', yoklama_acik: false }).select('id').single()
    const hatalar = []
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
    perde.on('pageerror', (e) => hatalar.push(`perde: ${e.message}`))
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(3500)
    // Telefon kumandası yolu: nişan modu kumandadan istenebilir
    const { data: kAnahtar } = await hoca.rpc('kumanda_anahtari', { p_session: o.id })
    const { data: istek } = await anon.rpc('kumanda_istek', { p_session: o.id, p_anahtar: kAnahtar, p_istek: { tur: 'kahoot', paket: 'Nisan', mod: 'nisan', adet: ADET, sure: 3 } })
    denetle('kumanda nişan oyununu isteyebilir', istek?.durum === 'tamam', JSON.stringify(istek))
    await perde.waitForTimeout(4000)
    // Aynı oyun lobiyle yeniden kurulur
    await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Nisan', mod: 'nisan', adet: ADET, zorluk: 'orta', sure: BIREYSEL ? 0 : 3, lobi: true, t: Date.now() } }).eq('id', o.id)
    await perde.waitForTimeout(6000)

    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '12', '--takim', BIREYSEL ? '0' : '3', '--basari', '0.75', '--gecikme', '1-3'], { cwd: KOK, stdio: ['ignore', 'pipe', 'pipe'] })
    let botKaydi = ''
    bot.stdout.on('data', (d) => (botKaydi += d))
    const cihaz = 'nisan-telefon-01'
    await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: cihaz, p_ad: 'Telefoncu' })
    if (!BIREYSEL) await anon.rpc('takim_sec', { p_session: o.id, p_cihaz: cihaz, p_takim: 1 })
    const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await tb.addInitScript(
      ([s, c]) => {
        localStorage.setItem('amfi_cihaz', c)
        localStorage.setItem(`amfi_takma_${s}`, 'Telefoncu')
        localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: 'TEST-BOT Nisan' }))
      },
      [o.id, cihaz],
    )
    const tel = await tb.newPage()
    tel.on('pageerror', (e) => tel.url() !== 'about:blank' && !e.message.includes("'localStorage' property") && hatalar.push(`telefon: ${e.message}`))
    await tel.goto(`${BASE}#/katil?s=${o.id}`)
    await perde.waitForTimeout(7000)
    await perde.getByRole('checkbox', { name: /Teselli/ }).check()
    await perde.waitForTimeout(1200)
    const { data: t0 } = await hoca.from('oyun_turlari').select('teselli, mod').eq('session_id', o.id).order('baslangic', { ascending: false }).limit(1).single()
    denetle('lobide teselli açılınca tura yazılır', t0?.teselli === true && t0?.mod === 'nisan', JSON.stringify(t0))
    await perde.screenshot({ path: join(CIKTI, '0-lobi.png') })
    await perde.getByRole('button', { name: /Başlat/ }).click()
    await perde.waitForTimeout(6500)
    await perde.screenshot({ path: join(CIKTI, '0-baslangic.png') })

    /** Dürbünde parmağı sürükleyip bırakır (dokunma olayları) */
    async function at(dx, dy, tutus = 700) {
      const k = await tel.locator('[data-denetim="durbun"]').boundingBox({ timeout: 2000 }).catch(() => null)
      if (!k) return
      const x = k.x + k.width / 2
      const y = k.y + k.height / 2
      await tel.mouse.move(x, y)
      await tel.mouse.down()
      await tel.mouse.move(x + dx, y + dy, { steps: 6 })
      await tel.waitForTimeout(tutus)
      await tel.mouse.up()
    }

    for (let q = 1; q <= ADET; q++) {
      const yanlis = q === 5
      const sik = tel.getByRole('radio', { name: new RegExp(yanlis ? 'Birinci' : 'Doğru') })
      await sik.waitFor({ timeout: 15000 })
      await sik.click()
      await perde.waitForTimeout(4500)
      // 3. soruda telefon sonuç açılmadan önce kapanır: kazanılan mermi sonraki soruya kalmalı
      if (q === 3) await tel.goto('about:blank')
      await perde.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 3000 }).catch(() => {})
      if (q === 3) {
        await perde.waitForTimeout(3000)
        await perde.screenshot({ path: join(CIKTI, `${q}-perde.png`) })
        await perde.getByRole('button', { name: /Sonraki soru/ }).first().click({ timeout: 3000 })
        await tel.goto(`${BASE}#/katil?s=${o.id}`)
        await perde.waitForTimeout(2500)
        continue
      }
      const ekran = tel.locator('[data-denetim="nisan"]')
      const geldi = await ekran.waitFor({ timeout: 7000 }).then(() => true, () => false)
      denetle(`soru ${q}: dürbün açılır`, geldi)
      if (geldi) {
        await tel.waitForTimeout(400)
        const mermi = Number((await tel.locator('[data-denetim="mermi"]').getAttribute('aria-label'))?.match(/\d+/)?.[0])
        // 1. soruda tek atış; 2. soruda hiç atılmaz (otomatik); 3. soruda telefon kapalı; 4. soruda biriken mermiler; 5. soruda teselli
        if (q === 1) denetle('ilk doğru cevap bir mermi verir', mermi === 1, String(mermi))
        if (q === 4) denetle('kullanılmayan mermi birikir', mermi === 2, String(mermi))
        if (q === 5) denetle('yanlış cevaba teselli mermisi', mermi === 1 && (await ekran.getByText('Teselli mermisi').count()) === 1, String(mermi))
        await tel.screenshot({ path: join(CIKTI, `${q}-telefon-durbun.png`) })
        if (q === 1) {
          await tel.mouse.move(195, 420)
          await tel.mouse.down()
          await tel.mouse.up()
          await tel.waitForTimeout(300)
          denetle('kısa dokunuş atış sayılmaz', (await ekran.count()) === 1)
          await tel.setViewportSize({ width: 360, height: 600 })
          await tel.waitForTimeout(300)
          await tel.screenshot({ path: join(CIKTI, `${q}-telefon-durbun-kucuk.png`) })
          const sigar = await tel.evaluate(() => {
            const k = document.querySelector('[data-denetim="durbun"]').getBoundingClientRect()
            const son = document.querySelector('[data-denetim="nisan"]').lastElementChild.getBoundingClientRect()
            return k.height >= 180 && son.bottom <= innerHeight + 1
          })
          denetle('küçük telefonda dürbün ve açıklama ekrana sığar', sigar)
          await tel.setViewportSize({ width: 390, height: 844 })
          await at(40, -30)
        }
        if (q === 4) {
          await at(-50, 20)
          await at(60, 10)
        }
        if (q === 5) await at(20, 20)
        const sonuc = tel.locator('[data-denetim="nisan-sonuc"]')
        const var_ = await sonuc.waitFor({ timeout: 14000 }).then(() => true, () => false)
        denetle(`soru ${q}: telefonda atış sonucu`, var_, var_ ? (await sonuc.innerText()).replace(/\s+/g, ' ') : '')
      }
      await tel.screenshot({ path: join(CIKTI, `${q}-telefon-sonuc.png`), fullPage: true })
      if (q === 5) {
        await perde.waitForTimeout(500)
        await perde.screenshot({ path: join(CIKTI, `${q}-perde-atis-ani.png`) })
      }
      await perde.waitForTimeout(5000)
      await perde.screenshot({ path: join(CIKTI, `${q}-perde.png`) })
      if (q === 2) {
        await perde.setViewportSize({ width: 1280, height: 720 })
        await perde.waitForTimeout(800)
        await perde.screenshot({ path: join(CIKTI, `${q}-perde-720.png`) })
        await perde.setViewportSize({ width: 1920, height: 1080 })
      }
      if (q < ADET) {
        await perde.getByRole('button', { name: /Sonraki soru/ }).first().click({ timeout: 3000 }).catch(() => {})
        await perde.waitForTimeout(2500)
      }
    }
    await perde.waitForTimeout(9000)
    await perde.screenshot({ path: join(CIKTI, 'final.png') })
    const finalMetni = (await perde.locator('body').innerText()).replace(/\s+/g, ' ')
    denetle(`finalde Nişancı ödülü${BIREYSEL ? '' : ' ve kazanan takım'}`, /Nişancı ödülü/.test(finalMetni) && /Kazanan takım/.test(finalMetni) !== BIREYSEL)

    await tel.waitForTimeout(2500)
    await tel.screenshot({ path: join(CIKTI, 'final-telefon.png') })
    const telMetni = (await tel.locator('body').innerText()).replace(/\s+/g, ' ')
    denetle('telefon finalinde nişan puanı', /nişan puanı/.test(telMetni) && /nişancı arasında/.test(telMetni))
    const { data: atis } = await hoca.from('nisan_atislari').select('cihaz_id, step_id, hedef, puan, otomatik').eq('session_id', o.id)
    const { data: hak } = await hoca.from('nisan_haklari').select('cihaz_id, step_id, mermi, harcanan, teselli, zor').eq('session_id', o.id)
    const taban = [30, 30, 40, 60, 70, 40, 150]
    const formul = (atis ?? []).every((a) => {
      const h = hak.find((x) => x.cihaz_id === a.cihaz_id && x.step_id === a.step_id)
      return a.puan === (a.hedef === null ? 0 : Math.round(taban[a.hedef] * (h.zor ? 1.5 : 1) * (a.otomatik ? 0.5 : 1) * (h.teselli ? 0.25 : 1)))
    })
    denetle(`${atis?.length ?? 0} atış, puanlar formüle uyuyor`, (atis?.length ?? 0) > 12 && formul)
    denetle('isabet eden atış var', (atis ?? []).some((a) => a.hedef !== null), String((atis ?? []).filter((a) => a.hedef !== null).length))
    denetle('süre dolunca otomatik atış', (atis ?? []).some((a) => a.otomatik && a.cihaz_id === cihaz))
    denetle('harcanan mermi hakkı geçmez', (hak ?? []).every((h) => h.harcanan <= h.mermi && h.mermi <= 3))
    const { data: g } = await hoca.rpc('nisan_goster', { p_session: o.id, p_anahtar: null })
    const kisiToplami = (g?.oyuncular ?? []).reduce((t, a) => t + a.puan, 0)
    const takimToplami = (g?.takimlar ?? []).reduce((t, a) => t + a.puan, 0)
    denetle(BIREYSEL ? 'bireysel oyunda takım yok' : '3 takım, takım puanı üye atışlarının toplamı', BIREYSEL ? g?.takimlar?.length === 0 : g?.takimlar?.length === 3 && takimToplami === kisiToplami, `${takimToplami} / ${kisiToplami}`)
    denetle('sayfa hatası yok', hatalar.length === 0, hatalar.join(' | '))
    writeFileSync(join(CIKTI, 'bot.log'), botKaydi)
  } finally {
    bot?.kill()
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    await tarayici.close()
    await temizle().catch(() => {})
    if (sunucu) {
      try {
        execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
      } catch {
        /* kapandı */
      }
    }
  }
  process.exit(sonuclar.every((s) => s.gecti) ? 0 : 1)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
