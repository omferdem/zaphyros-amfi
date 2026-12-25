// Kumanda köprüsünün kuralları (saf fonksiyonlar)

export interface KopruKarsisi {
  pc: string
  yer: 'sahne' | 'panel'
  gorunur: boolean
  oturum: string | null
}

/** Birden çok sayfa cevap verdiyse: telefondaki dersin perdesi, sonra başka perde, sonra görünen panel */
export function karsiSec(l: KopruKarsisi[], oturum: string): KopruKarsisi | null {
  const puan = (k: KopruKarsisi) => (k.yer === 'sahne' ? 4 : 0) + (oturum && k.oturum === oturum ? 2 : 0) + (k.gorunur ? 1 : 0)
  return [...l].sort((a, b) => puan(b) - puan(a))[0] ?? null
}

interface SiraliSube {
  id: string
  mevcut: number
  acik: unknown
}

/** Süren ders önce, sonra bugünün sıradaki dersleri, sonra öğrencisi olan şubeler; boş hazırlık şubeleri yalnız başka şube yoksa listelenir */
export function kopruSirala<T extends SiraliSube>(l: T[], gunun: string[]): T[] {
  const puan = (s: T) => (s.acik ? 0 : gunun.includes(s.id) ? 1 + gunun.indexOf(s.id) / 100 : 2)
  const dolu = l.filter((s) => s.mevcut > 0 || s.acik)
  return (dolu.length ? dolu : l)
    .map((s, i) => ({ s, i }))
    .sort((a, b) => puan(a.s) - puan(b.s) || a.i - b.i)
    .map((x) => x.s)
}
