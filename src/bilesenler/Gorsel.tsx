import { useEffect, useMemo, useState } from 'react'
import { kimlikSirasi } from '../lib/kimlik'
import type { OyunAnahtari } from '../lib/oyun'

/** public/gorseller altındaki bir görselin adresi (site alt klasörde yayınlansa da doğru çalışır). */
export function gorselAdresi(ad: string): string {
  return `${import.meta.env.BASE_URL}gorseller/${ad}`
}

const onYuklendi = new Set<string>()

/** Verilen görselleri tarayıcı önbelleğine önceden alır; her dosya oturum boyunca en çok bir kez istenir. */
export function gorselOnYukle(adlar: readonly string[]): void {
  if (typeof Image === 'undefined') return
  for (const ad of adlar) {
    if (onYuklendi.has(ad)) continue
    onYuklendi.add(ad)
    const img = new Image()
    img.src = gorselAdresi(ad)
  }
}

const OYUN_GORSELLERI: Partial<Record<OyunAnahtari, readonly string[]>> = {
  kale: ['arka-kale-harita.webp', 'kale-merkez.webp', 'kale-asker.webp', 'efekt-ates.webp', 'efekt-darbe.webp', 'efekt-kalkan.webp'],
  kavga: [
    'arka-sokak.webp',
    'kavga-yildiz.webp',
    'kavga-1-bekle.webp', 'kavga-1-yumruk.webp', 'kavga-1-tekme.webp', 'kavga-1-salto.webp', 'kavga-1-yere.webp', 'kavga-1-zafer.webp',
    'kavga-2-bekle.webp', 'kavga-2-yumruk.webp', 'kavga-2-tekme.webp', 'kavga-2-salto.webp', 'kavga-2-yere.webp', 'kavga-2-zafer.webp',
    'kavga-3-bekle.webp', 'kavga-3-yumruk.webp', 'kavga-3-tekme.webp', 'kavga-3-salto.webp', 'kavga-3-yere.webp', 'kavga-3-zafer.webp',
  ],
  ejderha: ['arka-ejderha.webp', 'ejderha.webp', 'ejderha-yaralandi.webp', 'ejderha-oldu.webp', 'efekt-ates.webp', 'efekt-darbe.webp'],
  roket: ['arka-roket-yatay.webp', 'efekt-turbo.webp', 'efekt-darbe.webp'],
  arena: ['arka-arena.webp', 'efekt-darbe.webp'],
  zombi: ['arka-zombi.webp', 'zombi-1.webp', 'zombi-2.webp', 'zombi-3.webp', 'efekt-yakalandi.webp'],
  orman: ['arka-orman.webp', 'orman-ev.webp', 'orman-fener.webp', 'orman-kurt.webp'],
  kule: ['arka-kule.webp', 'arka-kule-gok.webp', 'blok-1.webp', 'blok-2.webp', 'blok-3.webp', 'blok-4.webp', 'blok-5.webp', 'blok-6.webp'],
  halat: ['arka-halat.webp', 'ogrenci-1-cek.webp', 'ogrenci-1-sevin.webp', 'ogrenci-1-dus.webp', 'ogrenci-2-cek.webp', 'ogrenci-2-sevin.webp', 'ogrenci-2-dus.webp'],
  nisan: ['arka-nisan-manzara.webp', 'nisan-patlama.webp', 'nisan-balon-kirmizi.webp', 'nisan-balon-mavi.webp', 'nisan-balon-yesil.webp', 'nisan-balon-altin.webp', 'nisan-teneke.webp', 'nisan-ufo-drone.webp'],
  okculuk: ['arka-ok-alan.webp', 'ok-hedef-tahta.webp', 'ok-ok.webp'],
  dart: ['arka-ok-alan.webp', 'ok-dart-tahta.webp', 'ok-dart.webp'],
}

/** Oyun açıldığında o oyunun poz ve efekt görsellerini önceden yükleyip ilk tur titremesini önler. */
export function useOyunOnYukle(oyun: OyunAnahtari | null, etkin = true): void {
  useEffect(() => {
    if (!etkin || !oyun) return
    const liste = OYUN_GORSELLERI[oyun]
    if (liste) gorselOnYukle(liste)
  }, [oyun, etkin])
}

/** Arka plan görselli CSS stili; dosya yoksa yalnızca verilen yedek zemin görünür. */
export function arkaPlan(ad: string, yedek = 'linear-gradient(135deg, #0b1030, #1a1450)'): React.CSSProperties {
  return { backgroundImage: `linear-gradient(rgba(7,10,31,0.25), rgba(7,10,31,0.55)), url("${gorselAdresi(ad)}"), ${yedek}`, backgroundSize: 'cover', backgroundPosition: 'center' }
}

/**
 * Görsel (ör. "roket-1.webp"); dosya yoksa ya da yüklenemezse emoji gösterir. Böylece görseller eksik olsa da hiçbir sahne bozulmaz.
 */
export default function Gorsel({ ad, emoji, className = '', emojiClass, alt = '', poz }: { ad: string; emoji: string; /** Poz (kos, cek, dus, sevin, vur...): `ogrenci-3.webp` için `ogrenci-3-kos.webp` denenir; yoksa tek görsele, o da yoksa emojiye düşer */ poz?: string; className?: string; /** Görsel yoksa emojinin boyutu (verilmezse className) */ emojiClass?: string; alt?: string }) {
  const [hata, setHata] = useState(false)
  const [pozYok, setPozYok] = useState<string | null>(null)
  // Eksik poz dosyasında yedek zinciri: tirman -> kos -> pozsuz görsel -> emoji
  const yedekPoz = poz === 'tirman' ? 'kos' : null
  const gecerliPoz = !poz || pozYok === 'hepsi' ? null : pozYok === poz ? yedekPoz : poz
  const pozluAd = gecerliPoz ? ad.replace(/\.webp$/, `-${gecerliPoz}.webp`) : ad
  // Karakterler boşta da yaşar: her biri kendi hızında ve gecikmesiyle hafifçe nefes alıp sallanır (aynı anda hareket etmezler)
  const canli = /^(ogrenci|kahraman|zombi|roket)-\d/.test(ad)
  const canliStil = useMemo<React.CSSProperties | undefined>(() => (canli ? { animationDuration: `${2.2 + Math.random() * 1.6}s`, animationDelay: `-${(Math.random() * 3).toFixed(2)}s` } : undefined), [canli])
  if (hata) return <span className={emojiClass ?? className} aria-hidden>{emoji}</span>
  return <img key={pozluAd} src={gorselAdresi(pozluAd)} alt={alt} className={`object-contain select-none ${poz ? 'poz-gecis' : ''} ${canli ? 'karakter-canli' : ''} ${className}`} style={canliStil} draggable={false} loading="lazy" onError={() => {
    if (!gecerliPoz) setHata(true)
    else if (gecerliPoz === poz && yedekPoz) setPozYok(poz)
    else setPozYok('hepsi')
  }} />
}

/** Bir addan 1 ile n arasında sabit bir sıra numarası (aynı öğrenci hep aynı karakteri alır; kural kimlik.ts'dedir). */
export const adIndeksi = kimlikSirasi
