// Sahne çizim kalitesi: oyuncu sayısı arttıkça sürekli animasyonlar ve filtreler (drop-shadow, blur) kapatılır.
// Filtreli ve sürekli animasyonlu her öğe her karede yeniden boyanır; 100 öğrencilik bir sınıf projeksiyonunda bu 10 fps'e düşürür.
// Seviye sahne kökünde data-kalite olarak durur, kurallar src/index.css içindedir.
export type KaliteSeviyesi = 'tam' | 'orta' | 'dusuk'

/** n <= 30 tam kalite; 31-60 filtre ve bulanıklık yok; 60 üstü sürekli animasyon da yok (yalnız olay anında tek seferlik animasyon). */
export function kaliteSeviyesi(oyuncuSayisi: number): KaliteSeviyesi {
  if (oyuncuSayisi <= 30) return 'tam'
  if (oyuncuSayisi <= 60) return 'orta'
  return 'dusuk'
}

/** Ad etiketi gösterilecek en çok oyuncu sayısı (dusuk seviyede yalnız ilk 12 ve vurgulananlar) */
export function etiketSiniri(seviye: KaliteSeviyesi): number {
  return seviye === 'dusuk' ? 12 : 1000
}
