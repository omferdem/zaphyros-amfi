// Ders sonu raporu: soru bazında doğru oranı, zor sorular ve tarayıcıda açılıp yazdırılabilen tek HTML dosyası.
import { zorlukOzeti } from './soruZorlugu'

export interface RaporSorusu {
  id: string
  metin: string
  dogru: string
  n: number
  oran: number
}

/** Cevaplanan soruların doğru oranı; en zordan kolaya. Metni bulunamayan (silinmiş) soru atlanır. */
export function soruOzetleri(cevaplar: { question_id: string; dogru: boolean }[], sorular: { id: string; soru: string; dogru: string }[]): RaporSorusu[] {
  const oran = zorlukOzeti(cevaplar)
  return sorular
    .flatMap((s) => {
      const z = oran.get(s.id)
      return z ? [{ id: s.id, metin: s.soru, dogru: s.dogru, n: z.n, oran: z.oran }] : []
    })
    .sort((a, b) => a.oran - b.oran || a.metin.localeCompare(b.metin, 'tr'))
}

/** Tekrar edilmeye değer sorular: en az 3 cevap ve yarıdan az doğru. */
export const zorSorular = (l: RaporSorusu[]): RaporSorusu[] => l.filter((s) => s.n >= 3 && s.oran < 50)

export interface RaporVerisi {
  ders: string
  oturum: string
  tarih: string
  gelenler: { no: string; ad: string; yontem: string }[]
  gelmeyenler: { no: string; ad: string }[]
  siralama: { sira: number; ad: string; puan: number; dogru: number }[]
  sorular: RaporSorusu[]
  etkinlikler: { baslik: string; kisi: number; satirlar: { etiket: string; deger: number }[] }[]
  karisikSlaytlar?: { e: string; n: number }[]
}

const kac = (v: string | number) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function tablo(basliklar: string[], satirlar: (string | number)[][]): string {
  return `<table><thead><tr>${basliklar.map((b) => `<th>${kac(b)}</th>`).join('')}</tr></thead><tbody>${satirlar.map((s) => `<tr>${s.map((h) => `<td>${kac(h)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}

export function raporHtml(v: RaporVerisi): string {
  const zor = zorSorular(v.sorular)
  const bolum = (baslik: string, icerik: string) => `<h2>${kac(baslik)}</h2>${icerik}`
  return [
    '<!doctype html><html lang="tr"><head><meta charset="utf-8">',
    `<title>${kac(`Ders raporu: ${v.oturum}`)}</title>`,
    '<style>body{font:14px/1.45 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem;color:#111}h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:1.6rem;border-bottom:1px solid #ccc}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:4px 8px;text-align:left}@media print{body{margin:0}}</style></head><body>',
    `<h1>${kac(v.ders)}: ${kac(v.oturum)}</h1><p>${kac(v.tarih)}</p>`,
    bolum(`Yoklama: ${v.gelenler.length} geldi, ${v.gelmeyenler.length} gelmedi`, tablo(['Numara', 'Ad soyad', 'Kayıt'], v.gelenler.map((g) => [g.no, g.ad, g.yontem])) + (v.gelmeyenler.length ? `<h3>Gelmeyenler</h3>${tablo(['Numara', 'Ad soyad'], v.gelmeyenler.map((g) => [g.no, g.ad]))}` : '')),
    v.siralama.length ? bolum('Yarışma sıralaması', tablo(['Sıra', 'Ad', 'Puan', 'Doğru'], v.siralama.map((p) => [p.sira, p.ad, p.puan, p.dogru]))) : '',
    v.sorular.length ? bolum('Sorular (zordan kolaya)', tablo(['Soru', 'Doğru cevap', 'Cevap', 'Doğru %'], v.sorular.map((s) => [s.metin, s.dogru, s.n, s.oran]))) : '',
    zor.length ? bolum('Tekrar edilmeye değer sorular', `<ol>${zor.map((s) => `<li>${kac(s.metin)} (%${s.oran} doğru)</li>`).join('')}</ol>`) : '',
    v.karisikSlaytlar?.length ? bolum('Öğrencilerin zorlandığı slaytlar (Anlamadım işareti)', tablo(['Slayt', 'Kişi'], v.karisikSlaytlar.map((k) => [k.e, k.n]))) : '',
    ...v.etkinlikler.map((e) => bolum(`${e.baslik || 'Etkinlik'} (${e.kisi} katkı)`, tablo(['Cevap', 'Sayı'], e.satirlar.map((s) => [s.etiket, s.deger])))),
    '</body></html>',
  ].join('')
}
