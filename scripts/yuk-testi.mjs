#!/usr/bin/env node
// Yük testi (D1) ve bağlantı kopması testi (D2). Test hocasıyla TEST-BOT şubesi (200 uydurma öğrenci) kurar ve siler.
// Her bot kendi Supabase istemcisiyle (ayrı bağlantı): QR bileti al, numarayla yoklama (check_in), ders kanalına abone ol;
// sonra bir soru ve 120 sn boyunca durum sorgusu + cevap + yayın (broadcast) trafiği.
// Kullanım: node scripts/yuk-testi.mjs [--n 200] [--katilim-sn 15] [--trafik-sn 120] [--etiket v0.69]
import { createClient } from '@supabase/supabase-js'
import { chromium } from '@playwright/test'
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..')
const AYAR = JSON.parse(readFileSync(join(KOK, 'public', 'ayarlar.json'), 'utf8'))
const arg = (a, v) => {
  const i = process.argv.indexOf(`--${a}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : v
}
const N = Number(arg('n', 200))
const KATILIM = Number(arg('katilim-sn', 15)) * 1000
const TRAFIK = Number(arg('trafik-sn', 120)) * 1000
const ETIKET = arg('etiket', 'v0.69')
const CIKTI = join(KOK, 'denetim', ETIKET)
mkdirSync(CIKTI, { recursive: true })
const SIFRE = readFileSync(join(KOK, 'denetim', '.gizli-sifre'), 'utf8').trim()
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)
const yuzdelik = (l, p) => (l.length ? [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor((p / 100) * l.length))] : 0)
const ort = (l) => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0)

const yeniIstemci = () => createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } })
const hoca = yeniIstemci()

async function temizle() {
  const { data } = await hoca.from('courses').select('id, subject_id').like('ad', 'TEST-BOT Yuk%')
  for (const d of data ?? []) {
    await hoca.from('courses').delete().eq('id', d.id)
    await hoca.from('subjects').delete().eq('id', d.subject_id)
  }
  await hoca.from('terms').delete().eq('ad', 'TEST-YUK')
}

async function main() {
  const { error: g } = await hoca.auth.signInWithPassword({ email: 'gorsel-denetim@ornek.test', password: SIFRE })
  if (g) throw g
  await temizle()
  const { data: ders, error: e1 } = await hoca.from('courses').insert({ ad: 'TEST-BOT Yuk', donem: 'TEST-YUK' }).select('id, subject_id').single()
  if (e1) throw e1
  const { error: e2 } = await hoca.from('students').insert(Array.from({ length: N }, (_, i) => ({ course_id: ders.id, ogrenci_no: String(100000 + i), ad_soyad: `Bot Ogrenci${i}` })))
  if (e2) throw e2
  const { data: soru } = await hoca.from('questions').insert({ subject_id: ders.subject_id, soru: 'Yük sorusu?', dogru: 'Doğru', yanlislar: ['A', 'B', 'C'], sure_sn: 120 }).select('id').single()
  const { data: akis } = await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Yük akışı' }).select('id').single()
  const { data: adim } = await hoca.from('lesson_steps').insert({ lesson_id: akis.id, sira: 0, tur: 'soru', question_id: soru.id }).select('id').single()
  const { data: oturum } = await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis.id, baslik: 'Yük' }).select('id').single()
  const SID = oturum.id
  log('oturum', SID, 'bot', N)

  const olcum = { bilet: [], checkin: [], durum: [], cevap: [], hatalar: {}, kopan: 0, abone: 0, aboneHata: 0, mesaj: 0, biletTamam: 0, checkinTamam: 0, cevapTamam: 0 }
  const hata = (k) => (olcum.hatalar[k] = (olcum.hatalar[k] ?? 0) + 1)
  const olc = async (liste, is) => {
    const t = Date.now()
    const r = await is()
    liste.push(Date.now() - t)
    return r
  }
  let token = null
  let tokenAn = 0
  async function tazeToken() {
    if (Date.now() - tokenAn < 3000 && token) return token
    tokenAn = Date.now()
    const { data } = await hoca.rpc('qr_token', { p_session: SID })
    token = data?.token ?? token
    return token
  }
  await tazeToken()
  const tokenZamanlayici = setInterval(tazeToken, 3000)

  const botlar = Array.from({ length: N }, (_, i) => ({ i, cihaz: randomUUID(), sb: yeniIstemci() }))
  log('katılım başlıyor')
  const t0 = Date.now()
  await Promise.all(
    botlar.map(async (b) => {
      await bekle((b.i / N) * KATILIM)
      try {
        const { data: bilet, error } = await olc(olcum.bilet, () => b.sb.rpc('katilim_bileti', { p_session: SID, p_token: token, p_cihaz: b.cihaz }))
        if (error || !bilet?.bilet) return hata('bilet:' + (error?.code ?? bilet?.hata ?? '?'))
        olcum.biletTamam++
        const { data: c, error: e } = await olc(olcum.checkin, () => b.sb.rpc('check_in', { p_session: SID, p_bilet: bilet.bilet, p_cihaz: b.cihaz, p_ogrenci_no: String(100000 + b.i) }))
        if (e || c?.hata) return hata('check_in:' + (e?.code ?? c?.hata))
        olcum.checkinTamam++
      } catch (e) {
        hata('ag:' + e.message.slice(0, 40))
      }
    }),
  )
  const katilimSure = Date.now() - t0
  log('yoklama bitti', olcum.checkinTamam, '/', N, katilimSure, 'ms')
  log('kanallara abone olunuyor')
  await Promise.all(
    botlar.map(
      (b) =>
        new Promise((coz) => {
          let bitti = false
          const son = () => {
            if (!bitti) {
              bitti = true
              coz()
            }
          }
          b.kanal = b.sb
            .channel(`oturum:${SID}`)
            .on('broadcast', { event: '*' }, () => olcum.mesaj++)
            .subscribe((durum) => {
              if (durum === 'SUBSCRIBED') {
                olcum.abone++
                b.bagli = true
                son()
              } else if (durum === 'CHANNEL_ERROR' || durum === 'TIMED_OUT') {
                if (!b.bagli) olcum.aboneHata++
                else olcum.kopan++
                son()
              } else if (durum === 'CLOSED' && b.bagli && !b.kapaniyor) olcum.kopan++
            })
          setTimeout(son, 20000)
        }),
    ),
  )
  log('abone', olcum.abone, 'abone hatası', olcum.aboneHata)

  await hoca.from('sessions').update({ aktif_adim: adim.id, yoklama_acik: false }).eq('id', SID)
  const yayinci = hoca.channel(`oturum:${SID}`)
  await new Promise((r) => yayinci.subscribe((d) => d === 'SUBSCRIBED' && r()))
  let yayin = 0
  const yayinZ = setInterval(() => {
    yayin++
    void yayinci.send({ type: 'broadcast', event: 'oyun', payload: { n: yayin } })
  }, 2000)
  log('trafik', TRAFIK / 1000, 'sn')
  const bitis = Date.now() + TRAFIK
  await Promise.all(
    botlar.map(async (b) => {
      await bekle(Math.random() * 15000)
      try {
        const { data, error } = await olc(olcum.cevap, () => b.sb.rpc('cevap_ver', { p_session: SID, p_cihaz: b.cihaz, p_secim: b.i % 4 }))
        if (error || data?.hata) hata('cevap:' + (error?.code ?? data?.hata))
        else olcum.cevapTamam++
        while (Date.now() < bitis) {
          const r = await olc(olcum.durum, () => b.sb.rpc('ders_durumu', { p_session: SID }))
          if (r.error) hata('durum:' + (r.error.code ?? r.error.message.slice(0, 30)))
          await bekle(15000 + Math.random() * 5000)
        }
      } catch (e) {
        hata('ag:' + e.message.slice(0, 40))
      }
    }),
  )
  clearInterval(yayinZ)
  clearInterval(tokenZamanlayici)
  for (const b of botlar) {
    b.kapaniyor = true
    await b.sb.removeAllChannels()
  }
  await hoca.removeChannel(yayinci)

  const { count: yoklama } = await hoca.from('attendance').select('*', { count: 'exact', head: true }).eq('session_id', SID)
  const satir = (ad, l) => `| ${ad} | ${l.length} | ${ort(l)} | ${yuzdelik(l, 95)} | ${l.length ? Math.max(...l) : 0} |`
  const rapor = `# Yük testi (${new Date().toLocaleString('tr-TR')})

${N} bot tek bilgisayardan, ${KATILIM / 1000} saniyeye yayılmış katılım, ardından ${TRAFIK / 1000} saniye trafik (canlı Supabase Free projesi, TEST-BOT şubesi).

| Ölçüm | Sonuç |
|---|---|
| QR bileti | ${olcum.biletTamam} / ${N} |
| Yoklama (check_in) başarısı | ${olcum.checkinTamam} / ${N} (veritabanında ${yoklama} yoklama) |
| Katılım penceresi | ${(katilimSure / 1000).toFixed(1)} sn |
| Realtime aboneliği | ${olcum.abone} / ${N} (abone olamayan ${olcum.aboneHata}) |
| Kopan bağlantı | ${olcum.kopan} |
| Cevap | ${olcum.cevapTamam} / ${N} |
| Alınan broadcast mesajı | ${olcum.mesaj} (yayın ${yayin}) |

| İşlem | Adet | Ortalama ms | p95 ms | En yavaş ms |
|---|---|---|---|---|
${satir('katilim_bileti', olcum.bilet)}
${satir('check_in', olcum.checkin)}
${satir('cevap_ver', olcum.cevap)}
${satir('ders_durumu', olcum.durum)}

Hatalar: ${Object.keys(olcum.hatalar).length ? Object.entries(olcum.hatalar).map(([k, v]) => `${k} x${v}`).join(', ') : 'yok'}

Sınırlar: Free plan 200 eşzamanlı Realtime bağlantısı, ayda 2 milyon mesaj. Bu testte ${olcum.abone + 1} eşzamanlı bağlantı ve yaklaşık ${olcum.mesaj + yayin} mesaj kullanıldı. Gerçek derste hoca perdesi ve kumanda da bağlantı harcar; 200'e yakın sınıflarda pay kalmaz.
Testin sınırı: bütün botlar tek ağdan ve tek bilgisayardan bağlandı; amfi Wi-Fi'ı ölçülmedi.
`
  writeFileSync(join(CIKTI, 'YUK-TESTI.md'), rapor)
  console.log(rapor)

  // D2: bağlantı kopması. Öğrenci sayfası çevrimdışıyken adım değişir; çevrimiçi olunca yeni adıma geçmeli.
  log('kopma testi')
  const sunucu = spawn('npx', ['vite', 'preview', '--port', '4197', '--strictPort'], { cwd: KOK, shell: true, stdio: 'ignore' })
  const BASE = 'http://localhost:4197/'
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) break
    } catch {
      /* bekle */
    }
    await bekle(500)
  }
  const { data: akis2 } = await hoca.from('lessons').insert({ subject_id: ders.subject_id, ad: 'Kopma' }).select('id').single()
  const { data: s2 } = await hoca.from('questions').insert({ subject_id: ders.subject_id, soru: 'Ikinci adim sorusu?', dogru: 'Evet', yanlislar: ['Hayir'], sure_sn: 120 }).select('id').single()
  const { data: adim2 } = await hoca.from('lesson_steps').insert({ lesson_id: akis2.id, sira: 0, tur: 'soru', question_id: s2.id }).select('id').single()
  const { data: o2 } = await hoca.from('sessions').insert({ course_id: ders.id, lesson_id: akis2.id, baslik: 'Kopma', yoklama_acik: false }).select('id').single()
  const kodSayfa = await hoca.rpc('ders_kodu', { p_session: o2.id }).then((r) => r.data).catch(() => null)
  const tarayici = await chromium.launch()
  const baglam = await tarayici.newContext({ viewport: { width: 390, height: 844 } })
  await baglam.addInitScript(([s]) => {
    localStorage.setItem(`amfi_ders_${s}`, JSON.stringify({ ders: 'TEST-BOT Yuk' }))
    localStorage.setItem('amfi_son_oturum', JSON.stringify({ s, t: Date.now() }))
  }, [o2.id])
  const sayfa = await baglam.newPage()
  await sayfa.goto(`${BASE}#/katil?s=${o2.id}`)
  await sayfa.waitForTimeout(5000)
  await baglam.setOffline(true)
  await hoca.from('sessions').update({ aktif_adim: adim2.id }).eq('id', o2.id)
  await sayfa.waitForTimeout(6000)
  const cevrimdisiyken = await sayfa.getByText('Ikinci adim sorusu').count()
  await baglam.setOffline(false)
  const t1 = Date.now()
  let sure = null
  while (Date.now() - t1 < 40000) {
    if ((await sayfa.getByText('Ikinci adim sorusu').count()) || (await sayfa.getByText('Yarışmaya katıl').count())) {
      sure = Date.now() - t1
      break
    }
    await sayfa.waitForTimeout(500)
  }
  await sayfa.screenshot({ path: join(CIKTI, 'kopma-sonrasi.png') })
  const metin = (await sayfa.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200)
  const d2 = `# Bağlantı kopması testi\n\nÖğrenci sayfası çevrimdışıyken hoca soru adımına geçti. Çevrimdışıyken yeni adım görünüyor mu: ${cevrimdisiyken ? 'evet' : 'hayır'}.\nÇevrimiçi olunca yeni adıma dönüş: ${sure === null ? 'GELMEDİ (40 sn)' : (sure / 1000).toFixed(1) + ' sn'}.\nEkrandaki metin: ${metin}\n`
  writeFileSync(join(CIKTI, 'KOPMA.md'), d2)
  console.log(d2, kodSayfa ?? '')
  await tarayici.close()
  try {
    execSync(`taskkill /pid ${sunucu.pid} /T /F`, { stdio: 'ignore' })
  } catch {
    /* kapandı */
  }
  await temizle()
  process.exit(0)
}
main().catch(async (e) => {
  console.error(e)
  await temizle().catch(() => {})
  process.exit(2)
})
