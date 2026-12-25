import { useState } from 'react'
import { ozetle, type BulmacaAdimi } from '../lib/bulmaca'
import { fikirAnahtari } from '../lib/cevapKaydi'
import { cihazKimligi, oku, sakla } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import type { DersDurumu } from '../lib/tipler'
import { titret } from '../lib/titresim'
import { useKalanSaniye } from './Etkinlik'

const HAK = 3
const HATALAR: Record<string, string> = {
  duraklatildi: 'Hocan duraklattı. Devam edince gönder.',
  kapali: 'Bu kelime açıldı, perdeye bak.',
  sure_bitti: 'Süre doldu, perdeye bak.',
  ayni: 'Bunu denemiştin, başka bir kelime yaz.',
}

/** Telefonda bulmaca kelimesi: ipucu, harf kutuları, üç deneme. Doğru olup olmadığı hemen söylenir. */
export default function BulmacaFormu({ oturum, adim, b }: { oturum: string; adim: NonNullable<DersDurumu['adim']>; b: BulmacaAdimi }) {
  const yer = fikirAnahtari(oturum, adim.id)
  const [denenen, setDenenen] = useState<string[]>(() => {
    try {
      return JSON.parse(oku(yer) ?? '[]') as string[]
    } catch {
      return []
    }
  })
  const [metin, setMetin] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const sn = useKalanSaniye(adim.kalan_ms, adim.id, !!adim.duraklatildi)
  const bildi = denenen.some((d) => ozetle(d) === b.ozet)
  // Bu bulmacada bildiği kelimeler (yalnız bu telefonda); yeni bulmaca ilk kelimeden başlayınca sıfırlanır
  const [bilinen, setBilinen] = useState<string[]>(() => {
    try {
      const k = JSON.parse(oku(`amfi_bulmaca_${oturum}`) ?? '[]') as string[]
      return adim.sira === 1 ? k.filter((a) => a === adim.id) : k
    } catch {
      return []
    }
  })
  const acik = adim.soru_durum === 'acik' && sn !== 0
  const kalanHak = HAK - denenen.length
  const uzunluk = b.desen.length
  const yazilan = [...metin.replace(/\s/g, '').toLocaleUpperCase('tr')]

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    const m = metin.trim()
    setMesgul(true)
    setHata(null)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: m, p_taraf: null })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) return setHata('Sunucuya ulaşılamadı, tekrar dene.')
    // "sinir": denemeler daha önce ulaşmış, telefon bilmiyor
    if (s.hata && s.hata !== 'sinir') return setHata(HATALAR[s.hata] ?? 'Cevap alınamadı.')
    const yeni = s.hata ? [...denenen, ...Array<string>(kalanHak).fill('…')] : [...denenen, m]
    sakla(yer, JSON.stringify(yeni))
    setDenenen(yeni)
    setMetin('')
    if (ozetle(m) === b.ozet && !bilinen.includes(adim.id)) {
      const y = [...bilinen, adim.id]
      sakla(`amfi_bulmaca_${oturum}`, JSON.stringify(y))
      setBilinen(y)
    }
    titret(ozetle(m) === b.ozet ? [40, 40, 40] : [200])
  }

  return (
    <div className="glass-panel p-5 space-y-4 animate-pop" data-denetim="bulmaca-formu">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase font-bold text-ze-lime">
          🧩 {b.no} {b.yatay ? 'soldan sağa' : 'yukarıdan aşağı'}
        </span>
        {acik && sn !== null && !bildi && <span className={`font-mono text-xs px-2.5 py-1 rounded-lg font-bold ${sn <= 10 ? 'bg-ze-danger/20 text-ze-danger' : 'bg-ze-pink/20 text-ze-pink'}`}>{sn} sn</span>}
      </div>
      <h1 className="font-display font-bold text-lg leading-snug">{b.ipucu}</h1>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${uzunluk}, minmax(0, 2.5rem))` }} aria-label={`${uzunluk} harfli kelime`} data-denetim="bulmaca-kutular">
        {[...b.desen].map((h, i) => (
          <span key={i} className={`aspect-square grid place-items-center rounded-md font-extrabold ${uzunluk > 10 ? 'text-sm' : 'text-lg'} ${yazilan[i] ? 'bg-white text-slate-900' : h !== '·' ? 'bg-emerald-200 text-slate-900' : 'bg-white/15'}`}>
            {yazilan[i] ?? (h === '·' ? '' : h)}
          </span>
        ))}
      </div>
      {bildi ? (
        <p role="status" className="text-center font-bold text-ze-lime">
          Doğru! Sınıfın yarısı bilince kelime perdede açılır.
        </p>
      ) : !acik ? (
        <p className="text-center text-sm text-slate-300">Kelime açıldı, perdeye bak.</p>
      ) : kalanHak <= 0 ? (
        <p className="text-center text-sm text-slate-300">Üç denemen de bitti. Harfler perdede açılıyor.</p>
      ) : (
        <form onSubmit={gonder} className="space-y-3">
          <input
            autoFocus
            className="ze-input min-h-[52px] px-4 font-display font-bold text-base uppercase"
            placeholder={`${uzunluk} harfli kelimeyi yaz`}
            maxLength={40}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            lang="tr"
            aria-label="Kelime"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
          />
          {denenen.length > 0 && !hata && (
            <p role="status" className="text-sm font-semibold text-ze-yellow">
              {denenen.at(-1)} değil. {kalanHak} denemen kaldı.
            </p>
          )}
          <button disabled={mesgul || !!adim.duraklatildi || yazilan.length < 2} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold text-sm">
            Gönder
          </button>
        </form>
      )}
      <p className="text-center text-xs text-slate-300" data-denetim="bulmaca-puanim">
        {adim.toplam} kelimeden {bilinen.length} tanesini bildin. Sonucun hocana adınla gider, bilenlerin adı perdede yazar.
      </p>
      {hata && (
        <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">
          {hata}
        </p>
      )}
    </div>
  )
}
