// Şubenin haftalık ders günü ve saati (saf fonksiyonlar). Veritabanındaki biçim: "2 10:00,4 14:00" (gün 1 Pazartesi, 7 Pazar).

export interface DersSaati {
  /** 1 Pazartesi, 7 Pazar */
  gun: number
  /** SS:DD */
  saat: string
}

export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

export const haftaninGunu = (d: Date) => d.getDay() || 7
const ayniGun = (a: Date, b: Date) => a.toDateString() === b.toDateString()

export function saatleriCoz(metin: string | null | undefined): DersSaati[] {
  return (metin ?? '')
    .split(',')
    .map((p) => /^([1-7]) (\d{2}:\d{2})$/.exec(p.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ gun: Number(m[1]), saat: m[2] }))
}

/** Güne ve saate göre sıralı, yinelenenler atılmış metin; hiç ders yoksa null */
export function saatleriYaz(saatler: DersSaati[]): string | null {
  const parcalar = saatler.filter((s) => /^\d{2}:\d{2}$/.test(s.saat)).map((s) => `${s.gun} ${s.saat}`)
  return [...new Set(parcalar)].sort().join(',') || null
}

/** "Sal 10:00, Per 14:00" */
export const saatMetni = (saatler: DersSaati[]) => saatler.map((s) => `${KISA[s.gun - 1]} ${s.saat}`).join(', ')

/** Yoklaması alınmış son dersin günü ve yarım saate yuvarlanmış saati (ders saati girilirken öneri olarak) */
export function gecmistenSaat(oturumlar: { basladi: string; katilan: number }[]): DersSaati | null {
  const son = oturumlar.filter((o) => o.katilan > 0).sort((a, b) => b.basladi.localeCompare(a.basladi))[0]
  if (!son) return null
  const d = new Date(son.basladi)
  const dk = Math.min(Math.round((d.getHours() * 60 + d.getMinutes()) / 30) * 30, 23 * 60 + 30)
  return { gun: haftaninGunu(d), saat: `${String(Math.floor(dk / 60)).padStart(2, '0')}:${String(dk % 60).padStart(2, '0')}` }
}

export interface GununDersi {
  id: string
  saat: string
}

/**
 * Bugün dersi olan şubeler: sıradaki ders önce (başlayalı 90 dakikayı geçmemiş ya da daha başlamamış), saati geçip
 * yapılmamış olanlar sonda. Bugün yoklaması alınmış ders düşer; aynı gün ikinci dersi varsa o kalır.
 */
export function gununDersleri(subeler: { id: string; saatler: DersSaati[]; oturumlar: { basladi: string; katilan: number }[] }[], simdi: Date): { dersler: GununDersi[]; yapilan: Set<string> } {
  const dersler: GununDersi[] = []
  const yapilan = new Set<string>()
  for (const s of subeler) {
    const bugun = s.saatler.filter((x) => x.gun === haftaninGunu(simdi)).map((x) => x.saat).sort()
    if (bugun.length === 0) continue
    const alinan = s.oturumlar.filter((o) => o.katilan > 0 && ayniGun(new Date(o.basladi), simdi)).length
    if (alinan >= bugun.length) yapilan.add(s.id)
    else dersler.push({ id: s.id, saat: bugun[alinan] })
  }
  const dk = (saat: string) => Number(saat.slice(0, 2)) * 60 + Number(saat.slice(3))
  const an = simdi.getHours() * 60 + simdi.getMinutes()
  const gecti = (d: GununDersi) => (dk(d.saat) + 90 < an ? 1 : 0)
  dersler.sort((a, b) => gecti(a) - gecti(b) || a.saat.localeCompare(b.saat))
  return { dersler, yapilan }
}

/** Hoca başka bir süre yazmadıysa: iki ders saati ve arası */
export const DERS_DK = 90
/** Ders, saatinden en çok bu kadar önce açılmışsa o dersin saatine sayılır */
const ERKEN_DK = 45

/**
 * Oturumun ait olduğu dersin bitiş anı (ms). Oturum bugün açılmış ve kayıtlı bir ders saatine denk geliyorsa o saat + süre;
 * ders saati girilmemişse, oturum başka saatte açılmışsa ya da süre zaten dolmuşsa null.
 */
export function dersBitisi(saatler: DersSaati[], basladi: string, sureDk: number, simdi: Date): number | null {
  const acilis = new Date(basladi)
  if (Number.isNaN(acilis.getTime()) || !ayniGun(acilis, simdi)) return null
  const adaylar = saatler
    .filter((s) => s.gun === haftaninGunu(acilis))
    .map((s) => new Date(acilis).setHours(Number(s.saat.slice(0, 2)), Number(s.saat.slice(3)), 0, 0))
    .filter((bas) => acilis.getTime() >= bas - ERKEN_DK * 60_000 && acilis.getTime() < bas + sureDk * 60_000)
    .sort((a, b) => Math.abs(acilis.getTime() - a) - Math.abs(acilis.getTime() - b))
  if (adaylar.length === 0) return null
  const bitis = adaylar[0] + sureDk * 60_000
  return bitis > simdi.getTime() ? bitis : null
}
