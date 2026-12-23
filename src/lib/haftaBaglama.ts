// Haftaya bağlanmamış yoklamalı dersler için hafta önerisi (saf fonksiyon). Öneri yazılmaz; hoca görüp onaylar.
import { bosDeneme, bosHaftalar, takvimHaftasi } from './dersOnerisi'

export interface BagsizDers {
  id: string
  basladi: string
  katilan: number
  /** Önerilen hafta; doluysa ya da dönem dışındaysa null (hoca seçer) */
  oneri: number | null
}

export function bagsizDersler(
  oturumlar: { id: string; basladi: string; hafta_no: number | null; katilan: number; bitti?: string | null }[],
  { donemBaslangici, yoklamaSayisi, birim }: { donemBaslangici: string | null; yoklamaSayisi: number; birim: 'hafta' | 'ders' },
): BagsizDers[] {
  const bos = new Set(bosHaftalar(oturumlar, yoklamaSayisi))
  const sirali = [...oturumlar].sort((a, b) => a.basladi.localeCompare(b.basladi))
  // Birim "ders" ise takvim haftası ders numarası değildir: kendinden önceki derslerin ardından gelen ilk boş numara
  let sonNo = 0
  const sonuc: BagsizDers[] = []
  for (const o of sirali) {
    if (bosDeneme(o)) continue
    if (o.hafta_no !== null) {
      sonNo = Math.max(sonNo, o.hafta_no)
      continue
    }
    if (o.katilan === 0) continue
    const aday = birim === 'ders' ? ([...bos].filter((n) => n > sonNo).sort((a, b) => a - b)[0] ?? null) : donemBaslangici ? takvimHaftasi(donemBaslangici, new Date(o.basladi)) : null
    const oneri = aday !== null && bos.has(aday) ? aday : null
    if (oneri !== null) {
      bos.delete(oneri)
      sonNo = Math.max(sonNo, oneri)
    }
    sonuc.push({ id: o.id, basladi: o.basladi, katilan: o.katilan, oneri })
  }
  return sonuc
}
