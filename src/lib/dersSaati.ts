// Şubenin haftalık ders günü ve saati (saf fonksiyonlar). Veritabanındaki biçim: "2 10:00-11:30,4 14:00" (gün 1 Pazartesi, 7 Pazar;
// bitiş yazılmamış olabilir).

export interface DersSaati {
  /** 1 Pazartesi, 7 Pazar */
  gun: number
  /** SS:DD */
  saat: string
  /** Bitiş, SS:DD; hoca yazmadıysa yok (o zaman kalan süre de sayılmaz) */
  bitis?: string
}

export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

export const haftaninGunu = (d: Date) => d.getDay() || 7
const ayniGun = (a: Date, b: Date) => a.toDateString() === b.toDateString()

export function saatleriCoz(metin: string | null | undefined): DersSaati[] {
  return (metin ?? '')
    .split(',')
    .map((p) => /^([1-7]) (\d{2}:\d{2})(?:-(\d{2}:\d{2}))?$/.exec(p.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ gun: Number(m[1]), saat: m[2], ...(m[3] ? { bitis: m[3] } : {}) }))
}

/** Güne ve saate göre sıralı, yinelenenler atılmış metin; hiç ders yoksa null */
export function saatleriYaz(saatler: DersSaati[]): string | null {
  const parcalar = saatler.filter((s) => /^\d{2}:\d{2}$/.test(s.saat)).map((s) => `${s.gun} ${s.saat}${/^\d{2}:\d{2}$/.test(s.bitis ?? '') ? `-${s.bitis}` : ''}`)
  return [...new Set(parcalar)].sort().join(',') || null
}

const dakika = (saat: string) => Number(saat.slice(0, 2)) * 60 + Number(saat.slice(3))

/** Dersin süresi (dakika); bitiş yazılmamışsa null, bitiş başlangıçtan önceyse 0 ya da eksi */
export const dersDakikasi = (s: DersSaati): number | null => (s.saat && s.bitis ? dakika(s.bitis) - dakika(s.saat) : null)

/** "Sal 10:00-11:30, Per 14:00" */
export const saatMetni = (saatler: DersSaati[]) => saatler.map((s) => `${KISA[s.gun - 1]} ${s.saat}${s.bitis ? `-${s.bitis}` : ''}`).join(', ')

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

/** Ders, saatinden en çok bu kadar önce açılmışsa o dersin saatine sayılır */
const ERKEN_DK = 45

/**
 * Oturumun ait olduğu dersin bitiş anı (ms): hocanın yazdığı bitiş saati. Bitiş yazılmamışsa, oturum başka saatte ya da başka
 * gün açılmışsa ya da süre dolmuşsa null; süre hiçbir zaman tahmin edilmez.
 */
export function dersBitisi(saatler: DersSaati[], basladi: string, simdi: Date): number | null {
  const acilis = new Date(basladi)
  if (Number.isNaN(acilis.getTime()) || !ayniGun(acilis, simdi)) return null
  const an = (saat: string) => new Date(acilis).setHours(Number(saat.slice(0, 2)), Number(saat.slice(3)), 0, 0)
  const aday = saatler
    .filter((s) => s.gun === haftaninGunu(acilis) && (dersDakikasi(s) ?? 0) > 0)
    .map((s) => ({ bas: an(s.saat), bit: an(s.bitis!) }))
    .filter((d) => acilis.getTime() >= d.bas - ERKEN_DK * 60_000 && acilis.getTime() < d.bit)
    .sort((a, b) => Math.abs(acilis.getTime() - a.bas) - Math.abs(acilis.getTime() - b.bas))[0]
  return aday && aday.bit > simdi.getTime() ? aday.bit : null
}
