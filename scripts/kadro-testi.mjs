#!/usr/bin/env node
// Oyun ekranı düzeni kabul testi (v0.86): her oyunda, 1280x720 perdede sağda tek sıralama kutusu (takım toplam ve ortalaması,
// ilk 10, son 5) ve altta avatar şeridi (herkes, üstünde enerji çubuğu, ALTINDA ADI; v0.88.1) görünüyor mu?
// Denetlenenler: kutudaki satır sayısı ve sıra, kutunun taşmaması, şeritteki kişi sayısı ve satır sayısı, şeridin sahneyi
// ezmemesi, takım toplamlarının şeritle tutması, örtülme, sayfa hatası.
// Kullanım: node scripts/kadro-testi.mjs [--oyun kule,zombi] [--n 40,120] [--etiket v0.79.0] [--takimsiz 0]
// Gereken: denetim/.gizli-sifre (geçici test hocası). TEST-BOT dersleri kurar ve siler.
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
// [oyun, takım sayısı (0 bireysel)]
const OYUNLAR = [
  ['takim', 3],
  ['kule', 3],
  ['kale', 3],
  ['halat', 2],
  ['ejderha', 3],
  ['merdiven', 3],
  ['kavga', 3],
  ['okculuk', 5],
  ['dart', 0],
  ['nisan', 0],
  ['hoca', 0],
  ['orman', 0],
  ['zombi', 0],
  ['roket', 0],
  ['arena', 0],
]
const secili = arg('oyun', null)?.split(',')
const SAYILAR = arg('n', '40').split(',').map(Number)
const TAKIMSIZ = Number(arg('takimsiz', 0))
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.79.0'), 'kadro')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const BASE = 'http://localhost:4191/'
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
async function temizle() {
  const { data } = await sb.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Kadro%')
  for (const d of data ?? []) {
    await sb.from('courses').delete().eq('id', d.id)
    await sb.from('subjects').delete().eq('id', d.subject_id)
  }
  await sb.from('terms').delete().eq('ad', 'TEST-KADRO')
}

/** Perdedeki kutunun ve şeridin o anki hâli */
const olc = () => {
  const kutu = (e) => e.getBoundingClientRect()
  const serit = document.querySelector('[data-denetim="kadro"]')
  const panel = document.querySelector('[data-denetim="enerji"]')
  if (!serit || !panel) return null
  const sorunlar = []
  const hucreler = [...serit.querySelectorAll('[data-kadro-hucre]')].map((h) => ({ enerji: Number(h.getAttribute('data-enerji')), takim: h.getAttribute('data-takim'), kutu: kutu(h) }))
  for (let i = 0; i < hucreler.length; i++) {
    const r = hucreler[i].kutu
    if (r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || r.width < 8 || r.height < 12) sorunlar.push(`şerit hücresi ekran dışı ya da çok küçük: ${i}`)
  }
  const satirlar = (b) => [...panel.querySelectorAll(`[data-siralama="${b}"] [data-siralama-satir]`)].map((li) => ({ sira: li.getAttribute('data-sira') === '' ? null : Number(li.getAttribute('data-sira')), puan: Number(li.getAttribute('data-puan')), ad: li.querySelector('[data-siralama-ad]')?.textContent }))
  const ilk = satirlar('ilk')
  const son = satirlar('son')
  for (const li of panel.querySelectorAll('[data-siralama-satir]')) {
    const ad = li.querySelector('[data-siralama-ad]')
    if (parseFloat(getComputedStyle(ad).fontSize) < 12) sorunlar.push(`ad puntosu küçük: ${ad.textContent}`)
    const r = kutu(li)
    if (r.bottom > kutu(panel).bottom + 0.5) sorunlar.push(`satır kutunun dışına taşıyor: ${ad.textContent}`)
    const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    if (!ust || !li.contains(ust)) sorunlar.push(`örtülü satır: ${ad.textContent}`)
  }
  const takimlar = [...panel.querySelectorAll('section[data-takim]')].map((t) => ({ no: t.getAttribute('data-takim'), toplam: Number(t.getAttribute('data-takim-enerji')) }))
  const sahne = document.querySelector('.perde-alan[data-sahne="oyun"]')
  const seritKutu = kutu(serit)
  const panelKutu = kutu(panel)
  return {
    kisi: Number(serit.getAttribute('data-kadro-kisi')),
    satir: Number(serit.getAttribute('data-kadro-satir')),
    seritBoy: Math.round(seritKutu.height),
    hucreSayisi: hucreler.length,
    adSayisi: [...serit.querySelectorAll('[data-kadro-ad]')].filter((a) => a.textContent.trim().length > 0).length,
    enKucukPunto: Math.min(...[...serit.querySelectorAll('[data-kadro-ad]')].map((a) => parseFloat(getComputedStyle(a).fontSize))),
    hucreler: hucreler.map((h) => ({ enerji: h.enerji, takim: h.takim })),
    panelTasiyor: panel.scrollHeight > panel.clientHeight + 1,
    panelGenislik: Math.round(panelKutu.width),
    gizli: Number(panel.querySelector('[data-siralama-gizli]')?.getAttribute('data-siralama-gizli') ?? 0),
    ilk,
    son,
    takimlar,
    sahneTasiyor: sahne ? kutu(sahne).bottom > seritKutu.top + 1 || kutu(sahne).right > panelKutu.left + 1 : false,
    sorunlar,
  }
}

const sonuclar = []
async function main() {
  execSync('npm run build', { cwd: KOK, stdio: 'ignore' })
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  let tarayici
  let bot
  try {
    const { data: giris, error } = await sb.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
    if (error) throw error
    await temizle()
    tarayici = await chromium.launch()
    const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
    for (const n of SAYILAR)
      for (const [oyun, takim] of OYUNLAR) {
        if (secili && !secili.includes(oyun)) continue
        const ad = `${oyun}-${takim || 'bireysel'}-${n}`
        const { data: ders } = await sb.from('courses').insert({ ad: `TEST-BOT Kadro ${ad}`, donem: 'TEST-KADRO' }).select('id, subject_id').single()
        await sb.from('questions').insert(Array.from({ length: 6 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Kadro sorusu ${i + 1}?`, dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 90, ek: { paket: 'Kadro' }, olusturuldu: new Date(Date.now() + i).toISOString() })))
        const { data: o } = await sb.from('sessions').insert({ course_id: ders.id, baslik: ad, yoklama_acik: false }).select('id').single()
        const b = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
        await b.addInitScript(
          ([k, v]) => {
            localStorage.setItem(k, v)
            localStorage.setItem('amfi_oto_ileri', '0')
            localStorage.setItem('amfi_oto_gec', '0')
          },
          [anahtar, JSON.stringify(giris.session)],
        )
        const s = await b.newPage()
        const hatalar = []
        s.on('pageerror', (e) => hatalar.push(e.message))
        await s.goto(`${BASE}#/sahne/${o.id}`)
        await s.waitForTimeout(3500)
        await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', lobi: false, paket: 'Kadro', mod: oyun, adet: 6, zorluk: 'orta', sure: takim, t: Date.now() } }).eq('id', o.id)
        await s.waitForTimeout(3000)
        let biten = 0
        const bekleyenTakimsiz = takim ? TAKIMSIZ : 0
        bot = spawn('node', ['scripts/bot.mjs', '--oturum', o.id, '--n', String(n), '--takim', String(takim), '--takimsiz', String(bekleyenTakimsiz), '--basari', '0.6', '--gecikme', '1-4'], { cwd: KOK, stdio: ['ignore', 'pipe', 'ignore'] })
        bot.stdout.on('data', (d) => (biten += (String(d).match(/ cevap, /g) ?? []).length))
        for (let i = 0; i < 180 && biten < 1; i++) await bekle(500)
        await s.waitForTimeout(1500)
        const goster = s.getByRole('button', { name: 'Cevabı göster' })
        if (await goster.count()) await goster.first().click().catch(() => {})
        // Beceri aşaması olan oyunlarda atışlar bitsin; enerji ve puan yoklaması otursun
        await s.waitForTimeout(14000)
        const ilk = await s.evaluate(olc)
        await s.screenshot({ path: join(CIKTI, `${ad}.png`) })
        const eksik = []
        if (!ilk) eksik.push('sıralama kutusu ya da avatar şeridi yok')
        else {
          bot.kill()
          await s.waitForTimeout(4000)
          const m = await s.evaluate(olc)
          eksik.push(...new Set(m.sorunlar))
          if (m.kisi !== n || m.hucreSayisi !== n) eksik.push(`şeritteki kişi ${m.hucreSayisi}/${m.kisi}, kayıtlı ${n}`)
          if (m.adSayisi !== m.hucreSayisi) eksik.push(`şeritte avatar ${m.hucreSayisi}, ad ${m.adSayisi}`)
          if (m.enKucukPunto < 11) eksik.push(`şerit adı punto ${m.enKucukPunto}`)
          if (m.satir > 4 || m.seritBoy > 200) eksik.push(`şerit çok yüksek: ${m.satir} satır, ${m.seritBoy}px`)
          const beklenenIlk = n > 15 ? 10 : n
          if (m.ilk.length !== beklenenIlk) eksik.push(`ilk bölüm ${m.ilk.length} satır, beklenen ${beklenenIlk}`)
          if (m.son.length !== (n > 15 ? 5 : 0)) eksik.push(`son bölüm ${m.son.length} satır`)
          if (n > 15 && m.gizli !== n - 15) eksik.push(`gizli kişi ${m.gizli}, beklenen ${n - 15}`)
          const hepsi = [...m.ilk, ...m.son]
          for (let i = 1; i < hepsi.length; i++) if (hepsi[i].puan > hepsi[i - 1].puan) eksik.push(`sıra bozuk: ${hepsi[i - 1].ad} ${hepsi[i - 1].puan} < ${hepsi[i].ad} ${hepsi[i].puan}`)
          if (!hepsi.some((h) => h.puan > 0)) eksik.push('hiç puan görünmüyor')
          if (m.panelTasiyor) eksik.push('sıralama kutusunun içeriği sığmıyor')
          if (m.sahneTasiyor) eksik.push('sahne şeride ya da kutuya taşıyor')
          if (takim) {
            if (m.takimlar.length !== takim) eksik.push(`takım bloğu ${m.takimlar.length}, beklenen ${takim}`)
            for (const t of m.takimlar) {
              const toplam = m.hucreler.filter((h) => h.takim === t.no).reduce((a, h) => a + h.enerji, 0)
              if (toplam !== t.toplam) eksik.push(`takım ${t.no}: kutuda ${t.toplam}, şeritte ${toplam}`)
            }
          } else if (m.takimlar.length) eksik.push('bireysel oyunda takım bloğu var')
          ilk.seritBoy = m.seritBoy
          ilk.satir = m.satir
          ilk.panelGenislik = m.panelGenislik
        }
        eksik.push(...hatalar)
        sonuclar.push({ ad, gecti: eksik.length === 0, seritBoy: ilk?.seritBoy, satir: ilk?.satir, eksik: eksik.slice(0, 30) })
        console.log(eksik.length ? 'KALDI' : 'GEÇTİ', ad, ilk ? `şerit ${ilk.seritBoy}px (${ilk.satir} satır), kutu ${ilk.panelGenislik}px` : '', eksik.slice(0, 6).join(' | '), eksik.length > 6 ? `(+${eksik.length - 6})` : '')
        bot.kill()
        await b.close()
        await temizle().catch(() => {})
      }
  } finally {
    bot?.kill()
    writeFileSync(join(CIKTI, `rapor-${SAYILAR.join('-')}.json`), JSON.stringify(sonuclar, null, 2))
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
