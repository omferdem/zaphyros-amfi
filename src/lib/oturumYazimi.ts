// Perde oturum satırını yoklayarak izler. Perdenin kendi yazımı sürerken gelen yanıt eski olabilir ve perdeyi bir an
// geri döndürür; bu yüzden yazımlar sayılır ve onlarla çakışan yoklama yanıtı atılır.
let suren = 0
let sonBitis = 0

/** Oturum satırına yapılan her yazımı sarar (src/lib/supabase.ts) */
export async function yazimiIzle<T>(is: () => Promise<T>): Promise<T> {
  suren++
  try {
    return await is()
  } finally {
    suren--
    sonBitis = Date.now()
  }
}

/** `basladi` anında başlayan yoklamanın yanıtı güvenle uygulanabilir mi */
export const yanitGecerli = (basladi: number) => suren === 0 && sonBitis < basladi

/** Perdede: kumanda "hemen bak" dedi */
export const PERDE_OLAYI = 'amfi-perde-yokla'
/** Perdede: soru ya da adım değişti; oyun panelleri hemen yenilenir */
export const DURUM_OLAYI = 'amfi-durum'
