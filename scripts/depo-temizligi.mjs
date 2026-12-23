#!/usr/bin/env node
// Depodaki sahipsiz dosyalar: klasör adı subjects.id'dir (eski dosyalarda ders kimliği olabilir). Adı subjects, courses ya da
// sessions tablosunda bulunmayan klasörleri Storage API ile siler. Bütün hocaların dosyalarına aynı kontrol uygulanır.
// Site hocası bu klasörlere erişemez (depo kuralı içeriğin sahibine bakar), bu yüzden service_role anahtarı gerekir. Anahtar
// yalnız ortam değişkeninden okunur; depoya, .env dosyasına ya da sohbete yazma.
//   Liste (hiçbir şey silmez):  node scripts/depo-temizligi.mjs
//   Silme (önce listeye bak):   node scripts/depo-temizligi.mjs --sil
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!anahtar) {
  console.error('SUPABASE_SERVICE_ROLE_KEY tanımlı değil. Supabase paneli > Project Settings > API Keys > service_role.')
  process.exit(1)
}
// Herkese açık anahtarla tablolar boş ya da eksik okunur ve her klasör sahipsiz görünürdü
const rol = anahtar.startsWith('eyJ') ? JSON.parse(Buffer.from(anahtar.split('.')[1], 'base64url').toString()).role : anahtar.startsWith('sb_secret_') ? 'service_role' : null
if (rol !== 'service_role') {
  console.error('Bu anahtar service_role anahtarı değil; durduruldu.')
  process.exit(1)
}
const supabaseUrl = process.env.SUPABASE_URL ?? JSON.parse(readFileSync(new URL('../public/ayarlar.json', import.meta.url), 'utf8')).supabaseUrl
const sb = createClient(supabaseUrl, anahtar, { auth: { persistSession: false } })
const KOVALAR = ['sunumlar', 'slayt-gorselleri', 'etkinlik-fotograflari']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}
async function idler(tablo) {
  const s = new Set()
  for (let bas = 0; ; bas += 1000) {
    const d = tamam(await sb.from(tablo).select('id').order('id').range(bas, bas + 999))
    d.forEach((x) => s.add(x.id))
    if (d.length < 1000) return s
  }
}
async function listele(kova, klasor = '') {
  const cikti = []
  for (let offset = 0; ; offset += 1000) {
    const d = tamam(await sb.storage.from(kova).list(klasor, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }))
    cikti.push(...d)
    if (d.length < 1000) return cikti
  }
}
/** Klasördeki bütün dosyalar (alt klasörlerle). Alt klasörün kimliği boştur. */
async function dosyalar(kova, klasor) {
  const cikti = []
  for (const x of await listele(kova, klasor)) {
    if (x.id === null) cikti.push(...(await dosyalar(kova, `${klasor}/${x.name}`)))
    else cikti.push({ yol: `${klasor}/${x.name}`, bayt: x.metadata?.size ?? 0 })
  }
  return cikti
}

async function sahipler() {
  const [icerikler, dersler, oturumlar] = await Promise.all([idler('subjects'), idler('courses'), idler('sessions')])
  if (icerikler.size === 0) throw new Error('subjects boş okundu; her şey sahipsiz görünürdü, durduruldu.')
  return new Set([...icerikler, ...dersler, ...oturumlar])
}
// Önce klasörler, sonra tablolar okunur: bu arada açılan yeni içeriğin klasörü sahipsiz sanılmaz
const klasorler = []
for (const kova of KOVALAR) klasorler.push([kova, await listele(kova)])
const sahipli = await sahipler()
const silinecek = []
for (const [kova, liste] of klasorler) {
  for (const k of liste) {
    if (k.id !== null || !UUID.test(k.name) || sahipli.has(k.name)) continue
    const d = await dosyalar(kova, k.name)
    silinecek.push(...d.map((x) => ({ kova, ...x })))
    console.log(`${kova}/${k.name}: ${d.length} dosya, ${(d.reduce((t, x) => t + x.bayt, 0) / 1024).toFixed(1)} KB`)
  }
}
console.log(`\nToplam ${silinecek.length} sahipsiz dosya, ${(silinecek.reduce((t, x) => t + x.bayt, 0) / 1048576).toFixed(2)} MB`)
if (silinecek.length === 0) process.exit(0)

if (!process.argv.includes('--sil')) {
  console.log('Hiçbir şey silinmedi. Liste doğruysa: node scripts/depo-temizligi.mjs --sil')
} else {
  let n = 0
  for (const kova of KOVALAR) {
    const yollar = silinecek.filter((x) => x.kova === kova).map((x) => x.yol)
    for (let b = 0; b < yollar.length; b += 100) n += tamam(await sb.storage.from(kova).remove(yollar.slice(b, b + 100))).length
  }
  console.log(`${n} dosya silindi.`)
}
