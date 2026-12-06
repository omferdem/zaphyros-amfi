#!/usr/bin/env node
// 0077 TS-SQL uyum vektörlerini üretir: src/lib/zombiBeceriUyum.json ve supabase/test/0077_zombi_beceri_test.sql içindeki değer listesi.
// Kullanım: node scripts/zombi-beceri-uyum-uret.mjs   (npx esbuild gerekir)
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const dizin = join(tmpdir(), 'zombi-beceri-uyum')
mkdirSync(dizin, { recursive: true })
const cikti = join(dizin, 'beceri.mjs')
execSync(`npx esbuild src/lib/zombiBeceri.ts --bundle --format=esm --outfile="${cikti}" --log-level=error`, { stdio: 'inherit' })
const B = await import(pathToFileURL(cikti).href)

const vek = []
for (let i = 0; i < 240; i++) {
  const ms = 50 * i + 3
  vek.push({ ms, barikat: B.barikatTuttu(ms), kurtarma: B.kurtarmaTuttu(ms) })
}
// Sınır değerleri de eklenir
for (const ms of [0, 531, 532, 868, 869, 899, 900, 750, 1050, 1051, 12000]) vek.push({ ms, barikat: B.barikatTuttu(ms), kurtarma: B.kurtarmaTuttu(ms) })
writeFileSync('src/lib/zombiBeceriUyum.json', JSON.stringify(vek))
const degerler = vek.map((v) => `(${v.ms}, ${v.barikat}, ${v.kurtarma})`).join(',\n  ')
const sablon = readFileSync('scripts/0077-test-sablon.sql', 'utf8').replace('@@VEKTORLER@@', () => degerler)
writeFileSync('supabase/test/0077_zombi_beceri_test.sql', sablon)
console.log('üretildi: 0077 test;', vek.length, 'vektör;', vek.filter((v) => v.barikat).length, 'barikat,', vek.filter((v) => v.kurtarma).length, 'kurtarma tutan')
