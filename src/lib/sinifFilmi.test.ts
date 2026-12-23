import { describe, expect, it } from 'vitest'
import { adGecenSahne, filmSahneleri, filmVerisi, type Film, type FilmGirdisi } from './sinifFilmi'
import { filmDosyaAdi, filmHtml } from './filmHtml'

const BAS = '2026-12-15T10:00:00Z'
const OGRENCILER = Array.from({ length: 40 }, (_, i) => ({ id: `ogr-kimlik-${i}`, ad_soyad: `TEST-BOT Öğrenci${i} Soyad${i}`, ogrenci_no: `9900${String(i).padStart(3, '0')}`, takma: `Takma${i}Ad` }))

/** subeler: şube adı -> kişi sayısı. bilir: (kişi, soru) doğru mu */
function kur(subeler: Record<string, number>, soruSayisi: number | Record<string, number>, bilir: (k: number, s: number) => boolean): FilmGirdisi {
  const g: FilmGirdisi = { oturumlar: [], cevaplar: [], katilimlar: [], sikildim: [], sorular: [] }
  const cok = typeof soruSayisi === 'number' ? soruSayisi : Math.max(...Object.values(soruSayisi))
  for (let s = 0; s < cok; s++) g.sorular.push({ id: `q${s}`, soru: `Soru ${s} nedir?`, dogru: `Doğru ${s}`, yanlislar: ['Bir', 'İki', 'Üç'] })
  let k = 0
  for (const [ad, n] of Object.entries(subeler)) {
    g.oturumlar.push({ id: `o-${ad}`, sube: ad, basladi: BAS })
    for (let i = 0; i < n; i++, k++) {
      g.katilimlar.push({ session_id: `o-${ad}`, student_id: OGRENCILER[k].id, cihaz_id: `cihaz-gizli-${k}` })
      for (let s = 0; s < (typeof soruSayisi === 'number' ? soruSayisi : soruSayisi[ad]); s++)
        g.cevaplar.push({ session_id: `o-${ad}`, question_id: `q${s}`, cihaz_id: `cihaz-gizli-${k}`, dogru: bilir(k, s), sure_ms: 2000 + k * 100 + s })
    }
  }
  return g
}
const film = (g: FilmGirdisi): Film => {
  const veri = filmVerisi(g)
  return { ders: 'Din Felsefesi I', donem: '6. hafta', tarih: '15 Aralık 2026', veri, sahneler: filmSahneleri(veri) }
}
const turler = (g: FilmGirdisi) => filmSahneleri(filmVerisi(g)).map((s) => s.tur)

describe('sınıf filmi verisi', () => {
  it('veri yoksa film yoktur, az veride yeten sahneler kalır', () => {
    expect(turler(kur({}, 0, () => true))).toEqual([])
    expect(turler(kur({ A: 3 }, 5, () => true))).toEqual([])
    const g = kur({ A: 3 }, 5, () => true)
    g.sikildim = [12, 13, 14].map((dk) => ({ session_id: 'o-A', zaman: new Date(Date.parse(BAS) + dk * 60_000).toISOString() }))
    expect(turler(g)).toEqual(['acilis', 'sikildim', 'jenerik'])
  })
  it('tek şubede yarış yoktur', () => {
    const t = turler(kur({ A: 25 }, 6, (k, s) => s !== 0 || k < 5))
    expect(t).toEqual(['acilis', 'sayilar', 'hizli', 'rovans', 'eniyi', 'jenerik'])
  })
  it('hepsi doğruysa rövanş yoktur, tam puan herkestir', () => {
    const g = kur({ A: 12, B: 12 }, 6, () => true)
    const v = filmVerisi(g)
    expect(turler(g)).not.toContain('rovans')
    expect(v.tamPuan).toBe(24)
    expect(v.enIyi?.oran).toBe(100)
    expect(filmSahneleri(v).find((s) => s.tur === 'yaris')?.yorum).toContain('beraberlik')
  })
  it('zor soru en az 20 cevap ve %50 altıdır, en çok 4 tanedir', () => {
    // s. soruyu ilk 2*s kişi bilir: oranlar 0, 8, 16, 24, 32, 40, 48, 56...
    const v = filmVerisi(kur({ A: 25 }, 10, (k, s) => k < 2 * s))
    expect(v.zorlar.map((z) => z.oran)).toEqual([0, 8, 16, 24])
    expect(filmVerisi(kur({ A: 19 }, 10, () => false)).zorlar).toEqual([])
    expect(filmVerisi(kur({ A: 24 }, 1, (k) => k < 12)).zorlar).toEqual([])
    for (const z of v.zorlar) expect([...z.secenekler].sort()).toEqual([z.dogru, 'Bir', 'İki', 'Üç'].sort())
  })
  it('8 kişiden az katılan şube yarışta görünmez, soru sayısı farkı not olur', () => {
    const g = kur({ A: 10, B: 7, C: 12 }, { A: 4, B: 4, C: 6 }, (k) => k < 10)
    const v = filmVerisi(g)
    expect(v.subeler.map((s) => s.ad)).toEqual(['A', 'C'])
    expect(v.azKatilimliSube).toBe(1)
    const y = filmSahneleri(v).find((s) => s.tur === 'yaris')!
    expect(y.not).toContain('A 4')
    expect(y.not).toContain('C 6')
    expect(filmHtml(film(g))).not.toMatch(/class="ad[^"]*">B</)
  })
  it('en hızlı cevap: ölçüm kayması sayılmaz, doğruluğu yazılır', () => {
    const g = kur({ A: 10 }, 4, () => true)
    g.cevaplar[3].sure_ms = 40
    g.cevaplar[7] = { ...g.cevaplar[7], sure_ms: 740, dogru: false }
    expect(filmVerisi(g).enHizli).toMatchObject({ saniye: 0.7, dogru: false })
  })
  it('sıkıldım 5 dakikalık dilimlere düşer; oturum dışı ve çok geç basışlar sayılmaz', () => {
    const g = kur({ A: 10 }, 4, () => true)
    g.sikildim = [12, 14.9, 15, 500, -3].map((dk) => ({ session_id: 'o-A', zaman: new Date(Date.parse(BAS) + dk * 60_000).toISOString() }))
    g.sikildim.push({ session_id: 'baska', zaman: BAS })
    expect(filmVerisi(g).sikildim.map((d) => d.n)).toEqual([0, 0, 2, 1])
  })
  it('telefon değiştiren öğrenci bir kişi sayılır', () => {
    const g = kur({ A: 10 }, 4, () => true)
    g.katilimlar.push({ session_id: 'o-A', student_id: OGRENCILER[0].id, cihaz_id: 'yeni-telefon' })
    g.cevaplar.push({ session_id: 'o-A', question_id: 'q0', cihaz_id: 'yeni-telefon', dogru: true, sure_ms: 3000 })
    expect(filmVerisi(g).kisi).toBe(10)
  })
})

describe('gizlilik', () => {
  const g = kur({ A: 20, B: 20 }, { A: 6, B: 8 }, (k, s) => k === 3 || (s > 3 && k % 2 === 0))
  g.sikildim = Array.from({ length: 9 }, (_, i) => ({ session_id: 'o-A', zaman: new Date(Date.parse(BAS) + (20 + i) * 60_000).toISOString(), ad: OGRENCILER[i].takma, kisi: OGRENCILER[i].id }))
  const f = film(g)
  it('üretilen HTML hiçbir öğrencinin adını, numarasını, takma adını ya da kimliğini içermez', () => {
    const html = filmHtml(f)
    expect(f.sahneler.map((s) => s.tur)).toEqual(['acilis', 'sayilar', 'sikildim', 'hizli', 'yaris', 'rovans', 'eniyi', 'jenerik'])
    for (const yazi of [html, JSON.stringify(f)]) {
      for (const o of OGRENCILER) for (const x of [o.ad_soyad, o.ogrenci_no, o.takma, o.id]) expect(yazi).not.toContain(x)
      expect(yazi).not.toContain('cihaz-gizli')
      expect(yazi).not.toContain('TEST-BOT')
    }
    expect(html).toContain('Tam puan yapan 1 kişi')
  })
  it('hocanın yazdığı yorumda öğrenci adı ya da numarası yakalanır', () => {
    expect(adGecenSahne(f, OGRENCILER)).toBeNull()
    const yaz = (yorum: string): Film => ({ ...f, sahneler: f.sahneler.map((s) => (s.tur === 'hizli' ? { ...s, yorum } : s)) })
    expect(adGecenSahne(yaz('Tebrikler test-bot öğrenci5  soyad5!'), OGRENCILER)?.tur).toBe('hizli')
    expect(adGecenSahne(yaz('Numarası 9900012 olan'), OGRENCILER)?.tur).toBe('hizli')
    expect(adGecenSahne(yaz('Barış ve İnanç üzerine'), [{ ad_soyad: 'Barış', ogrenci_no: '90' }])).toBeNull()
  })
})

describe('film dosyası', () => {
  it('internetsizdir, metinler kaçışlıdır, uzun çizgi yoktur', () => {
    const g = kur({ A: 25 }, 3, () => false)
    g.sorular[0].soru = '</script><img src=x onerror=alert(1)>'
    const html = filmHtml(film(g))
    expect(html).not.toContain('<img')
    expect(html.match(/<\/script>/g)).toHaveLength(1)
    expect(html).not.toMatch(/https?:\/\/|url\(|@import/)
    expect(html).not.toContain('—')
    expect(html).toContain('prefers-reduced-motion')
  })
  it('dosya adı sade harflidir', () => {
    expect(filmDosyaAdi({ ...film(kur({ A: 25 }, 3, () => true)), ders: 'Çağdaş İslâm Düşüncesi' })).toMatch(/^sinif-filmi-cagdas-[a-z0-9-]+-6-hafta\.html$/)
  })
})
