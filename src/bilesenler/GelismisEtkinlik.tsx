import { useEffect, useMemo, useRef, useState } from 'react'
import { oyAnahtari } from '../lib/cevapKaydi'
import { cihazKimligi, oku, sakla } from '../lib/cihaz'
import { siralamaOku, siralamaYaz } from '../lib/anket'
import {
  ETKINLIK_EK_KANALI,
  barometreOrtalamasi,
  dizilimBasarisi,
  pinDogruMu,
  pinOku,
  pinOzetiHesapla,
  pinYaz,
  type PinAlani,
  type PinNoktasi,
} from '../lib/etkinlikTurleri'
import { supabase } from '../lib/supabase'
import { AKRAN_TUR2_OLAYI } from '../lib/tazele'
import type { DersDurumu } from '../lib/tipler'

type Adim = NonNullable<DersDurumu['adim']>

interface EkBilgi {
  adimId: string
  pin?: PinAlani
  dogruSira?: number[]
}

const HATALAR: Record<string, string> = {
  duraklatildi: 'Hocan duraklattı. Devam edince gönder.',
  kapali: 'Bu etkinlik kapandı.',
  etkinlik_yok: 'Bu etkinlik artık perdede değil.',
  sure_bitti: 'Süre doldu, cevabın alınamadı.',
  siralama_gecersiz: 'Eşleştirmen eksik, tekrar kontrol et.',
  cihaz_gecersiz: 'Tarayıcın tanınamadı. Sayfayı yenile.',
}

/** Sonuç açıldığında sahnenin yayınladığı doğru hedef alanı ya da doğru sıra bilgisini telefonda dinler. */
export function useSonucAnahtari(oturum: string, adimId: string, etkin: boolean): EkBilgi | null {
  const [ek, setEk] = useState<EkBilgi | null>(null)
  useEffect(() => {
    if (!etkin) {
      setEk(null)
      return
    }
    const k = supabase
      .channel(ETKINLIK_EK_KANALI(oturum))
      .on('broadcast', { event: 'anahtar' }, ({ payload }) => {
        const p = payload as EkBilgi | null
        if (p?.adimId === adimId) setEk(p)
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') void k.send({ type: 'broadcast', event: 'istek', payload: { adimId } })
      })
    return () => {
      void supabase.removeChannel(k)
    }
  }, [oturum, adimId, etkin])
  return ek
}

/** Sahne tarafı: sonuç açılınca doğru alanı (pin) ya da doğru sırayı telefonlara yayınlar ki öğrenci kendi ekranında doğru/yanlış görsün. */
export function useSahneAnahtarYayini(oturumId: string, adimId: string, acikMi: boolean, pin?: PinAlani, dogruSira?: number[]) {
  useEffect(() => {
    if (acikMi || (!pin && !dogruSira)) return
    const veri: EkBilgi = { adimId, ...(pin ? { pin } : {}), ...(dogruSira ? { dogruSira } : {}) }
    const k = supabase
      .channel(ETKINLIK_EK_KANALI(oturumId))
      .on('broadcast', { event: 'istek' }, () => {
        void k.send({ type: 'broadcast', event: 'anahtar', payload: veri })
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') void k.send({ type: 'broadcast', event: 'anahtar', payload: veri })
      })
    return () => {
      void supabase.removeChannel(k)
    }
  }, [oturumId, adimId, acikMi, pin, dogruSira])
}

// ===========================================================================
// 1. GÖRSELDE PİN (ÖĞRENCİ TELEFONU VE PERDE SONUCU)

export function PinFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const gorsel = adim.anket_secenekleri?.[0]?.gorsel ?? ''
  const kutuRef = useRef<HTMLDivElement>(null)
  const kayitli = (() => {
    try {
      const k = JSON.parse(oku(oyAnahtari(oturum, adim.id)) ?? 'null') as { metin?: string } | null
      return pinOku(k?.metin)
    } catch {
      return null
    }
  })()
  const [nokta, setNokta] = useState<PinNoktasi | null>(kayitli)
  const [gonderildi, setGonderildi] = useState(!!kayitli)
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const sonuc = adim.soru_durum === 'sonuc'
  const ek = useSonucAnahtari(oturum, adim.id, sonuc)
  const hedef = ek?.pin ?? null
  const dogruMu = nokta && hedef ? pinDogruMu(nokta, hedef) : null

  function isaretle(clientX: number, clientY: number) {
    if (!acik || adim.duraklatildi || sonuc) return
    const el = kutuRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return
    const x = Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100))
    const y = Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100))
    setNokta({ x, y })
    setGonderildi(false)
  }

  async function gonder() {
    if (!nokta) return
    setMesgul(true)
    setHata(null)
    const metin = pinYaz(nokta)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: metin, p_taraf: 0 })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) return setHata('Sunucuya ulaşılamadı, tekrar dene.')
    if (s.hata) return setHata(HATALAR[s.hata] ?? 'İşaret gönderilemedi.')
    sakla(oyAnahtari(oturum, adim.id), JSON.stringify({ taraf: 0, metin }))
    setGonderildi(true)
  }

  return (
    <div className="glass-panel p-5 space-y-4 animate-pop" data-denetim="pin-formu">
      <div className="space-y-1">
        <span className="font-mono text-[11px] uppercase text-ze-cyan font-bold">📍 Görselde işaretle</span>
        <h1 className="font-display font-bold text-base leading-snug whitespace-pre-line">{adim.soru}</h1>
      </div>
      <div
        ref={kutuRef}
        onPointerDown={(e) => isaretle(e.clientX, e.clientY)}
        className={`relative mx-auto inline-block max-w-full rounded-2xl overflow-hidden border border-white/15 bg-slate-950 select-none ${acik && !sonuc ? 'cursor-crosshair touch-none' : ''}`}
      >
        <img src={gorsel} alt={adim.soru ?? 'Soru görseli'} draggable={false} className="block max-h-[54dvh] w-auto max-w-full object-contain pointer-events-none" />
        {sonuc && hedef && (
          <div
            style={{ left: `${hedef.x}%`, top: `${hedef.y}%`, width: `${hedef.g}%`, height: `${hedef.yk}%` }}
            className="pointer-events-none absolute border-2 border-emerald-300 bg-emerald-400/25 rounded-lg"
          />
        )}
        {nokta && (
          <div
            style={{ left: `${nokta.x}%`, top: `${nokta.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full text-2xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
            aria-label="Seçtiğin nokta"
          >
            📍
          </div>
        )}
      </div>
      {!sonuc && acik && (
        <>
          <p className="text-xs text-slate-300 text-center">{nokta ? 'İstersen başka yere dokunarak pini taşıyabilirsin.' : 'Görsel üzerinde doğru gördüğün yere dokun.'}</p>
          {nokta && (
            <button disabled={!!adim.duraklatildi || mesgul || gonderildi} onClick={gonder} className="btn-primary w-full py-3 rounded-2xl font-display font-bold text-sm">
              {gonderildi ? 'Pinin gönderildi ✓' : kayitli ? 'Pinimi güncelle' : 'Pini gönder'}
            </button>
          )}
        </>
      )}
      {sonuc && (
        <p className={`rounded-2xl p-3 text-center font-bold text-sm ${dogruMu === true ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40' : dogruMu === false ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40' : 'bg-white/5 text-slate-300'}`}>
          {!nokta ? 'Bu soruda pin koymadın.' : dogruMu === true ? '✓ Doğru alanı işaretledin!' : dogruMu === false ? '✗ Pin doğru alanın dışında kaldı.' : 'Sonuç perdede açıklandı.'}
        </p>
      )}
      {!sonuc && !acik && <p className="text-slate-400 text-sm text-center">İşaretleme kapandı. Perdeye bak.</p>}
      {hata && <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">{hata}</p>}
    </div>
  )
}

export function PinSahneGorunumu({
  oturumId,
  adimId,
  gorsel,
  hedef,
  acik,
}: {
  oturumId: string
  adimId: string
  gorsel: string
  hedef: PinAlani
  acik: boolean
}) {
  const [metinler, setMetinler] = useState<string[]>([])
  useSahneAnahtarYayini(oturumId, adimId, acik, hedef)

  useEffect(() => {
    if (acik) return
    let iptal = false
    supabase
      .from('contributions')
      .select('metin')
      .eq('session_id', oturumId)
      .eq('step_id', adimId)
      .limit(1000)
      .then(({ data }) => {
        if (!iptal) setMetinler(((data ?? []) as { metin: string }[]).map((r) => r.metin))
      })
    return () => {
      iptal = true
    }
  }, [oturumId, adimId, acik])

  const ozet = useMemo(() => pinOzetiHesapla(metinler, hedef), [metinler, hedef])
  const toplam = ozet.dogru + ozet.yanlis
  const yuzde = toplam > 0 ? Math.round((ozet.dogru / toplam) * 100) : 0

  return (
    <div className="flex flex-col items-center gap-4" data-denetim="pin-sahnesi">
      <div className="relative inline-block max-w-full rounded-2xl overflow-hidden border border-white/15 bg-slate-950">
        <img src={gorsel} alt="" className="block max-h-[54dvh] w-auto max-w-full object-contain" />
        {!acik && (
          <>
            <div
              style={{ left: `${hedef.x}%`, top: `${hedef.y}%`, width: `${hedef.g}%`, height: `${hedef.yk}%` }}
              className="pointer-events-none absolute border-4 border-emerald-300 bg-emerald-400/20 rounded-xl shadow-[0_0_20px_rgba(52,211,153,0.45)]"
            />
            {ozet.noktalar.map((n, i) => (
              <span
                key={i}
                style={{ left: `${n.x}%`, top: `${n.y}%` }}
                className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 size-4 lg:size-5 rounded-full border-2 border-white shadow-md ${n.dogru ? 'bg-emerald-400' : 'bg-rose-500'}`}
              />
            ))}
          </>
        )}
      </div>
      {acik ? (
        <p className="text-slate-300 text-lg text-center">Telefonundaki görselin üzerinde doğru noktaya dokunup gönder. Sonuç hoca açana kadar gizlidir.</p>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-6 text-xl lg:text-3xl font-extrabold">
          <span className="text-emerald-300">
            ✓ Doğru alan: {ozet.dogru} kişi (%{yuzde})
          </span>
          <span className="text-rose-300">✗ Alan dışı: {ozet.yanlis} kişi</span>
        </div>
      )}
    </div>
  )
}

// ===========================================================================
// 2. GÖRÜŞ BAROMETRESİ (1-5 KATILIM ÖLÇEĞİ)

const BAROMETRE_RENK = [
  'border-rose-400 bg-rose-500/25 text-rose-100',
  'border-orange-400 bg-orange-500/25 text-orange-100',
  'border-slate-300 bg-slate-400/25 text-slate-100',
  'border-sky-400 bg-sky-500/25 text-sky-100',
  'border-emerald-400 bg-emerald-500/25 text-emerald-100',
]

export function BarometreFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const secenekler = adim.anket_secenekleri ?? []
  const kayit = (() => {
    try {
      return JSON.parse(oku(oyAnahtari(oturum, adim.id)) ?? 'null') as { taraf: number; metin: string } | null
    } catch {
      return null
    }
  })()
  const [secilen, setSecilen] = useState<number | null>(kayit?.taraf ?? null)
  const [gerekce, setGerekce] = useState(kayit?.metin ?? '')
  const [gonderildi, setGonderildi] = useState(!!kayit)
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const [akranTur2, setAkranTur2] = useState(false)
  const sonuc = adim.soru_durum === 'sonuc'

  useEffect(() => {
    setAkranTur2(false)
    const dinle = (e: Event) => {
      if ((e as CustomEvent<{ adimId?: string } | null>).detail?.adimId !== adim.id) return
      setGonderildi(false)
      setAkranTur2(true)
    }
    window.addEventListener(AKRAN_TUR2_OLAYI, dinle)
    return () => window.removeEventListener(AKRAN_TUR2_OLAYI, dinle)
  }, [adim.id])

  async function gonder() {
    if (secilen === null) return
    setMesgul(true)
    setHata(null)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: gerekce, p_taraf: secilen })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) return setHata('Sunucuya ulaşılamadı, tekrar dene.')
    if (s.hata) return setHata(HATALAR[s.hata] ?? 'Oy gönderilemedi.')
    sakla(oyAnahtari(oturum, adim.id), JSON.stringify({ taraf: secilen, metin: gerekce }))
    setGonderildi(true)
  }

  return (
    <div className="glass-panel p-5 space-y-4 animate-pop" data-denetim="barometre-formu">
      <div className="space-y-1">
        <span className="font-mono text-[11px] uppercase text-amber-300 font-bold">🌡️ Görüş barometresi (1 - 5)</span>
        <h1 className="font-display font-bold text-base leading-snug whitespace-pre-line">{adim.soru}</h1>
      </div>
      {akranTur2 && !sonuc && (
        <p role="status" className="rounded-xl border border-cyan-300/50 bg-cyan-500/15 px-3 py-2 text-center text-xs font-bold text-cyan-100">
          🗣️ 2. Tur: Arkadaşınla tartış; fikrin değiştiyse puanını güncelleyip tekrar gönder!
        </p>
      )}
      {sonuc ? (
        <BarometreSonucu adim={adim} buyuk={false} />
      ) : (
        <>
          <div className="grid grid-cols-5 gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <button
                key={i}
                type="button"
                disabled={!acik || !!adim.duraklatildi}
                onClick={() => {
                  setSecilen(i)
                  setGonderildi(false)
                }}
                className={`pressable rounded-2xl border-2 py-3.5 font-display font-extrabold text-lg transition ${secilen === i ? BAROMETRE_RENK[i] : 'border-white/10 bg-white/5 text-slate-300'}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 px-1">
            <span>{secenekler[0]?.ad.replace(/^1\s*·\s*/, '') ?? 'Kesinlikle katılmıyorum'}</span>
            <span className="text-right">{secenekler[4]?.ad.replace(/^5\s*·\s*/, '') ?? 'Kesinlikle katılıyorum'}</span>
          </div>
          {secilen !== null && <p className="text-center text-xs font-bold text-amber-200">Seçimin: {secenekler[secilen]?.ad}</p>}
          {acik && secilen !== null && (
            <div className="space-y-2.5">
              <textarea
                className="ze-input p-3 text-xs"
                rows={2}
                maxLength={200}
                placeholder="Kısa gerekçen (isteğe bağlı, perdede isimsiz görünür)"
                value={gerekce}
                onChange={(e) => {
                  setGerekce(e.target.value)
                  setGonderildi(false)
                }}
              />
              <button disabled={!!adim.duraklatildi || mesgul || gonderildi} onClick={gonder} className="btn-primary w-full py-3 rounded-2xl font-display font-bold text-sm">
                {gonderildi ? 'Görüşün alındı ✓' : kayit ? 'Görüşümü güncelle' : 'Gönder'}
              </button>
            </div>
          )}
          {!acik && <p className="text-slate-400 text-sm text-center">Oylama kapandı. Perdeye bak.</p>}
        </>
      )}
      {hata && <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">{hata}</p>}
    </div>
  )
}

export function BarometreSonucu({ adim, buyuk }: { adim: Adim; buyuk: boolean }) {
  const secenekler = adim.anket_secenekleri ?? []
  const sayilar = adim.sayilar ?? [0, 0, 0, 0, 0]
  const ort = barometreOrtalamasi(sayilar)
  const cubukRenk = ['bg-rose-500', 'bg-orange-400', 'bg-slate-400', 'bg-sky-400', 'bg-emerald-400']

  return (
    <div className="space-y-4" data-denetim="barometre-sonucu">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <span className="text-xs uppercase font-mono text-slate-400">Sınıf ortalaması</span>
          <p className={`${buyuk ? 'text-4xl lg:text-6xl' : 'text-2xl'} font-display font-extrabold text-amber-300 tabular-nums`}>
            {ort.toplam > 0 ? ort.ortalama.toFixed(2).replace('.', ',') : '–'} <span className="text-base lg:text-2xl text-slate-400">/ 5,00</span>
          </p>
        </div>
        <span className={`${buyuk ? 'text-lg' : 'text-xs'} text-slate-400`}>{ort.toplam} kişi katılarak puan verdi</span>
      </div>

      {/* Termometre ölçeği ve ortalama ibresi */}
      <div className="space-y-1.5">
        <div className={`relative rounded-full bg-linear-to-r from-rose-500 via-slate-400 to-emerald-400 ${buyuk ? 'h-6' : 'h-3.5'}`}>
          {ort.toplam > 0 && (
            <div
              style={{ left: `${ort.yuzde}%` }}
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border-4 border-slate-950 shadow-lg transition-[left] duration-700 ${buyuk ? 'size-9' : 'size-6'}`}
              title={`Ortalama: ${ort.ortalama}`}
            />
          )}
        </div>
        <div className={`flex justify-between text-slate-300 font-semibold ${buyuk ? 'text-base lg:text-xl' : 'text-[11px]'}`}>
          <span className="text-rose-300">{secenekler[0]?.ad ?? '1'}</span>
          <span className="text-emerald-300 text-right">{secenekler[4]?.ad ?? '5'}</span>
        </div>
      </div>

      <ul className="space-y-2">
        {secenekler.map((s, i) => {
          const n = sayilar[i] ?? 0
          const yuzde = ort.toplam ? Math.round((n / ort.toplam) * 100) : 0
          return (
            <li key={i} className="flex items-center gap-3">
              <span className={`truncate font-bold ${buyuk ? 'w-64 text-xl' : 'w-36 text-xs'}`}>{s.ad}</span>
              <div className={`flex-1 rounded-full bg-white/10 overflow-hidden ${buyuk ? 'h-5' : 'h-2.5'}`}>
                <div className={`h-full ${cubukRenk[i] ?? 'bg-violet-400'} transition-[width] duration-700`} style={{ width: `${yuzde}%` }} />
              </div>
              <span className={`tabular-nums font-bold text-right ${buyuk ? 'w-28 text-xl' : 'w-16 text-xs'}`}>
                {n} (%{yuzde})
              </span>
            </li>
          )
        })}
      </ul>

      {adim.gerekceler && adim.gerekceler.length > 0 && (
        <ul className={`grid gap-2 pt-2 ${buyuk ? 'sm:grid-cols-2 text-lg' : 'text-xs'}`}>
          {adim.gerekceler.slice(0, buyuk ? 8 : 15).map((g, i) => (
            <li key={i} className="rounded-2xl px-4 py-2 border-l-4 border-amber-400 bg-white/5">
              <span className="font-mono text-amber-300 mr-2">[{g.t + 1}/5]</span>
              {g.m}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ===========================================================================
// 3. KAVRAM EŞLEŞTİRME VE DOĞRU SIRALAMA

export function EslestirmeFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const secenekler = adim.anket_secenekleri ?? []
  const n = secenekler.length
  const kayit = (() => {
    try {
      const k = JSON.parse(oku(oyAnahtari(oturum, adim.id)) ?? 'null') as { metin?: string } | null
      return siralamaOku(k?.metin ?? '', n)
    } catch {
      return null
    }
  })()
  const [eslesme, setEslesme] = useState<number[]>(() => kayit ?? Array.from({ length: n }, (_, i) => i))
  const [seciliSol, setSeciliSol] = useState<number | null>(null)
  const [gonderildi, setGonderildi] = useState(!!kayit)
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const sonuc = adim.soru_durum === 'sonuc'
  const ek = useSonucAnahtari(oturum, adim.id, sonuc)
  const dogruSira = ek?.dogruSira ?? null

  function satirSec(i: number) {
    if (!acik || adim.duraklatildi || sonuc) return
    if (seciliSol === null) {
      setSeciliSol(i)
      return
    }
    if (seciliSol === i) {
      setSeciliSol(null)
      return
    }
    const yeni = [...eslesme]
    ;[yeni[seciliSol], yeni[i]] = [yeni[i], yeni[seciliSol]]
    setEslesme(yeni)
    setSeciliSol(null)
    setGonderildi(false)
  }

  async function gonder() {
    setMesgul(true)
    setHata(null)
    const metin = siralamaYaz(eslesme)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: metin, p_taraf: null })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) return setHata('Sunucuya ulaşılamadı, tekrar dene.')
    if (s.hata) return setHata(HATALAR[s.hata] ?? 'Eşleştirme gönderilemedi.')
    sakla(oyAnahtari(oturum, adim.id), JSON.stringify({ taraf: 0, metin }))
    setGonderildi(true)
  }

  return (
    <div className="glass-panel p-5 space-y-4 animate-pop" data-denetim="eslestirme-formu">
      <div className="space-y-1">
        <span className="font-mono text-[11px] uppercase text-ze-lime font-bold">🔗 Kavramları eşleştir</span>
        <h1 className="font-display font-bold text-base leading-snug whitespace-pre-line">{adim.soru}</h1>
        {!sonuc && acik && <p className="text-xs text-slate-300">Sağdaki karşılıkların yerini değiştirmek için iki satıra art arda dokun.</p>}
      </div>
      <ul className="space-y-2">
        {secenekler.map((s, i) => {
          const sagMetin = secenekler[eslesme[i]]?.sag ?? ''
          const aktif = seciliSol === i
          const dogruMu = sonuc && dogruSira ? eslesme[i] === dogruSira[i] : null
          return (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)] items-center gap-2">
              <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-xs sm:text-sm font-bold truncate">{s.ad}</div>
              <span className="text-slate-400 text-xs" aria-hidden>
                →
              </span>
              <button
                type="button"
                disabled={!acik || !!adim.duraklatildi || sonuc}
                onClick={() => satirSec(i)}
                className={`rounded-xl border-2 px-3 py-2.5 text-left text-xs sm:text-sm font-semibold transition ${
                  dogruMu === true
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : dogruMu === false
                      ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                      : aktif
                        ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                        : 'border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25'
                }`}
              >
                {sagMetin}
                {dogruMu === true && ' ✓'}
                {dogruMu === false && ` ✗ (${secenekler[dogruSira![i]]?.sag ?? ''})`}
              </button>
            </li>
          )
        })}
      </ul>
      {!sonuc && acik && (
        <button disabled={!!adim.duraklatildi || mesgul || gonderildi} onClick={gonder} className="btn-primary w-full py-3 rounded-2xl font-display font-bold text-sm">
          {gonderildi ? 'Eşleştirmen alındı ✓' : kayit ? 'Eşleştirmemi güncelle' : 'Eşleştirmeyi gönder'}
        </button>
      )}
      {!sonuc && !acik && <p className="text-slate-400 text-sm text-center">Süre bitti. Perdeye bak.</p>}
      {hata && <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">{hata}</p>}
    </div>
  )
}

export function DizilimBasariSahnesi({
  oturumId,
  adimId,
  adim,
  dogruSira,
  kip,
  acik,
}: {
  oturumId: string
  adimId: string
  adim: Adim | null
  dogruSira: number[]
  kip: 'eslestir' | 'dogru_sira'
  acik: boolean
}) {
  const secenekler = adim?.anket_secenekleri ?? []
  useSahneAnahtarYayini(oturumId, adimId, acik, undefined, dogruSira)

  if (acik) {
    return (
      <div className="space-y-4" data-denetim="dizilim-acik-perde">
        {kip === 'eslestir' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <ul className="space-y-2">
              <li className="text-xs font-mono uppercase text-amber-300">Kavramlar</li>
              {secenekler.map((s, i) => (
                <li key={i} className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 text-xl lg:text-2xl font-extrabold">
                  {i + 1}. {s.ad}
                </li>
              ))}
            </ul>
            <ul className="space-y-2">
              <li className="text-xs font-mono uppercase text-sky-300">Karşılıklar (karışık)</li>
              {secenekler.map((s, i) => (
                <li key={i} className="rounded-2xl bg-indigo-500/15 border border-indigo-300/30 px-4 py-3 text-xl lg:text-2xl font-bold">
                  {s.sag}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {secenekler.map((s, i) => (
              <li key={i} className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 text-xl lg:text-2xl font-extrabold">
                • {s.ad}
              </li>
            ))}
          </ul>
        )}
        <p className="text-slate-300 text-lg text-center">
          {kip === 'eslestir' ? 'Telefonundan her kavramı doğru karşılığıyla eşleştir.' : 'Telefonundan maddeleri doğru sıraya diz.'} Sonuç sen açana kadar gizli.
        </p>
      </div>
    )
  }

  const basari = dizilimBasarisi(adim?.siralamalar ?? [], dogruSira)
  const tamOran = basari.toplamKisi > 0 ? Math.round((basari.tamDogru / basari.toplamKisi) * 100) : 0

  return (
    <div className="space-y-4" data-denetim="dizilim-sonuc-perde">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-2xl lg:text-4xl font-extrabold text-emerald-300">
          ★ Tam doğru: {basari.tamDogru} / {basari.toplamKisi} kişi (%{tamOran})
        </p>
      </div>
      <ul className="space-y-2.5">
        {dogruSira.map((hedefIdx, i) => {
          const d = basari.maddeDogru[i] ?? 0
          const oran = basari.toplamKisi > 0 ? Math.round((d / basari.toplamKisi) * 100) : 0
          const satirMetni =
            kip === 'eslestir'
              ? `${secenekler[i]?.ad ?? ''} → ${secenekler[hedefIdx]?.sag ?? ''}`
              : `${i + 1}. ${secenekler[hedefIdx]?.ad ?? ''}`
          return (
            <li key={i} className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-lg lg:text-2xl font-extrabold">
                <span className="truncate text-emerald-200">✓ {satirMetni}</span>
                <span className="tabular-nums text-amber-200 shrink-0">
                  {d} kişi · %{oran}
                </span>
              </div>
              <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-linear-to-r from-emerald-400 to-teal-400 transition-[width] duration-700" style={{ width: `${oran}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
