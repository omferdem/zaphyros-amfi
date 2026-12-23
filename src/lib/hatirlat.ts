// "Hatırlat": kumanda, açık soruya cevap vermemiş telefonlara yayınla seslenir. Kimin cevaplamadığını yalnız telefonun kendisi
// bilir; hocaya isim gitmez, veritabanına bir şey yazılmaz. Sınır hem kumandada hem telefonda sayılır.
import { oku, sakla } from './cihaz'
import { tazeleKonusu } from './tazele'
import { yayinGonder } from './yayin'

export const EN_COK_HATIRLATMA = 2

type Taraf = 'kumanda' | 'telefon'
const anahtar = (taraf: Taraf, oturum: string, adim: string) => `amfi_hatirlat_${taraf}_${oturum}_${adim}`
export const hatirlatmaSayisi = (taraf: Taraf, oturum: string, adim: string) => Number(oku(anahtar(taraf, oturum, adim))) || 0

/** Bir hak kullanır; hak kalmadıysa false */
export function hakKullan(taraf: Taraf, oturum: string, adim: string): boolean {
  const n = hatirlatmaSayisi(taraf, oturum, adim)
  if (n >= EN_COK_HATIRLATMA) return false
  sakla(anahtar(taraf, oturum, adim), String(n + 1))
  return true
}

export const hatirlatGonder = (oturum: string, adim: string) => yayinGonder(tazeleKonusu(oturum), 'hatirlat', { adim })
