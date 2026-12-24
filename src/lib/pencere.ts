// Tarayıcının confirm / alert / prompt pencerelerinin yerine uygulama içi kutular. Çağıran taraf söz (Promise) bekler;
// kutuyu App kökündeki <PencereKatmani/> çizer. Aynı anda tek kutu görünür, sonrakiler sıraya girer.

export interface OnaySecenegi {
  baslik: string
  metin?: string
  onayEtiketi?: string
  vazgecEtiketi?: string
  /** Silme ve bitirme gibi geri alınması güç işlemler: kırmızı onay düğmesi, odak "Vazgeç"te */
  tehlike?: boolean
}

export interface SecimDugmesi {
  deger: string
  etiket: string
  tehlike?: boolean
}

export type PencereIstegi = { no: number } & (
  | { tur: 'secim'; baslik: string; metin?: string; dugmeler: SecimDugmesi[]; coz: (v: string | null) => void }
  | ({ tur: 'onay'; coz: (v: boolean) => void } & OnaySecenegi)
  | { tur: 'bilgi'; baslik: string; coz: () => void }
  | { tur: 'girdi'; baslik: string; metin?: string; deger: string; onayEtiketi?: string; tehlike?: boolean; gerekliMetin?: string; coz: (v: string | null) => void }
)

let sira: PencereIstegi[] = []
let sayac = 0
const dinleyiciler = new Set<() => void>()
const duyur = () => dinleyiciler.forEach((d) => d())

export const siradakiPencere = (): PencereIstegi | null => sira[0] ?? null

export function pencereAbone(d: () => void) {
  dinleyiciler.add(d)
  return () => {
    dinleyiciler.delete(d)
  }
}

export function pencereKapat(no: number) {
  sira = sira.filter((p) => p.no !== no)
  duyur()
}

function ekle(p: PencereIstegi) {
  sira = [...sira, p]
  duyur()
}

export function onayla(secenek: OnaySecenegi): Promise<boolean> {
  return new Promise((coz) => ekle({ ...secenek, tur: 'onay', no: ++sayac, coz }))
}

export function bildir(mesaj: string): Promise<void> {
  return new Promise((coz) => ekle({ tur: 'bilgi', baslik: mesaj, no: ++sayac, coz: () => coz() }))
}

/** Birden çok yolu olan soru; ilk düğme öne çıkar. Esc ya da kutunun dışı null döner (hiçbiri seçilmedi). */
export function secenekSor(secenek: { baslik: string; metin?: string; dugmeler: SecimDugmesi[] }): Promise<string | null> {
  return new Promise((coz) => ekle({ ...secenek, tur: 'secim', no: ++sayac, coz }))
}

/** Tek satırlık metin sorar; vazgeçilirse null döner. */
/** gerekliMetin verilirse yazılan metin ona aynen eşit olmadıkça onay düğmesi pasif kalır. */
export function metinSor(secenek: { baslik: string; metin?: string; deger?: string; onayEtiketi?: string; tehlike?: boolean; gerekliMetin?: string }): Promise<string | null> {
  return new Promise((coz) => ekle({ ...secenek, deger: secenek.deger ?? '', tur: 'girdi', no: ++sayac, coz }))
}
