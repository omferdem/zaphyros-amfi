#!/usr/bin/env node
// Art arda oyun tanı denemesi (v0.84): aynı oturumda 3 oyun peş peşe oynanır; her oyunda perdenin, kumandanın ve telefonların
// istekleri uç nokta bazında sayılır, perdenin açık zamanlayıcı, Realtime kanalı, bellek ve DOM düğümü sayısı ölçülür.
// Amaç: ikinci oyunda yük birikiyor mu? Küçük ölçektir (varsayılan 20 telefon), yük testi değildir ama canlı veritabanını
// kullanır: ders saati dışında, başka test çalışmıyorken ve hocanın onayıyla koşulur. Toplam süre en çok 5,5 dakika.
// Kullanım: node scripts/oyun-ardarda-testi.mjs --onayli [--n 20] [--oyunlar dart,nisan,dart] [--soru 2] [--etiket v0.84.0]
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

if (!process.argv.includes('--onayli')) {
  console.error('Bu deneme canlı veritabanını kullanır. Hocanın onayı olmadan koşulmaz (--onayli).')
  process.exit(2)
}
const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const N = Number(arg('n', 20))
const OYUNLAR = arg('oyunlar', 'dart,nisan,dart').split(',')
const SORU = Number(arg('soru', 2))
const BASE = arg('adres', 'https://zapedu.app/')
const EN_COK_MS = 5.5 * 60_000
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.84.0'), 'oyun-ardarda')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const DERS = 'Etkinlik: TEST-BOT Ardarda'

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}

/** Perde ve kumandada açık zamanlayıcıları sayar */
function zamanlayiciSayaci() {
  window.__aralik = new Set()
  const si = window.setInterval.bind(window)
  const ci = window.clearInterval.bind(window)
  window.setInterval = (...a) => {
    const id = si(...a)
    window.__aralik.add(id)
    return id
  }
  window.clearInterval = (id) => {
    window.__aralik.delete(id)
    return ci(id)
  }
}

function ogrenciRobotu() {
  window.__kayit = { atis: 0 }
  let sonSoru = null
  let atisBekliyor = false
  const rastgele = (a, b) => a + Math.random() * (b - a)
  setInterval(() => {
    const radyolar = [...document.querySelectorAll('[role="radiogroup"] [role="radio"], [role="radiogroup"] button')]
    const baslik = document.querySelector('[role="radiogroup"]')?.parentElement?.querySelector('h1')?.textContent
    if (radyolar.length && baslik && baslik !== sonSoru) {
      sonSoru = baslik
      setTimeout(() => {
        const l = [...document.querySelectorAll('[role="radiogroup"] [role="radio"], [role="radiogroup"] button')]
        const dogru = l.find((r) => r.textContent.includes('Doğru yanıt'))
        const sec = Math.random() < 0.65 && dogru ? dogru : l[Math.floor(Math.random() * l.length)]
        if (sec && !sec.disabled) sec.click()
      }, rastgele(1500, 9000))
    }
    const katman = document.querySelector('[data-denetim="hedef-nisan"], [data-denetim="nisan"]')
    if (katman && !atisBekliyor) {
      atisBekliyor = true
      setTimeout(() => {
        const k = document.querySelector('[data-denetim="hedef-nisan"], [data-denetim="nisan"]')
        if (k?.dataset.denetim === 'hedef-nisan') {
          ;[...k.querySelectorAll('button')].at(-1)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
          window.__kayit.atis++
        } else if (k) {
          const alan = k.querySelector('[data-denetim="durbun"]')
          const r = alan.getBoundingClientRect()
          const o = { bubbles: true, pointerId: 1, clientX: r.x + r.width / 2 + rastgele(-20, 20), clientY: r.y + r.height / 2 }
          alan.dispatchEvent(new PointerEvent('pointerdown', o))
          setTimeout(() => {
            alan.dispatchEvent(new PointerEvent('pointerup', o))
            window.__kayit.atis++
          }, 450)
        }
        setTimeout(() => (atisBekliyor = false), 1500)
      }, rastgele(800, 5000))
    }
  }, 400)
}

const istekler = []
const kanallar = { perde: new Set(), kumanda: new Set() }
let dur = null
const tarayicilar = []
const durdur = (neden) => {
  if (dur) return
  dur = neden
  log('DURDURULUYOR:', neden)
  for (const t of tarayicilar) void t.close().catch(() => {})
}

function izle(sayfa, kim) {
  const yol = (r) => r.url().split('/rest/v1/')[1].split('?')[0]
  sayfa.on('requestfinished', async (r) => {
    if (!r.url().includes('/rest/v1/') || r.method() === 'OPTIONS') return
    const y = await r.response().catch(() => null)
    const kod = y?.status() ?? 0
    const govde = kod >= 500 ? await y.text().catch(() => '') : ''
    istekler.push({ t: Date.now(), kim, yol: yol(r), kod, ms: r.timing().responseEnd, zaman: /57014|PGRST003|timeout/i.test(govde) })
  })
  sayfa.on('requestfailed', (r) => {
    if (dur || !r.url().includes('/rest/v1/') || r.method() === 'OPTIONS') return
    const neden = r.failure()?.errorText ?? ''
    if (/ERR_ABORTED/.test(neden)) return
    istekler.push({ t: Date.now(), kim, yol: yol(r), kod: 0, ms: 0, zaman: /TIMED_OUT/.test(neden) })
  })
  if (kanallar[kim])
    sayfa.on('websocket', (ws) => {
      if (!ws.url().includes('/realtime/')) return
      ws.on('framesent', (c) => {
        const m = typeof c.payload === 'string' ? c.payload : ''
        const t = m.match(/"(realtime:[^"]+)"/)?.[1]
        if (!t) return
        if (/phx_join/.test(m)) kanallar[kim].add(t)
        else if (/phx_leave/.test(m)) kanallar[kim].delete(t)
      })
    })
}

const yuzdelik = (l, p) => (l.length ? Math.round([...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor((p / 100) * l.length))]) : null)
function ozet(bas, son, kim) {
  const i = istekler.filter((x) => x.t >= bas && x.t < son && x.kim === kim)
  const sn = Math.max(1, (son - bas) / 1000)
  const yollar = Object.entries(i.reduce((a, x) => ((a[x.yol] ??= []).push(x.ms), a), {}))
    .map(([y, l]) => [y.replace('rpc/', ''), l.length, yuzdelik(l, 95)])
    .sort((a, b) => b[1] - a[1])
  return { istek: i.length, saniyede: Math.round((i.length / sn) * 100) / 100, hata: i.filter((x) => x.kod >= 400 || x.kod === 0).length, yollar: yollar.slice(0, 12) }
}

async function durumOlc(sayfa, kim) {
  const d = await sayfa
    .evaluate(() => ({ zamanlayici: window.__aralik?.size ?? null, dom: document.getElementsByTagName('*').length, bellekMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }))
    .catch(() => ({}))
  return { ...d, kanal: kanallar[kim]?.size ?? null }
}

const rapor = { adres: BASE, n: N, oyunlar: OYUNLAR, basladi: new Date().toISOString(), durduruldu: null, oyunSonuclari: [] }

async function main() {
  const giris = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE }))
  await temizle()
  const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: '__etkinlik_ardarda', donem: '__etkinlik' }).select('id, subject_id').single())
  const sorular = Array.from({ length: SORU + 2 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Yük sorusu ${i + 1}: hangisi doğru?`, dogru: 'Doğru yanıt', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 20, ek: { paket: 'Yuk' }, olusturuldu: new Date(Date.now() + i).toISOString() }))
  tamam(await hoca.from('questions').insert(sorular).select('id'))
  const o = tamam(await hoca.from('sessions').insert({ course_id: ders.id, yoklama_acik: false }).select('id').single())
  const SID = o.id
  const kumandaAnahtari = tamam(await hoca.rpc('kumanda_anahtari', { p_session: SID }))

  const baslat = async (args = []) => {
    const t = await chromium.launch({ args })
    tarayicilar.push(t)
    return t
  }
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const perdeB = await baslat()
  const pb = await perdeB.newContext({ viewport: { width: 1280, height: 720 } })
  await pb.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
  await pb.addInitScript(zamanlayiciSayaci)
  const perde = await pb.newPage()
  izle(perde, 'perde')
  const hatalar = []
  perde.on('pageerror', (e) => hatalar.push(e.message))
  await perde.goto(`${BASE}#/sahne/${SID}`)

  // Hocanın telefondan açtığı kumanda (ayrı bağlam: perdenin olayları ona ulaşmaz)
  const kb = await (await baslat()).newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await kb.addInitScript(zamanlayiciSayaci)
  const kumanda = await kb.newPage()
  izle(kumanda, 'kumanda')
  kumanda.on('pageerror', (e) => hatalar.push(e.message))
  await kumanda.goto(`${BASE}#/kumanda?s=${SID}&k=${encodeURIComponent(kumandaAnahtari)}`)

  const telefonTarayicilari = []
  for (let i = 0; i < 2; i++) telefonTarayicilari.push(await baslat(['--disable-gpu', '--disable-dev-shm-usage', '--mute-audio']))
  const sureSiniri = setTimeout(() => durdur('5,5 dakikalık süre sınırı'), EN_COK_MS)
  let kotu = 0
  const nobetci = setInterval(async () => {
    const t = Date.now()
    const yanit = await Promise.race([anon.rpc('saglik'), bekle(4000).then(() => ({ error: new Error('yanıt yok') }))])
    kotu = yanit.error || Date.now() - t > 2500 ? kotu + 1 : 0
    if (kotu >= 2) durdur('sunucu yavaş ya da yanıtsız')
    const son = istekler.filter((x) => x.t > Date.now() - 15000)
    if (son.length > 40 && son.filter((x) => x.kod >= 500 || x.kod === 0).length > son.length * 0.05) durdur('hata oranı yüksek')
  }, 4000)

  const telefonlar = []
  for (let i = 0; i < N; i += 5) {
    await Promise.all(
      Array.from({ length: Math.min(5, N - i) }, async (_, j) => {
        const no = i + j + 1
        const cihaz = `ardarda-telefon-${String(no).padStart(3, '0')}`
        const { data: ad, error } = await anon.rpc('takma_ad_al', { p_session: SID, p_cihaz: cihaz, p_ad: `Bot ${no}` })
        if (error || ad?.hata) throw new Error(`katılamadı: ${error?.message ?? ad.hata}`)
        const b = await telefonTarayicilari[no % 2].newContext({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
        await b.route(/\.(webp|png|jpg|woff2?|mp3|ogg)(\?|$)/, (r) => r.abort())
        await b.addInitScript(([s, c, n, d]) => {
          localStorage.setItem('amfi_cihaz', c)
          localStorage.setItem(`amfi_takma_${s}`, `Bot ${n}`)
          localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: d }))
        }, [SID, cihaz, no, DERS])
        await b.addInitScript(ogrenciRobotu)
        const s = await b.newPage()
        izle(s, 'telefon')
        await s.goto(`${BASE}#/katil?s=${SID}`, { waitUntil: 'domcontentloaded' })
        telefonlar.push(s)
      }),
    )
    await bekle(800)
  }
  await bekle(8000)
  rapor.baslangic = { perde: await durumOlc(perde, 'perde'), kumanda: await durumOlc(kumanda, 'kumanda') }
  log('başlangıç', JSON.stringify(rapor.baslangic))

  for (let g = 0; g < OYUNLAR.length && !dur; g++) {
    const oyun = OYUNLAR[g]
    const t0 = Date.now()
    log(`oyun ${g + 1}/${OYUNLAR.length}: ${oyun}`)
    tamam(await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Yuk', mod: oyun, adet: SORU, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } }).eq('id', SID).select('id'))
    const basla = perde.getByRole('button', { name: /Başlat/ }).first()
    if (!(await basla.waitFor({ timeout: 30000 }).then(() => true, () => false))) {
      durdur('perdede lobi açılmadı')
      break
    }
    await bekle(2000)
    await basla.click()
    const t1 = Date.now()
    const acilan = new Set()
    let imza = ''
    let sonDegisim = Date.now()
    let sonuc = 'bitti'
    while (!dur) {
      await bekle(2000)
      const { data: s } = await hoca.from('sessions').select('aktif_adim, soru_durum').eq('id', SID).maybeSingle()
      if (!s) continue
      const yeni = `${s.aktif_adim}|${s.soru_durum}`
      if (yeni !== imza) {
        imza = yeni
        sonDegisim = Date.now()
        if (s.aktif_adim) acilan.add(s.aktif_adim)
      }
      if (acilan.size >= SORU && s.soru_durum === 'sonuc' && Date.now() - sonDegisim > 17000) break
      if (Date.now() - sonDegisim > 60000) {
        sonuc = `takıldı: soru ${acilan.size}/${SORU}`
        break
      }
    }
    const t2 = Date.now()
    const olcum = { perde: await durumOlc(perde, 'perde'), kumanda: await durumOlc(kumanda, 'kumanda') }
    tamam(await hoca.from('sessions').update({ kumanda_istek: { tur: 'derse_don', t: Date.now() } }).eq('id', SID).select('id'))
    await bekle(8000)
    const t3 = Date.now()
    const bosta = { perde: await durumOlc(perde, 'perde'), kumanda: await durumOlc(kumanda, 'kumanda') }
    const satir = { no: g + 1, oyun, sonuc, oyunSaniye: Math.round((t2 - t1) / 1000), oyundaOlcum: olcum, dersedonduktenSonra: bosta, perde: ozet(t1, t2, 'perde'), kumanda: ozet(t1, t2, 'kumanda'), telefon: ozet(t1, t2, 'telefon'), boslukPerde: ozet(t2 + 8000, t3 + 0, 'perde'), dersedonSonrasiPerde: ozet(t2, t3, 'perde'), dersedonSonrasiKumanda: ozet(t2, t3, 'kumanda') }
    rapor.oyunSonuclari.push(satir)
    log(`OYUN ${g + 1}`, JSON.stringify({ sonuc, perdeSn: satir.perde.saniyede, kumandaSn: satir.kumanda.saniyede, telefonSn: satir.telefon.saniyede, perde: olcum.perde, kumanda: olcum.kumanda, dersedonPerdeSn: satir.dersedonSonrasiPerde.saniyede }))
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
    await perde.screenshot({ path: join(CIKTI, `perde-${g + 1}.png`) }).catch(() => {})
    if (sonuc !== 'bitti') durdur(`oyun ${g + 1} ${sonuc}`)
    await bekle(2000)
  }
  clearTimeout(sureSiniri)
  clearInterval(nobetci)
  rapor.sayfaHatalari = [...new Set(hatalar)].slice(0, 10)
}

main()
  .catch((e) => {
    rapor.durduruldu ??= e.message
    log('HATA', e.message)
  })
  .finally(async () => {
    rapor.durduruldu ??= dur
    await Promise.all(tarayicilar.map((t) => t.close().catch(() => {})))
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
    await temizle().catch((e) => log('temizlik hatası', e.message))
    log('BİTTİ', rapor.durduruldu ?? 'tamamlandı')
    process.exit(0)
  })
