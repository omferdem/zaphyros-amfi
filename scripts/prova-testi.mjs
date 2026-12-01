#!/usr/bin/env node
// Canlı prova kabul testi: prova sayfası gerçek perde ve telefonla çalışır; hocanın gerçek derslerine dokunmaz.
// Kullanım: node scripts/prova-testi.mjs [--oyun zombi,dart] [--etiket v0.80.0]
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
const OYUNLAR = arg('oyun', 'zombi,dart,okculuk,nisan,kavga,merdiven,halat').split(',')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.80.0'), 'prova')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4195/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuclar = []
const denetle = (ad, gecti, ayrinti = '') => {
  sonuclar.push({ ad, gecti, ayrinti })
  console.log(gecti ? 'GEÇTİ' : 'KALDI', ad, ayrinti)
}
const bekleKosul = async (kosul, ms = 20000) => {
  const son = Date.now() + ms
  while (Date.now() < son) {
    const v = await kosul().catch(() => false)
    if (v) return v
    await bekle(500)
  }
  return false
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').or('ad.like.TEST-BOT Gercek%,kod.eq.__etkinlik_prova')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-PROVA')
}
async function sayimlar() {
  const say = async (t) => (await hoca.from(t).select('*', { count: 'exact', head: true })).count
  const beceri = (await hoca.rpc('beceri_ozeti')).data?.oturumlar?.length
  return JSON.stringify({ yoklama: await say('attendance'), ogrenci: await say('students'), rozet: await say('rozetler'), beceri })
}

async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4195', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  let tarayici
  try {
    const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    // Süren gerçek bir ders: prova onu kapatmamalı
    const { data: gercek } = await hoca.from('courses').insert({ ad: 'TEST-BOT Gercek Ders', donem: 'TEST-PROVA' }).select('id, subject_id').single()
    await hoca.from('students').insert({ course_id: gercek.id, ogrenci_no: '801', ad_soyad: 'Deneme Öğrenci' })
    const { data: suren } = await hoca.from('sessions').insert({ course_id: gercek.id, baslik: 'Süren ders' }).select('id').single()
    const once = await sayimlar()

    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    const baglam = await tarayici.newContext({ viewport: { width: 1600, height: 900 } })
    await baglam.addInitScript(
      ([k, v]) => {
        if (window.name.startsWith('amfi-prova-')) return
        localStorage.setItem(k, v)
        if (!localStorage.getItem('amfi_cihaz')) localStorage.setItem('amfi_cihaz', 'hoca-cihazi-prova-testi')
        localStorage.setItem('amfi_oto_gec', '0')
        localStorage.setItem('amfi_oto_ileri', '0')
      },
      [anahtar, JSON.stringify(giris.session)],
    )
    const sayfa = await baglam.newPage()
    const hatalar = []
    sayfa.on('pageerror', (e) => hatalar.push(e.message))

    let ilk = true
    for (const oyun of OYUNLAR) {
      await sayfa.goto(`${BASE}#/prova?oyun=${oyun}`)
      await sayfa.reload()
      const perde = sayfa.frameLocator('iframe[data-cerceve="perde"]')
      const tel = sayfa.frameLocator('iframe[data-cerceve="telefon"]')
      if (ilk) {
        denetle('ilk açılışta üç adımlık yardım görünür', await sayfa.locator('[data-denetim="prova-yardim"]').waitFor({ timeout: 15000 }).then(() => true, () => false))
        await sayfa.getByRole('button', { name: 'Anladım' }).click().catch(() => {})
      }
      const adKutusu = tel.getByPlaceholder('2-16 harf')
      const katilim = await adKutusu.waitFor({ timeout: 30000 }).then(() => true, () => false)
      denetle(`${oyun}: telefon çerçevesi takma ad sorar`, katilim)
      if (!katilim) continue
      await adKutusu.fill('Deneyen')
      await tel.getByRole('button', { name: /Katıl/ }).first().click()
      const basla = perde.getByRole('button', { name: /Başlat/ })
      const lobi = await basla.waitFor({ timeout: 30000 }).then(() => true, () => false)
      denetle(`${oyun}: perdede lobi açılır`, lobi)
      if (!lobi) continue
      const { data: ders } = await hoca.from('courses').select('id').eq('kod', '__etkinlik_prova').single()
      const { data: o } = await hoca.from('sessions').select('id').eq('course_id', ders.id).is('bitti', null).single()
      const oyuncuSayisi = await bekleKosul(async () => {
        const { count } = await hoca.from('session_players').select('*', { count: 'exact', head: true }).eq('session_id', o.id)
        return count === 21 ? count : false
      })
      denetle(`${oyun}: 20 bot ve telefon katılır`, oyuncuSayisi === 21, String(oyuncuSayisi))
      if (ilk) {
        const f = sayfa.frames().find((x) => x.name().startsWith('amfi-prova-'))
        const kimlik = await f.evaluate(() => ({ en: innerWidth, boy: innerHeight, cihaz: localStorage.getItem('amfi_cihaz') ?? window.name.replace(/^amfi-/, ''), cerez: document.cookie.includes('prova-ogrenci'), anahtar: Object.keys(window.parent.localStorage).filter((k) => k.includes('prova-ogrenci')).length }))
        const hocaCihazi = await sayfa.evaluate(() => localStorage.getItem('amfi_cihaz'))
        const { data: oyuncu } = await hoca.from('session_players').select('cihaz_id').eq('session_id', o.id).eq('takma_ad', 'Deneyen').single()
        denetle('telefon 390x844, cihaz kimliği hocadan ayrı, çerez ve hoca deposuna yazı yok', kimlik.en === 390 && kimlik.boy === 844 && oyuncu.cihaz_id.startsWith('prova-ogrenci-') && oyuncu.cihaz_id !== hocaCihazi && !kimlik.cerez && kimlik.anahtar === 0, JSON.stringify({ ...kimlik, oyuncu: oyuncu.cihaz_id.slice(0, 20), hocaCihazi }))
        const oturumluMu = await f.evaluate((k) => localStorage.getItem(k), anahtar)
        denetle('telefon çerçevesi hoca oturumunu görmez', oturumluMu === null)
        await f.evaluate(() => location.reload())
        await bekle(5000)
        denetle('çerçeve yenilenince aynı kimlik ve takma ad', (await tel.getByText('Deneyen').count()) > 0 && (await tel.getByPlaceholder('2-16 harf').count()) === 0)
        const { count } = await hoca.from('session_players').select('*', { count: 'exact', head: true }).eq('session_id', o.id)
        denetle('yenileme yeni oyuncu eklemez', count === 21, String(count))
        const { data: k } = await hoca.rpc('ders_kodu', { p_session: o.id })
        const { data: yabanci } = await anon.rpc('kodla_katil', { p_kod: k.kod, p_cihaz: 'gercek-telefon-0001' })
        denetle('gerçek telefon prova koduyla katılamaz', yabanci?.hata === 'kod_yanlis', JSON.stringify(yabanci))
        denetle('perdede karekod ve ders kodu yok, PROVA bandı var', !(await perde.locator('body').innerText()).includes(k.kod.slice(0, 3) + ' ' + k.kod.slice(3)) && (await perde.locator('[data-denetim="prova-bandi"]').count()) === 1)
      }
      await basla.click()
      const sik = tel.getByRole('radio').first()
      const soru = await sik.waitFor({ timeout: 30000 }).then(() => true, () => false)
      denetle(`${oyun}: perdeden açılan soru telefonda görünür`, soru)
      if (!soru) continue
      const { data: dogru } = await anon.rpc('test_dogru_index', { p_session: o.id })
      await tel.getByRole('radio').nth(dogru?.dogru_index ?? 0).click()
      const cevaplar = await bekleKosul(async () => {
        const { count } = await hoca.from('responses').select('*', { count: 'exact', head: true }).eq('session_id', o.id)
        return count >= 21 ? count : false
      }, 25000)
      denetle(`${oyun}: telefonun ve botların cevabı sunucuya ulaşır`, !!cevaplar, String(cevaplar))
      await perde.getByRole('button', { name: 'Cevabı göster' }).click({ timeout: 8000 }).catch(() => {})
      if (['dart', 'okculuk', 'nisan', 'kavga'].includes(oyun)) {
        const tablo = { dart: 'hedef_atislari', okculuk: 'hedef_atislari', nisan: 'nisan_haklari', kavga: 'kavga_hamleleri' }[oyun]
        if (oyun === 'dart' || oyun === 'okculuk') await tel.getByRole('button', { name: 'AT!' }).click({ timeout: 12000 })
        else if (oyun === 'kavga') await tel.getByRole('button', { name: /Yumruk|Ayağa kaldır/ }).first().click({ timeout: 12000 })
        else {
          const durbun = sayfa.frameLocator('iframe[data-cerceve="telefon"]').locator('[data-denetim="durbun"]')
          await durbun.waitFor({ timeout: 12000 })
          const r = await durbun.boundingBox()
          await sayfa.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
          await sayfa.mouse.down()
          await sayfa.mouse.move(r.x + r.width / 2 + 30, r.y + r.height / 2, { steps: 6 })
          await bekle(600)
          await sayfa.mouse.up()
        }
        await sayfa.screenshot({ path: join(CIKTI, `${oyun}-atis.png`) })
        await bekle(10000)
        const { data: telefonOyuncu } = await hoca.from('session_players').select('cihaz_id').eq('session_id', o.id).eq('takma_ad', 'Deneyen').single()
        const sonuc = await tel.locator(`[data-denetim="${oyun === 'kavga' ? 'kavga' : oyun === 'nisan' ? 'nisan' : 'hedef'}-sonuc"]`).count()
        const { data: satirlar } = await hoca.from(tablo).select('*').eq('session_id', o.id)
        const benim = (satirlar ?? []).find((x) => x.cihaz_id === telefonOyuncu.cihaz_id)
        const atan = (satirlar ?? []).filter((x) => x.atildi).length
        denetle(`${oyun}: ölçekli telefonda dokunuşla atış gerçek sunucuya yazılır, botlar da atar`, sonuc === 1 && (oyun === 'nisan' ? atan >= 2 || (satirlar?.length ?? 0) > 1 : !!benim?.atildi && benim.otomatik === false && atan >= 5), `telefon ${sonuc}, atan ${atan}, otomatik ${benim?.otomatik}`)
      } else await bekle(6000)
      const seritte = await bekleKosul(async () => {
        const n = await perde.locator('[data-denetim="kadro"]').getAttribute('data-kadro-kisi')
        return n === '21' ? n : false
      })
      const { data: puan } = await hoca.rpc('puan_tablosu', { p_session: o.id, p_limit: 100 })
      const perdePuani = await perde.locator('[data-kadro-hucre][title^="Deneyen"]').getAttribute('data-puan').catch(() => null)
      const sunucuPuani = (puan ?? []).find((x) => x.ad === 'Deneyen')?.puan
      denetle(`${oyun}: perdede 21 kişi ve telefonun puanı sunucuyla aynı`, !!seritte && sunucuPuani > 0 && Number(perdePuani) === sunucuPuani, `şerit ${seritte}, perde ${perdePuani}, sunucu ${sunucuPuani}`)
      await sayfa.screenshot({ path: join(CIKTI, `${oyun}.png`) })
      ilk = false
    }

    // Bitirme: döngü durur, oturum kapanır, gerçek veriler değişmemiştir
    const istekler = []
    await sayfa.getByRole('button', { name: 'Provayı bitir' }).click()
    await bekle(3000)
    sayfa.on('request', (r) => r.url().includes('/rest/v1/rpc/') && istekler.push(r.url().split('rpc/')[1]))
    await bekle(6000)
    denetle('bitirince sanal öğrenci döngüsü durur', istekler.filter((x) => /ders_durumu|cevap_ver|takim_sec/.test(x)).length === 0, istekler.slice(0, 6).join(' '))
    const { data: ders } = await hoca.from('courses').select('id').eq('kod', '__etkinlik_prova').single()
    const { count: acik } = await hoca.from('sessions').select('*', { count: 'exact', head: true }).eq('course_id', ders.id).is('bitti', null)
    denetle('açık prova oturumu kalmaz', acik === 0, String(acik))
    const { data: s2 } = await hoca.from('sessions').select('bitti').eq('id', suren.id).single()
    denetle('süren gerçek ders kapanmaz', s2.bitti === null)
    const sonra = await sayimlar()
    denetle('yoklama, öğrenci, rozet ve beceri özeti değişmez', once === sonra, `${once} -> ${sonra}`)
    await sayfa.goto(`${BASE}#/panel`)
    await sayfa.getByText('TEST-BOT Gercek Ders').first().waitFor({ timeout: 10000 }).catch(() => {})
    denetle('prova dersi Derslerim listesinde yok', (await sayfa.getByText('TEST-BOT Prova').count()) === 0)
    // "Bu adımı dene": gerçek içeriğin akışındaki adım prova dersinde açılır, prova dersi o içeriğe bağlanmaz
    const { data: akis } = await hoca.from('lessons').insert({ subject_id: gercek.subject_id, ad: 'Deneme akışı', sira: 0 }).select('id').single()
    const { data: adim } = await hoca.from('lesson_steps').insert({ lesson_id: akis.id, sira: 0, tur: 'fikir', ayar: { soru: 'Provada görünen açık uçlu soru?', mod: 'acik' } }).select('id').single()
    await sayfa.goto(`${BASE}#/prova?akis=${akis.id}&adim=${adim.id}`)
    const adimPerde = await sayfa.frameLocator('iframe[data-cerceve="perde"]').getByText('Provada görünen açık uçlu soru?').first().waitFor({ timeout: 30000 }).then(() => true, () => false)
    const adimTel = await sayfa.frameLocator('iframe[data-cerceve="telefon"]').getByPlaceholder('2-16 harf').waitFor({ timeout: 20000 }).then(() => true, () => false)
    if (adimTel) {
      await sayfa.frameLocator('iframe[data-cerceve="telefon"]').getByPlaceholder('2-16 harf').fill('Adımcı')
      await sayfa.frameLocator('iframe[data-cerceve="telefon"]').getByRole('button', { name: /Katıl/ }).first().click()
    }
    const telSoru = await sayfa.frameLocator('iframe[data-cerceve="telefon"]').getByText('Provada görünen açık uçlu soru?').first().waitFor({ timeout: 20000 }).then(() => true, () => false)
    const { data: pd } = await hoca.from('courses').select('id, subject_id').eq('kod', '__etkinlik_prova').single()
    const { data: acikAdim } = await hoca.from('sessions').select('lesson_id').eq('course_id', pd.id).is('bitti', null).single()
    denetle('"Bu adımı dene": adım perdede ve telefonda açılır; prova dersi gerçek içeriğe bağlanmaz', adimPerde && telSoru && acikAdim?.lesson_id === akis.id && pd.subject_id !== gercek.subject_id, `perde ${adimPerde}, telefon ${telSoru}`)
    await sayfa.screenshot({ path: join(CIKTI, 'adim.png') })
    await sayfa.getByRole('button', { name: 'Provayı bitir' }).click()
    await bekle(2000)

    // Dar ekran: tek çerçeve ve geçiş düğmeleri
    await sayfa.setViewportSize({ width: 390, height: 844 })
    await sayfa.goto(`${BASE}#/prova?oyun=zombi`)
    await sayfa.getByRole('tab', { name: 'Öğrenci telefonu' }).click({ timeout: 20000 })
    await bekle(6000)
    denetle('dar ekranda tek çerçeve görünür', (await sayfa.locator('iframe:visible').count()) === 1)
    await sayfa.screenshot({ path: join(CIKTI, 'dar-ekran.png') })
    await sayfa.getByRole('button', { name: 'Provayı bitir' }).click()
    await bekle(2000)
    denetle('sayfa hatası yok', hatalar.length === 0, hatalar.slice(0, 3).join(' | '))
  } finally {
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuclar, null, 2))
    await tarayici?.close()
    await temizle().catch(() => {})
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
  process.exit(sonuclar.every((s) => s.gecti) ? 0 : 1)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
