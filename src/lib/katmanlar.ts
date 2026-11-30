// Hoca perdesinin katman sırası ve "tek ekran" kuralı. Yeni bir tam ekran sahne eklerken buradan bir katman seç ve
// kök öğesine useSahne(...) özelliklerini yay: üstte daha yüksek (ya da aynı katmanda daha sonra açılan) bir sahne
// varsa alttaki görünmez ve dokunulmaz olur, sesi susar.
//
// Katmanlar (alttan üste):
//   taban     ders ekranı (yoklama, slayt, soru)
//   onizleme  z-20  oyun başlamadan önceki dizilim
//   oyun      z-40  oyun sahnesi
//   menu      z-50  oyun sihirbazı, paket seçimi, quiz paneli, puan tablosu, karekod pencereleri
//   lobi      z-50  oyun lobisi
//   hazirlik  z-52  "etkinlik hazırlanıyor"
//   final     z-62  final töreni
//   tahta     z-70  yazı tahtası
//   yardim    z-80  rehber ve oyun provası
// Sahne olmayan şeritler: gerilim nabzı z-56, uyarı rozeti z-57, yorum bandı z-58, alt şerit z-60, kod şeridi z-64,
// araç şeridi z-65, araç menüsü z-70, bağlantı uyarısı z-90.
import { createContext, useContext, useEffect, useId, useSyncExternalStore } from 'react'

export const KATMAN = { taban: 0, onizleme: 20, oyun: 40, menu: 50, lobi: 51, hazirlik: 52, final: 62, tahta: 70, yardim: 80 } as const
export type KatmanAdi = Exclude<keyof typeof KATMAN, 'taban'>

/** Sahne olmayan, sahnelerin üstünde duran şerit ve rozetlerin sınıfları */
export const SERIT_SINIFI = { aracMenusu: 'z-[70]', gerilim: 'z-[56]', rozet: 'z-[57]' } as const

/** Tailwind sınıfları burada düz yazılır ki derleme onları görsün */
export const KATMAN_SINIFI: Record<KatmanAdi, string> = {
  onizleme: 'z-[20]',
  oyun: 'z-40',
  menu: 'z-50',
  lobi: 'z-50',
  hazirlik: 'z-[52]',
  final: 'z-[62]',
  tahta: 'z-[70]',
  yardim: 'z-[80]',
}

interface Kayit {
  oncelik: number
  sira: number
}

const kayitlar = new Map<string, Kayit>()
const dinleyiciler = new Set<() => void>()
let sayac = 0
let ust: { kimlik: string | null; oncelik: number } = { kimlik: null, oncelik: KATMAN.taban }

function yenidenHesapla() {
  let kimlik: string | null = null
  let en: Kayit | null = null
  for (const [k, v] of kayitlar) {
    if (!en || v.oncelik > en.oncelik || (v.oncelik === en.oncelik && v.sira > en.sira)) {
      kimlik = k
      en = v
    }
  }
  const oncelik = en?.oncelik ?? KATMAN.taban
  if (ust.kimlik === kimlik && ust.oncelik === oncelik) return
  ust = { kimlik, oncelik }
  dinleyiciler.forEach((d) => d())
}

export function sahneEkle(kimlik: string, oncelik: number): () => void {
  kayitlar.set(kimlik, { oncelik, sira: ++sayac })
  yenidenHesapla()
  return () => {
    kayitlar.delete(kimlik)
    yenidenHesapla()
  }
}

export const enUstSahne = () => ust

function abone(d: () => void) {
  dinleyiciler.add(d)
  return () => {
    dinleyiciler.delete(d)
  }
}

/** Ekrandaki en üst sahnenin katman önceliği (sahne yoksa 0) */
export function useUstKatman(): number {
  return useSyncExternalStore(abone, () => ust.oncelik, () => KATMAN.taban)
}

/** Bir sahnenin içinde çizilen alt sahneler (oyun önizlemesi, prova) için */
export const SahneIcinde = createContext(false)

/**
 * Tam ekran sahnenin kök öğesine yayılacak özellikler. Üstte başka bir sahne varsa bu sahne görünmez ve dokunulmaz olur.
 * `etkin` false ise sahne hiç kaydedilmez (ör. aynı bileşenin küçük görünümü).
 */
export function useSahne(katman: KatmanAdi, istenen = true) {
  // Önizleme ve prova içine çizilen oyun sahneleri ayrıca kaydedilmez; dıştaki sahne hepsini temsil eder
  const etkin = !useContext(SahneIcinde) && istenen
  const kimlik = useId()
  useEffect(() => (etkin ? sahneEkle(kimlik, KATMAN[katman]) : undefined), [kimlik, katman, etkin])
  const ustKimlik = useSyncExternalStore(abone, () => ust.kimlik, () => null)
  if (!etkin) return {}
  const ortulu = ustKimlik !== null && ustKimlik !== kimlik
  return { 'data-sahne': katman, 'data-katman': katman === 'menu' || katman === 'yardim' ? 'modal' : katman === 'tahta' ? 'cizim' : 'perde', 'data-ortulu': ortulu ? '' : undefined, inert: ortulu, 'aria-hidden': ortulu || undefined }
}
