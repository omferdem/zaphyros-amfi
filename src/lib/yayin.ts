// Veritabanına yazmadan yayın göndermek. supabase.channel() aynı konuda açık bir kanal varsa onu döndürür; gönderdikten
// sonra körlemesine kaldırmak sayfanın kendi dinleyicisini de kapatırdı.
import { supabase } from './supabase'

export async function yayinGonder(konu: string, olay: string, yuk: Record<string, unknown>): Promise<void> {
  const acik = supabase.getChannels().find((k) => k.topic === `realtime:${konu}`)
  const kanal = acik ?? supabase.channel(konu)
  try {
    await kanal.httpSend(olay, yuk)
  } catch {
    /* haber kaçarsa alıcının yedek sorgusu yetişir */
  } finally {
    if (!acik) void supabase.removeChannel(kanal)
  }
}
