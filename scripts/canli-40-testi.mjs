#!/usr/bin/env node
// 40 TEST-BOT ile Kule, Kale ve Mahalle Kapışması: her soru sonucunda perdede tek tam ekran sahne, enerji panelinde her
// takımın toplamı üyelerinin enerjilerinin toplamı ve kişi sayısı toplam 40.
//
// Kullanım: node scripts/canli-40-testi.mjs --adres https://.../ [--etiket v0.77]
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
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), 'canli-40')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const sonuc = []
const kontrol = (tamam, ad, not = '') => {
  sonuc.push({ tamam: !!tamam, ad, not })
  console.log(tamam ? 'GEÇTİ' : 'KALDI', ad, not)
}
async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Kalabalik%')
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
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Kalabalik' }).select('id, subject_id').single()
  await sb.from('questions').insert(Array.from({ length: 3 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Kalabalık sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'Kalabalik' } })))
  const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Kalabalık Akışı', sira: 0 }).select('id').single()
  tarayici = await chromium.launch()
  for (const oyun of arg('oyun', 'kule,kale,kavga').split(',')) {
    await sb.from('sessions').delete().eq('course_id', ders.id)
    const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: oyun }).select('id').single()
    const b = await tarayici.newContext({ viewport: { width: 1920, height: 1080 } })
    await b.addInitScript(
      ([k, v]) => {
        localStorage.setItem(k, v)
        localStorage.setItem('amfi_oto_ileri', '0')
      },
      [`sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`, JSON.stringify(giris.session)],
    )
    const s = await b.newPage()
    const hatalar = []
    s.on('pageerror', (e) => hatalar.push(e.message))
    await s.goto(`${BASE}#/sahne/${o.id}`)
    await s.waitForTimeout(3000)
    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '40', '--takim', '3', '--gecikme', '1-6'], { cwd: KOK, stdio: 'ignore' })
    await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Kalabalik', mod: oyun, adet: 3, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } }).eq('id', o.id)
    await s.waitForTimeout(12000)
    await s.getByRole('button', { name: /Başlat/ }).first().click({ timeout: 8000 }).catch(() => hatalar.push('başlatılamadı'))
    for (let q = 1; q <= 3; q++) {
      await s.waitForTimeout(15000)
      await s.getByRole('button', { name: 'Cevabı göster' }).first().click({ timeout: 3000 }).catch(() => {})
      // Son soruda final birkaç saniye sonra kendiliğinden açılır: ölçüm ondan önce yapılır
      await s.waitForTimeout(q === 3 ? 3500 : 9000)
      // Kalabalık takımlarda gizlenen üyeler açılır
      const acik = s.locator('[data-enerji] button[aria-expanded="false"]')
      while (await acik.count()) await acik.first().click().catch(() => {})
      await s.waitForTimeout(600)
      const m = await s.evaluate(() => {
        const gorunur = (e) => {
          if (e.closest('[inert]')) return false
          for (let x = e; x; x = x.parentElement) {
            const st = getComputedStyle(x)
            if (st.display === 'none' || Number(st.opacity) < 0.05 || st.visibility === 'hidden') return false
          }
          return true
        }
        const sahne = [...document.querySelectorAll('[data-sahne]')].filter((e) => e.getBoundingClientRect().width > innerWidth * 0.5 && gorunur(e)).length
        const takimlar = [...document.querySelectorAll('section[data-takim]')].filter(gorunur).map((t) => {
          const uyeler = [...t.querySelectorAll('li[data-enerji]')].map((u) => Number(u.dataset.enerji))
          return { takim: Number(t.dataset.takim), toplam: Number(t.dataset.enerji), uyeToplami: uyeler.reduce((a, x) => a + x, 0), uye: uyeler.length }
        })
        return { sahne, takimlar }
      })
      await s.screenshot({ path: join(CIKTI, `${oyun}-${q}.png`) })
      const kisi = m.takimlar.reduce((a, t) => a + t.uye, 0)
      kontrol(m.sahne === 1, `${oyun} soru ${q}: tek tam ekran sahne`, `sahne ${m.sahne}`)
      kontrol(m.takimlar.length === 3 && m.takimlar.every((t) => t.toplam === t.uyeToplami) && kisi === 40, `${oyun} soru ${q}: takım enerji toplamları ve 40 kişi`, JSON.stringify(m.takimlar.map((t) => `${t.takim}: ${t.toplam}=${t.uyeToplami} (${t.uye})`)))
      if (q < 3) await s.getByRole('button', { name: /Sonraki soru/ }).first().click({ timeout: 3000 }).catch(() => {})
    }
    kontrol(hatalar.length === 0, `${oyun}: sayfa hatası yok`, hatalar.slice(0, 3).join(' | '))
    bot.kill()
    await b.close()
  }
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
