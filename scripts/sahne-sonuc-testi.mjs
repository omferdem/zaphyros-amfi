#!/usr/bin/env node
// Oyun sahnesi sonuç açılınca ekranda kalıyor mu? Her oyunda "Cevabı göster" sonrasında 8 saniye boyunca yarım saniyede
// bir görünür tam ekran sahne aranır; kaybolduğu an katman kaydı ve sayfa hataları yazılır.
//
// --cevapsiz: sonuç kimse cevap vermeden açılır; perde yine boş kalmamalıdır.
// Kullanım: node scripts/sahne-sonuc-testi.mjs [--lobi] [--cevapsiz] [--adres https://.../] [--oyun orman,ejderha] [--etiket v0.77]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const ADRES = arg('adres', '')
const BASE = ADRES || 'http://localhost:4187/'
const OYUNLAR = arg('oyun', 'zombi,roket,ejderha,arena,kule,kale,orman,halat,merdiven,hoca,okculuk,dart,nisan,kavga').split(',')
// --lobi: oyun lobiyle açılıp Başlat'a basılır (perde 1280x720)
const LOBI = process.argv.includes('--lobi')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.77'), ADRES ? 'sahne-sonuc-canli' : 'sahne-sonuc')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Sonuc%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
}

let sunucu
if (!ADRES) {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  sunucu = spawn('npx', ['vite', 'preview', '--port', '4187', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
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
let kaldi = 0
try {
  const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (error) throw error
  await temizle()
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Sonuc' }).select('id, subject_id').single()
  await sb.from('questions').insert(Array.from({ length: 5 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Sonuç sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 60, ek: { paket: 'Sonuc' } })))
  const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Sonuç Akışı', sira: 0 }).select('id').single()
  tarayici = await chromium.launch()
  for (const oyun of OYUNLAR) {
    await sb.from('sessions').delete().eq('course_id', ders.id)
    const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: oyun }).select('id').single()
    const b = await tarayici.newContext({ viewport: LOBI ? { width: 1280, height: 720 } : { width: 1920, height: 1080 } })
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
    s.on('console', (m) => m.type() === 'error' && hatalar.push(m.text().slice(0, 200)))
    if (process.argv.includes('--iz'))
      s.on('response', async (r) => {
        if (!['rpc/zombi_goster', 'rpc/takim_goster'].some((x) => r.url().includes(x))) return
        const v = await r.json().catch(() => null)
        console.log('  rpc', r.url().split('rpc/')[1], r.status(), v ? `soru ${v.sorular?.length} acik ${v.sorular?.filter((x) => x.acildi).length} oyuncu ${v.oyuncular?.length} ${v.hata ?? ''}` : 'gövde yok')
      })
    await s.goto(`${BASE}#/sahne/${o.id}`)
    await s.waitForTimeout(3000)
    bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', '8', '--takim', '3', '--gecikme', process.argv.includes('--cevapsiz') ? '50-55' : '1-2'], { cwd: KOK, stdio: process.argv.includes('--iz') ? 'inherit' : 'ignore' })
    await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Sonuc', mod: oyun, adet: 5, zorluk: 'orta', sure: 0, lobi: LOBI, t: Date.now() } }).eq('id', o.id)
    if (LOBI) {
      await s.waitForTimeout(5000)
      await s.getByRole('button', { name: /Başlat/ }).first().click({ timeout: 5000 }).catch(() => console.log('başlatılamadı'))
      // 5 saniyelik geri sayım biter ve cevaplar gelir
      await s.waitForTimeout(11000)
    } else await s.waitForTimeout(8000)
    if (process.argv.includes('--iz')) {
      await s.screenshot({ path: join(CIKTI, `${oyun}-once.png`) })
      console.log('  once', JSON.stringify(await s.evaluate(() => ({ depo: Object.entries(localStorage).filter(([k]) => k.startsWith('amfi_')).map(([k, v]) => `${k.replace(/_[0-9a-f-]{36}$/, '')}=${v.slice(0, 30)}`), sahne: [...document.querySelectorAll('[data-sahne]')].map((e) => `${e.dataset.sahne}:${(e.querySelector('h2')?.textContent ?? '').trim()}`), cevap: document.body.innerText.match(/d+s*cevap/)?.[0] }))))
    }
    const goster = s.getByRole('button', { name: 'Cevabı göster' })
    if (await goster.count()) await goster.first().click({ timeout: 3000 }).catch(() => {})
    const iz = []
    for (let i = 0; i < 16; i++) {
      await s.waitForTimeout(500)
      iz.push(
        await s.evaluate(() => {
          const gorunur = (e) => {
            if (e.closest('[inert]')) return false
            for (let x = e; x; x = x.parentElement) {
              const st = getComputedStyle(x)
              if (st.display === 'none' || Number(st.opacity) < 0.05 || st.visibility === 'hidden') return false
            }
            return true
          }
          const hepsi = [...document.querySelectorAll('[data-sahne], .perde-alan')]
          const buyuk = hepsi.filter((e) => e.getBoundingClientRect().width * e.getBoundingClientRect().height > innerWidth * innerHeight * 0.3)
          return { gorunen: buyuk.filter(gorunur).length, kayit: hepsi.map((e) => `${e.getAttribute('data-sahne')}${e.hasAttribute('data-ortulu') ? '(örtülü)' : ''}:${(e.querySelector('h2')?.textContent ?? '').trim().slice(0, 18)}`) }
        }),
      )
    }
    await s.screenshot({ path: join(CIKTI, `${oyun}.png`) })
    const yok = iz.map((x, i) => (x.gorunen ? null : (i + 1) / 2)).filter((x) => x !== null)
    if (yok.length > 2) kaldi++
    console.log(yok.length > 2 ? 'KALDI' : 'GEÇTİ', oyun, yok.length ? `sahne ${yok.length}/16 ölçümde yok (sn: ${yok.join(', ')})` : 'sahne hep ekranda', yok.length ? JSON.stringify(iz.find((x) => !x.gorunen).kayit) : '', hatalar.slice(0, 3).join(' | '))
    bot.kill()
    await b.close()
  }
  process.exitCode = kaldi ? 1 : 0
} finally {
  bot?.kill()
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
