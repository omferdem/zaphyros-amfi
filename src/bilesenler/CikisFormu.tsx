import { useState } from 'react'
import { ALAN_SINIRI, cikisOku, cikisYaz } from '../lib/cikisSorusu'
import { fikirAnahtari } from '../lib/cevapKaydi'
import { cihazKimligi, oku, sakla } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import { useKalanSaniye } from './Etkinlik'
import type { DersDurumu } from '../lib/tipler'

const HATALAR: Record<string, string> = {
  kapali: 'Süre doldu, cevap alınamadı.',
  sure_bitti: 'Süre doldu, cevap alınamadı.',
  duraklatildi: 'Hocan duraklattı, birazdan yeniden dene.',
  metin_uzun: 'Biraz kısalt.',
}

/** Telefonda çıkış sorusu: iki kısa alan, tek gönderim. Biri boş kalabilir. */
export default function CikisFormu({ oturum, adim }: { oturum: string; adim: NonNullable<DersDurumu['adim']> }) {
  const yer = fikirAnahtari(oturum, adim.id)
  const [gonderilen, setGonderilen] = useState<string | null>(() => {
    try {
      return (JSON.parse(oku(yer) ?? '[]') as string[])[0] ?? null
    } catch {
      return null
    }
  })
  const [kalan, setKalan] = useState('')
  const [anlamadim, setAnlamadim] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const sn = useKalanSaniye(adim.kalan_ms, adim.id, !!adim.duraklatildi)
  const acik = adim.soru_durum === 'acik' && sn !== 0

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    const metin = cikisYaz(kalan, anlamadim)
    setMesgul(true)
    setHata(null)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: metin, p_taraf: null })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) return setHata('Sunucuya ulaşılamadı, tekrar dene.')
    // "sinir": cevap daha önce ulaşmış, telefon bilmiyor
    if (s.hata && s.hata !== 'sinir') return setHata(HATALAR[s.hata] ?? 'Cevap alınamadı.')
    sakla(yer, JSON.stringify([metin]))
    setGonderilen(metin)
  }

  const yazilan = gonderilen === null ? null : cikisOku(gonderilen)
  return (
    <div className="glass-panel p-5 space-y-4 animate-pop" data-denetim="cikis-formu">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display font-bold text-lg">Dersten çıkmadan</h1>
        {acik && sn !== null && gonderilen === null && (
          <span className="font-mono text-xs px-2.5 py-1 rounded-lg font-bold bg-ze-pink/20 text-ze-pink">
            {Math.floor(sn / 60)}:{String(sn % 60).padStart(2, '0')}
          </span>
        )}
      </div>
      {yazilan ? (
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-ze-lime">Cevabın gitti. Teşekkürler.</p>
          {yazilan.kalan && <p className="text-slate-300">Aklında kalan: {yazilan.kalan}</p>}
          {yazilan.anlamadim && <p className="text-slate-300">Anlamadığın: {yazilan.anlamadim}</p>}
        </div>
      ) : acik ? (
        <form onSubmit={gonder} className="space-y-4">
          {(
            [
              ['Bugün aklında kalan tek şey', kalan, setKalan],
              ['Anlamadığın yer', anlamadim, setAnlamadim],
            ] as const
          ).map(([etiket, deger, yaz]) => (
            <label key={etiket} className="block space-y-1.5">
              <span className="font-bold text-sm">{etiket}</span>
              <input className="ze-input min-h-[52px] px-4 text-base" maxLength={ALAN_SINIRI} autoComplete="off" value={deger} onChange={(e) => yaz(e.target.value)} />
            </label>
          ))}
          <p className="text-xs text-slate-300">Adın görünmez. Birini boş bırakabilirsin. Hocan anlaşılmayan yerlerden seçtiklerini gelecek derste gösterebilir.</p>
          <button disabled={mesgul || !!adim.duraklatildi || (kalan.trim().length < 2 && anlamadim.trim().length < 2)} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold text-sm">
            Gönder
          </button>
        </form>
      ) : (
        <p className="text-sm text-slate-300">Süre doldu.</p>
      )}
      {hata && (
        <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">
          {hata}
        </p>
      )}
    </div>
  )
}
