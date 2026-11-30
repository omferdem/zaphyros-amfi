// Rozetler (0063). Kurallar sunucudadır (ozel.rozet_hesapla); burada yalnız ad, açıklama ve görsel eşlemesi vardır.
// Rozetler bilgi ve katılımı ödüllendirir, not değildir.

export const ROZET_ANAHTARLARI = ['ilk-dogru', 'seri', 'hizli', 'lider', 'donus', 'sessiz', 'soru', 'yoklama'] as const
export type RozetAnahtari = (typeof ROZET_ANAHTARLARI)[number]

export const ROZETLER: Record<RozetAnahtari, { ad: string; neden: string }> = {
  'ilk-dogru': { ad: 'İlk doğru', neden: 'İlk doğru cevabı sen verdin' },
  seri: { ad: "5'li seri", neden: 'Üst üste 5 soruyu doğru bildin' },
  hizli: { ad: 'Hızlı parmak', neden: 'En az 3 soruyu sürenin ilk beşte birinde doğru bildin' },
  lider: { ad: 'Takım lideri', neden: 'Takımında en çok doğruyu sen buldun' },
  donus: { ad: 'Geri dönüş', neden: 'Bir yanlıştan sonra üst üste 3 doğru yaptın' },
  sessiz: { ad: 'Sessiz kahraman', neden: 'İlk üçte olmadan takımına en çok doğruyu sen getirdin' },
  soru: { ad: 'Soru avcısı', neden: 'En çok soruyu sen sordun' },
  yoklama: { ad: 'Tam yoklama', neden: 'Dersin bütün yoklama turlarına katıldın' },
}

export const rozetMi = (x: string): x is RozetAnahtari => (ROZET_ANAHTARLARI as readonly string[]).includes(x)

/** Hoca şeridi için: rozet başına adlar, rozet sırasıyla. Rozeti olmayan tür listede yoktur. */
export function rozetGruplari(satirlar: { ad: string; rozet: string }[]): { rozet: RozetAnahtari; adlar: string[] }[] {
  return ROZET_ANAHTARLARI.map((rozet) => ({ rozet, adlar: satirlar.filter((s) => s.rozet === rozet).map((s) => s.ad) })).filter((g) => g.adlar.length > 0)
}
