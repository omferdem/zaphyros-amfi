import { useEffect, useMemo, useRef, useState } from 'react'
import { ozetle } from '../lib/bulmaca'
import { CENGEL_KANALI, cengelDesen, cengelTakimi, type CengelDurumu } from '../lib/cengel'
import { cihazKimligi, oku } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import { takimBilgisi } from '../lib/takim'
import type { DersDurumu } from '../lib/tipler'
import { titret } from '../lib/titresim'
import { takmaAnahtari } from './KimlikKarti'

type Sekme = 'hepsi' | 'yatay' | 'dikey'

/** Telefonda serbest çengel bulmaca: öğrenci istediği numaralı ipucunu seçer, açık kesişen harfleri görür ve yazar. */
export default function CengelFormu({ oturum, adim }: { oturum: string; adim: NonNullable<DersDurumu['adim']> }) {
  const [durum, setDurum] = useState<CengelDurumu | null>(null)
  const [secili, setSecili] = useState<number | null>(null)
  const [sekme, setSekme] = useState<Sekme>('hepsi')
  const [metin, setMetin] = useState('')
  const [uyari, setUyari] = useState<string | null>(null)
  const [benimCozduklerim, setBenimCozduklerim] = useState<number[]>([])
  const kanalRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const kisiAdi = oku(takmaAnahtari(oturum)) || 'Öğrenci'

  useEffect(() => {
    const k = supabase
      .channel(CENGEL_KANALI(oturum))
      .on('broadcast', { event: 'durum' }, ({ payload }) => {
        const d = payload as CengelDurumu | null
        if (d && Array.isArray(d.kelimeler)) setDurum(d)
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') void k.send({ type: 'broadcast', event: 'istek', payload: {} })
      })
    kanalRef.current = k
    // İlk durum gelene kadar kısa aralıkla yeniden iste
    const t = setInterval(() => {
      setDurum((mevcut) => {
        if (!mevcut) void k.send({ type: 'broadcast', event: 'istek', payload: {} })
        return mevcut
      })
    }, 2500)
    return () => {
      clearInterval(t)
      kanalRef.current = null
      void supabase.removeChannel(k)
    }
  }, [oturum, adim.id])

  const aktifKelime = useMemo(() => {
    if (!durum) return null
    if (secili !== null) {
      const k = durum.kelimeler.find((x) => x.idx === secili && !x.cozuldu)
      if (k) return k
    }
    return durum.kelimeler.find((x) => !x.cozuldu) ?? null
  }, [durum, secili])

  const liste = useMemo(() => {
    if (!durum) return []
    return durum.kelimeler
      .filter((k) => (sekme === 'hepsi' ? true : sekme === 'yatay' ? k.yatay : !k.yatay))
      .sort((a, b) => Number(a.cozuldu) - Number(b.cozuldu) || a.no - b.no)
  }, [durum, sekme])

  if (!durum) {
    return (
      <div className="glass-panel p-6 text-center space-y-2 animate-pop" data-denetim="cengel-formu">
        <p className="text-lg font-bold">🗂️ Çengel bulmaca bağlanıyor…</p>
        <p className="text-xs text-slate-300">Perdedeki tahta birkaç saniye içinde açılır.</p>
      </div>
    )
  }

  const cozulenSayisi = durum.kelimeler.filter((k) => k.cozuldu).length
  const desen = aktifKelime ? cengelDesen(aktifKelime, durum.acikHarfler) : ''
  const yazilan = [...metin.replace(/\s/g, '').toLocaleUpperCase('tr')]

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    if (!aktifKelime || durum?.bitti) return
    const m = metin.trim()
    if (!m) return
    if (ozetle(m) !== aktifKelime.ozet) {
      setUyari(`"${m.toLocaleUpperCase('tr')}" değil, tekrar dene ya da başka bir numaraya geç.`)
      titret([140])
      return
    }
    setUyari(null)
    setMetin('')
    titret([40, 40, 40])
    setBenimCozduklerim((once) => (once.includes(aktifKelime.idx) ? once : [...once, aktifKelime.idx]))
    await kanalRef.current?.send({
      type: 'broadcast',
      event: 'coz',
      payload: { idx: aktifKelime.idx, kelime: m, kisi: kisiAdi, cihaz: cihazKimligi() },
    })
  }

  const dk = durum.kalanSn !== null ? Math.floor(durum.kalanSn / 60) : null
  const sn = durum.kalanSn !== null ? durum.kalanSn % 60 : null
  const benimTakimNo = durum.takimSayisi >= 2 ? cengelTakimi(cihazKimligi(), durum.takimSayisi) : 0
  const benimTakim = benimTakimNo >= 1 ? takimBilgisi(benimTakimNo) : null
  const takimPuani = benimTakimNo >= 1 ? durum.kelimeler.filter((k) => k.takim === benimTakimNo).length : 0

  return (
    <div className="glass-panel p-4 space-y-4 animate-pop" data-denetim="cengel-formu">
      {benimTakim && (
        <div className={`rounded-2xl bg-gradient-to-r ${benimTakim.renk} px-3.5 py-2 text-white flex items-center justify-between text-xs font-extrabold shadow`}>
          <span>
            {benimTakim.emoji} {benimTakim.ad} Takımındasın
          </span>
          <span className="tabular-nums">Takım: {takimPuani} kelime</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold text-ze-lime">
          🗂️ {cozulenSayisi} / {durum.kelimeler.length} çözüldü · Sen: {benimCozduklerim.length}
        </span>
        {!durum.bitti && dk !== null && sn !== null && (
          <span className={`font-mono text-xs px-2.5 py-1 rounded-lg font-bold ${durum.kalanSn! <= 30 ? 'bg-ze-danger/20 text-ze-danger' : 'bg-ze-pink/20 text-ze-pink'}`}>
            {dk}:{String(sn).padStart(2, '0')}
          </span>
        )}
      </div>

      {durum.bitti ? (
        <div className="rounded-2xl bg-emerald-500/15 border border-emerald-300/40 p-4 text-center space-y-1">
          <p className="text-base font-extrabold text-emerald-200">Bulmaca tamamlandı!</p>
          <p className="text-sm text-slate-200">Toplam {benimCozduklerim.length} kelime çözdün. Sıralama perdede.</p>
        </div>
      ) : aktifKelime ? (
        <form onSubmit={gonder} className="rounded-2xl bg-white/8 border border-white/15 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-amber-300 font-bold">
            <span>
              {aktifKelime.no} {aktifKelime.yatay ? 'soldan sağa →' : 'yukarıdan aşağı ↓'}
            </span>
            <span>{aktifKelime.uzunluk} harf</span>
          </div>
          <p className="font-display font-bold text-base leading-snug">{aktifKelime.ipucu}</p>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${aktifKelime.uzunluk}, minmax(0, 2.3rem))` }}>
            {[...desen].map((h, i) => (
              <span key={i} className={`aspect-square grid place-items-center rounded-md font-extrabold ${aktifKelime.uzunluk > 10 ? 'text-xs' : 'text-base'} ${yazilan[i] ? 'bg-white text-slate-900' : h !== '·' ? 'bg-emerald-200 text-slate-900' : 'bg-white/15'}`}>
                {yazilan[i] ?? (h === '·' ? '' : h)}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className="ze-input flex-1 min-h-[48px] px-3 font-display font-bold text-sm uppercase"
              placeholder={`${aktifKelime.uzunluk} harfli kelime`}
              maxLength={40}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              lang="tr"
              aria-label="Kelime cevabı"
              value={metin}
              onChange={(e) => {
                setMetin(e.target.value)
                if (uyari) setUyari(null)
              }}
            />
            <button disabled={!!adim.duraklatildi || yazilan.length < 2} className="btn-primary px-4 rounded-xl font-display font-bold text-sm">
              Gönder
            </button>
          </div>
          {uyari && (
            <p role="status" className="text-xs font-semibold text-ze-yellow">
              {uyari}
            </p>
          )}
        </form>
      ) : null}

      <div className="space-y-2">
        <div className="flex gap-1.5 text-xs" role="tablist">
          {([['hepsi', 'Tümü'], ['yatay', 'Yatay →'], ['dikey', 'Dikey ↓']] as const).map(([k, ad]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={sekme === k}
              onClick={() => setSekme(k)}
              className={`rounded-full px-3 py-1 border font-bold ${sekme === k ? 'border-emerald-300 bg-emerald-500/25' : 'border-white/15 bg-white/5 text-slate-300'}`}
            >
              {ad}
            </button>
          ))}
        </div>
        <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {liste.map((k) => {
            const seciliMi = aktifKelime?.idx === k.idx
            return (
              <li key={k.idx}>
                <button
                  type="button"
                  disabled={k.cozuldu || durum.bitti}
                  onClick={() => {
                    setSecili(k.idx)
                    setMetin('')
                    setUyari(null)
                  }}
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs transition flex items-start gap-2 ${
                    k.cozuldu
                      ? 'bg-emerald-500/10 text-slate-400 line-through'
                      : seciliMi
                        ? 'bg-indigo-500/30 border border-indigo-300/60 font-bold'
                        : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="font-mono font-bold text-amber-300 shrink-0">
                    {k.no}
                    {k.yatay ? '→' : '↓'}
                  </span>
                  <span className="flex-1 leading-snug">{k.ipucu}</span>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {k.cozuldu ? `✓ ${k.takim ? `${takimBilgisi(k.takim).emoji} ` : ''}${k.cozen ?? ''}` : `${k.uzunluk}`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
