#!/usr/bin/env node
// Gerçek ders test botu: açık bir TEST-BOT dersine N sanal öğrenci katar ve her soruya cevap verir.
// Gerçek RPC'leri (takma_ad_al, cevap_ver) anon anahtarla çağırır; hoca girişi ya da servis anahtarı gerekmez.
//
// Kullanım:
//   node scripts/bot.mjs --oturum <oturum-uuid> [--n 30] [--basari 0.6] [--gecikme 1-15]
//   node scripts/bot.mjs --kod 123456 [--n 30] ...
//   --takim 4   takım oyunları için botları 4 takıma böler (lobi açılıp takım sayısı ayarlanınca kendiliğinden seçer)
//
// Önce panelde adı "TEST-BOT" ile başlayan bir ders (şube) açıp dersi başlatın. Gerçek derslere cevap verilmez:
// doğru şıkkı veren test_dogru_index işlevi yalnızca TEST-BOT derslerinde çalışır.
// Başarı oranı: her bot, doğru şıkkı bu olasılıkla seçer; aksi hâlde rastgele yanlış şık seçer.

import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const AYAR = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'ayarlar.json'), 'utf8'))

function arg(ad, varsayilan) {
  const i = process.argv.indexOf(`--${ad}`)
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : varsayilan
}

const N = Math.max(1, Math.min(250, Number(arg('n', 30))))
const BASARI = Math.max(0, Math.min(1, Number(arg('basari', 0.6))))
const [GEC_MIN, GEC_MAX] = String(arg('gecikme', '1-15')).split('-').map(Number)
let oturum = arg('oturum', null)
const kod = arg('kod', null)
const TAKIM = Number(arg('takim', 0))
// Takımlı oyunda takım seçmeyen bot sayısı (listenin sonundakiler)
const TAKIMSIZ = Math.max(0, Number(arg('takimsiz', 0)))

const sb = createClient(AYAR.supabaseUrl, AYAR.supabaseKey, { auth: { persistSession: false } })

const ADLAR = [
  'Ayşe', 'Mehmet', 'Elif', 'Mustafa', 'Zeynep', 'Ahmet', 'Fatma', 'Ali', 'Hatice', 'Hasan', 'Emine', 'Hüseyin', 'Merve', 'İbrahim', 'Büşra', 'Yusuf',
  'Esra', 'Ömer', 'Kübra', 'Emre', 'Rabia', 'Burak', 'Seda', 'Kemal', 'Sena', 'Murat', 'Gül', 'Eren', 'Nur', 'Can', 'Derya', 'Selim', 'Tuğba', 'Fatih',
  'Selin', 'Furkan', 'Ece', 'Berkay', 'İrem', 'Onur', 'Dilara', 'Kaan', 'Yağmur', 'Baran', 'Ceren', 'Arda', 'Aslı', 'Tolga', 'Pınar', 'Volkan', 'Sibel',
  'Serkan', 'Gamze', 'Cem', 'Hilal', 'Barış', 'Nihal', 'Doğan', 'Leyla', 'Ufuk', 'Melek', 'Koray', 'Şeyma', 'Taner', 'Bahar', 'Yasin', 'Cansu', 'Sinan',
  'Nilay', 'Orhan', 'Songül', 'Alper', 'Gizem', 'Erdem', 'Hande', 'Mert', 'Tuba', 'Levent', 'Aylin', 'Okan', 'Özge', 'Rıza', 'Banu', 'Uğur',
]
const bot = Array.from({ length: N }, (_, i) => ({
  ad: i < ADLAR.length ? ADLAR[i] : `${ADLAR[i % ADLAR.length]} ${Math.floor(i / ADLAR.length) + 1}`,
  cihaz: randomUUID(),
  son: null,
  takimTamam: false,
}))

const bekle = (ms) => new Promise((r) => setTimeout(r, ms))
const rastgele = (a, b) => a + Math.random() * (b - a)
const log = (...a) => console.log(new Date().toLocaleTimeString('tr-TR'), ...a)

async function oturumBul() {
  if (oturum) return oturum
  if (!kod) throw new Error('--oturum ya da --kod verin')
  const { data, error } = await sb.rpc('kodla_katil', { p_kod: kod, p_cihaz: randomUUID() })
  if (error || !data?.oturum) throw new Error(`kod çözülemedi: ${error?.message ?? data?.hata}`)
  return data.oturum
}

async function katil() {
  let tamam = 0
  for (let i = 0; i < bot.length; i += 10) {
    await Promise.all(
      bot.slice(i, i + 10).map(async (b) => {
        const { data, error } = await sb.rpc('takma_ad_al', { p_session: oturum, p_cihaz: b.cihaz, p_ad: b.ad })
        if (error || data?.hata) log('katılamadı:', b.ad, error?.message ?? data?.hata)
        else tamam++
      }),
    )
  }
  log(`${tamam}/${N} sanal öğrenci katıldı`)
  if (tamam === 0) throw new Error('hiçbiri katılamadı (oturum bitti mi?)')
}

let takimKuruldu = 0
const takimDurumu = async (b) => (await sb.rpc('takim_durumum', { p_session: oturum, p_cihaz: b.cihaz })).data ?? {}
/** Takımı olan bot yeniden seçmez. Oyun değişince üyelikler hep birlikte silinir; bu yüzden önce yalnız ilk bota bakılır. */
async function takimlariKur() {
  if (!TAKIM) return
  const sececek = bot.slice(0, Math.max(0, bot.length - TAKIMSIZ))
  if (sececek.length === 0) return
  const ilk = await takimDurumu(sececek[0])
  if (!ilk.sayi) return
  if (!ilk.takim) sececek.forEach((b) => (b.takimTamam = false))
  const bekleyen = sececek.filter((b) => !b.takimTamam)
  if (bekleyen.length === 0) return
  let hata = null
  for (let i = 0; i < bekleyen.length; i += 10) {
    await Promise.all(
      bekleyen.slice(i, i + 10).map(async (b) => {
        if ((await takimDurumu(b)).takim) {
          b.takimTamam = true
          return
        }
        const k = bot.indexOf(b) % TAKIM + 1
        const { data, error } = await sb.rpc('takim_sec', { p_session: oturum, p_cihaz: b.cihaz, p_takim: k })
        if (error || data?.hata) hata = error?.message ?? data?.hata
        else b.takimTamam = true
      }),
    )
  }
  const tamam = sececek.filter((b) => b.takimTamam).length
  if (tamam !== takimKuruldu) {
    takimKuruldu = tamam
    log(`takım seçimi: ${tamam}/${sececek.length}` + (hata && tamam < sececek.length ? ` (bekleniyor: ${hata})` : ''))
  }
}

let uyarildi = false
async function soruyuOyna(adim, kalanMs) {
  // Doğru şık: yalnızca TEST-BOT derslerinde sorgulanabilir
  const { data } = await sb.rpc('test_dogru_index', { p_session: oturum })
  const dogru = typeof data?.dogru_index === 'number' ? data.dogru_index : null
  if (dogru === null && !uyarildi) {
    uyarildi = true
    log('UYARI: doğru şık alınamadı (' + (data?.hata ?? 'hata') + '); botlar rastgele cevap verecek, başarı oranı tutmaz. Ders adı TEST-BOT ile başlamalı ve 0047 uygulanmış olmalı.')
  }
  const secenekSayisi = adim.secenekler?.length ?? 4
  const elenen = new Set(adim.elenen ?? [])
  const sonuc = { cevap: 0, dogru: 0, hata: 0 }
  const enGec = Math.max(500, kalanMs - 1200)
  const isler = bot.map(async (b) => {
    const gec = Math.min(enGec, rastgele(GEC_MIN, GEC_MAX) * 1000)
    await bekle(gec)
    let secim
    const bilir = dogru !== null && Math.random() < BASARI
    if (bilir) secim = dogru
    else {
      const adaylar = Array.from({ length: secenekSayisi }, (_, i) => i).filter((i) => i !== dogru && !elenen.has(i))
      secim = adaylar[Math.floor(Math.random() * adaylar.length)] ?? 0
    }
    const { data: r, error } = await sb.rpc('cevap_ver', { p_session: oturum, p_cihaz: b.cihaz, p_secim: secim })
    if (error || r?.hata) {
      sonuc.hata++
      sonuc.neden = error?.message ?? r?.hata
    }
    else {
      sonuc.cevap++
      if (secim === dogru) sonuc.dogru++
    }
  })
  await Promise.all(isler)
  log(`soru "${String(adim.soru ?? '').slice(0, 50)}": ${sonuc.cevap} cevap, ${sonuc.dogru} doğru, ${sonuc.hata} hata${sonuc.neden ? ` (${sonuc.neden})` : ''}`)
}

/** Beceri aşaması olan oyunlarda (Hedefi Vur) her bot rastgele bir anda atış yapar; hakkı olmayan ya da oyun başka ise geçer. */
async function beceriOyna() {
  let atis = 0
  let puan = 0
  await Promise.all(
    bot.map(async (b) => {
      const { data: v } = await sb.rpc('hedef_baslat', { p_session: oturum, p_cihaz: b.cihaz })
      if (!v || v.hata || v.atildi) return
      const basla = Date.now() - (v.gecen_ms ?? 0)
      await bekle(rastgele(600, 6500))
      const { data: r } = await sb.rpc('hedef_at', { p_session: oturum, p_cihaz: b.cihaz, p_ms: Math.min(8000, Date.now() - basla) })
      if (r?.durum) {
        atis++
        puan += r.puan
      }
      await beceriKaydi(b, 'hedef')
    }),
  )
  if (atis) log(`nişan: ${atis} atış, ${puan} puan`)
}

/** Keskin Nişancı: mermisi olan bot rastgele noktalara atar (kimi isabet eder, kimi ıska). */
async function durbunOyna() {
  let atis = 0
  let puan = 0
  await Promise.all(
    bot.map(async (b) => {
      const { data: v } = await sb.rpc('nisan_baslat', { p_session: oturum, p_cihaz: b.cihaz })
      if (!v || v.hata || v.bitti) return
      const basla = Date.now() - (v.gecen_ms ?? 0)
      const liste = []
      for (let i = 0; i < v.mermi; i++) {
        await bekle(rastgele(600, 2200))
        const ms = Math.min(8000, Date.now() - basla)
        const h = nisanHedefi(v.tohum, ms)
        liste.push({ ms, x: sinirla(h.x + rastgele(-12, 12), 160), y: sinirla(h.y + rastgele(-12, 12), 90) })
      }
      const { data: r } = await sb.rpc('nisan_gonder', { p_session: oturum, p_cihaz: b.cihaz, p_atislar: liste })
      for (const a of r?.atislar ?? []) {
        atis++
        puan += a.puan
      }
      await beceriKaydi(b, 'nisan')
    }),
  )
  if (atis) log(`dürbün: ${atis} atış, ${puan} puan`)
}
/** Mahalle Kapışması: hakkı olan bot rastgele hamle ve rakip seçer. */
async function kavgaOyna() {
  let hamle = 0
  await Promise.all(
    bot.map(async (b) => {
      const { data: v } = await sb.rpc('kavga_baslat', { p_session: oturum, p_cihaz: b.cihaz })
      if (!v || v.hata || v.atildi) return
      await bekle(rastgele(600, 6000))
      const rakipler = Array.from({ length: v.takim_sayisi }, (_, i) => i + 1).filter((t) => t !== v.takim)
      const { data: r } = await sb.rpc('kavga_hamle', { p_session: oturum, p_cihaz: b.cihaz, p_hamle: ['yumruk', 'tekme', 'salto'][Math.floor(Math.random() * 3)], p_hedef: rakipler[Math.floor(Math.random() * rakipler.length)] })
      if (r?.durum) hamle++
      await beceriKaydi(b, 'kavga')
    }),
  )
  if (hamle) log(`kapışma: ${hamle} hamle`)
}
const sinirla = (n, en) => Math.max(0, Math.min(en, n))
/** Etkinlikte telefonun gönderdiği beceri denemesi kaydı (ders oturumunda sunucu yok sayar) */
async function beceriKaydi(b, oyun) {
  await sb.rpc('beceri_kaydet', { p_session: oturum, p_cihaz: b.cihaz, p_oyun: oyun, p_ilk_ms: Math.round(rastgele(300, 2500)), p_tarayici: Math.random() < 0.6 ? 'android' : 'iphone', p_genislik: Math.random() < 0.2 ? 360 : 390 })
}
/** Rastgele bir kırmızı ya da mavi balonun o andaki yeri (src/lib/nisan.ts formülü) */
function nisanHedefi(tohum, ms) {
  const no = Math.random() < 0.5 ? 0 : 1
  const ham = (((tohum * (no + 3) * 37) % 1000) / 1000) * 180 + ((no % 2 === 1 ? -1 : 1) * 14 * ms) / 1000
  return { x: ham - 180 * Math.floor(ham / 180) - 10, y: [18, 34][no] + 6 * Math.sin((2 * Math.PI * ms) / (1500 + no * 170) + (2 * Math.PI * (tohum % (97 + no))) / (97 + no)) }
}

let dongu_no = 0
async function dongu() {
  let sonAdim = null
  let sonAtisAdim = null
  let bos = 0
  while (true) {
    // Hoca oyunu değiştirince takım üyelikleri silinir; durum 6 saniyede bir okunur (takımlar kurulana kadar saniyede bir)
    if (TAKIM && (dongu_no++ % 6 === 0 || takimKuruldu < bot.length - TAKIMSIZ)) await takimlariKur()
    const { data: d, error } = await sb.rpc('ders_durumu', { p_session: oturum })
    if (error || !d || d.hata) {
      if (++bos > 5) throw new Error('ders durumu okunamadı')
    } else {
      bos = 0
      if (d.bitti) {
        log('ders bitti, bot duruyor')
        return
      }
      const a = d.adim
      if (a && a.tur === 'soru' && a.soru_durum === 'sonuc' && a.id !== sonAtisAdim) {
        sonAtisAdim = a.id
        void beceriOyna()
        void durbunOyna()
        void kavgaOyna()
      }
      if (a && a.tur === 'soru' && a.soru_durum === 'acik' && a.id !== sonAdim) {
        sonAdim = a.id
        void soruyuOyna(a, a.kalan_ms ?? 20000)
      }
    }
    await bekle(1000)
  }
}

try {
  oturum = await oturumBul()
  log(`oturum ${oturum} · ${N} bot · başarı %${Math.round(BASARI * 100)} · gecikme ${GEC_MIN}-${GEC_MAX} sn`)
  await katil()
  log('sorular bekleniyor (durdurmak için Ctrl+C)')
  await dongu()
} catch (e) {
  console.error('HATA:', e.message)
  process.exit(1)
}
