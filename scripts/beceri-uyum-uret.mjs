#!/usr/bin/env node
// 0074 migration'ını ve TS-SQL uyum testini üretir: çokgenler src/lib/ejderhaBolgeleri.ts'ten, vektörler src/lib/ejderhaVurus.ts'ten.
// Kullanım: node scripts/beceri-uyum-uret.mjs   (npx esbuild gerekir)
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const dizin = join(tmpdir(), 'beceri-uyum')
mkdirSync(dizin, { recursive: true })
const cikti = join(dizin, 'vurus.mjs')
execSync(`npx esbuild src/lib/ejderhaVurus.ts --bundle --format=esm --outfile="${cikti}" --log-level=error`, { stdio: 'inherit' })
const V = await import(pathToFileURL(cikti).href)
const { EJDERHA_COKGENLERI } = V

const SIRA = ['goz', 'kalp', 'kafa', 'kanat', 'kuyruk', 'govde']
const dizi = (p) => `array[${p.flat().join(',')}]::double precision[]`
const bolgeCase = SIRA.map((b) => `    when ozel.nokta_poligonda(p_x, p_y, ${dizi(EJDERHA_COKGENLERI[b])}) then '${b}'`).join('\n')

// Uyum vektörleri: 240 ms değeri (0-12000), ejderha bölgesi ve nişan noktası, turbo konumu ve gücü
const vek = []
for (let i = 0; i < 240; i++) {
  const ms = 59 * i + 7
  const tohum = (i * 977 + 13) % 12544
  const p = V.ejderhaNisani(ms, tohum)
  vek.push({ ms, tohum, x: p.x, y: p.y, bolge: V.ejderhaBolgesi(p.x, p.y), konum: V.turboKonumu(ms, tohum), guc: V.turboGucu(V.turboKonumu(ms, tohum)) })
}
writeFileSync('src/lib/ejderhaUyum.json', JSON.stringify(vek))

let sablon = readFileSync('scripts/0074-sablon.sql', 'utf8').replace('@@BOLGE_CASE@@', () => bolgeCase)
const ek = (() => {
  try {
    return readFileSync('scripts/0074-ek.sql', 'utf8')
  } catch {
    return ''
  }
})()
sablon = sablon.replace('@@ROKET_BITIRDI@@', () => ek)
writeFileSync('supabase/migrations/0074_beceri_sunucu_hesabi.sql', sablon)

const degerler = vek.map((v) => `(${v.ms}, ${v.tohum}, '${v.bolge}', ${v.konum}, ${v.guc})`).join(',\n  ')
const testSablon = readFileSync('scripts/0074-test-sablon.sql', 'utf8').replace('@@VEKTORLER@@', () => degerler)
writeFileSync('supabase/test/0074_beceri_sunucu_test.sql', testSablon)
const sayac = {}
for (const v of vek) sayac[v.bolge] = (sayac[v.bolge] ?? 0) + 1
console.log('üretildi: 0074 migration + test;', vek.length, 'vektör; bölge dağılımı', JSON.stringify(sayac))
