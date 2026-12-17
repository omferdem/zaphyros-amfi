// Sahne açıkken bilgisayarın ekranı uykuya geçmesin: hoca kumandadan (telefondan) slayt yönetirken
// bilgisayara dokunmaz ve kumandadan gelen hareket bilgisayarı uyandırmaz. Tarayıcının Screen Wake Lock API'si kullanılır.
import { useEffect } from 'react'

interface UykuKilidi {
  release: () => Promise<void>
}

/** aktif iken ekran uyanık tutulur; sekme gizlenip dönünce kilit yeniden alınır. Desteklenmiyorsa sessizce geçer. */
export function useEkranUyanik(aktif: boolean): void {
  useEffect(() => {
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<UykuKilidi> } }).wakeLock
    if (!aktif || !wl) return
    let kilit: UykuKilidi | null = null
    let bitti = false
    const al = async () => {
      if (bitti || kilit || document.visibilityState !== 'visible') return
      try {
        const k = await wl.request('screen')
        if (bitti) return void k.release().catch(() => {})
        kilit = k
        ;(k as unknown as EventTarget).addEventListener?.('release', () => {
          if (kilit === k) kilit = null
        })
      } catch {
        // Pil tasarrufu ya da izin yoksa kilit alınamaz; ders yine de sürer
      }
    }
    const gorunurluk = () => void al()
    document.addEventListener('visibilitychange', gorunurluk)
    void al()
    return () => {
      bitti = true
      document.removeEventListener('visibilitychange', gorunurluk)
      void kilit?.release().catch(() => {})
      kilit = null
    }
  }, [aktif])
}
