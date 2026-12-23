#!/usr/bin/env node
// Depodaki sahipsiz dosyalar: klasör adı subjects.id'dir; içeriği artık var olmayan klasörleri Storage API ile siler.
// Site hocası bu klasörlere erişemez (depo kuralı içeriğin sahibine bakar), bu yüzden service_role anahtarı gerekir. Anahtar
// yalnız ortam değişkeninden okunur; depoya, .env dosyasına ya da sohbete yazma.
//   Liste (hiçbir şey silmez):  node scripts/depo-temizligi.mjs
//   Silme (önce listeye bak):   node scripts/depo-temizligi.mjs --sil <listenin sonunda yazan onay kodu>
import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!anahtar) {
  console.error('SUPABASE_SERVICE_ROLE_KEY tanımlı değil. Supabase paneli > Project Settings > API Keys > service_role.')
  process.exit(1)
}
const { supabaseUrl } = JSON.parse(readFileSync(new URL('../public/ayarlar.json', import.meta.url), 'utf8'))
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

// Eski dosyalarda klasör ders kimliği olabilir (depo kuralı ikisini de tanır): o da varsa sahiplidir
const [icerikler, dersler] = await Promise.all([idler('subjects'), idler('courses')])
if (icerikler.size === 0) throw new Error('subjects boş okundu; her şey sahipsiz görünürdü, durduruldu.')
const silinecek = []
for (const kova of KOVALAR) {
  for (const k of await listele(kova)) {
    if (k.id !== null || !UUID.test(k.name) || icerikler.has(k.name) || dersler.has(k.name)) continue
    const d = await dosyalar(kova, k.name)
    silinecek.push(...d.map((x) => ({ kova, ...x })))
    console.log(`${kova}/${k.name}: ${d.length} dosya, ${(d.reduce((t, x) => t + x.bayt, 0) / 1024).toFixed(1)} KB`)
  }
}
const kod = createHash('sha256').update(silinecek.map((x) => `${x.kova}/${x.yol}`).sort().join('\n')).digest('hex').slice(0, 8)
console.log(`\nToplam ${silinecek.length} sahipsiz dosya, ${(silinecek.reduce((t, x) => t + x.bayt, 0) / 1048576).toFixed(2)} MB`)
if (silinecek.length === 0) process.exit(0)

const i = process.argv.indexOf('--sil')
if (i < 0) {
  console.log(`Hiçbir şey silinmedi. Liste doğruysa: node scripts/depo-temizligi.mjs --sil ${kod}`)
} else if (process.argv[i + 1] !== kod) {
  console.error('Onay kodu bu listeyle uyuşmuyor (liste değişmiş olabilir). Önce listeyi yeniden al.')
  process.exit(1)
} else {
  let n = 0
  for (const kova of KOVALAR) {
    const yollar = silinecek.filter((x) => x.kova === kova).map((x) => x.yol)
    for (let b = 0; b < yollar.length; b += 100) n += tamam(await sb.storage.from(kova).remove(yollar.slice(b, b + 100))).length
  }
  console.log(`${n} dosya silindi.`)
}
