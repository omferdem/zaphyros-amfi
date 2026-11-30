import { supabase } from './supabase'

/**
 * Oyuncuların soru sonuçları. Henüz soru yokken (oyun geçişi, derse dönüş anı) sunucu `sonuc` alanını null döndürür;
 * sahneler dizi beklediği için burada boş diziye çevrilir. zombi_goster yalnız bu fonksiyonla çağrılır.
 */
export async function zombiGoster(oturum: string, anahtar: string | null) {
  const yanit = await supabase.rpc('zombi_goster', { p_session: oturum, p_anahtar: anahtar })
  const oyuncular = (yanit.data as { oyuncular?: { sonuc: unknown[] | null; hizli?: unknown[] | null }[] } | null)?.oyuncular
  for (const o of oyuncular ?? []) {
    o.sonuc ??= []
    o.hizli ??= []
  }
  return yanit
}
