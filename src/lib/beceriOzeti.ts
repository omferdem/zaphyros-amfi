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
