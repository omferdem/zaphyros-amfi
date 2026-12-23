// Dersten düşen öğrencinin perdedeki kodu yeniden okutması. Yoklamaya girmiş (ya da derse katılmış) telefona yoklama hatası
// gösterilmez; kaldığı yerden derse döner. Yoklama kapandıktan sonra gelen de derse alınır, yoklaması yazılmaz.

/** Bu telefonda yoklamanın alındığını sunucu söyledi (başka bir tarayıcıdan verilmiş olabilir) */
export const yoklamaVarAnahtari = (oturum: string) => `amfi_yoklama_var_${oturum}`

export interface TelefonKaydi {
  /** Bu telefondan yoklama verildi */
  katildi: boolean
  /** Derse kodla ya da numarayla girildi */
  derste: boolean
}

/** Karekod okutulunca bilet alınamadı: derse mi dönülsün, hata mı gösterilsin */
export function biletHatasindaDonus(hata: string, k: TelefonKaydi): 'derse' | 'hata' {
  if (hata === 'oturum_yok' || hata === 'cihaz_gecersiz') return 'hata'
  if (k.katildi || k.derste) return 'derse'
  // Yoklama kapandıysa öğrenci yine derse girer; süresi geçmiş kodda ise yoklama açıktır, güncel kodu okutmalıdır
  return hata === 'yoklama_kapali' ? 'derse' : 'hata'
}
