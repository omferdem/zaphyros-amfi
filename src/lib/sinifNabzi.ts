// Sınıf nabzı:
// 1) Kapalı zarfa alternatif "Beğenili Açık Soru Panosu" (öğrenciler birbirinin sorusuna +1 verir, çok oy alan üste çıkar)
// 2) Slayt bazlı "Bu slaytta anlamadığım yer var (Kafam karıştı)" sayacı, eşik uyarısı ve ders sonu raporu özeti.
// Öğrenci telefonları YENİ WebSocket açmaz: mevcut tazele:<oturum> kanalından dinler, httpSend ile gönderir (200 bağlantı kotası korunur).

import { cihazKimligi } from './cihaz'
import { supabase } from './supabase'
import { SINIF_NABIZ_KANALI, type SoruKipi } from './sinifNabziMantik'

export * from './sinifNabziMantik'

function kisaCihaz(): string {
  return cihazKimligi().slice(-12)
}

function nabizGonder(oturum: string, olay: string, veri: Record<string, unknown>): void {
  const k = supabase.channel(SINIF_NABIZ_KANALI(oturum), { config: { broadcast: { self: false } } })
  void k.httpSend(olay, veri).catch(() => {})
}

/** Öğrenci telefonu: açık soru panosundaki bir soruya +1 beğeni verir ya da geri alır (WebSocket açmaz). */
export function soruOyGonder(oturum: string, soruId: string, oy: boolean): void {
  nabizGonder(oturum, 'soru_oy', { id: soruId, k: kisaCihaz(), oy })
}

/** Öğrenci telefonu: o anki slaytta "anlamadım / kafam karıştı" işaretini gönderir ya da geri alır (WebSocket açmaz). */
export function slaytKaristiGonder(oturum: string, veri: { adimId: string; etiket: string; durum: boolean }): void {
  nabizGonder(oturum, 'karisti', { ...veri, k: kisaCihaz() })
}

/** Kumanda: soru kipini (kapalı zarf / açık pano) sahneye iletir. */
export function soruKipiGonder(oturum: string, kip: SoruKipi): void {
  nabizGonder(oturum, 'soru_kipi', { kip })
}
