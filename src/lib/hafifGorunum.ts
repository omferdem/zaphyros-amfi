// Hafif görünüm: kalabalık sınıfta (60+ oyuncu) ya da ekran takılınca (düşük FPS) ağır efektler kapanır.
// Karar saf fonksiyondur (test edilir); kanca yalnız perdede kullanılır ve html öğesine data-hafif="1" yazar.
import { useEffect } from 'react'

export const HAFIF_OYUNCU_ESIGI = 60
export const HAFIF_FPS_ESIGI = 24

/** Hafif görünüm açılsın mı: oyuncu sayısı eşiği geçtiyse ya da ölçülen FPS eşiğin altındaysa. */
export function hafifGerekli(oyuncu: number, fps: number | null): boolean {
  return oyuncu >= HAFIF_OYUNCU_ESIGI || (fps !== null && fps < HAFIF_FPS_ESIGI)
}

/** Ortalama kare süresinden (ms) FPS. */
export const fpsHesapla = (ortalamaMs: number): number => (ortalamaMs > 0 ? 1000 / ortalamaMs : 60)

export function useHafifGorunum(oyuncu: number, etkin: boolean) {
  useEffect(() => {
    if (!etkin) return
    let fps: number | null = null
    let durdu = false
    let kare = 0
    let baslangic = performance.now()
    let ardisikDusuk = 0
    const uygula = () => {
      document.documentElement.dataset.hafif = hafifGerekli(oyuncu, fps) ? '1' : '0'
    }
    uygula()
    let raf = 0
    const dongu = (t: number) => {
      if (durdu) return
      kare++
      if (t - baslangic >= 3000) {
        const olculen = fpsHesapla((t - baslangic) / kare)
        // Gizli sekmede kare üretilmez; yalnız görünürken ölçülür. Üst üste iki düşük ölçüm gerekir (tek takılma sayılmaz).
        if (document.visibilityState === 'visible') {
          ardisikDusuk = olculen < HAFIF_FPS_ESIGI ? ardisikDusuk + 1 : 0
          fps = ardisikDusuk >= 2 ? olculen : null
          uygula()
        }
        kare = 0
        baslangic = t
      }
      raf = requestAnimationFrame(dongu)
    }
    raf = requestAnimationFrame(dongu)
    return () => {
      durdu = true
      cancelAnimationFrame(raf)
      delete document.documentElement.dataset.hafif
    }
  }, [oyuncu, etkin])
}
