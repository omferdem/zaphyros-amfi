#!/usr/bin/env node
// Depodaki sahipsiz dosyaları Storage API ile siler. Klasör adı subjects.id'dir (eski dosyalarda ders ya da oturum kimliği olabilir).
// service_role bu projede tabloları okuyamaz (yetki bilinçli olarak verilmedi). Bu yüzden sahipsiz klasör listesi önce Supabase SQL
// Editor'de aşağıdaki sorguyla çıkarılır ve .depo-klasorler.json dosyasına yazılır (git'e girmez, 1 saat geçerlidir):
//
//   with k as (select bucket_id kova, split_part(name, '/', 1) klasor, count(*) dosya from storage.objects group by 1, 2)
//   select jsonb_build_object('olusturuldu', now(), 'klasorler', jsonb_agg(to_jsonb(k))) from k
//   where not exists (select 1 from subjects s where s.id::text = klasor) and not exists (select 1 from courses s where s.id::text = klasor)
//     and not exists (select 1 from sessions s where s.id::text = klasor);
//
// Anahtar yalnız SUPABASE_SERVICE_ROLE_KEY ortam değişkeninden okunur; depoya, .env dosyasına ya da sohbete yazma.
//   Liste (hiçbir şey silmez):  node scripts/depo-temizligi.mjs
//   Silme (önce listeye bak):   node scripts/depo-temizligi.mjs --sil
import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync } from 'node:fs'

const dur = (m) => {
  console.error(m)
  process.exit(1)
}
const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!anahtar) dur('SUPABASE_SERVICE_ROLE_KEY tanımlı değil. Supabase paneli > Project Settings > API Keys > Secret keys.')
const LISTE = new URL('../.depo-klasorler.json', import.meta.url)
if (!existsSync(LISTE)) dur('.depo-klasorler.json yok. Bu dosyanın başındaki sorguyla oluştur.')
const { olusturuldu, klasorler } = JSON.parse(readFileSync(LISTE, 'utf8'))
if (!(Date.now() - Date.parse(olusturuldu) < 3600_000)) dur('Klasör listesi 1 saatten eski; sorguyu yeniden çalıştır.')

const KOVALAR = ['sunumlar', 'slayt-gorselleri', 'etkinlik-fotograflari']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
for (const k of klasorler) if (!KOVALAR.includes(k.kova) || !UUID.test(k.klasor)) dur(`Beklenmeyen klasör: ${k.kova}/${k.klasor}`)

const supabaseUrl = process.env.SUPABASE_URL ?? JSON.parse(readFileSync(new URL('../public/ayarlar.json', import.meta.url), 'utf8')).supabaseUrl
const sb = createClient(supabaseUrl, anahtar, { auth: { persistSession: false } })
const tamam = ({ data, error }) => {
  if (error) throw error
  return data
}
/** Klasördeki bütün dosyalar (alt klasörlerle). Alt klasörün kimliği boştur. */
async function dosyalar(kova, klasor) {
  const cikti = []
  for (let offset = 0; ; offset += 1000) {
    const d = tamam(await sb.storage.from(kova).list(klasor, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }))
    for (const x of d) {
      if (x.id === null) cikti.push(...(await dosyalar(kova, `${klasor}/${x.name}`)))
      else cikti.push({ yol: `${klasor}/${x.name}`, bayt: x.metadata?.size ?? 0 })
    }
    if (d.length < 1000) return cikti
  }
}

const silinecek = []
for (const { kova, klasor, dosya } of klasorler) {
  const d = await dosyalar(kova, klasor)
  // Sorgudan sonra dosya eklenmişse klasör kullanılıyor olabilir
  if (d.length > dosya) dur(`${kova}/${klasor}: sorguda ${dosya}, şimdi ${d.length} dosya var; durduruldu.`)
  silinecek.push(...d.map((x) => ({ kova, ...x })))
  if (d.length) console.log(`${kova}/${klasor}: ${d.length} dosya, ${(d.reduce((t, x) => t + x.bayt, 0) / 1024).toFixed(1)} KB`)
}
console.log(`\nToplam ${silinecek.length} sahipsiz dosya, ${(silinecek.reduce((t, x) => t + x.bayt, 0) / 1048576).toFixed(2)} MB`)

if (silinecek.length && !process.argv.includes('--sil')) {
  console.log('Hiçbir şey silinmedi. Liste doğruysa: node scripts/depo-temizligi.mjs --sil')
} else if (silinecek.length) {
  let n = 0
  for (const kova of KOVALAR) {
    const yollar = silinecek.filter((x) => x.kova === kova).map((x) => x.yol)
    for (let b = 0; b < yollar.length; b += 100) n += tamam(await sb.storage.from(kova).remove(yollar.slice(b, b + 100))).length
  }
  console.log(`${n} dosya silindi.`)
}
