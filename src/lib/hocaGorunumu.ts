// Hocanın perdedeki karakteri: her hoca kendi görünümünü seçer. Seçim bu bilgisayarda saklanır ve hesabın kullanıcı
// bilgisine de yazılır (başka bilgisayarda giriş yapınca gelir). Görsel dosyası henüz yoksa klasik hoca gösterilir.
import { useEffect, useSyncExternalStore } from 'react'
import { gorselAdresi } from '../bilesenler/Gorsel'
import { supabase } from './supabase'

export const HOCA_TIPLERI = [
  { anahtar: 'klasik', ad: 'Klasik hoca', onek: 'hoca', emoji: '👨‍🏫' },
  { anahtar: 'kel', ad: 'Kel hoca', onek: 'hoca-kel', emoji: '👨‍🦲' },
  { anahtar: 'kadin-kapali', ad: 'Hanım hoca (başörtülü)', onek: 'hoca-kadin-kapali', emoji: '🧕' },
  { anahtar: 'kadin-acik', ad: 'Hanım hoca (başı açık)', onek: 'hoca-kadin-acik', emoji: '👩‍🏫' },
] as const

export type HocaTipi = (typeof HOCA_TIPLERI)[number]['anahtar']

const ANAHTAR = 'zapedu.hocaGorunumu'
const dinleyiciler = new Set<() => void>()

function tipMi(v: unknown): v is HocaTipi {
  return HOCA_TIPLERI.some((t) => t.anahtar === v)
}

export function secilenHocaTipi(): HocaTipi {
  try {
    const v = localStorage.getItem(ANAHTAR)
    return tipMi(v) ? v : 'klasik'
  } catch {
    return 'klasik'
  }
}

function bildir() {
  dinleyiciler.forEach((f) => f())
}

/** Seçimi kaydeder; hesaba yazılması arka planda denenir */
export function hocaTipiSec(tip: HocaTipi): void {
  try {
    localStorage.setItem(ANAHTAR, tip)
  } catch {
    /* depolama kapalıysa yalnız bu sayfada geçerli kalmaz */
  }
  bildir()
  void supabase.auth.updateUser({ data: { hoca_gorunumu: tip } }).catch(() => {})
}

/** Girişten sonra hesaptaki seçimi bu bilgisayara alır (yerel seçim yoksa) */
export async function hocaTipiniHesaptanAl(): Promise<void> {
  try {
    if (localStorage.getItem(ANAHTAR)) return
    const { data } = await supabase.auth.getUser()
    const v = data.user?.user_metadata?.hoca_gorunumu
    if (tipMi(v)) {
      localStorage.setItem(ANAHTAR, v)
      bildir()
    }
  } catch {
    /* ağ yoksa klasik kalır */
  }
}

const hazirOnbellek = new Map<HocaTipi, boolean>()

/** Tipin görsel dosyası (normal poz) yayında var mı? Bir kez denenir. */
function tipHazirMi(tip: HocaTipi): Promise<boolean> {
  const onbellek = hazirOnbellek.get(tip)
  if (onbellek !== undefined) return Promise.resolve(onbellek)
  if (tip === 'klasik') {
    // Önbelleğe de yazılır: yoksa seçim ekranında klasik kart kapalı kalır ve geri dönülemez
    hazirOnbellek.set(tip, true)
    return Promise.resolve(true)
  }
  const onek = HOCA_TIPLERI.find((t) => t.anahtar === tip)!.onek
  return new Promise((coz) => {
    const img = new Image()
    img.onload = () => coz(true)
    img.onerror = () => coz(false)
    img.src = gorselAdresi(`${onek}-normal.webp`)
  }).then((v) => {
    hazirOnbellek.set(tip, v as boolean)
    return v as boolean
  })
}

function abone(f: () => void) {
  dinleyiciler.add(f)
  return () => void dinleyiciler.delete(f)
}

/** Hangi tiplerin görseli hazır (seçim ekranı için) */
export function useHazirTipler(): Record<HocaTipi, boolean | null> {
  const ayni = useSyncExternalStore(abone, () => hazirOnbellek.size)
  useEffect(() => {
    let iptal = false
    for (const t of HOCA_TIPLERI) void tipHazirMi(t.anahtar).then(() => !iptal && bildir())
    return () => {
      iptal = true
    }
  }, [])
  void ayni
  return Object.fromEntries(HOCA_TIPLERI.map((t) => [t.anahtar, hazirOnbellek.get(t.anahtar) ?? null])) as Record<HocaTipi, boolean | null>
}

/**
 * Perdede kullanılacak hoca görseli: `<Gorsel ad={useHocaDosyasi()} poz="mutlu" />`.
 * Seçilen tipin görseli yoksa klasik hoca döner.
 */
export function useHocaDosyasi(onek: 'hoca' | 'hoca-yaris' = 'hoca'): string {
  const secilen = useSyncExternalStore(abone, secilenHocaTipi)
  useEffect(() => {
    if (secilen !== 'klasik' && !hazirOnbellek.has(secilen)) void tipHazirMi(secilen).then(bildir)
  }, [secilen])
  const tip = secilen === 'klasik' || hazirOnbellek.get(secilen) ? secilen : 'klasik'
  const t = HOCA_TIPLERI.find((x) => x.anahtar === tip)!
  return onek === 'hoca-yaris' ? (tip === 'klasik' ? 'hoca-yaris.webp' : `${t.onek}-yaris.webp`) : `${t.onek}.webp`
}
