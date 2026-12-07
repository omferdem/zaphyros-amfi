// Oyunlar ve yarışmalar için ses efektleri ve müzik. Dosya gerekmez: hepsi Web Audio ile üretilir (telif sorunu yoktur).
// Sesler ses2/ klasöründedir (v0.83: hocanın ses laboratuvarında seçtiği yeni sesler).
// Hoca "Diğer" menüsünden sesi ve müziği ayrı ayrı kapatabilir.
import { useEffect, useRef, useState } from 'react'
import type { OyunAnahtari } from './oyun'
import { type Motor, MUZIK_KAZANCI, motorKur } from './ses2/motor'
import { yeniEfekt } from './ses2/efektler'
import { type Calan, muzikCal, stinger } from './ses2/calar'
import { OYUN_MUZIGI, TARZLAR, type TarzAdi } from './ses2/muzik'
import { KATMAN, useUstKatman } from './katmanlar'

export type Ses = 'tik' | 'dogru' | 'yanlis' | 'zafer' | 'yenilgi' | 'geri' | 'sure_bitti' | 'whoosh' | 'alkis' | 'baslat' | 'vurus' | 'kukreme' | 'kurt' | 'roket' | 'dusus' | 'gedik' | 'fetih'

const SES_ANAHTARI = 'amfi_ses'
const MUZIK_ANAHTARI = 'amfi_muzik'
const DUZEY_ANAHTARI = 'amfi_ses_duzeyi'
let baglam: AudioContext | null = null
let motor: Motor | null = null

// Canlı provada perde hocanın kendi ayarlarına dokunmadan sessiz başlar; prova sayfasındaki düğme açıp kapatır
const provaPerdesi = typeof window !== 'undefined' && window.name === 'prova-perde'
const provaAyari = new Map<string, boolean>()

function oku(anahtar: string): boolean {
  if (provaPerdesi) return provaAyari.get(anahtar) ?? false
  try {
    // Yeni cihazda ses ve müzik KAPALIDIR; hoca açarsa tercih bu tarayıcıda kalır
    return localStorage.getItem(anahtar) === '1'
  } catch {
    return false
  }
}

function yaz(anahtar: string, acik: boolean): void {
  if (provaPerdesi) provaAyari.set(anahtar, acik)
  else
    try {
      localStorage.setItem(anahtar, acik ? '1' : '0')
    } catch {
      // Depolama kapalıysa ayar yalnızca bu açılışta geçerli olmaz; ses açık kalır
    }
  window.dispatchEvent(new Event('amfi-ses-ayari'))
}

export const sesAcikMi = () => oku(SES_ANAHTARI)
export const sesAyarla = (acik: boolean) => yaz(SES_ANAHTARI, acik)
export const muzikAcikMi = () => oku(MUZIK_ANAHTARI)
export const muzikAyarla = (acik: boolean) => yaz(MUZIK_ANAHTARI, acik)

// Prova sayfasından gelen ses düğmesi: yalnız prova çerçevelerinde dinlenir
if (typeof window !== 'undefined' && (provaPerdesi || window.name.startsWith('amfi-prova-')))
  window.addEventListener('message', (e: MessageEvent) => {
    const v = e.data as { tur?: string; acik?: boolean } | null
    if (e.origin !== window.location.origin || v?.tur !== 'prova-ses') return
    sesAyarla(!!v.acik)
    muzikAyarla(!!v.acik && provaPerdesi)
  })

/** Ses düzeyi 0-100 (varsayılan 80); hem efektleri hem müziği etkiler. */
export function sesDuzeyi(): number {
  try {
    const v = Number(localStorage.getItem(DUZEY_ANAHTARI))
    return Number.isFinite(v) && localStorage.getItem(DUZEY_ANAHTARI) !== null ? Math.max(0, Math.min(100, v)) : 80
  } catch {
    return 80
  }
}
export function sesDuzeyiAyarla(v: number): void {
  const d = Math.max(0, Math.min(100, Math.round(v)))
  try {
    localStorage.setItem(DUZEY_ANAHTARI, String(d))
  } catch {
    /* saklanamazsa bu açılışta geçerli olur */
  }
  motor?.anaDuzey(d / 100)
  window.dispatchEvent(new Event('amfi-ses-ayari'))
}

/** Ses motorunu kurar (ilk çağrıda, bir dokunuştan sonra); çıkışta sıkıştırıcı, oda yankısı ve müzik yolu vardır (ses2/motor). */
function hazirla(): Motor {
  baglam ??= new AudioContext()
  if (baglam.state === 'suspended') void baglam.resume()
  motor ??= motorKur(baglam, sesDuzeyi() / 100)
  return motor
}

/** Efekti çalar; ses kapalıysa ya da tarayıcı izin vermiyorsa sessizce geçer. */
export function sesCal(ad: Ses): void {
  if (!sesAcikMi()) return
  try {
    yeniEfekt(hazirla(), ad)
    // Büyük darbelerde perde sarsılır
    if (ad === 'vurus' || ad === 'gedik' || ad === 'fetih') ekranSars()
    if (ad === 'dusus') setTimeout(ekranSars, 620)
  } catch {
    // Ses desteklenmiyorsa oyun yine çalışır
  }
}

// ---------------------------------------------------------------------------
// Müzik: tarz başına 8 ölçülük döngü (ses2/muzik). Soru süresi azaldıkça tempo artar; durdurulunca yumuşakça kısılır.

let muzikIstegi = 0
let istenenTarz: TarzAdi = 'soru'
let calan: { c: Calan; tarz: TarzAdi } | null = null
let durdurmaBekleme: ReturnType<typeof setTimeout> | null = null
let kalanSn: number | null = null

function muzikBaslat(): void {
  if (calan) return
  try {
    const m = hazirla()
    m.muzikYolu.gain.cancelScheduledValues(m.ctx.currentTime)
    m.muzikYolu.gain.setValueAtTime(0.0001, m.ctx.currentTime)
    m.muzikYolu.gain.setTargetAtTime(MUZIK_KAZANCI, m.ctx.currentTime, 0.4)
    const c = muzikCal(m, TARZLAR[istenenTarz])
    c.kalanAyarla(kalanSn)
    calan = { c, tarz: istenenTarz }
  } catch {
    calan = null
  }
}

function muzikDurdur(): void {
  if (!calan || !motor) return
  const { c } = calan
  calan = null
  c.durdur()
  motor.muzikYolu.gain.cancelScheduledValues(motor.ctx.currentTime)
  motor.muzikYolu.gain.setTargetAtTime(0.0001, motor.ctx.currentTime, 0.2)
}

function muzikDurumunuGuncelle(): void {
  if (muzikIstegi > 0 && muzikAcikMi()) {
    // Başka tarz istendiyse müzik değişir
    if (calan && calan.tarz !== istenenTarz) muzikDurdur()
    muzikBaslat()
  } else muzikDurdur()
}

if (typeof window !== 'undefined') window.addEventListener('amfi-ses-ayari', muzikDurumunuGuncelle)

/** Müzik isteği ekler (+1) ya da kaldırır (-1). Soru geçişlerinde müzik kesilmesin diye durdurma kısa bir süre geciktirilir. */
function muzikIste(delta: 1 | -1, tarz?: TarzAdi): void {
  muzikIstegi = Math.max(0, muzikIstegi + delta)
  if (delta === 1) istenenTarz = tarz ?? 'soru'
  if (durdurmaBekleme) clearTimeout(durdurmaBekleme)
  if (muzikIstegi > 0) muzikDurumunuGuncelle()
  else durdurmaBekleme = setTimeout(muzikDurumunuGuncelle, 900)
}

/** Soru süresinin son saniyeleri: müzik hızlanır (null: normal tempo) */
function muzikKalan(sn: number | null): void {
  kalanSn = sn
  calan?.c.kalanAyarla(sn)
}

/** Sonuç açılınca kısa vurgu: sınıfın çoğu bildiyse majör, bilemediyse minör */
function sonucVurgusu(cogunlukDogru: boolean): void {
  if (!sesAcikMi()) return
  try {
    stinger(hazirla(), cogunlukDogru)
  } catch {
    /* ses yoksa geçilir */
  }
}

/** Etkin olduğu sürece yarışma müziği çalar (ses ayarı "müzik" kapalıysa çalmaz). */
export function useMuzik(etkin: boolean, oyun?: OyunAnahtari, tarz?: TarzAdi): void {
  useEffect(() => {
    if (!etkin) return
    muzikIste(1, tarz ?? (oyun ? OYUN_MUZIGI[oyun] : undefined))
    return () => muzikIste(-1)
  }, [etkin, oyun, tarz])
}

/** Ses ve müzik ayarlarını izleyen kanca (menüdeki düğmeler için). */
export function useSesAyari(): [boolean, (a: boolean) => void] {
  const [acik, setAcik] = useState(sesAcikMi)
  useEffect(() => {
    const g = () => setAcik(sesAcikMi())
    window.addEventListener('amfi-ses-ayari', g)
    return () => window.removeEventListener('amfi-ses-ayari', g)
  }, [])
  return [acik, sesAyarla]
}

export function useSesDuzeyi(): [number, (v: number) => void] {
  const [d, setD] = useState(sesDuzeyi)
  useEffect(() => {
    const g = () => setD(sesDuzeyi())
    window.addEventListener('amfi-ses-ayari', g)
    return () => window.removeEventListener('amfi-ses-ayari', g)
  }, [])
  return [d, sesDuzeyiAyarla]
}

export function useMuzikAyari(): [boolean, (a: boolean) => void] {
  const [acik, setAcik] = useState(muzikAcikMi)
  useEffect(() => {
    const g = () => setAcik(muzikAcikMi())
    window.addEventListener('amfi-ses-ayari', g)
    return () => window.removeEventListener('amfi-ses-ayari', g)
  }, [])
  return [acik, muzikAyarla]
}

/** Oyun sahnesinde: oyun sürerken müzik; yeni soru oynanınca tık, oyun bitince zafer ya da yenilgi sesi. */
export function useOyunSesi(oynanan: number, bitti: boolean, kazandi: boolean, oyun?: OyunAnahtari): void {
  // Üstte lobi, final ya da pencere varken alttaki oyun susar
  const ortulu = useUstKatman() >= KATMAN.menu
  useMuzik(!bitti && !ortulu, oyun)
  const onceki = useRef({ oynanan, bitti })
  useEffect(() => {
    const o = onceki.current
    if (ortulu) {
      onceki.current = { oynanan, bitti }
      return
    }
    if (bitti && !o.bitti) {
      sesCal(kazandi ? 'zafer' : 'yenilgi')
      if (kazandi) setTimeout(() => sesCal('alkis'), 700)
    } else if (oynanan > o.oynanan && !bitti) sesCal('whoosh')
    onceki.current = { oynanan, bitti }
  }, [oynanan, bitti, kazandi, ortulu])
}

/**
 * Soru sahnesinde (Zapoot, quiz kapısı): soru açıkken müzik (son 5 saniyede hızlanır), geri sayım tıkı, süre bitince zil,
 * sonuç açılınca majör ya da minör vurgu. kalanSn null ise süre sesi çalmaz. `cogunlukDogru`: sınıfın çoğu bildi mi
 * (bilinmiyorsa majör).
 */
export function useSoruSesi(soruDurum: 'acik' | 'sonuc' | null, kalanSn: number | null, cogunlukDogru?: boolean): void {
  const ortulu = useUstKatman() >= KATMAN.menu
  useMuzik(soruDurum === 'acik' && !ortulu)
  const onceki = useRef<{ durum: typeof soruDurum; kalan: number | null }>({ durum: soruDurum, kalan: kalanSn })
  const cogunluk = useRef(cogunlukDogru)
  cogunluk.current = cogunlukDogru
  const vurgu = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    muzikKalan(soruDurum === 'acik' ? kalanSn : null)
    return () => muzikKalan(null)
  }, [soruDurum, kalanSn])
  useEffect(() => {
    const o = onceki.current
    if (ortulu) {
      onceki.current = { durum: soruDurum, kalan: kalanSn }
      return
    }
    if (soruDurum === 'acik' && o.durum !== 'acik') sesCal('baslat')
    // Dağılım sonuçla birlikte birkaç yüz milisaniye sonra gelir; vurgu ona göre seçilir
    if (soruDurum === 'sonuc' && o.durum === 'acik') {
      clearTimeout(vurgu.current)
      vurgu.current = setTimeout(() => sonucVurgusu(cogunluk.current ?? true), 650)
    }
    if (soruDurum === 'acik' && kalanSn !== null && kalanSn !== o.kalan) {
      if (kalanSn === 0) sesCal('sure_bitti')
      else if (kalanSn <= 5) sesCal('geri')
    }
    onceki.current = { durum: soruDurum, kalan: kalanSn }
  }, [soruDurum, kalanSn, ortulu])
  useEffect(() => () => clearTimeout(vurgu.current), [])
}

/** İnternet bağlantısı var mı (tarayıcının çevrimiçi/çevrimdışı olayları). */
export function useCevrimici(): boolean {
  const [acik, setAcik] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const a = () => setAcik(true)
    const k = () => setAcik(false)
    window.addEventListener('online', a)
    window.addEventListener('offline', k)
    return () => {
      window.removeEventListener('online', a)
      window.removeEventListener('offline', k)
    }
  }, [])
  return acik
}

/** Büyük olaylarda (ejderhanın son darbesi, elenme) en üstteki oyun sahnesini kısa süre sarsar; hareketi azalt ayarına uyar. */
export function ekranSars(): void {
  if (typeof document === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const sahneler = document.querySelectorAll<HTMLElement>('div.fixed.inset-0.z-40')
  const el = sahneler[sahneler.length - 1]
  if (!el) return
  el.classList.remove('ekran-sars')
  void el.offsetWidth
  el.classList.add('ekran-sars')
  setTimeout(() => el.classList.remove('ekran-sars'), 600)
}
