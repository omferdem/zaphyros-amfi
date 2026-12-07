#!/usr/bin/env node
// Ejderha atış provası (v0.96.1): RPC ile 20 bot oynar (tarayıcısız), tek perde tarayıcısı ekran görüntüsü alır.
// Amaç: (1) botlar yeni beceri_baslat/beceri_at imzasıyla gerçekten atıyor mu, (2) atışlar farklı noktalara düşüyor mu,
// (3) perde okları soru sonucu açılınca hemen değil, atışlar kaydedilince atıyor mu (ekran görüntüleri), (4) otomatik atışlar dağılıyor mu.
// Canlı veritabanını kullanır: ders saati dışında ve hocanın onayıyla. Kullanım: node scripts/ejderha-atis-provasi.mjs --onayli [--n 20] [--soru 3] [--etiket v0.96.1]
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
const N = Math.min(20, Number(arg('n', 20)))
const SORU = Number(arg('soru', 3))
const BASE = arg('adres', 'https://zapedu.app/')
const CIKTI = join(KOK, 'denetim', arg('etiket', 'v0.96.1'), 'ejderha-atis')
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const rastgele = (a, b) => a + Math.random() * (b - a)
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const hoca = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const anon = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })
const DERS = 'TEST-BOT Ejderha Atis'
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}
async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').eq('ad', DERS)
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
}

const rapor = { adres: BASE, n: N, soru: SORU, basladi: new Date().toISOString(), sorular: [], hatalar: [] }
let dur = false
let tarayici
const zamanSiniri = setTimeout(() => {
  log('5 dakikalık süre sınırı doldu')
  dur = true
}, 5 * 60_000)

async function main() {
  const giris = tamam(await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE }))
  await temizle()
  const ders = tamam(await hoca.from('courses').insert({ ad: DERS, kod: '__etkinlik_ejderha', donem: '__etkinlik' }).select('id, subject_id').single())
  const sorular = Array.from({ length: SORU + 2 }, (_, i) => ({ subject_id: ders.subject_id, soru: `Atış sorusu ${i + 1}: hangisi doğru?`, dogru: 'Doğru yanıt', yanlislar: ['Bir', 'İki', 'Üç'], sure_sn: 20, ek: { paket: 'Yuk' }, olusturuldu: new Date(Date.now() + i).toISOString() }))
  tamam(await hoca.from('questions').insert(sorular).select('id'))
  const SID = tamam(await hoca.from('sessions').insert({ course_id: ders.id, yoklama_acik: false }).select('id').single()).id

  const botlar = []
  for (let i = 1; i <= N; i++) {
    const cihaz = `ejatis-bot-${String(i).padStart(3, '0')}`
    const ad = tamam(await anon.rpc('takma_ad_al', { p_session: SID, p_cihaz: cihaz, p_ad: `Bot ${i}` }))
    if (ad?.hata) throw new Error(`katılamadı: ${ad.hata}`)
    botlar.push({ cihaz, i })
  }
  log(`${N} bot katıldı`)

  tarayici = await chromium.launch()
  const anahtar = `sb-${new URL(AYAR.supabaseUrl).hostname.split('.')[0]}-auth-token`
  const ctx = await tarayici.newContext({ viewport: { width: 1280, height: 720 } })
  await ctx.addInitScript(([k, v]) => localStorage.setItem(k, v), [anahtar, JSON.stringify(giris.session)])
  const perde = await ctx.newPage()
  perde.on('pageerror', (e) => rapor.hatalar.push(e.message))
  await perde.goto(`${BASE}#/sahne/${SID}`)
  await bekle(5000)

  tamam(await hoca.from('sessions').update({ kumanda_istek: { tur: 'kahoot', paket: 'Yuk', mod: 'ejderha', adet: SORU, zorluk: 'orta', sure: 0, lobi: true, t: Date.now() } }).eq('id', SID).select('id'))
  const basla = perde.getByRole('button', { name: /Başlat/ }).first()
  if (!(await basla.waitFor({ timeout: 30000 }).then(() => true, () => false))) throw new Error('perdede lobi açılmadı')
  await bekle(1500)
  await basla.click()

  const cevaplanan = new Set()
  const atilan = new Set()
  const sonucAni = new Map()
  const gorulen = new Set()
  let sonDegisim = Date.now()
  let imza = ''
  while (!dur) {
    await bekle(1500)
    const d = (await anon.rpc('ders_durumu', { p_session: SID })).data
    const adim = d?.adim
    if (d?.bitti) break
    const yeni = `${adim?.id}|${adim?.soru_durum}`
    if (yeni !== imza) {
      imza = yeni
      sonDegisim = Date.now()
    }
    if (Date.now() - sonDegisim > 90_000) {
      // Oyun erken bitmiş olabilir (ejderha öldü, roket podyumu doldu): en az bir soru görüldüyse bu hata sayılmaz
      if (gorulen.size > 0) {
        rapor.erkenBitis = true
        break
      }
      throw new Error('oyun takıldı')
    }
    if (adim?.tur === 'soru' && adim.soru_durum === 'acik' && !cevaplanan.has(adim.id)) {
      cevaplanan.add(adim.id)
      gorulen.add(adim.id)
      const dr = await anon.rpc('test_dogru_index', { p_session: SID })
      rapor.dogruYanit = JSON.stringify(dr.data ?? dr.error)
      const dogru = dr.data?.dogru_index
      for (const b of botlar) {
        const secim = Math.random() < 0.75 && typeof dogru === 'number' ? dogru : (dogru === 0 ? 1 : 0)
        setTimeout(async () => {
          const r = await anon.rpc('cevap_ver', { p_session: SID, p_cihaz: b.cihaz, p_secim: secim })
          const k = r.error?.message ?? r.data?.hata ?? 'ok'
          rapor.cevap = rapor.cevap ?? {}
          rapor.cevap[k] = (rapor.cevap[k] ?? 0) + 1
        }, rastgele(1000, 5000))
      }
    }
    if (adim?.tur === 'soru' && adim.soru_durum === 'sonuc' && !atilan.has(adim.id)) {
      atilan.add(adim.id)
      const t0 = Date.now()
      sonucAni.set(adim.id, t0)
      const sira = atilan.size
      log(`soru ${sira} sonuç açıldı; botlar atıyor`)
      let atanlar = 0
      let otomatik = 0
      for (const b of botlar) {
        void (async () => {
          const bk = (await anon.rpc('beceri_baslat', { p_session: SID, p_cihaz: b.cihaz })).data
          if (!bk || bk.hata || bk.atildi || !bk.adim) {
            rapor.baslatHata = rapor.baslatHata ?? {}
            const k = bk?.hata ?? (bk?.atildi ? 'atildi' : 'bos')
            rapor.baslatHata[k] = (rapor.baslatHata[k] ?? 0) + 1
            return
          }
          const basladi = Date.now() - (bk.gecen_ms ?? 0)
          // her 5. bot hiç atmaz, her 6. bot süre dolunca otomatik atar, kalanı 0,8-9 sn'de kendi anında atar
          if (b.i % 5 === 0) return
          if (b.i % 6 === 0) {
            await bekle(12100)
            const r = (await anon.rpc('beceri_at', { p_session: SID, p_adim: bk.adim, p_cihaz: b.cihaz, p_ms: 12000, p_otomatik: true })).data
            if (r?.durum === 'tamam') otomatik++
            return
          }
          await bekle(rastgele(800, 9000))
          const r = (await anon.rpc('beceri_at', { p_session: SID, p_adim: bk.adim, p_cihaz: b.cihaz, p_ms: Math.min(12000, Date.now() - basladi), p_otomatik: false })).data
          if (r?.durum === 'tamam') atanlar++
          else rapor.hatalar.push(`beceri_at: ${JSON.stringify(r)}`)
        })()
      }
      // Perde ekran görüntüleri: atışlardan önce (oklar henüz yok), atışlar sürerken, bekleme bitince, oklar sonrası
      void (async () => {
        for (const sn of [2, 8, 14, 17, 20]) {
          await bekle(Math.max(0, t0 + sn * 1000 - Date.now()))
          await perde.screenshot({ path: join(CIKTI, `soru${sira}-t${String(sn).padStart(2, '0')}.png`) }).catch(() => {})
        }
        const veri = (await hoca.rpc('beceri_goster', { p_session: SID })).data
        const son = (veri?.oyuncular ?? []).map((o) => o.atis?.[sira - 1]).filter(Boolean)
        const bolgeler = {}
        for (const a of son) bolgeler[a.b] = (bolgeler[a.b] ?? 0) + 1
        const noktalar = new Set(son.map((a) => `${Number(a.x).toFixed(2)},${Number(a.y).toFixed(2)}`))
        rapor.sorular.push({ sira, kayit: son.length, otomatik: son.filter((a) => a.o).length, farkliNokta: noktalar.size, bolgeler, atanlar, otomatikBot: otomatik })
        log(`soru ${sira}:`, JSON.stringify(rapor.sorular.at(-1)))
      })()
    }
    if (gorulen.size >= SORU && atilan.size >= SORU && Date.now() - sonDegisim > 24_000) break
  }
  await bekle(3000)
  writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
}

main()
  .catch((e) => {
    rapor.durduruldu = e.message
    log('HATA', e.message)
  })
  .finally(async () => {
    clearTimeout(zamanSiniri)
    writeFileSync(join(CIKTI, 'rapor.json'), JSON.stringify(rapor, null, 2))
    await temizle().catch(() => {})
    await tarayici?.close().catch(() => {})
    log('BİTTİ', rapor.durduruldu ?? 'tamamlandı')
    process.exit(0)
  })
