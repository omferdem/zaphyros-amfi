#!/usr/bin/env node
// Kadro şeridi kabul testi: her oyunda, 1280x720 perdede, her öğrenci okunur biçimde görünüyor mu?
// Denetlenenler: ad puntosu (en az 14 px), taşma ve üst üste binme, örtülme, kişi sayısı (72 üstünde bir sayfa turunda
// herkes), puana göre sıra, takım toplamı ve ortalaması, sahnede 10 px altında ad kalmaması, panel ile şeridin aynı
// kimliği göstermesi.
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

/** Perdedeki şeridin o anki hâli */
const olc = () => {
  const kutu = (e) => e.getBoundingClientRect()
  const serit = document.querySelector('[data-denetim="kadro"]')
  if (!serit) return null
  const sutunlar = [...serit.querySelectorAll('[data-kadro-sutun]')].map((s) => ({
    anahtar: s.getAttribute('data-kadro-sutun'),
    toplam: Number(s.getAttribute('data-toplam')),
    ort: Number(s.getAttribute('data-ort')),
    uye: Number(s.getAttribute('data-uye')),
    hucreler: [...s.querySelectorAll('[data-kadro-hucre]')].map((h) => ({
      ad: h.getAttribute('title').split(':')[0],
      enerji: Number(h.getAttribute('data-enerji')),
      puan: Number(h.getAttribute('data-puan')),
      sira: h.getAttribute('data-sira') === '' ? null : Number(h.getAttribute('data-sira')),
      kimlik: h.querySelector('[data-kimlik]')?.getAttribute('data-kimlik') ?? null,
    })),
  }))
  const sorunlar = []
  for (const p of serit.querySelectorAll('[data-kadro-sutun] > p')) if (p.scrollWidth > p.clientWidth + 0.5) sorunlar.push(`taşan başlık: ${p.textContent}`)
  const hucreler = [...serit.querySelectorAll('[data-kadro-hucre]')]
  for (const h of hucreler) {
    const ad = h.querySelector('[data-kadro-ad]')
    const punto = parseFloat(getComputedStyle(ad).fontSize)
    if (punto < 14) sorunlar.push(`punto ${punto}: ${ad.textContent}`)
    if (ad.scrollWidth > ad.clientWidth + 0.5) sorunlar.push(`taşan ad: ${ad.textContent} (${ad.scrollWidth}>${ad.clientWidth})`)
    if (h.scrollWidth > h.clientWidth + 0.5) sorunlar.push(`taşan hücre: ${ad.textContent}`)
    const r = kutu(ad)
    if (r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || r.width < 4) sorunlar.push(`ekran dışı ya da boş: ${ad.textContent}`)
    const ust = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    if (!ust || !h.contains(ust)) sorunlar.push(`örtülü: ${ad.textContent} <- ${ust?.getAttribute('data-denetim') ?? ust?.className?.toString().slice(0, 60)}`)
  }
  const kutular = hucreler.map(kutu)
  for (let i = 0; i < kutular.length; i++)
    for (let j = i + 1; j < kutular.length; j++) {
      const a = kutular[i]
      const b = kutular[j]
      if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) sorunlar.push(`üst üste: ${i} ve ${j}`)
    }
  // Sahnede (şerit ve panel dışında) okunamayacak kadar küçük ad kalmasın
  const adlar = new Set(hucreler.map((h) => h.getAttribute('title').split(':')[0]))
  const sahneKucuk = []
  for (const e of document.querySelectorAll('.perde-alan *')) {
    if (e.closest('[data-denetim="kadro"], [data-denetim="enerji"], .sr-only') || e.children.length) continue
    const metin = e.textContent.trim()
    if (!adlar.has(metin)) continue
    const r = kutu(e)
    if (!r.width || !r.height) continue
    const olcek = e instanceof SVGElement ? r.height / Math.max(1, e.getBBox?.().height || r.height) : 1
    const punto = parseFloat(getComputedStyle(e).fontSize) * olcek
    if (punto < 10) sahneKucuk.push(`${metin} ${punto.toFixed(1)}px`)
  }
  const kimlikler = new Map(sutunlar.flatMap((s) => s.hucreler.map((h) => [h.ad, h.kimlik])))
  const panelUyusmaz = [...document.querySelectorAll('[data-denetim="enerji"] li')]
    .map((li) => ({ ad: li.querySelector('span.truncate')?.textContent, k: li.querySelector('[data-kimlik]')?.getAttribute('data-kimlik') }))
    .filter((x) => kimlikler.has(x.ad) && kimlikler.get(x.ad) !== x.k)
    .map((x) => x.ad)
  const seritKutu = kutu(serit)
  const sahne = document.querySelector('.perde-alan[data-sahne="oyun"]')
  return {
    kisi: Number(serit.getAttribute('data-kadro-kisi')),
    sayfa: Number(serit.getAttribute('data-kadro-sayfa')),
    boy: Math.round(seritKutu.height),
    sahneTasiyor: sahne ? kutu(sahne).bottom > seritKutu.top + 1 : false,
    sutunlar,
    sorunlar,
    sahneKucuk,
    panelUyusmaz,
    rozet: document.querySelectorAll('.perde-alan [data-kimlik]').length,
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
        await sb.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Kadro', mod: oyun, adet: 6, zorluk: 'orta', sure: takim, t: Date.now() } }).eq('id', o.id)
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
        const gorulen = new Map()
        let sorunlar = []
        let sahneKucuk = []
        let panelUyusmaz = []
        if (!ilk) eksik.push('kadro şeridi yok')
        else {
          bot.kill()
          await s.waitForTimeout(4000)
          const sayfa = ilk.sayfa
          // Tur sırasında veri değişirse (geç gelen yanıt) toplamlar karşılaştırılamaz: tur baştan alınır
          let imza = null
          let basaDonus = 0
          for (let p = 0; p < sayfa; p++) {
            const m = await s.evaluate(olc)
            const yeni = m.sutunlar.map((x) => `${x.anahtar}:${x.toplam}:${x.uye}`).join(' ')
            if (imza !== null && yeni !== imza && basaDonus < 2) {
              basaDonus++
              gorulen.clear()
              imza = null
              p = -1
              await s.waitForTimeout(5000)
              continue
            }
            imza = yeni
            sorunlar.push(...m.sorunlar)
            sahneKucuk.push(...m.sahneKucuk)
            panelUyusmaz.push(...m.panelUyusmaz)
            for (const sutun of m.sutunlar) {
              // Her sütunda sıra: puan yukarıdan aşağıya azalır, genel sıra numarası artar
              for (let i = 1; i < sutun.hucreler.length; i++) {
                const [u, a] = [sutun.hucreler[i - 1], sutun.hucreler[i]]
                if (a.puan > u.puan || (a.sira !== null && u.sira !== null && a.puan < u.puan && a.sira < u.sira)) eksik.push(`sıra bozuk (${sutun.anahtar}): ${u.ad} ${u.puan} < ${a.ad} ${a.puan}`)
              }
              const k = gorulen.get(sutun.anahtar) ?? { sutun, kisiler: new Map() }
              k.sutun = sutun
              for (const h of sutun.hucreler) k.kisiler.set(h.ad, h)
              gorulen.set(sutun.anahtar, k)
            }
            if (p < sayfa - 1) await s.waitForTimeout(5000)
          }
          const toplamGorulen = [...gorulen.values()].reduce((a, x) => a + x.kisiler.size, 0)
          if (toplamGorulen !== n) eksik.push(`görünen kişi ${toplamGorulen}, kayıtlı ${n}`)
          if (ilk.kisi !== n) eksik.push(`şeritteki kişi sayısı ${ilk.kisi}`)
          if (n <= 72 && sayfa !== 1) eksik.push(`${n} kişide sayfalama açıldı (${sayfa})`)
          for (const { sutun, kisiler } of gorulen.values()) {
            const toplam = [...kisiler.values()].reduce((a, h) => a + h.enerji, 0)
            if (kisiler.size !== sutun.uye) eksik.push(`sütun ${sutun.anahtar}: ${kisiler.size} görüldü, ${sutun.uye} üye`)
            if (toplam !== sutun.toplam) eksik.push(`sütun ${sutun.anahtar}: toplam ${sutun.toplam}, hücreler ${toplam}`)
            if (sutun.uye && Math.round(sutun.toplam / sutun.uye) !== sutun.ort) eksik.push(`sütun ${sutun.anahtar}: ortalama ${sutun.ort}`)
          }
          if (![...gorulen.values()].some((x) => [...x.kisiler.values()].some((h) => h.puan > 0))) eksik.push('hiç puan görünmüyor')
          if (bekleyenTakimsiz && gorulen.get('takimsiz')?.kisiler.size !== bekleyenTakimsiz) eksik.push('takımsız sütunu eksik')
          if (ilk.sahneTasiyor) eksik.push('sahne şeridin altına taşıyor')
        }
        eksik.push(...new Set(sorunlar).values())
        eksik.push(...[...new Set(sahneKucuk)].map((x) => `sahnede küçük ad: ${x}`))
        eksik.push(...[...new Set(panelUyusmaz)].map((x) => `panelde farklı kimlik: ${x}`))
        eksik.push(...hatalar)
        sonuclar.push({ ad, gecti: eksik.length === 0, boy: ilk?.boy, sayfa: ilk?.sayfa, rozet: ilk?.rozet, eksik: eksik.slice(0, 30) })
        console.log(eksik.length ? 'KALDI' : 'GEÇTİ', ad, ilk ? `şerit ${ilk.boy}px, ${ilk.sayfa} sayfa, sahne rozeti ${ilk.rozet}` : '', eksik.slice(0, 6).join(' | '), eksik.length > 6 ? `(+${eksik.length - 6})` : '')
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
