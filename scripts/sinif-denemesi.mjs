#!/usr/bin/env node
// Üç rollü sınıf denemesi: P (perde, hoca), K (hoca cep kumandası), O (2 tarayıcı telefonu + 8 bot).
// Her adımda üç ekran görüntüsü alır, ekranlar arası tutarlılığı (soru, şık sırası ve rengi, takım, enerji) ve
// telefona yansıma gecikmesini (p50/p95) ölçer; bağlantı kopmasını ve ders bitişini dener.
// Kullanım: node scripts/sinif-denemesi.mjs [--adres https://zapedu.app/] [--etiket v0.76]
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
const ADRES = arg('adres', null)
const BASE = ADRES ?? 'http://localhost:4188/'
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.76'), 'sinif')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

const bulgular = []
const gecikmeler = []
function bulgu(duzey, adim, metin) {
  bulgular.push({ duzey, adim, metin })
  console.log(duzey.toUpperCase().padEnd(7), adim, '·', metin)
}
const tamam = (adim, metin) => console.log('tamam  ', adim, '·', metin)

async function temizle() {
  for (const desen of ['TEST-BOT Sinif%', 'Etkinlik: TEST-BOT Sinif%']) {
    const { data } = await hoca.from('courses').select('id, subject_id').like('ad', desen)
    for (const d of data ?? []) {
      await hoca.from('courses').delete().eq('id', d.id)
      await hoca.from('subjects').delete().eq('id', d.subject_id)
    }
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-SINIF')
}

async function main() {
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
  const hatalar = []
  try {
    const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    const { data: ders } = await hoca.from('courses').insert({ ad: 'TEST-BOT Sinif Dersi', donem: 'TEST-SINIF' }).select('id, subject_id').single()
    await hoca.from('students').insert([
      { course_id: ders.id, ogrenci_no: '801', ad_soyad: 'Ayşe Öğrenci' },
      { course_id: ders.id, ogrenci_no: '802', ad_soyad: 'Burak Deneme' },
    ])
    const { data: sorular } = await hoca
      .from('questions')
      .insert(Array.from({ length: 30 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Sınıf sorusu ${i + 1}: hangisi doğrudur?`, dogru: `Doğru ${i + 1}`, yanlislar: ['Birinci yanlış', 'İkinci yanlış', 'Üçüncü yanlış'], sure_sn: 60, ek: { paket: 'Sinif' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
      .select('id')
    const { data: akis } = await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Sınıf Akışı', sira: 0 }).select('id').single()
    await hoca.from('lesson_steps').insert([0, 1, 2].map((i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: sorular[i].id })))
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, baslik: 'Sınıf denemesi', yoklama_acik: true }).select('id').single()

    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    const izle = (s, rol) => s.on('pageerror', (e) => hatalar.push(`${rol}: ${e.message}`))
    const pb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
    await pb.addInitScript(
      ([k, v]) => {
        localStorage.setItem(k, v)
        localStorage.setItem('amfi_oto_ileri', '0')
        // Botlar bağlı telefon sayılmaz; "herkes cevaplayınca geç" açık kalırsa soru gerçek telefonlar basmadan kapanır
        localStorage.setItem('amfi_oto_gec', '0')
      },
      [anahtar, JSON.stringify(giris.session)],
    )
    const P = await pb.newPage()
    izle(P, 'perde')
    await P.goto(`${BASE}#/sahne/${o.id}`)
    await P.waitForTimeout(4000)

    const { data: kAnahtar } = await hoca.rpc('kumanda_anahtari', { p_session: o.id })
    const kb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const K = await kb.newPage()
    izle(K, 'kumanda')
    K.on('dialog', (d) => { bulgu('kritik', 'kumanda', 'tarayıcı penceresi açıldı'); void d.dismiss() })
    await K.goto(`${BASE}#/kumanda?s=${o.id}&k=${kAnahtar}`)

    // Telefonlar: biri karekodla (yoklamalı), biri kodla
    const telefonlar = []
    const { data: tk } = await hoca.rpc('qr_token', { p_session: o.id })
    for (const [i, no] of ['801', '802'].entries()) {
      const b = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      const s = await b.newPage()
      izle(s, `telefon${i + 1}`)
      const t0 = Date.now()
      if (i === 0) {
        await s.goto(`${BASE}#/katil?s=${o.id}&t=${(await hoca.rpc('qr_token', { p_session: o.id })).data.token ?? tk.token}`)
        await s.locator('#ogrenci-no').waitFor({ timeout: 10000 })
        await s.locator('#ogrenci-no').fill(no)
        await s.getByRole('button', { name: /Yoklamamı ver/ }).click()
        const v = await s.getByText('yoklama alındı').waitFor({ timeout: 10000 }).then(() => true, () => false)
        if (v) tamam('yoklama', `karekodla giriş ${Date.now() - t0} ms`)
        else bulgu('kritik', 'yoklama', 'karekodla gelen telefonda "yoklama alındı" görünmedi')
      } else {
        const kod = (await hoca.rpc('ders_kodu', { p_session: o.id })).data.kod
        await s.goto(`${BASE}#/katil?kod=${kod}`)
        await s.getByPlaceholder('Öğrenci numarası').waitFor({ timeout: 10000 })
        await s.getByPlaceholder('Öğrenci numarası').fill(no)
        await s.getByRole('button', { name: 'Katıl', exact: true }).click()
        const v = await s.getByText('olarak girdin').waitFor({ timeout: 10000 }).then(() => true, () => false)
        if (v) tamam('kodla giriş', 'numarayla girdi')
        else bulgu('kritik', 'kodla giriş', 'kodla gelen telefon derse giremedi')
      }
      telefonlar.push({ s, b, ad: i === 0 ? 'Ayşe Ö.' : 'Burak D.' })
    }
    const T = telefonlar[0].s
    await P.waitForTimeout(3000)
    let no = 0
    async function uclu(ad) {
      const n = String(++no).padStart(2, '0')
      await Promise.all([P.screenshot({ path: join(CIKTI, `${n}-${ad}-P.png`) }), K.screenshot({ path: join(CIKTI, `${n}-${ad}-K.png`), fullPage: true }), T.screenshot({ path: join(CIKTI, `${n}-${ad}-O.png`) })])
    }
    await uclu('yoklama')
    const katilan = (await P.locator('[data-denetim="katilan-sayisi"]').locator('visible=true').first().innerText()).replace(/\s+/g, '')
    const kk = (await K.locator('[data-denetim="kumanda-yoklama"]').innerText()).replace(/\s+/g, ' ')
    if (katilan.startsWith('1') && kk.startsWith('1')) tamam('yoklama', `perde ${katilan}, kumanda ${kk.slice(0, 12)}`)
    else bulgu('orta', 'yoklama', `yoklama sayısı uyuşmuyor: perde ${katilan}, kumanda ${kk.slice(0, 20)}`)

    const istek = (i) => hoca.from('sessions').update({ kumanda_istek: { ...i, t: Date.now() } }).eq('id', o.id)

    // Akış: kumandadan ileri ve geri
    await hoca.from('sessions').update({ lesson_id: akis.id }).eq('id', o.id)
    await P.waitForTimeout(2500)
    for (const [ad, dugme, beklenen] of [['ileri', 'Sonraki ▶', 'Sınıf sorusu 1'], ['ileri2', 'Sonraki ▶', 'Sınıf sorusu 2'], ['geri', '◀ Önceki', 'Sınıf sorusu 1']]) {
      const t0 = Date.now()
      await K.getByRole('button', { name: dugme }).click().catch(() => bulgu('kritik', `akış ${ad}`, `kumandada "${dugme}" basılamadı`))
      const geldi = await T.getByText(beklenen).first().waitFor({ timeout: 12000 }).then(() => true, () => false)
      if (geldi) gecikmeler.push({ olay: `kumanda ${ad} → telefon`, ms: Date.now() - t0 })
      else bulgu('kritik', `akış ${ad}`, `telefonda ${beklenen} 12 sn içinde görünmedi`)
      const pg = await P.getByText(beklenen).locator('visible=true').first().waitFor({ timeout: 8000 }).then(() => true, () => false)
      if (!pg) bulgu('kritik', `akış ${ad}`, `perdede ${beklenen} görünmedi`)
    }
    await uclu('akis-soru')

    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '8', '--takim', '2', '--basari', '0.6', '--gecikme', '1-4'], { cwd: KOK, stdio: 'ignore' })

    // İz: --iz verilince oturum satırındaki her değişiklik yazılır
    let sonIz = ''
    const iz = process.argv.includes('--iz') && setInterval(async () => {
      const { data: s } = await hoca.from('sessions').select('soru_durum, soru_basladi, aktif_adim, aktif_tur').eq('id', o.id).single()
      const m = s ? `durum=${s.soru_durum} adim=${s.aktif_adim?.slice(0, 4)} tur=${s.aktif_tur?.slice(0, 4)}` : ''
      if (m !== sonIz) console.log('iz', new Date().toISOString().slice(14, 23), (sonIz = m))
    }, 400)
    const oyunlar = [['', 0], ['takim', 3], ['kale', 3], ['kule', 3], ['merdiven', 0], ['halat', 2]]
    const secim = arg('oyun', null)?.split(',')
    for (const [oyun, takim] of oyunlar.filter(([a]) => !secim || secim.includes(a || 'zapoot'))) {
      const ad = oyun || 'zapoot'
      if (iz) console.log('iz', new Date().toISOString().slice(14, 23), 'komut', ad)
      await istek({ tur: 'kahoot', lobi: false, paket: 'Sinif', mod: oyun, adet: 5, zorluk: 'orta', sure: takim })
      await P.waitForTimeout(7000)
      for (const [i, t] of telefonlar.entries()) {
        if (!takim) break
        const dugme = t.s.getByRole('button', { name: i === 0 ? /Kırmızı/ : /Mavi/ })
        // Oyun sürerken takım kilitlidir; kapalı düğme beklenmez
        if (await dugme.count()) await dugme.first().click({ timeout: 1500 }).catch(() => {})
      }
      for (let q = 1; q <= 2; q++) {
        const sik = T.getByRole('radio').first()
        const acildi = await sik.waitFor({ timeout: 15000 }).then(() => true, () => false)
        if (!acildi) {
          bulgu('kritik', `${ad} soru ${q}`, 'telefonda şıklar açılmadı')
          await T.screenshot({ path: join(CIKTI, `hata-${ad}-${q}-O.png`) })
          await P.screenshot({ path: join(CIKTI, `hata-${ad}-${q}-P.png`) })
          break
        }
        // Şık sırası perde, telefon ve kumandada aynı mı
        const telSiklar = await T.getByRole('radio').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ').replace(/^[A-F] ?[▲◆●■★⬢] ?/, '').trim()))
        const perdeSiklar = await P.locator('[data-denetim="sik"]').locator('visible=true').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ').replace(/^[▲◆●■★⬢]?\s*[A-F]\s*/, '').replace('✓', '').replace(/%\d+.*$/, '').trim()))
        if (perdeSiklar.length && telSiklar.join('|') !== perdeSiklar.join('|')) bulgu('kritik', `${ad} soru ${q}`, `şık sırası farklı: perde ${perdeSiklar.join(', ')} / telefon ${telSiklar.join(', ')}`)
        const telRenk = await T.getByRole('radio').first().locator('span').first().evaluate((e) => getComputedStyle(e).backgroundColor)
        const perdeRenk = await P.locator('[data-denetim="sik"]').locator('visible=true').first().evaluate((e) => getComputedStyle(e).backgroundImage + ' ' + getComputedStyle(e).backgroundColor).catch(() => '')
        if (q === 1) tamam(`${ad} renk`, `telefon A ${telRenk} · perde A ${perdeRenk.slice(0, 60)}`)
        for (const t of telefonlar) await t.s.getByRole('radio', { name: new RegExp(t === telefonlar[0] ? 'Doğru' : 'Birinci') }).click({ timeout: 4000 }).catch(() => {})
        await P.waitForTimeout(4500)
        await uclu(`${ad}-q${q}`)
        const t0 = Date.now()
        const goster = P.getByRole('button', { name: 'Cevabı göster' })
        if (await goster.count()) await goster.first().click({ timeout: 2500 }).catch(() => {})
        const sonuc = await T.getByText(/Doğru cevap!|Yanlış seçim|Cevap vermedin/).first().waitFor({ timeout: 12000 }).then(() => true, () => false)
        if (sonuc) gecikmeler.push({ olay: `${ad} cevabı göster → telefon`, ms: Date.now() - t0 })
        else bulgu('kritik', `${ad} soru ${q}`, 'sonuç telefona 12 sn içinde gelmedi')
        await P.waitForTimeout(5500)
        await uclu(`${ad}-sonuc${q}`)
        // Enerji tutarlılığı: telefonun enerjisi perdedeki panelde aynı öğrencinin barıyla aynı mı
        const tel = await T.locator('[data-denetim="telefon-enerji"]').innerText({ timeout: 3000 }).catch(() => '')
        const benim = Number(tel.match(/⚡\s*(\d+)/)?.[1])
        const perdede = await P.evaluate((a) => [...document.querySelectorAll('[data-enerji]')].filter((e) => e.textContent.includes(a)).map((e) => Number(e.getAttribute('data-enerji'))), telefonlar[0].ad)
        if (perdede.length && Number.isFinite(benim)) {
          if (perdede.includes(benim)) tamam(`${ad} enerji`, `telefon ${benim} = perde`)
          else bulgu('orta', `${ad} enerji`, `telefon ${benim}, perde ${perdede.join(',')}`)
        } else if (takim) bulgu('kucuk', `${ad} enerji`, `karşılaştırılamadı (telefon "${tel}", perdede ${perdede.length} kayıt)`)
        if (takim) {
          const tt = tel.match(/(Kırmızı|Mavi|Yeşil):\s*(\d+)/)
          const pt = tt ? await P.evaluate((no) => document.querySelector(`[data-takim="${no}"]`)?.getAttribute('data-takim-enerji') ?? null, { Kırmızı: 1, Mavi: 2, Yeşil: 3 }[tt[1]]) : null
          if (tt && pt !== null) {
            if (Number(pt) === Number(tt[2])) tamam(`${ad} takım toplamı`, `${tt[1]} ${tt[2]}`)
            else bulgu('orta', `${ad} takım toplamı`, `telefon ${tt[2]}, perde ${pt}`)
          }
        }
        if (q < 2) {
          const t1 = Date.now()
          await P.getByRole('button', { name: /Sonraki soru/ }).first().click().catch(() => bulgu('orta', ad, 'perdede Sonraki soru basılamadı'))
          const yeni = await T.getByRole('radio').first().waitFor({ timeout: 12000 }).then(() => true, () => false)
          if (yeni) gecikmeler.push({ olay: `${ad} sonraki soru → telefon`, ms: Date.now() - t1 })
          await P.waitForTimeout(1500)
        }
      }
      if (ad === 'kale') {
        // Bağlantı kopması: telefon 8 sn çevrimdışı kalır, sonra döner
        await telefonlar[1].b.setOffline(true)
        await P.waitForTimeout(8000)
        await telefonlar[1].s.screenshot({ path: join(CIKTI, 'kopma-cevrimdisi.png') })
        await telefonlar[1].b.setOffline(false)
        await P.waitForTimeout(9000)
        await telefonlar[1].s.screenshot({ path: join(CIKTI, 'kopma-geri.png') })
        const geri = await telefonlar[1].s.evaluate(() => document.body.innerText)
        if (/Burak|Soru \d/.test(geri) && !/Sunucuya ulaşılamadı/.test(geri)) tamam('kopma', 'telefon geri döndü')
        else bulgu('kritik', 'kopma', `telefon toparlanmadı: ${geri.slice(0, 80)}`)
      }
      // Final ve derse dönüş
      await P.locator('button[title^="Oyunu bitir"]').first().click({ timeout: 3000 }).catch(() => bulgu('orta', ad, 'final düğmesi basılamadı'))
      await P.waitForTimeout(8000)
      await uclu(`${ad}-final`)
      const t2 = Date.now()
      await K.getByRole('tab', { name: /Zapoot/ }).click().catch(() => {})
      await istek({ tur: 'derse_don' })
      await P.waitForTimeout(3500)
      await telefonlar[0].s.getByRole('button', { name: 'Tamam' }).click({ timeout: 1500 }).catch(() => {})
      await telefonlar[1].s.getByRole('button', { name: 'Tamam' }).click({ timeout: 1500 }).catch(() => {})
      await K.getByRole('tab', { name: /Ders$/ }).click().catch(() => {})
      gecikmeler.push({ olay: `${ad} derse dön (komut + 3,5 sn bekleme)`, ms: Date.now() - t2 })
    }
    if (iz) clearInterval(iz)
    bot.kill()

    // Bitiş: kumandadan
    await K.getByRole('tab', { name: /Ayarlar/ }).click()
    const t3 = Date.now()
    await K.getByRole('button', { name: /Dersi bitir/ }).click()
    await K.locator('[data-denetim="pencere"]').getByRole('button', { name: 'Bitir', exact: true }).click()
    const kapandi = await T.getByText('Ders bitti').first().waitFor({ timeout: 12000 }).then(() => true, () => false)
    if (kapandi) gecikmeler.push({ olay: 'dersi bitir → telefon', ms: Date.now() - t3 })
    else bulgu('kritik', 'bitiş', 'telefon "Ders bitti" ekranına geçmedi')
    await P.waitForTimeout(2500)
    await uclu('bitis')

    // Etkinlik (ders dışı): karekod zorunlu, takma ad
    const { data: ed } = await hoca.from('courses').insert({ ad: 'Etkinlik: TEST-BOT Sinif', kod: '__etkinlik_oyun', donem: '__etkinlik' }).select('id, subject_id').single()
    await hoca.from('questions').insert(Array.from({ length: 5 }, (_, i) => ({ subject_id: ed.subject_id, soru: `Etkinlik sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Etk' } })))
    const { data: e } = await hoca.from('sessions').insert({ course_id: ed.id, baslik: 'Deneme etkinliği' }).select('id').single()
    await P.goto(`${BASE}#/sahne/${e.id}`)
    await P.waitForTimeout(3500)
    await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Etk', mod: 'okculuk', adet: 5, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } }).eq('id', e.id)
    await P.waitForTimeout(6000)
    const qrVar = await P.locator('img[alt="Giriş karekodu"]').locator('visible=true').count()
    if (qrVar === 1) tamam('etkinlik', 'lobide tek karekod')
    else bulgu('kritik', 'etkinlik', `lobide karekod sayısı ${qrVar}`)
    const ekod = (await hoca.rpc('ders_kodu', { p_session: e.id })).data.kod
    await T.goto(`${BASE}#/katil?kod=${ekod}`)
    await T.getByPlaceholder('2-16 harf').waitFor({ timeout: 10000 })
    await T.getByPlaceholder('2-16 harf').fill('Kaşif')
    const t4 = Date.now()
    await T.getByRole('button', { name: 'Katıl', exact: true }).click()
    const yansidi = await P.getByText('Kaşif').locator('visible=true').first().waitFor({ timeout: 10000 }).then(() => true, () => false)
    if (yansidi) gecikmeler.push({ olay: 'takma ad → perde', ms: Date.now() - t4 })
    else bulgu('kritik', 'etkinlik', 'takma ad perdede görünmedi')
    await uclu('etkinlik-lobi')
    await P.getByRole('button', { name: /▶ Başlat/ }).click().catch(() => bulgu('kritik', 'etkinlik', 'Başlat basılamadı'))
    await P.waitForTimeout(9000)
    await uclu('etkinlik-soru')
    await hoca.from('sessions').update({ bitti: new Date().toISOString() }).eq('id', e.id)
    const ekapandi = await T.getByText('Etkinlik bitti').first().waitFor({ timeout: 12000 }).then(() => true, () => false)
    if (ekapandi) tamam('etkinlik', 'telefon kapandı')
    else bulgu('kritik', 'etkinlik', 'telefon "Etkinlik bitti" ekranına geçmedi')
    if (hatalar.length) bulgu('kritik', 'sayfa hataları', hatalar.join(' | ').slice(0, 600))
  } catch (e) {
    bulgu('kritik', 'deneme', `senaryo yarıda kaldı: ${e.message.split('\n')[0]}`)
  } finally {
    bot?.kill()
    const sirali = gecikmeler.map((g) => g.ms).sort((a, b) => a - b)
    const yuzde = (p) => sirali[Math.min(sirali.length - 1, Math.floor((p / 100) * sirali.length))] ?? null
    const ozet = { olcum: sirali.length, p50: yuzde(50), p95: yuzde(95) }
    console.log('gecikme', JSON.stringify(ozet))
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify({ ozet, gecikmeler, bulgular }, null, 2))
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
  process.exit(0)
}
main()
