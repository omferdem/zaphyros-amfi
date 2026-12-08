// Okçuluk, dart ve nişancı verisi. Takımlı oyunda sunucunun "atış toplamı" yerine üye başı yetenek + soru yazılır;
// perdedeki sahne, yan skor tablosu ve final aynı hesabı buradan alır.
import { supabase } from './supabase'
import { atisTakimlari, HEDEF_EN_IYI, NISAN_EN_IYI } from './beceriPuani'

type SoruTakimi = { takim: number; puan: number; uye: number }

// Soru puanı yalnız sonuç açılınca değişir; atış verisi 1,5 saniyede bir çekildiği için bu istek seyrek yapılır
const bellek = new Map<string, { an: number; takimlar: SoruTakimi[] }>()

async function soruTakimlari(oturum: string, anahtar: string | null, azamiYas: number): Promise<SoruTakimi[] | null> {
  const eski = bellek.get(oturum)
  if (eski && Date.now() - eski.an < azamiYas) return eski.takimlar
  const { data } = await supabase.rpc('takim_goster', { p_session: oturum, p_anahtar: anahtar })
  const takimlar = (data as { takimlar?: SoruTakimi[] } | null)?.takimlar
  if (!takimlar) return eski?.takimlar ?? null
  bellek.set(oturum, { an: Date.now(), takimlar })
  return takimlar
}

export async function atisVerisi<D extends { atislar: unknown[]; oyuncular: { takim?: number | null; puan: number; atis: number }[]; takimlar: { takim: number; puan: number }[] }>(
  oyun: 'hedef' | 'nisan',
  oturum: string,
  anahtar: string | null,
  azamiYas = 6000,
): Promise<D | null> {
  const { data } = await supabase.rpc(`${oyun}_goster`, { p_session: oturum, p_anahtar: anahtar })
  const v = data as (D & { hata?: string }) | null
  if (!v || v.hata || !v.atislar) return null
  if (v.takimlar.length === 0) return v
  const soru = await soruTakimlari(oturum, anahtar, azamiYas)
  // Soru puanı alınamadıysa farklı ölçekte bir sayı göstermek yerine bu tur atlanır
  return soru ? ({ ...v, takimlar: atisTakimlari(soru, v.oyuncular, oyun === 'nisan' ? NISAN_EN_IYI : HEDEF_EN_IYI) } as D) : null
}
