// Ders sırasında oyun seçimini kısaltan öneriler: hocanın son oynattığı, en çok oynattığı ve henüz denemediği birer oyun.
// Bu dosya saftır (Supabase'e bağımlı değil); kullanım kaydını oyunKullanimi.ts okur.
import { OYUNLAR, OYUN_GRUBU, type OyunAnahtari } from './oyun'

export interface OyunKullanimi {
  mod: string | null
  grup: number | null
  baslangic: string
}

export interface OyunOnerisi {
  oyun: OyunAnahtari
  /** Kartta yazan gerekçe */
  neden: string
  /** Başlatılınca kullanılacak takım sayısı; bireysel oynanacaksa boş */
  grup: number | null
}

/** Hiç oynanmamış oyunlar bu sırayla önerilir: kuralı kısa ve bütün sınıfla oynananlar önce */
const DENEME_SIRASI: OyunAnahtari[] = ['kale', 'ejderha', 'zombi', 'roket', 'halat', 'merdiven', 'okculuk', 'dart', 'kule', 'orman', 'arena', 'nisan', 'hoca', 'kavga', 'takim']

/** Oyun için takım sayısı: en son oynatıldığı sayı; hiç oynatılmadıysa takım oyunlarında 3 (halat hep 2 takımdır, sayı istemez) */
export function onerilenGrup(oyun: OyunAnahtari, sonGrup: number | null | undefined): number | null {
  if (oyun === 'halat') return null
  const enCok = oyun === 'kavga' ? 3 : 10
  if (sonGrup && sonGrup >= 2) return Math.min(enCok, sonGrup)
  return OYUN_GRUBU[oyun] === 'takim' ? 3 : null
}

/** Üç ayrı oyun döner. `kullanim` sırasız olabilir; provalar çağırandan önce elenmiş olmalıdır. */
export function oyunOnerileri(kullanim: OyunKullanimi[]): OyunOnerisi[] {
  const sirali = kullanim.filter((k) => k.mod && k.mod in OYUNLAR).sort((a, b) => Date.parse(b.baslangic) - Date.parse(a.baslangic))
  const sayi = new Map<OyunAnahtari, number>()
  const sonGrup = new Map<OyunAnahtari, number | null>()
  for (const k of sirali) {
    const o = k.mod as OyunAnahtari
    sayi.set(o, (sayi.get(o) ?? 0) + 1)
    if (!sonGrup.has(o)) sonGrup.set(o, k.grup)
  }
  // Map ekleme sırasını korur: eşit sayıda yakın zamanda oynanan önce gelir
  const coktanAza = [...sayi].sort((a, b) => b[1] - a[1]).map(([o]) => o)
  const sonuc: OyunOnerisi[] = []
  const ekle = (oyun: OyunAnahtari | undefined, neden: string) => {
    if (oyun && !sonuc.some((s) => s.oyun === oyun)) sonuc.push({ oyun, neden, grup: onerilenGrup(oyun, sonGrup.get(oyun)) })
  }
  const son = sirali[0]?.mod as OyunAnahtari | undefined
  const enCok = coktanAza[0]
  ekle(son, son === enCok && (sayi.get(enCok) ?? 0) > 1 ? 'Son ve en çok oynattığın' : 'Son oynattığın')
  if (enCok !== son) ekle(enCok, 'En çok oynattığın')
  else ekle(coktanAza[1], 'Sık oynattığın')
  const denenmemis = DENEME_SIRASI.filter((o) => !sayi.has(o))
  if (denenmemis.length > 0) ekle(denenmemis[0], 'Henüz denemediğin')
  else ekle([...sonGrup.keys()].at(-1), 'Uzun süredir oynatmadığın')
  // Yeni başlayan hocada liste kısa kalırsa denenmemişlerle, o da yetmezse öteki oyunlarla üçe tamamlanır
  for (const o of denenmemis) if (sonuc.length < 3) ekle(o, 'Henüz denemediğin')
  for (const o of coktanAza) if (sonuc.length < 3) ekle(o, 'Sık oynattığın')
  return sonuc.slice(0, 3)
}

/** Düğmede yazan kısa ad: "Kale kuşatması" → "Kale", "Hedefi Vur: Dart" → "Dart" */
const KISA_ADLAR: Partial<Record<OyunAnahtari, string>> = { kale: 'Kale', ejderha: 'Ejderha', zombi: 'Zombi', roket: 'Roket', merdiven: 'Merdiven', okculuk: 'Okçuluk', dart: 'Dart', kule: 'Kule', orman: 'Orman', arena: 'Arena', halat: 'Halat' }
export const oyunKisaAdi = (o: OyunAnahtari) => KISA_ADLAR[o] ?? OYUNLAR[o].ad
