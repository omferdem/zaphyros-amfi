#!/usr/bin/env node
// "Hedefi Vur" uçtan uca testi: 3 takım, 12 bot ve ekrandan oynayan bir telefonla okçuluk ve dart turu.
// Her adımda perde ve telefon ekran görüntüsü alır; atış kayıtlarını, otomatik atışı, teselliyi ve finali denetler.
// Kullanım: node scripts/hedef-testi.mjs [--mod okculuk,dart] [--bireysel evet] [--etiket v0.71] [--adres https://zapedu.app/]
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
const MODLAR = arg('mod', 'okculuk,dart').split(',')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.71'), process.argv.includes('--bireysel') ? 'hedef-bireysel' : 'hedef')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const ADRES = arg('adres', null)
const BASE = ADRES ?? 'http://localhost:4193/'
const ADET = 5
const BIREYSEL = arg('bireysel', null) !== null
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Hedef%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-HEDEF')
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
    sunucu = spawn('npx', ['vite', 'preview', '--port', '4193', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
    for (const mod of MODLAR) {
      const teselliAcik = mod === 'dart'
      const { data: ders } = await hoca.from('courses').insert({ ad: `TEST-BOT Hedef ${mod}`, donem: 'TEST-HEDEF' }).select('id, subject_id').single()
      await hoca.from('questions').insert(
        Array.from({ length: ADET }, (_, i) => ({ subject_id: ders.subject_id, soru: `Hedef sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['Birinci', 'İkinci', 'Üçüncü'], sure_sn: 60, ek: { paket: 'Hedef', zorluk: i === 0 ? 'zor' : 'orta' }, olusturuldu: new Date(Date.now() + i).toISOString() })),
      )
      const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: mod, yoklama_acik: false }).select('id').single()
      const hatalar = []
      const pb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
      await pb.addInitScript(
        ([k, v]) => {
          localStorage.setItem(k, v)
          localStorage.setItem('amfi_oto_ileri', '0')
          // Tek telefon cevaplayınca soru kendiliğinden kapanmasın: soru aşaması da denetlenir
          localStorage.setItem('amfi_oto_gec', '0')
        },
        [anahtar, JSON.stringify(giris.session)],
      )
      const perde = await pb.newPage()
      perde.on('pageerror', (e) => hatalar.push(`perde: ${e.message}`))
      await perde.goto(`${BASE}#/sahne/${o.id}`)
      await perde.waitForTimeout(3500)
      await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Hedef', mod: mod === 'dart' ? 'okculuk' : mod, adet: ADET, zorluk: 'orta', sure: BIREYSEL ? 0 : 3, lobi: true, t: Date.now() } }).eq('id', o.id)
      await perde.waitForTimeout(6000)

      bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '12', '--takim', BIREYSEL ? '0' : '3', '--basari', '0.75', '--gecikme', '1-3'], { cwd: KOK, stdio: ['ignore', 'pipe', 'pipe'] })
      let botKaydi = ''
      bot.stdout.on('data', (d) => (botKaydi += d))
      const cihaz = `hedef-telefon-${mod}`
      await anon.rpc('takma_ad_al', { p_session: o.id, p_cihaz: cihaz, p_ad: 'Telefoncu' })
      if (!BIREYSEL) await anon.rpc('takim_sec', { p_session: o.id, p_cihaz: cihaz, p_takim: 1 })
      const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      await tb.addInitScript(
        ([s, c, d]) => {
          localStorage.setItem('amfi_cihaz', c)
          localStorage.setItem(`amfi_takma_${s}`, 'Telefoncu')
          localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: d }))
        },
        [o.id, cihaz, `TEST-BOT Hedef ${mod}`],
      )
      const tel = await tb.newPage()
      tel.on('pageerror', (e) => hatalar.push(`telefon: ${e.message}`))
      await tel.goto(`${BASE}#/katil?s=${o.id}`)
      await perde.waitForTimeout(7000)
      if (mod === 'dart') {
        // Lobide biçim değiştirme: okçulukla açılan tur darta çevrilir
        await perde.getByRole('button', { name: /Dart \(hızlı\)/ }).click()
        await perde.waitForTimeout(1500)
        const { data: t } = await hoca.from('oyun_turlari').select('mod').eq('session_id', o.id).single()
        denetle(`${mod}: lobide biçim değiştirilir`, t?.mod === 'dart' && (await perde.getByRole('heading', { name: /Dart/ }).count()) > 0)
      }
      if (teselliAcik) {
        await perde.getByRole('checkbox', { name: /Teselli/ }).check()
        await perde.waitForTimeout(1200)
        const { data: t } = await hoca.from('oyun_turlari').select('teselli').eq('session_id', o.id).single()
        denetle(`${mod}: lobide teselli açılınca tura yazılır`, t?.teselli === true)
      }
      await perde.screenshot({ path: join(CIKTI, `${mod}-0-lobi.png`) })
      await perde.getByRole('button', { name: /Başlat/ }).click()
      await perde.waitForTimeout(6500)
      await perde.screenshot({ path: join(CIKTI, `${mod}-0-baslangic.png`) })

      for (let q = 1; q <= ADET; q++) {
        const yanlis = q === 3
        const sik = tel.getByRole('radio', { name: new RegExp(yanlis ? 'Birinci' : 'Doğru') })
        await sik.waitFor({ timeout: 15000 })
        if (q === 1) await tel.locator('[data-denetim="faz-seridi"]').waitFor({ timeout: 5000 }).catch(() => {})
        if (q === 1) await tel.screenshot({ path: join(CIKTI, `${mod}-1-telefon-soru.png`), fullPage: true })
        if (q === 1) {
          // Telefon şeridi ile perdedeki kadro aynı kişiyi aynı kimlikle, takımını aynı toplamla gösterir
          await perde.locator('[data-kadro-hucre][title^="Telefoncu"]').waitFor({ timeout: 12000 }).catch(() => {})
          await perde.waitForTimeout(3500)
          const t = await tel.evaluate(() => {
            const s = document.querySelector('[data-denetim="telefon-enerji"]')
            return { kimlik: s?.querySelector('[data-kimlik]')?.getAttribute('data-kimlik'), enerji: s?.getAttribute('data-enerji'), takim: s?.getAttribute('data-takim') ?? null, toplam: s?.querySelector('[data-telefon-takim]')?.getAttribute('data-toplam') ?? null }
          })
          const p = await perde.evaluate(() => {
            const h = document.querySelector('[data-kadro-hucre][title^="Telefoncu"]')
            // v0.86 düzeni: sağdaki sıralama kutusunda satırlar [data-siralama-satir], takım toplamı takım bloğunda; şeritteki hücre takımı taşır
            const li = [...document.querySelectorAll('[data-denetim="enerji"] [data-siralama-satir]')].find((x) => x.querySelector('[data-siralama-ad]')?.textContent === 'Telefoncu')
            const takim = h?.getAttribute('data-takim') ?? null
            const blok = takim ? document.querySelector(`[data-denetim="enerji"] section[data-takim="${takim}"]`) : null
            return { kimlik: h?.querySelector('[data-kimlik]')?.getAttribute('data-kimlik'), panel: li?.querySelector('[data-kimlik]')?.getAttribute('data-kimlik'), enerji: h?.getAttribute('data-enerji'), takim, toplam: blok?.getAttribute('data-takim-enerji') ?? null }
          })
          denetle(`${mod}: telefon, kadro ve panel aynı kimlik, enerji ve takım toplamı`, !!t.kimlik && t.kimlik === p.kimlik && t.kimlik === p.panel && t.enerji === p.enerji && (BIREYSEL || (t.takim === p.takim && t.toplam === p.toplam)), JSON.stringify({ t, p }))
        }
        if (q === 1) {
          denetle(`${mod}: soru açıkken telefonda "Soru" aşaması ve slogan`, /Doğru bil, atış kazan\./.test(await tel.locator('[data-denetim="faz-seridi"][data-asama="soru"]').innerText({ timeout: 3000 }).catch(() => '')))
          denetle(`${mod}: ilk soruda puansız ısınma kartı`, (await tel.locator('[data-denetim="isinma"]').count()) === 1)
          denetle(`${mod}: perdede soru boyunca tek satır kural`, (await perde.locator('[data-denetim="kural-satiri"]').count()) === 1)
        }
        await sik.click()
        await perde.waitForTimeout(4500)
        const goster = perde.getByRole('button', { name: 'Cevabı göster' })
        if (await goster.count()) await goster.first().click().catch(() => {})
        const nisan = tel.locator('[data-denetim="hedef-nisan"]')
        if (q === 1) denetle(`${mod}: atıştan önce "Doğru bildin" bilgisi`, await tel.locator('[data-denetim="hak-ani"]').waitFor({ timeout: 6000 }).then(() => true, () => false))
        const geldi = await nisan.waitFor({ timeout: 7000 }).then(() => true, () => false)
        const beklenen = !yanlis || teselliAcik
        denetle(`${mod} soru ${q}: nişan ekranı ${beklenen ? 'açılır' : 'açılmaz (hak yok)'}`, geldi === beklenen)
        if (geldi) {
          if (q === 1) {
            const ilkMetin = await nisan.innerText()
            denetle(`${mod}: atış ekranında "Atış" aşaması, ısınma kartı yok, süre baştan başlar`, (await nisan.locator('[data-denetim="faz-seridi"][data-asama="atis"]').count()) === 1 && (await tel.locator('[data-denetim="isinma"]').count()) === 0 && /(^|\s)8s/.test(ilkMetin), ilkMetin.replace(/\s+/g, ' ').slice(0, 80))
          }
          await tel.waitForTimeout(700)
          const kaplar = await tel.evaluate(() => {
            const k = document.querySelector('[data-denetim="hedef-nisan"]')
            const r = k.getBoundingClientRect()
            const b = [...k.querySelectorAll('button')].at(-1).getBoundingClientRect()
            const ustte = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
            return r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && k.contains(ustte)
          })
          if (q === 1) denetle(`${mod}: nişan ekranı tam ekran, AT düğmesinin üstü açık`, kaplar)
          await tel.screenshot({ path: join(CIKTI, `${mod}-${q}-telefon-nisan.png`) })
          if (q === 2) {
            await tel.setViewportSize({ width: 360, height: 600 })
            await tel.waitForTimeout(300)
            await tel.screenshot({ path: join(CIKTI, `${mod}-${q}-telefon-nisan-kucuk.png`) })
            const sigar = await tel.evaluate(() => {
              const b = [...document.querySelectorAll('[data-denetim="hedef-nisan"] button')].at(-1).getBoundingClientRect()
              return b.bottom <= innerHeight + 1 && b.height >= 44
            })
            denetle(`${mod}: küçük telefonda AT düğmesi ekranda`, sigar)
            await tel.setViewportSize({ width: 390, height: 844 })
          }
          if (q === 4) {
            await tel.waitForTimeout(12000)
          } else {
            await tel.getByRole('button', { name: 'AT!' }).tap()
          }
          const sonuc = tel.locator('[data-denetim="hedef-sonuc"]')
          const var_ = await sonuc.waitFor({ timeout: 6000 }).then(() => true, () => false)
          denetle(`${mod} soru ${q}: telefonda atış sonucu`, var_, var_ ? (await sonuc.innerText()).replace(/\s+/g, ' ') : '')
          if (q === 1) denetle(`${mod}: tek sonuç satırı "Soru +… · Atış +…"`, /Soru \+\d+ · Atış \+\d+/.test((await sonuc.innerText()).replace(/\s+/g, ' ')))
          await tel.screenshot({ path: join(CIKTI, `${mod}-${q}-telefon-sonuc.png`), fullPage: true })
        } else {
          denetle(`${mod} soru ${q}: atışı olmayana tek kalıp yazı`, /Bu soruda atışın yok\. Sonraki soruyu bilirsen kazanırsın\./.test(await tel.locator('body').innerText()))
          await tel.screenshot({ path: join(CIKTI, `${mod}-${q}-telefon-sonuc.png`), fullPage: true })
        }
        if (q === 5) {
          await perde.waitForTimeout(1800)
          await perde.screenshot({ path: join(CIKTI, `${mod}-${q}-perde-atis-ani.png`) })
        }
        await perde.waitForTimeout(q === 4 ? 1000 : 7000)
        await perde.screenshot({ path: join(CIKTI, `${mod}-${q}-perde.png`) })
        if (q === 2) {
          await perde.setViewportSize({ width: 1280, height: 720 })
          await perde.waitForTimeout(800)
          await perde.screenshot({ path: join(CIKTI, `${mod}-${q}-perde-720.png`) })
          await perde.setViewportSize({ width: 1920, height: 1080 })
        }
        if (q < ADET) {
          const ileri = perde.getByRole('button', { name: /Sonraki soru/ })
          if (await ileri.count()) await ileri.first().click().catch(() => {})
          await perde.waitForTimeout(2500)
        }
      }
      await perde.waitForTimeout(9000)
      await perde.screenshot({ path: join(CIKTI, `${mod}-final.png`) })
      await tel.waitForTimeout(2000)
      await tel.screenshot({ path: join(CIKTI, `${mod}-final-telefon.png`) })
      const finalMetni = (await perde.locator('body').innerText()).replace(/\s+/g, ' ')
      denetle(`${mod}: finalde Nişancı ödülü${BIREYSEL ? '' : ' ve kazanan takım'}`, /Nişancı ödülü/.test(finalMetni) && /Kazanan takım/.test(finalMetni) !== BIREYSEL)
      const telMetni = (await tel.locator('body').innerText()).replace(/\s+/g, ' ')
      denetle(`${mod}: telefonda enerji satırı ve takım toplamı`, (await tel.locator('[data-denetim="telefon-enerji"]').count()) === 1 && (BIREYSEL || /Kırmızı\s+toplam \d+/.test(await tel.locator('[data-denetim="telefon-enerji"]').innerText())))
      denetle(`${mod}: telefon finalinde nişan puanı`, /nişan puanı/.test(telMetni) && /nişancı arasında/.test(telMetni))

      const { data: atis } = await hoca.from('hedef_atislari').select('cihaz_id, step_id, halka, puan, otomatik, zor, teselli, atildi').eq('session_id', o.id)
      const bitmis = (atis ?? []).filter((a) => a.atildi)
      const dogruPuan = bitmis.every((a) => a.puan === Math.round(a.halka * 10 * (a.zor ? 1.5 : 1) * (a.otomatik ? 0.5 : 1) * (a.teselli ? 0.25 : 1)))
      denetle(`${mod}: ${bitmis.length}/${atis?.length ?? 0} atış tamamlandı, puanlar formüle uyuyor`, bitmis.length > 12 && bitmis.length === atis.length && dogruPuan)
      denetle(`${mod}: zor soruda çarpan uygulandı`, bitmis.some((a) => a.zor))
      denetle(`${mod}: süre dolunca otomatik atış`, bitmis.some((a) => a.otomatik && a.cihaz_id === cihaz))
      denetle(`${mod}: teselli atışı ${teselliAcik ? 'var' : 'yok'}`, bitmis.some((a) => a.teselli) === teselliAcik)
      const { data: g } = await hoca.rpc('hedef_goster', { p_session: o.id, p_anahtar: null })
      const toplam = bitmis.reduce((t, a) => t + a.puan, 0)
      const takimToplami = (g?.takimlar ?? []).reduce((t, a) => t + a.puan, 0)
      denetle(BIREYSEL ? `${mod}: bireysel oyunda takım yok` : `${mod}: 3 takım, takım puanı üye atışlarının toplamı`, BIREYSEL ? g?.takimlar?.length === 0 : g?.takimlar?.length === 3 && takimToplami === toplam, `${takimToplami} / ${toplam}`)
      denetle(`${mod}: sayfa hatası yok`, hatalar.length === 0, hatalar.join(' | '))
      writeFileSync(join(CIKTI, `${mod}-bot.log`), botKaydi)
      bot.kill()
      await pb.close()
      await tb.close()
    }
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
