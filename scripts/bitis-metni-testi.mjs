#!/usr/bin/env node
// Bitirme onayı ve bitiş ekranları moda göre mi? Etkinlikte "ders" ve "yoklama" sözü geçmez, bitiş görseli gösterilir.
//
// Kullanım: node scripts/bitis-metni-testi.mjs [--adres https://.../] [--etiket v0.77]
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
const BASE = ADRES || 'http://localhost:4186/'
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), ADRES ? 'bitis-canli' : 'bitis')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuc = []
const kontrol = (tamam, ad, not = '') => {
  sonuc.push({ tamam: !!tamam, ad, not })
  console.log(tamam ? 'GEÇTİ' : 'KALDI', ad, not)
}
// "Derslerim" gibi gezinme sözleri değil, "ders" ve "yoklama" ile başlayan sözcükler aranır
const YASAK = /(?<![\p{L}])(ders|yoklama)[\p{L}]*/giu
const yasaklar = (m) => [...new Set(m.match(YASAK) ?? [])]

async function temizle() {
  for (const desen of ['TEST-BOT Metin%', 'Etkinlik: TEST-BOT Metin%']) {
    const { data } = await sb.from('courses').select('id, subject_id').like('ad', desen)
    for (const d of data ?? []) {
      await sb.from('courses').delete().eq('id', d.id)
      await sb.from('subjects').delete().eq('id', d.subject_id)
    }
  }
}

let sunucu
if (!ADRES) {
  if (!process.argv.includes('--hazir')) execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  sunucu = spawn('npx', ['vite', 'preview', '--port', '4186', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  tarayici = await chromium.launch()
  for (const mod of ['etkinlik', 'ders']) {
    const etkinlik = mod === 'etkinlik'
    const { data: ders, error: e1 } = await sb
      .from('courses')
      .insert(etkinlik ? { ad: 'Etkinlik: TEST-BOT Metin', kod: '__etkinlik_testmetin', donem: '__etkinlik' } : { ad: 'TEST-BOT Metin' })
      .select('id, subject_id')
      .single()
    if (e1) throw e1
    if (!etkinlik) await sb.from('students').insert({ course_id: ders.id, ogrenci_no: '801', ad_soyad: 'Deneme Katilan' })
    const { data: soru } = await sb.from('questions').insert({ subject_id: ders.subject_id, soru: 'Metin sorusu?', dogru: 'Doğru', yanlislar: ['A', 'B'], sure_sn: 60 }).select('id').single()
    const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Metin Akışı', sira: 0 }).select('id').single()
    const { data: adim } = await sb.from('lesson_steps').insert({ lesson_id: akis.id, sira: 0, tur: 'soru', question_id: soru.id }).select('id').single()
    const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: etkinlik ? 'Metin Etkinliği' : 'Metin' }).select('id, tur').single()
    kontrol(o.tur === mod, `${mod}: oturum türü`, o.tur)

    const pb = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
    await pb.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)])
    const perde = await pb.newPage()
    const hatalar = []
    perde.on('pageerror', (e) => hatalar.push(e.message))
    const tb = await tarayici.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const tel = await tb.newPage()
    tel.on('pageerror', (e) => hatalar.push(e.message))
    await perde.goto(`${BASE}#/sahne/${o.id}`)
    await perde.waitForTimeout(3000)
    const { data: kod } = await sb.rpc('ders_kodu', { p_session: o.id })
    const kodMetni = String(typeof kod === 'string' ? kod : kod?.kod).replace(/\D/g, '')
    await tel.goto(`${BASE}#/katil?kod=${kodMetni}`)
    await tel.waitForTimeout(4000)
    const girdi = tel.getByPlaceholder(etkinlik ? '2-16 harf' : 'Öğrenci numarası')
    await girdi.fill(etkinlik ? 'Kaplan' : '801')
    await tel.getByRole('button', { name: 'Katıl' }).click()
    await tel.waitForTimeout(3000)
    await sb.from('sessions').update({ aktif_adim: adim.id }).eq('id', o.id)
    await tel.getByRole('radio', { name: /Doğru/ }).click({ timeout: 15000 })
    await tel.waitForTimeout(1500)
    await sb.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', o.id)
    await perde.waitForTimeout(2500)

    await perde.locator(`button[title="${etkinlik ? 'Etkinliği bitir' : 'Dersi bitir'}"]`).click()
    const kutu = perde.locator('[data-denetim="pencere"]')
    await kutu.waitFor({ timeout: 4000 })
    const soruMetni = (await kutu.innerText()).replace(/\s+/g, ' ')
    await perde.waitForTimeout(700)
    await perde.screenshot({ path: join(CIKTI, `${mod}-1-onay.png`) })
    if (etkinlik) kontrol(/Etkinlik bitirilsin mi/.test(soruMetni) && yasaklar(soruMetni).length === 0, 'etkinlik: onay kutusu etkinlikten söz eder', yasaklar(soruMetni).join(', '))
    else kontrol(/Son 2 dakika: çıkış sorusu sorulsun mu\?/.test(soruMetni), 'ders: çıkış sorusu penceresi')
    await kutu.getByRole('button', { name: etkinlik ? 'Etkinliği bitir' : 'Bitir', exact: true }).click()
    await perde.waitForTimeout(5000)
    await tel.waitForTimeout(3000)
    await perde.screenshot({ path: join(CIKTI, `${mod}-2-perde.png`), fullPage: true })
    await tel.screenshot({ path: join(CIKTI, `${mod}-3-telefon.png`), fullPage: true })
    const perdeMetni = (await perde.locator('main:visible').last().innerText()).replace(/\s+/g, ' ')
    const telMetni = (await tel.locator('body').innerText()).replace(/\s+/g, ' ')
    const gorsel = await perde.locator('[data-denetim="bitis-gorseli"] img').getAttribute('src').catch(() => null)
    kontrol(!!gorsel?.includes(etkinlik ? 'ui-bitti-etkinlik' : 'ui-bitti-ders'), `${mod}: hoca bitiş görseli`, String(gorsel))
    if (etkinlik) {
      kontrol(/Etkinlik bitti/.test(perdeMetni) && yasaklar(perdeMetni).length === 0, 'etkinlik: hoca bitiş ekranında ders ve yoklama sözü yok', yasaklar(perdeMetni).join(', '))
      kontrol(/Karnen/.test(telMetni) && /kişi arasında/.test(telMetni) && yasaklar(telMetni).length === 0, 'etkinlik: telefonda "Karnen", ders ve yoklama sözü yok', yasaklar(telMetni).join(', '))
    } else {
      kontrol(/Ders bitti/.test(perdeMetni), 'ders: hoca bitiş ekranı')
      kontrol(/Bugünkü ders karnen/.test(telMetni), 'ders: telefonda ders karnesi')
    }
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
  await anon.removeAllChannels()
  if (sunucu) {
    try {
      execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
    } catch {
      /* kapandı */
    }
  }
}
process.exit(process.exitCode ?? 0)
