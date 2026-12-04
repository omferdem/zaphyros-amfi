import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cihazKimligi } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import {
  KALE_HAMLELERI,
  KALE_HAMLE_BILGISI,
  KALE_SURESI_MS,
  hucumDerecesi,
  kaleKusatmaHesapla,
  mancinikDerecesi,
  mancinikGucu,
  mancinikKonumu,
  savunmaDerecesi,
  type KaleHamleTuru,
  type KaleKusatmaOzeti,
  type KaleTakimDurumu,
} from '../lib/kaleKusatma'
import { takimBilgisi } from '../lib/takim'
import { titret } from '../lib/titresim'
import { TakimAmblemi } from './UiGorsel'
import FazSeridi from './FazSeridi'
import { useBeceriKaydi } from '../lib/beceriKaydi'

interface Hak {
  hata?: string
  durum?: string
  takim?: number
  takim_sayisi?: number
  teselli?: boolean
  gecen_ms?: number
  atildi?: boolean
  hamle?: KaleHamleTuru | null
  hedef?: number | null
  guc?: number | null
}

type Durum =
  | { asama: 'yok' }
  | { asama: 'bilgi'; metin: string }
  | { asama: 'secim'; takim: number; sayi: number; teselli: boolean; sifir: number }
  | { asama: 'mancinik'; takim: number; sayi: number; hedef: number; teselli: boolean; sifir: number }
  | { asama: 'hucum'; takim: number; sayi: number; hedef: number; teselli: boolean; sifir: number }
  | { asama: 'savunma'; takim: number; sayi: number; teselli: boolean; sifir: number }
  | { asama: 'sonuc'; hamle: KaleHamleTuru; hedef: number; guc: number; direnis: boolean; otomatik: boolean }

/** Kapı Yarma mini-oyunundaki 3 zayıf nokta (x%, y%). */
const KAPI_HEDEFLERI: { x: number; y: number; etiket: string }[] = [
  { x: 26, y: 34, etiket: 'Sol menteşe' },
  { x: 74, y: 42, etiket: 'Sağ kilit' },
  { x: 50, y: 68, etiket: 'Orta sürgü' },
]

async function kaleleriGetir(oturum: string): Promise<KaleTakimDurumu[]> {
  const { data } = await supabase.rpc('kale_goster', { p_session: oturum })
  const v = data as (KaleKusatmaOzeti & { hata?: string }) | null
  return v && !v.hata && v.sorular ? (kaleKusatmaHesapla(v)?.kaleler ?? []) : []
}

/**
 * Telefondaki Kale Kuşatması komuta ekranı: soru sonucu açılınca doğru bilen öğrenci 10 saniye içinde
 * hedef kaleyi seçer ve 3 beceri + strateji hamlesinden birini uygular:
 * - Mancınık: 60 FPS zamanlama barı
 * - Kılıçlı Hücum: kale kapısındaki 3 zayıf noktayı hızla yar
 * - Kalkan & Onarım: kalkanı 4 hızlı vuruşla tam güce şarj et
 */
export default function KaleHamlesi({
  oturum,
  kaydet = false,
  durduruldu = false,
}: {
  oturum: string
  kaydet?: boolean
  durduruldu?: boolean
}) {
  const [d, setD] = useState<Durum>({ asama: 'yok' })
  const [kaleler, setKaleler] = useState<KaleTakimDurumu[]>([])
  const [hedef, setHedef] = useState<number | null>(null)
  const [ms, setMs] = useState(0)
  const [barKonum, setBarKonum] = useState(50)
  const [kilicVurus, setKilicVurus] = useState(0)
  const [kalkanSarj, setKalkanSarj] = useState(0)
  const [hata, setHata] = useState(false)
  const gonderildi = useRef(false)
  const barKonumRef = useRef(50)
  const kilicRef = useRef(0)
  const kalkanRef = useRef(0)

  useEffect(() => {
    let iptal = false
    void supabase.rpc('kale_baslat', { p_session: oturum, p_cihaz: cihazKimligi() }).then(async ({ data }) => {
      const v = data as Hak | null
      if (iptal || !v) return
      if (v.hata === 'hak_yok' || v.hata === 'cevap_yok') {
        return setD({ asama: 'bilgi', metin: '🏰 Bu soruda komuta sıran yok. Sonraki soruyu bilirsen hamle kazanırsın.' })
      }
      if (v.hata === 'takim_yok') {
        return setD({ asama: 'bilgi', metin: '🏰 Kuşatmaya katılmak için bir takımda olmalısın.' })
      }
      if (v.hata || !v.takim || !v.takim_sayisi) return
      const liste = await kaleleriGetir(oturum)
      if (iptal) return
      setKaleler(liste)
      if (v.atildi && v.hamle && v.hedef) {
        gonderildi.current = true
        return setD({ asama: 'sonuc', hamle: v.hamle, hedef: v.hedef, guc: v.guc ?? 70, direnis: false, otomatik: false })
      }
      setD({ asama: 'secim', takim: v.takim, sayi: v.takim_sayisi, teselli: !!v.teselli, sifir: performance.now() - (v.gecen_ms ?? 0) })
    })
    return () => {
      iptal = true
    }
  }, [oturum])

  const aktifSifir = d.asama === 'secim' || d.asama === 'mancinik' || d.asama === 'hucum' || d.asama === 'savunma' ? d.sifir : null
  const ilkDokunma = useBeceriKaydi(oturum, 'kale', kaydet, aktifSifir, d.asama === 'sonuc')

  const aktif =
    (d.asama === 'secim' || d.asama === 'mancinik' || d.asama === 'hucum' || d.asama === 'savunma') && !durduruldu ? d : null
  const rakipler = aktif ? Array.from({ length: aktif.sayi }, (_, i) => i + 1).filter((t) => t !== aktif.takim) : []
  const kalesi = (t: number) => kaleler.find((x) => x.takim === t)
  const dustuMu = (t: number) => kalesi(t)?.dustu ?? false
  const canOf = (t: number) => kalesi(t)?.kalanCan ?? 100
  const surOf = (t: number) => kalesi(t)?.sur ?? 50
  const icKaleOf = (t: number) => kalesi(t)?.icKale ?? 50

  const varsayilan = [...rakipler].sort((a, b) => Number(dustuMu(a)) - Number(dustuMu(b)) || canOf(b) - canOf(a))[0]
  const secili = hedef && rakipler.includes(hedef) && !dustuMu(hedef) ? hedef : varsayilan
  const direnis = aktif ? dustuMu(aktif.takim) : false

  const gonder = useCallback(
    async (hamle: KaleHamleTuru, hedefTakim: number, guc: number, otomatik: boolean, direnisMi: boolean) => {
      if (gonderildi.current) return
      gonderildi.current = true
      setHata(false)
      const { data, error } = await supabase.rpc('kale_hamle', {
        p_session: oturum,
        p_cihaz: cihazKimligi(),
        p_hamle: hamle,
        p_hedef: hedefTakim,
        p_guc: Math.max(0, Math.min(100, Math.round(guc))),
        p_otomatik: otomatik,
      })
      const v = data as Hak | null
      if (v && (v.durum || v.hata === 'zaten_atildi')) {
        const sonGuc = v.guc ?? guc
        titret(sonGuc >= 85 ? [60, 40, 120] : 80)
        return setD({
          asama: 'sonuc',
          hamle: v.hamle ?? hamle,
          hedef: v.hedef ?? hedefTakim,
          guc: sonGuc,
          direnis: direnisMi,
          otomatik,
        })
      }
      if (v?.hata === 'hamle_yok' || v?.hata === 'sure_doldu') return setD({ asama: 'yok' })
      if (error || v?.hata) {
        setHata(true)
        gonderildi.current = false
      }
    },
    [oturum],
  )

  const otomatikRef = useRef<() => void>(() => {})
  otomatikRef.current = () => {
    if (!aktif) return
    if (direnis) {
      void gonder('savunma', aktif.takim, 50, true, true)
      return
    }
    if (d.asama === 'mancinik') {
      void gonder('mancinik', d.hedef, mancinikGucu(barKonumRef.current), true, false)
      return
    }
    if (d.asama === 'hucum') {
      const guc = Math.min(100, 25 + kilicRef.current * 25)
      void gonder('hucum', d.hedef, guc, true, false)
      return
    }
    if (d.asama === 'savunma') {
      const guc = Math.min(100, 40 + kalkanRef.current * 15)
      void gonder('savunma', aktif.takim, guc, true, false)
      return
    }
    const rastgeleHamle = KALE_HAMLELERI[Math.floor(Math.random() * KALE_HAMLELERI.length)]
    const hedefNo = rastgeleHamle === 'savunma' ? aktif.takim : (secili ?? aktif.takim)
    void gonder(rastgeleHamle, hedefNo, 55, true, false)
  }

  // Geri sayım saati + mancınık zamanlama barı (60 FPS)
  useEffect(() => {
    if (!aktif) return
    let kare = 0
    const don = () => {
      const gecen = performance.now() - aktif.sifir
      if (gecen >= KALE_SURESI_MS) {
        setMs(KALE_SURESI_MS)
        otomatikRef.current()
        return
      }
      setMs(gecen)
      if (d.asama === 'mancinik') {
        const k = mancinikKonumu(gecen)
        barKonumRef.current = k
        setBarKonum(k)
      }
      kare = requestAnimationFrame(don)
    }
    kare = requestAnimationFrame(don)
    return () => cancelAnimationFrame(kare)
  }, [aktif, d.asama])

  if (d.asama === 'yok') return null
  if (d.asama === 'bilgi') {
    return (
      <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-yok">
        {d.metin}
      </p>
    )
  }
  if ((d.asama === 'secim' || d.asama === 'mancinik' || d.asama === 'hucum' || d.asama === 'savunma') && durduruldu) {
    return (
      <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-durdu">
        ✋ Hocan hamleleri durdurdu.
      </p>
    )
  }

  if (d.asama === 'sonuc') {
    const b = takimBilgisi(d.hedef)
    const baslik = d.direnis
      ? '⚔️ Direniş başlattın!'
      : d.hamle === 'mancinik'
        ? mancinikDerecesi(d.guc).etiket
        : d.hamle === 'hucum'
          ? hucumDerecesi(d.guc).etiket
          : savunmaDerecesi(d.guc).etiket
    return (
      <div className="glass-panel p-4 space-y-1.5 text-center animate-pop" data-denetim="kale-sonuc">
        <p className="font-display font-extrabold text-2xl">{baslik}</p>
        {!d.direnis && d.hamle !== 'savunma' ? (
          <p className="text-sm">
            Hedef:{' '}
            <b className={b.yazi}>
              <TakimAmblemi no={d.hedef} /> {b.ad}
            </b>
            <span className="text-slate-300"> · Güç %{d.guc}</span>
          </p>
        ) : !d.direnis ? (
          <p className="text-sm text-sky-300 font-bold">Kalkan gücü %{d.guc} · Surun onarılıyor</p>
        ) : null}
        {d.otomatik && <p className="text-xs text-slate-400">Süre doldu: otomatik hamle, gücü yarım.</p>}
        <p className="text-xs text-slate-300">Savaşı perdede izle.</p>
      </div>
    )
  }

  if (!aktif) return null
  const kalan = Math.max(0, KALE_SURESI_MS - ms)
  const benim = takimBilgisi(aktif.takim)
  const anlikGuc = mancinikGucu(barKonum)
  const anlikDer = mancinikDerecesi(anlikGuc)

  return createPortal(
    <div
      onPointerDownCapture={ilkDokunma}
      className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2.5 select-none overflow-y-auto"
      data-denetim="kale-hamle"
      role="dialog"
      aria-label="Kale komutanlığı"
    >
      <FazSeridi mod="kale" asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-base sm:text-lg truncate">
          <span className={benim.yazi}>
            <TakimAmblemi no={aktif.takim} boyut={24} /> {benim.ad}
          </span>{' '}
          <span className="text-xs font-mono text-slate-300">
            🛡️{surOf(aktif.takim)} · 🏰{icKaleOf(aktif.takim)}
          </span>
        </p>
        <p className="font-mono font-extrabold text-xl tabular-nums shrink-0">{Math.ceil(kalan / 1000)}s</p>
      </div>
      <div className="h-2 shrink-0 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / KALE_SURESI_MS) * 100}%` }} />
      </div>
      {aktif.teselli && <p className="text-center text-xs text-ze-yellow">Teselli hamlesi: etkisi azaltılmış.</p>}

      {direnis ? (
        <button
          className="parlak-buton flex-1 rounded-3xl font-display font-extrabold text-3xl px-4"
          onClick={() => void gonder('savunma', aktif.takim, 100, false, true)}
        >
          🚩 Kalen düştü!
          <span className="block text-lg mt-2">⚔️ Direniş başlat ve kurtar</span>
        </button>
      ) : d.asama === 'mancinik' ? (
        <div className="flex-1 flex flex-col justify-between gap-3 py-1">
          <div className="glass-panel p-3.5 text-center space-y-1">
            <p className="text-xs font-mono uppercase text-slate-400">Mancınık hedefi</p>
            <p className="font-display font-extrabold text-xl">
              <span className={takimBilgisi(d.hedef).yazi}>
                <TakimAmblemi no={d.hedef} boyut={26} /> {takimBilgisi(d.hedef).ad}
              </span>
              <span className="ml-2 text-sm font-mono text-slate-300">
                🛡️{surOf(d.hedef)} · 🏰{icKaleOf(d.hedef)}
              </span>
            </p>
            <p className="text-xs text-slate-300">Gösterge yeşil merkezdeyken ateşle!</p>
          </div>

          {/* 60 FPS Zamanlama Barı */}
          <button
            type="button"
            onPointerDown={() => void gonder('mancinik', d.hedef, anlikGuc, false, false)}
            className="w-full rounded-3xl border-2 border-white/20 bg-slate-900/90 p-5 space-y-4 active:scale-[0.99] transition-transform"
            aria-label="Mancınık zamanlama barı: yeşil bölgede dokun"
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-rose-400">Iska</span>
              <span className="text-amber-300">Hafif</span>
              <span className="text-emerald-300 text-sm">🔥 KRİTİK</span>
              <span className="text-amber-300">Hafif</span>
              <span className="text-rose-400">Iska</span>
            </div>
            <div className="relative h-12 rounded-2xl overflow-hidden border border-white/20 flex">
              <div className="w-[12.5%] bg-rose-500/35" />
              <div className="w-[15%] bg-amber-500/35" />
              <div className="w-[15%] bg-sky-500/45" />
              <div className="w-[15%] bg-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.7)]" />
              <div className="w-[15%] bg-sky-500/45" />
              <div className="w-[15%] bg-amber-500/35" />
              <div className="w-[12.5%] bg-rose-500/35" />
              <div
                className="absolute top-0 bottom-0 w-2.5 -ml-[5px] rounded-full bg-white shadow-[0_0_16px_#ffffff]"
                style={{ left: `${barKonum}%` }}
              />
            </div>
            <p className={`text-center font-display font-extrabold text-xl ${anlikDer.kritik ? 'text-emerald-300' : anlikDer.iska ? 'text-rose-300' : 'text-sky-200'}`}>
              Güç %{anlikGuc} · {anlikDer.etiket}
            </p>
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              className="ikincil-buton rounded-2xl px-4 py-4 text-sm font-bold"
              onClick={() => setD({ asama: 'secim', takim: d.takim, sayi: d.sayi, teselli: d.teselli, sifir: d.sifir })}
            >
              ← Geri
            </button>
            <button
              type="button"
              className="parlak-buton flex-1 rounded-2xl py-4 font-display font-extrabold text-2xl"
              onPointerDown={() => void gonder('mancinik', d.hedef, anlikGuc, false, false)}
            >
              🪨 ATEŞLE!
            </button>
          </div>
        </div>
      ) : d.asama === 'hucum' ? (
        /* Kılıçlı Hücum beceri oyunu: kale kapısındaki 3 zayıf noktayı hızla yar */
        <div className="flex-1 flex flex-col justify-between gap-3 py-1">
          <div className="glass-panel p-3 text-center space-y-0.5">
            <p className="text-xs font-mono uppercase text-rose-300">⚔️ Kapı Yarma · {kilicVurus} / 3 vuruş</p>
            <p className="font-display font-extrabold text-lg">
              <span className={takimBilgisi(d.hedef).yazi}>
                <TakimAmblemi no={d.hedef} boyut={22} /> {takimBilgisi(d.hedef).ad}
              </span>{' '}
              kapısındaki parlayan hedeflere dokun!
            </p>
          </div>

          <div className="relative flex-1 min-h-[220px] rounded-3xl border-2 border-rose-400/40 bg-gradient-to-b from-slate-900 via-rose-950/35 to-slate-950 overflow-hidden">
            {/* Kale kapısı silueti */}
            <div className="absolute inset-x-[16%] bottom-0 top-[14%] rounded-t-[4rem] border-4 border-amber-700/50 bg-amber-950/35 pointer-events-none" aria-hidden />
            {KAPI_HEDEFLERI[kilicVurus] && (
              <button
                key={kilicVurus}
                type="button"
                onPointerDown={() => {
                  const yeni = kilicVurus + 1
                  kilicRef.current = yeni
                  setKilicVurus(yeni)
                  titret(45)
                  if (yeni >= KAPI_HEDEFLERI.length) {
                    void gonder('hucum', d.hedef, 100, false, false)
                  }
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-rose-500/90 border-4 border-amber-200 shadow-[0_0_32px_rgba(244,63,94,0.85)] flex flex-col items-center justify-center active:scale-90 transition-transform animate-pop"
                style={{ left: `${KAPI_HEDEFLERI[kilicVurus].x}%`, top: `${KAPI_HEDEFLERI[kilicVurus].y}%` }}
                aria-label={`Kılıç hedefi ${kilicVurus + 1}`}
              >
                <span className="text-3xl leading-none">⚔️</span>
                <span className="text-[11px] font-extrabold text-white mt-0.5">VUR!</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="ikincil-buton rounded-2xl py-3 text-sm font-bold"
            onClick={() => void gonder('hucum', d.hedef, Math.max(40, 25 + kilicVurus * 25), false, false)}
          >
            Hemen saldırıyı gönder (%{Math.max(40, 25 + kilicVurus * 25)} güç)
          </button>
        </div>
      ) : d.asama === 'savunma' ? (
        /* Savunma beceri oyunu: kalkanı 4 hızlı dokunuşla %100 güce şarj et */
        <div className="flex-1 flex flex-col justify-between gap-3 py-1">
          <div className="glass-panel p-3 text-center space-y-0.5">
            <p className="text-xs font-mono uppercase text-sky-300">🛡️ Kalkanı Şarj Et · {kalkanSarj} / 4</p>
            <p className="font-display font-extrabold text-lg">Kalkanı tam güce çıkarmak için hızla bas!</p>
          </div>

          <button
            type="button"
            onPointerDown={() => {
              const yeni = kalkanSarj + 1
              kalkanRef.current = yeni
              setKalkanSarj(yeni)
              titret(40)
              if (yeni >= 4) {
                void gonder('savunma', aktif.takim, 100, false, false)
              }
            }}
            className="flex-1 rounded-3xl border-4 border-sky-300/70 bg-sky-500/20 shadow-[0_0_40px_rgba(56,189,248,0.45)] flex flex-col items-center justify-center gap-3 active:scale-95 transition-transform"
          >
            <span className="text-7xl leading-none" aria-hidden>
              🛡️
            </span>
            <span className="font-display font-extrabold text-3xl text-sky-100">
              KALKAN %{Math.min(100, 40 + kalkanSarj * 15)}
            </span>
            <div className="w-[70%] h-3 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full bg-sky-300 transition-[width] duration-150" style={{ width: `${Math.min(100, 40 + kalkanSarj * 15)}%` }} />
            </div>
            <span className="text-xs text-sky-200 font-bold">Dokunmaya devam et! ({4 - kalkanSarj} kaldı)</span>
          </button>
        </div>
      ) : (
        <>
          {/* Hedef kale seçimi */}
          {rakipler.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] font-mono uppercase text-slate-400 text-center">
                {rakipler.length > 1 ? 'Saldırılacak kaleyi seç' : 'Rakip kale'}
              </p>
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${Math.min(3, rakipler.length)}, minmax(0, 1fr))` }}
                role="group"
                aria-label="Hedef kale"
              >
                {rakipler.map((t) => {
                  const b = takimBilgisi(t)
                  const dustu = dustuMu(t)
                  const gedik = surOf(t) === 0 && !dustu
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={secili === t}
                      disabled={dustu}
                      onClick={() => setHedef(t)}
                      className={`rounded-2xl border-2 px-2 py-2 text-center transition-all ${
                        secili === t ? 'bg-white/15 border-white shadow-[0_0_18px_rgba(255,255,255,0.18)]' : 'bg-white/5 border-white/10'
                      } ${dustu ? 'opacity-40 grayscale' : ''}`}
                    >
                      <span className={`block font-bold text-sm truncate ${b.yazi}`}>
                        <TakimAmblemi no={t} boyut={20} /> {b.ad}
                      </span>
                      <span className="block text-[11px] font-mono text-slate-200 tabular-nums mt-0.5">
                        {dustu ? '🚩 Düştü' : gedik ? `🔥 Gedik · 🏰${icKaleOf(t)}` : `🛡️${surOf(t)} · 🏰${icKaleOf(t)}`}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* 3 Stratejik Hamle + hedefe göre canlı taktik ipucu */}
          <div className="flex-1 min-h-0 grid grid-rows-3 gap-2">
            {KALE_HAMLELERI.map((h) => {
              const info = KALE_HAMLE_BILGISI[h]
              const hedefSur = secili ? surOf(secili) : 50
              const benimSur = surOf(aktif.takim)
              const ipucu =
                h === 'mancinik'
                  ? hedefSur > 0
                    ? { yazi: '⭐ Sur sağlam: ×1,5', sinif: 'bg-amber-400/25 text-amber-200 border-amber-300/50' }
                    : { yazi: 'İç kaleye zayıf (×0,6)', sinif: 'bg-white/10 text-slate-300 border-white/15' }
                  : h === 'hucum'
                    ? hedefSur === 0
                      ? { yazi: '🔥 Sur yıkık: İç kaleye ×1,8!', sinif: 'bg-rose-400/30 text-rose-100 border-rose-300/60' }
                      : { yazi: 'Mancınık kuranı basar ×1,4', sinif: 'bg-white/10 text-slate-300 border-white/15' }
                    : benimSur <= 20
                      ? { yazi: '⚠️ Surun zayıf: +10 onar!', sinif: 'bg-sky-400/30 text-sky-100 border-sky-300/60' }
                      : { yazi: 'Gelen hasarı %60 keser', sinif: 'bg-white/10 text-slate-300 border-white/15' }
              return (
                <button
                  key={h}
                  type="button"
                  className={`rounded-3xl border-2 px-4 py-2 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all ${
                    h === 'mancinik'
                      ? 'border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25'
                      : h === 'hucum'
                        ? 'border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25'
                        : 'border-sky-400/45 bg-sky-500/15 hover:bg-sky-500/25'
                  }`}
                  onClick={() => {
                    if (h === 'savunma') {
                      kalkanRef.current = 0
                      setKalkanSarj(0)
                      setD({ asama: 'savunma', takim: aktif.takim, sayi: aktif.sayi, teselli: aktif.teselli, sifir: aktif.sifir })
                    } else if (h === 'mancinik' && secili) {
                      setD({ asama: 'mancinik', takim: aktif.takim, sayi: aktif.sayi, hedef: secili, teselli: aktif.teselli, sifir: aktif.sifir })
                    } else if (secili) {
                      kilicRef.current = 0
                      setKilicVurus(0)
                      setD({ asama: 'hucum', takim: aktif.takim, sayi: aktif.sayi, hedef: secili, teselli: aktif.teselli, sifir: aktif.sifir })
                    }
                  }}
                >
                  <span className="text-4xl shrink-0" aria-hidden>
                    {info.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display font-extrabold text-lg sm:text-xl leading-tight truncate">{info.ad}</span>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${ipucu.sinif}`}>{ipucu.yazi}</span>
                    </span>
                    <span className="block text-xs text-slate-200/90 leading-snug mt-0.5">{info.kural}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}

      {hata && <p className="text-sm text-ze-danger text-center">Gönderilemedi, tekrar bas.</p>}
    </div>,
    document.body,
  )
}
