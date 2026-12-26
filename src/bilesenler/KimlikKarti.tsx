import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi, oku, sakla } from '../lib/cihaz'
import type { OturumTuru } from '../lib/oturumBaglami'
import { yoklamaVarAnahtari } from '../lib/yenidenBaglan'

const HATALAR: Record<string, string> = {
  numara_gecersiz: 'Bu numara bu derste kayıtlı değil, hocana söyle.',
  numara_kullanildi: 'Bu numarayla başka bir telefondan girilmiş. Bu sensen hocana söyle; izin verince yeniden Katıl’a bas.',
  ad_kisa: 'En az 2 harf yaz.',
  ad_uzun: 'Takma ad en fazla 16 harf olabilir.',
  ad_uygunsuz: 'Bu takma ad uygun değil, başka bir ad yaz.',
  ad_kullaniliyor: 'Bu ad alınmış, başka bir ad yaz.',
  oturum_yok: 'Bu oturum bitmiş görünüyor.',
}

export const takmaAnahtari = (oturum: string) => `amfi_takma_${oturum}`

/**
 * Telefonda tek giriş kartı. Derste öğrenci numarası (yedek yoklama açıksa yoklama da yazılır), etkinlikte takma ad ister.
 */
export default function KimlikKarti({
  oturum,
  tur,
  kodYoklama,
  tamam,
}: {
  oturum: string
  tur: OturumTuru
  /** Hoca kodla yoklama alıyor */
  kodYoklama: boolean
  tamam: (ad: string, yoklamaYazildi: boolean) => void
}) {
  const ders = tur === 'ders'
  const [girdi, setGirdi] = useState(() => oku(ders ? 'amfi_ogrenci_no' : 'amfi_son_nick') ?? '')
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    setMesgul(true)
    setHata(null)
    const deger = girdi.trim()
    const { data, error } = ders
      ? await supabase.rpc('numarayla_katil', { p_session: oturum, p_cihaz: cihazKimligi(), p_numara: deger })
      : await supabase.rpc('takma_ad_al', { p_session: oturum, p_cihaz: cihazKimligi(), p_ad: deger })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; ad?: string; hata?: string; yoklama?: boolean; yoklama_var?: boolean }
    // Hoca "kim kayıp?" listesinde görsün: yanlış numara yazılmış olabilir
    // Supabase sorgusu ancak then() ile gönderilir
    if (ders && s.hata === 'numara_gecersiz') void supabase.rpc('giris_denemesi_yaz', { p_session: oturum, p_cihaz: cihazKimligi(), p_numara: deger }).then(() => {})
    if (error || !s.durum) return setHata(HATALAR[s.hata ?? ''] ?? 'Gönderilemedi. İnternet bağlantını kontrol et.')
    const ad = s.ad ?? deger
    sakla(ders ? 'amfi_ogrenci_no' : 'amfi_son_nick', ders ? deger : ad)
    sakla(takmaAnahtari(oturum), ad)
    // Yoklama dersin başında başka bir tarayıcıdan verilmiş olabilir: öğrenciye yeniden yoklama sorulmaz
    if (s.yoklama_var) sakla(yoklamaVarAnahtari(oturum), '1')
    tamam(ad, !!s.yoklama)
  }

  return (
    <form onSubmit={gonder} className="glass-panel p-5 space-y-3 animate-pop" data-denetim="kimlik">
      <h1 className="font-display font-extrabold text-xl">{ders ? (kodYoklama ? 'Hocan kodla yoklama alıyor' : 'Numaranı yaz, sonra katıl') : 'Takma adın'}</h1>
      <p className="text-sm text-slate-300">
        {ders
          ? kodYoklama
            ? 'Numaranı yaz; yoklaman yazılır ve derse katılırsın.'
            : 'Perdede adın ve soyadının baş harfiyle görünürsün. Bu adım yoklama yazmaz.'
          : 'Perdede bu adla görünürsün. Ad ve numara istenmez; takma adlar 24 saat sonra silinir.'}
      </p>
      <label htmlFor="kimlik" className="sr-only">
        {ders ? 'Öğrenci numarası' : 'Takma ad'}
      </label>
      <input
        id="kimlik"
        required
        autoFocus={window.parent === window}
        autoComplete="off"
        inputMode={ders ? 'numeric' : undefined}
        minLength={ders ? 1 : 2}
        maxLength={ders ? 20 : 16}
        placeholder={ders ? 'Öğrenci numarası' : '2-16 harf'}
        className="ze-input min-h-[54px] w-full px-4 border-white/20 font-bold text-lg text-center"
        value={girdi}
        onChange={(e) => {
          setGirdi(e.target.value)
          setHata(null)
        }}
      />
      {hata && (
        <p role="alert" className="p-3 rounded-xl bg-ze-danger/20 border border-ze-danger/40 text-ze-danger text-sm font-bold">
          {hata}
        </p>
      )}
      <button disabled={mesgul || girdi.trim().length < (ders ? 1 : 2)} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold">
        {mesgul ? 'Gönderiliyor…' : 'Katıl'}
      </button>
    </form>
  )
}
