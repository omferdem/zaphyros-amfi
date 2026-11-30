// "Beceri denemesi özeti" (0064): sunucunun döndürdüğü sayılar ve kararda bakılacak eşikler. Eşik aşımı yalnız
// bildirilir; süreyi ya da mekaniği değiştirme kararı hocanındır.

/** Otomatik atış oranı bu yüzdenin üstündeyse süre ya da mekanik gözden geçirilir */
export const OTOMATIK_ESIGI = 25
/** "Süre yeterliydi" ortalaması bunun altındaysa 8 saniyenin artırılması düşünülür */
export const SURE_ESIGI = 3

export interface BeceriOyunOzeti {
  oyun: 'hedef' | 'nisan' | 'kavga'
  hak: number
  otomatik: number
  soru: number
  kisi: number
  ort_ms: number | null
  ort_ilk_ms: number | null
  hizli: number
  orta: number
  sinirda: number
}
export interface BeceriCihazi {
  tarayici: string
  dar: boolean
  hak: number
  otomatik: number
}
export interface BeceriOturumu {
  id: string
  baslik: string | null
  basladi: string
  bitti: string | null
  oyunlar: BeceriOyunOzeti[]
  cihazlar: BeceriCihazi[] | null
  anket: { sayi: number; aciklik: number; sure: number; haksizlik: number } | null
}

export const BECERI_OYUN_ADI: Record<BeceriOyunOzeti['oyun'], string> = { hedef: 'Hedefi Vur', nisan: 'Keskin Nişancı', kavga: 'Mahalle Kapışması' }

export function tarayiciAilesi(ua: string): 'android' | 'iphone' | 'diger' {
  if (/android/i.test(ua)) return 'android'
  return /iphone|ipad|ipod/i.test(ua) ? 'iphone' : 'diger'
}

export const yuzde = (n: number, toplam: number) => (toplam > 0 ? Math.round((100 * n) / toplam) : 0)

export function beceriUyarilari(o: BeceriOturumu): string[] {
  const uyari = o.oyunlar
    .filter((y) => yuzde(y.otomatik, y.hak) > OTOMATIK_ESIGI)
    .map((y) => `${BECERI_OYUN_ADI[y.oyun]}: otomatik atış %${yuzde(y.otomatik, y.hak)} (eşik %${OTOMATIK_ESIGI}). Süre ya da mekanik gözden geçirilmeli.`)
  if (o.anket && o.anket.sure < SURE_ESIGI) uyari.push(`"Süre yeterliydi" ortalaması ${o.anket.sure} (eşik ${SURE_ESIGI}). 8 saniyenin artırılması düşünülmeli.`)
  return uyari
}

const hucre = (x: string | number | null) => {
  const m = x === null ? '' : String(x)
  // Formül olarak yorumlanabilecek başlangıçlar ve ayırıcılar Excel'de düz metin kalır
  const guvenli = /^[=+\-@]/.test(m) ? `'${m}` : m
  return /[";\r\n]/.test(guvenli) ? `"${guvenli.replace(/"/g, '""')}"` : guvenli
}
const saniye = (ms: number | null) => (ms === null ? null : (ms / 1000).toFixed(1).replace('.', ','))

/** Özetin Excel'de açılan hâli (noktalı virgülle ayrılmış). Ad ve cihaz kimliği içermez. */
export function beceriCsv(oturumlar: BeceriOturumu[]): string {
  const satirlar: (string | number | null)[][] = []
  for (const o of oturumlar) {
    satirlar.push(['Etkinlik', o.baslik ?? 'Etkinlik'], ['Başlangıç', new Date(o.basladi).toLocaleString('tr-TR')], ['Bitiş', o.bitti ? new Date(o.bitti).toLocaleString('tr-TR') : 'sürüyor'])
    satirlar.push(['Oyun', 'Kişi', 'Soru', 'Hak', 'Otomatik', 'Otomatik %', 'Ort. tamamlama (sn)', 'İlk dokunma (sn)', '3 sn altı', '3 ile 6 sn', '6 sn ve üstü'])
    for (const y of o.oyunlar) satirlar.push([BECERI_OYUN_ADI[y.oyun], y.kisi, y.soru, y.hak, y.otomatik, yuzde(y.otomatik, y.hak), saniye(y.ort_ms), saniye(y.ort_ilk_ms), y.hizli, y.orta, y.sinirda])
    if (o.cihazlar?.length) {
      satirlar.push(['Cihaz', 'Dar ekran', 'Hak', 'Otomatik'])
      for (const c of o.cihazlar) satirlar.push([c.tarayici, c.dar ? 'evet' : 'hayır', c.hak, c.otomatik])
    }
    satirlar.push(['Anket', 'Kişi', 'Açık ve anlaşılır', 'Süre yeterliydi', 'Haksızlık hissettim'])
    satirlar.push(o.anket ? ['', o.anket.sayi, String(o.anket.aciklik).replace('.', ','), String(o.anket.sure).replace('.', ','), String(o.anket.haksizlik).replace('.', ',')] : ['', 0])
    for (const u of beceriUyarilari(o)) satirlar.push(['Uyarı', u])
    satirlar.push([])
  }
  return satirlar.map((s) => s.map(hucre).join(';')).join('\r\n')
}
