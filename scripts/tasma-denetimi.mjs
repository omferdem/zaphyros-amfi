#!/usr/bin/env node
// Taşma denetimi (Playwright): hoca ve öğrenci sayfalarını 390, 768 ve 1366 genişlikte gezer; yatay sayfa taşmasını ve
// kendi üst kutusunun sağından taşan elemanları bulur. Sonuç denetim/<etiket>/tasma.md dosyasına yazılır.
//
// Kullanım: npm run tasma-denetimi -- [--etiket v0.116.0] [--hazir]
// Gerekli: denetim/.gizli-sifre (geçici test hocasının şifresi). Test verisi iş bitince silinir.

import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { spawn, execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (ad, v = null) => {
  const i = process.argv.indexOf(`--${ad}`)
  return i > -1 ? (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true) : v
}
const ETIKET = arg('etiket', 'v' + JSON.parse(readFileSync(join(KOK, 'package.json'), 'utf8')).version)
const PORT = 4198
const BASE = `http://localhost:${PORT}/`
const CIKTI = join(KOK, 'denetim', ETIKET)
mkdirSync(CIKTI, { recursive: true })
const EPOSTA = process.env.GORSEL_DENETIM_EPOSTA || 'gorsel-denetim@ornek.test'
const SIFRE = process.env.GORSEL_DENETIM_SIFRE || (existsSync(join(KOK, 'denetim', '.gizli-sifre')) ? readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim() : '')
if (!SIFRE) throw new Error('Test hocasının şifresi yok (denetim/.gizli-sifre).')
const GENISLIKLER = [390, 768, 1366]
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const UZUN_AD = 'Skinner ve Sarpong geocaching çalışması: özel ilgi turizminin yerel ekonomiye katkısı ve destinasyon seçim davranışı (2026 güz sunumu, son sürüm)'

/** Sayfa içinde çalışır: taşan yerleri listeler */
function olcum() {
  const bulgu = []
  const vw = window.innerWidth
  const kok = document.documentElement
  if (kok.scrollWidth > vw + 1) bulgu.push(`sayfa yatay taşıyor: scrollWidth ${kok.scrollWidth} > ${vw}`)
  const adi = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : ''} "${(e.textContent || '').trim().slice(0, 30)}"`
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e)
    if (s.display === 'none' || s.visibility === 'hidden' || s.position === 'fixed') continue
    if (e.closest('[inert],[aria-hidden="true"],svg,canvas,.sr-only')) continue
    const b = e.getBoundingClientRect()
    if (b.width === 0 || b.height === 0) continue
    if (b.right > vw + 1 && !e.closest('.overflow-x-auto,.overflow-auto,.overflow-hidden')) bulgu.push(`ekranın sağından taşıyor (${Math.round(b.right)} > ${vw}): ${adi(e)}`)
    const ust = e.parentElement
    if (ust && ust !== document.body) {
      const us = getComputedStyle(ust)
      const kirpar = /(hidden|auto|scroll|clip)/.test(us.overflowX)
      if (!kirpar && us.display !== 'contents') {
        const p = ust.getBoundingClientRect()
        if (p.width > 0 && b.right > p.right + 2 && s.position !== 'absolute') bulgu.push(`üst kutusundan taşıyor (${Math.round(b.right - p.right)} px): ${adi(e)}`)
      }
    }
  }
  return [...new Set(bulgu)].slice(0, 12)
}

async function main() {
  if (!arg('hazir')) execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* henüz açılmadı */
    }
    await bekle(500)
  }
  // Sunucu açılmadıysa bütün ekranlar "açılamadı" yazardı; hemen dur
  if (!(await fetch(BASE).catch(() => null))?.ok) throw new Error(`Önizleme sunucusu ${BASE} adresinde açılmadı`)
  const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
  const { data: giris, error: gh } = await sb.auth.signInWithPassword({ email: EPOSTA, password: SIFRE })
  if (gh || !giris.session) throw new Error('Test hocası girişi başarısız: ' + gh?.message)
  const depo = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`

  const temizle = async () => {
    const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Tasma%')
    for (const d of data ?? []) {
      await sb.from('courses').delete().eq('id', d.id)
      await sb.from('subjects').delete().eq('id', d.subject_id)
    }
    await sb.from('terms').delete().eq('ad', 'TEST-TASMA')
  }
  await temizle()
  const { data: ders } = await sb.from('courses').insert({ ad: 'TEST-BOT Tasma ' + UZUN_AD.slice(0, 40), sube: '4 A 2.Ögr', donem: 'TEST-TASMA' }).select('id, subject_id, term_id').single()
  await sb.from('students').insert([1, 2, 3].map((i) => ({ course_id: ders.id, ogrenci_no: `80${i}`, ad_soyad: `Deneme Öğrenci${i}` })))
  const { data: sorular } = await sb.from('questions').insert(Array.from({ length: 4 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Taşma sorusu ${i + 1}: ${UZUN_AD}?`, dogru: UZUN_AD, yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 60, ek: { paket: 'Taşma Paketi: ' + UZUN_AD } }))).select('id')
  const { data: akis } = await sb.from('lessons').insert({ subject_id: ders.subject_id, ad: UZUN_AD, sira: 0 }).select('id').single()
  await sb.from('lesson_steps').insert(sorular.map((q, i) => ({ lesson_id: akis.id, sira: i, tur: 'soru', question_id: q.id })))
  await sb.from('presentations').insert({ subject_id: ders.subject_id, ad: UZUN_AD, sayfa_sayisi: 12 }).then(() => {}, () => {})
  const { data: oturum } = await sb.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: 'Taşma denetimi', yoklama_acik: false }).select('id').single()
  const { data: dersSatiri } = await sb.from('courses').select('term_id').eq('id', ders.id).single()

  const rotalar = [
    ['panel', '#/panel'],
    ['ders-detayi', `#/panel/ders/${ders.id}`],
    ['hafta-plani', dersSatiri?.term_id ? `#/panel/plan/${dersSatiri.term_id}/${ders.subject_id}` : null],
    ['akis-duzenle', `#/panel/akis/${akis.id}`],
    ['akis-onizleme', `#/panel/akis/${akis.id}/onizle`],
    ['etkinlikler-zapoot', '#/panel/etkinlik/zapoot'],
    ['etkinlikler-ders', '#/panel/etkinlik/ders'],
    ['etkinlikler-quiz', '#/panel/etkinlik/quiz'],
    ['hocalar', '#/panel/hocalar'],
    ['oturum-detayi', `#/panel/oturum/${oturum.id}`],
    ['katil', '#/katil'],
    ['kok', '#/'],
    ['sahne', `#/sahne/${oturum.id}`],
  ].filter((r) => r[1])

  const tarayici = await chromium.launch()
  const satirlar = []
  let toplam = 0
  for (const [ad, yol] of rotalar) {
    for (const w of GENISLIKLER) {
      // Sahne projeksiyon içindir; telefonda hoca kumandayı kullanır, bu yüzden 390 px'te ölçülmez
      if (ad === 'sahne' && w < 768) continue
      const baglam = await tarayici.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 500 })
      await baglam.addInitScript(([k, v]) => localStorage.setItem(k, v), [depo, JSON.stringify(giris.session)])
      const s = await baglam.newPage()
      try {
        await s.goto(BASE + yol)
        await s.waitForTimeout(3500)
        await s.locator('[data-denetim="araclar-dugmesi"]').click({ timeout: 1000 }).catch(() => {})
        // Tüm <details> açılır; gizli kalan taşmalar da ölçülür
        await s.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
        await s.waitForTimeout(500)
        const bulgular = await s.evaluate(olcum)
        toplam += bulgular.length
        satirlar.push({ ad, w, bulgular })
        console.log(bulgular.length ? `✗ ${ad} ${w} (${bulgular.length})` : `✓ ${ad} ${w}`)
      } catch (e) {
        satirlar.push({ ad, w, bulgular: [`açılamadı: ${e.message}`] })
        toplam++
      }
      await baglam.close()
    }
  }
  await tarayici.close()
  await temizle()
  // Önce ağaç kapatılır; önce kabuk öldürülürse alttaki sunucu sahipsiz kalıp açık durur
  try {
    execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
  } catch {
    /* yoksa geç */
  }
  sunucu.kill()

  const md = [`# Taşma denetimi ${ETIKET}`, '', `Ölçülen genişlikler: ${GENISLIKLER.join(', ')} px. Toplam bulgu: ${toplam}. Sahne yalnız 768 ve üstünde ölçülür (telefonda kumanda kullanılır).`, '', '| Sayfa | Genişlik | Sonuç |', '|---|---|---|']
  for (const r of satirlar) md.push(`| ${r.ad} | ${r.w} | ${r.bulgular.length ? r.bulgular.join('<br>') : 'temiz'} |`)
  writeFileSync(join(CIKTI, 'tasma.md'), md.join('\n') + '\n')
  console.log(`tasma.md yazıldı, ${toplam} bulgu`)
  process.exit(toplam ? 1 : 0)
}
main().catch((e) => {
  console.error(e)
  process.exit(2)
})
