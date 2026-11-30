#!/usr/bin/env node
// Rozet uçtan uca testi (0063): 3 takım x 4 öğrenci, her kuralı tetikleyen cevap örüntüleri; etkinlik ve ders modu.
// Beklenen rozetler veritabanından, gösterimler perde ve telefon ekranından denetlenir.
//
// Kullanım: node scripts/rozet-testi.mjs [--adres https://.../] [--etiket v0.77]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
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
const BASE = ADRES || 'http://localhost:4185/'
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), ADRES ? 'rozet-canli' : 'rozet')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuc = []
const kontrol = (tamam, ad, not = '') => {
  sonuc.push({ tamam: !!tamam, ad, not })
  console.log(tamam ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function rpc(istemci, ad, parametre) {
  const { data, error } = await istemci.rpc(ad, parametre)
  if (error || data?.hata) throw new Error(`${ad}: ${error?.message ?? data.hata}`)
  return data
}
async function temizle() {
  for (const desen of ['TEST-BOT Rozet%', 'Etkinlik: TEST-BOT Rozet%']) {
    const { data } = await hoca.from('courses').select('id, subject_id').like('ad', desen)
    for (const d of data ?? []) {
      await hoca.from('courses').delete().eq('id', d.id)
      await hoca.from('subjects').delete().eq('id', d.subject_id)
    }
  }
}

// H hızlı doğru, D yavaş doğru (sürenin %20'sinden sonra), Y yanlış. 1. öğrenci her soruda ilk cevaplayandır.
const ORUNTU = ['HHHHHH', 'YDDDYY', 'YYDYYY', 'YDYYYY', 'HHHHHY', 'HHHHYH', 'YYYDYY', 'YDYYDY', 'DDDDDY', 'YYYYDY', 'DYYYYY', 'YYDYYD']
const TAKIM = (i) => (i < 4 ? 1 : i < 8 ? 2 : 3)
const AD = ['Aslan', 'Beyza', 'Ceren', 'Deniz', 'Ender', 'Figen', 'Gamze', 'Hakan', 'Ilgaz', 'Jale', 'Kerem', 'Lale']

let sunucu
if (!ADRES) {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  sunucu = spawn('npx', ['vite', 'preview', '--port', '4185', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
try {
  const { data: giris, error } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  tarayici = await chromium.launch()
  for (const mod of ['etkinlik', 'ders']) {
    const etkinlik = mod === 'etkinlik'
    const { data: ders, error: e1 } = await hoca
      .from('courses')
      .insert(etkinlik ? { ad: 'Etkinlik: TEST-BOT Rozet', kod: '__etkinlik_testrozet', donem: '__etkinlik' } : { ad: 'TEST-BOT Rozet' })
      .select('id, subject_id')
      .single()
    if (e1) throw e1
    if (!etkinlik) await hoca.from('students').insert(AD.map((a, i) => ({ course_id: ders.id, ogrenci_no: String(9001 + i), ad_soyad: `${a} Deneme` })))
    const { data: sorular } = await hoca
      .from('questions')
      .insert(Array.from({ length: 6 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Rozet sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 20 })))
      .select('id')
    const { data: akis } = await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Rozet Akışı', sira: 0 }).select('id').single()
    const { data: adimlar } = await hoca.from('lesson_steps').insert(sorular.map((q, i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: q.id }))).select('id, sira')
    adimlar.sort((a, b) => a.sira - b.sira)
    const { data: o } = await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: etkinlik ? 'Rozet Etkinliği' : 'Rozet', yoklama_acik: !etkinlik }).select('id').single()
    await rpc(hoca, 'takim_ayarla', { p_session: o.id, p_anahtar: null, p_sayi: 3 })

    const cihaz = AD.map(() => randomUUID())
    const yoklamaVer = async (i) => {
      const { token } = await rpc(hoca, 'qr_token', { p_session: o.id })
      const b = await rpc(anon, 'katilim_bileti', { p_session: o.id, p_token: token, p_cihaz: cihaz[i] })
      await rpc(anon, 'check_in', { p_session: o.id, p_bilet: b.bilet, p_cihaz: cihaz[i], p_ogrenci_no: String(9001 + i) })
    }
    for (let i = 0; i < AD.length; i++) {
      if (etkinlik) await rpc(anon, 'takma_ad_al', { p_session: o.id, p_cihaz: cihaz[i], p_ad: AD[i] })
      else await yoklamaVer(i)
      await rpc(anon, 'takim_sec', { p_session: o.id, p_cihaz: cihaz[i], p_takim: TAKIM(i) })
    }
    if (!etkinlik) {
      // İkinci yoklama turu: yalnız ilk iki öğrenci yeniden okutur
      await hoca.from('sessions').update({ yoklama_acik: false }).eq('id', o.id)
      await hoca.from('sessions').update({ yoklama_acik: true }).eq('id', o.id)
      await yoklamaVer(0)
      await yoklamaVer(1)
    }
    for (let n = 0; n < 2; n++) await rpc(anon, 'sinif_gonder', { p_session: o.id, p_cihaz: cihaz[2], p_tur: 'soru', p_metin: `Merak ettiğim ${n + 1}. soru` })

    const pb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
    await pb.addInitScript(
      ([k, v]) => {
        localStorage.setItem(k, v)
        localStorage.setItem('amfi_oto_ileri', '0')
        localStorage.setItem('amfi_oto_gec', '0')
      },
      [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)],
    )
    const perde = await pb.newPage()
    const hatalar = []
    perde.on('pageerror', (e) => hatalar.push(e.message))
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(3000)
    // 1. öğrencinin telefonu: aynı cihaz kimliğiyle derse döner
    const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await tb.addInitScript((c) => localStorage.setItem('amfi_cihaz', c), cihaz[0])
    const tel = await tb.newPage()
    tel.on('pageerror', (e) => hatalar.push(e.message))
    const { data: kod } = await hoca.rpc('ders_kodu', { p_session: o.id })
    await tel.goto(`${BASE}#/katil?kod=${String(typeof kod === 'string' ? kod : kod?.kod).replace(/\D/g, '')}`)
    await tel.waitForTimeout(4000)

    for (let q = 0; q < 6; q++) {
      await hoca.from('sessions').update({ aktif_adim: adimlar[q].id, soru_durum: null }).eq('id', o.id)
      await bekle(700)
      const durum = await rpc(anon, 'ders_durumu', { p_session: o.id })
      const dogru = durum.adim.secenekler.indexOf('Doğru')
      const yanlis = dogru === 0 ? 1 : 0
      const ver = (i) => rpc(anon, 'cevap_ver', { p_session: o.id, p_cihaz: cihaz[i], p_secim: ORUNTU[i][q] === 'Y' ? yanlis : dogru })
      await ver(0)
      await Promise.all(AD.map((_, i) => i).filter((i) => i > 0 && ORUNTU[i][q] !== 'D').map(ver))
      await bekle(4200)
      await Promise.all(AD.map((_, i) => i).filter((i) => i > 0 && ORUNTU[i][q] === 'D').map(ver))
      await hoca.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', o.id)
      await bekle(600)
    }
    if (!etkinlik) {
      await perde.waitForTimeout(500)
    }
    await hoca.from('sessions').update({ bitti: new Date().toISOString(), yoklama_acik: false }).eq('id', o.id)
    await perde.waitForTimeout(6000)
    await tel.waitForTimeout(2000)
    await perde.screenshot({ path: join(CIKTI, `${mod}-perde.png`), fullPage: true })
    await tel.screenshot({ path: join(CIKTI, `${mod}-telefon.png`), fullPage: true })

    const { data: satir } = await hoca.from('rozetler').select('kimlik, student_id, rozet').eq('session_id', o.id)
    const { data: ogr } = await hoca.from('students').select('id, ogrenci_no').eq('course_id', ders.id)
    const kim = (r) => (etkinlik ? cihaz.indexOf(r.kimlik) : Number(ogr.find((x) => x.id === r.student_id)?.ogrenci_no) - 9001)
    const alan = (rozet) => (satir ?? []).filter((r) => r.rozet === rozet).map(kim).sort((a, b) => a - b).join(',')
    const beklenen = { 'ilk-dogru': '0', seri: '0,4,8', hizli: '0,4,5', donus: '1', lider: '0,4,5,8', sessiz: '8', soru: '2', yoklama: etkinlik ? '' : '0,1' }
    for (const [rozet, b] of Object.entries(beklenen)) kontrol(alan(rozet) === b, `${mod}: ${rozet} rozeti`, `beklenen [${b}] bulunan [${alan(rozet)}]`)

    const serit = perde.locator('[data-denetim="rozet-seridi"]')
    const seritMetni = (await serit.innerText().catch(() => '')).replace(/\s+/g, ' ')
    kontrol(/Bugünün rozetleri/.test(seritMetni) && /not değildir/.test(seritMetni) && /Takım lideri/.test(seritMetni), `${mod}: hoca şeridi`, seritMetni.slice(0, 120))
    kontrol(/Tam yoklama/.test(seritMetni) === !etkinlik, `${mod}: yoklama rozeti ${etkinlik ? 'görünmez' : 'görünür'}`)
    const benim = tel.locator('[data-denetim="rozetlerim"]')
    const benimMetni = (await benim.innerText().catch(() => '')).replace(/\s+/g, ' ')
    kontrol(/Kazandığın rozetler/.test(benimMetni) && /İlk doğru/.test(benimMetni) && /Üst üste 5/.test(benimMetni) && !/Geri dönüş/.test(benimMetni), `${mod}: telefonda yalnız kendi rozetleri`, benimMetni.slice(0, 120))
    kontrol((await benim.locator('[data-denetim="rozet-birikmis"]').count()) === (etkinlik ? 0 : 1), `${mod}: birikmiş rozet ızgarası ${etkinlik ? 'yok' : 'var'}`)
    kontrol(hatalar.length === 0, `${mod}: sayfa hatası yok`, hatalar.join(' | '))
    await pb.close()
    await tb.close()
  }
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(sonuc, null, 2))
  const kaldi = sonuc.filter((r) => !r.tamam).length
  console.log(`\n${sonuc.length} kontrol, ${kaldi} kaldı`)
  process.exitCode = kaldi ? 1 : 0
} finally {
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
