import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cihazKimligi } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import {
  KALE_HAMLELERI,
  KALE_HAMLE_BILGISI,
  KALE_SURESI_MS,
  blokGucu,
  hucumDerecesi,
  kaleKusatmaHesapla,
  kalkanKonumu,
  kayaKonumu,
  kilicGucu,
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
import { atisZamani } from '../lib/atisSaati'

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

async function kaleleriGetir(oturum: string): Promise<KaleTakimDurumu[]> {
  const { data } = await supabase.rpc('kale_goster', { p_session: oturum })
  const v = data as (KaleKusatmaOzeti & { hata?: string }) | null
  return v && !v.hata && v.sorular ? (kaleKusatmaHesapla(v)?.kaleler ?? []) : []
}

/**
 * Telefondaki Kale Kuşatması komuta ekranı: soru sonucu açılınca doğru bilen öğrenci 10 saniye içinde
 * hedef kaleyi seçer ve 3 gerçek zamanlama/refleks becerisinden birini uygular:
 * - Mancınık: 60 FPS zamanlama barı
 * - Kılıçlı Hücum: hareketli muhafız kalkanının açıldığı boşluktan kapıyı yar
 * - Kalkan & Onarım: düşen alevli kayayı mavi blok halkasında havada karşıla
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
  const [kalkanX, setKalkanX] = useState(50)
  const [kayaY, setKayaY] = useState(0)
  const [hata, setHata] = useState(false)
  const gonderildi = useRef(false)
  const barKonumRef = useRef(50)
  const kalkanXRef = useRef(50)
  const kayaYRef = useRef(0)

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
      setD({ asama: 'secim', takim: v.takim, sayi: v.takim_sayisi, teselli: !!v.teselli, sifir: atisZamani() - (v.gecen_ms ?? 0) })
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
      void gonder('hucum', d.hedef, kilicGucu(kalkanXRef.current), true, false)
      return
    }
    if (d.asama === 'savunma') {
      void gonder('savunma', aktif.takim, blokGucu(kayaYRef.current), true, false)
      return
    }
    const rastgeleHamle = KALE_HAMLELERI[Math.floor(Math.random() * KALE_HAMLELERI.length)]
    const hedefNo = rastgeleHamle === 'savunma' ? aktif.takim : (secili ?? aktif.takim)
    void gonder(rastgeleHamle, hedefNo, 55, true, false)
  }

  // Geri sayım saati + 60 FPS zamanlama/refleks animasyonları
  useEffect(() => {
    if (!aktif) return
    let kare = 0
    const don = () => {
      const gecen = atisZamani() - aktif.sifir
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
      } else if (d.asama === 'hucum') {
        const kx = kalkanKonumu(gecen)
        kalkanXRef.current = kx
        setKalkanX(kx)
      } else if (d.asama === 'savunma') {
        const ky = kayaKonumu(gecen)
        kayaYRef.current = ky
        setKayaY(ky)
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
        /* Kılıçlı Hücum becerisi: hareketli muhafız kalkanı kapıdan açıldığı anda kılıcı savur */
        <div className="flex-1 flex flex-col justify-between gap-3 py-1">
          <div className="glass-panel p-3 text-center space-y-0.5">
            <p className="text-xs font-mono uppercase text-rose-300">⚔️ Kalkan Boşluğundan Darbe</p>
            <p className="font-display font-extrabold text-lg">
              <span className={takimBilgisi(d.hedef).yazi}>
                <TakimAmblemi no={d.hedef} boyut={22} /> {takimBilgisi(d.hedef).ad}
              </span>{' '}
              kalkanı yana kaydığında kılıcı savur!
            </p>
          </div>

          <button
            type="button"
            onPointerDown={() => void gonder('hucum', d.hedef, kilicGucu(kalkanX), false, false)}
            className="relative flex-1 min-h-[210px] rounded-3xl border-2 border-rose-400/45 bg-gradient-to-b from-slate-900 via-rose-950/30 to-slate-950 overflow-hidden active:scale-[0.99] transition-transform"
            aria-label="Kale kapısı: kalkan yana kayınca kılıcı savur"
          >
            {/* Ortadaki sabit kale kapısı hedefi */}
            <div
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-36 rounded-t-[3.5rem] border-4 flex flex-col items-center justify-center transition-colors ${
                Math.abs(kalkanX - 50) >= 26
                  ? 'border-emerald-300 bg-emerald-500/20 shadow-[0_0_28px_rgba(52,211,153,0.5)]'
                  : 'border-amber-600/60 bg-amber-950/40'
              }`}
              aria-hidden
            >
              <span className="text-3xl">🏰</span>
              <span className="text-[11px] font-extrabold text-amber-200 mt-1">
                {Math.abs(kalkanX - 50) >= 26 ? 'AÇIK!' : 'KAPI'}
              </span>
            </div>
            {/* Hareketli rakip muhafız kalkanı */}
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-24 rounded-2xl border-2 border-sky-300 bg-sky-500/40 shadow-[0_0_24px_rgba(56,189,248,0.65)] flex flex-col items-center justify-center pointer-events-none"
              style={{ left: `${kalkanX}%` }}
              aria-hidden
            >
              <span className="text-4xl leading-none">🛡️</span>
            </div>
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
              onPointerDown={() => void gonder('hucum', d.hedef, kilicGucu(kalkanX), false, false)}
            >
              ⚔️ KILICI SAVUR!
            </button>
          </div>
        </div>
      ) : d.asama === 'savunma' ? (
        /* Savunma becerisi: düşen alevli kayayı mavi kalkan halkasının içinde yakala */
        <div className="flex-1 flex flex-col justify-between gap-3 py-1">
          <div className="glass-panel p-3 text-center space-y-0.5">
            <p className="text-xs font-mono uppercase text-sky-300">🛡️ Havada Blok Zamanlaması</p>
            <p className="font-display font-extrabold text-lg">Kaya mavi halkaya girdiğinde BLOKLA!</p>
          </div>

          <button
            type="button"
            onPointerDown={() => void gonder('savunma', aktif.takim, blokGucu(kayaY), false, false)}
            className="relative flex-1 min-h-[220px] rounded-3xl border-2 border-sky-400/50 bg-gradient-to-b from-slate-900 via-sky-950/30 to-slate-950 overflow-hidden active:scale-[0.99] transition-transform"
            aria-label="Kalkan blok alanı: kaya mavi halkaya girince dokun"
          >
            {/* Hedef mavi kalkan halkası (y = 66..86) */}
            <div
              className={`absolute inset-x-[12%] h-[20%] top-[66%] rounded-2xl border-2 flex items-center justify-center transition-colors ${
                Math.abs(kayaY - 76) <= 10
                  ? 'border-emerald-300 bg-emerald-400/30 shadow-[0_0_28px_rgba(52,211,153,0.65)]'
                  : 'border-sky-300/80 bg-sky-400/15'
              }`}
              aria-hidden
            >
              <span className="text-xs font-extrabold tracking-wide text-sky-100">
                {Math.abs(kayaY - 76) <= 10 ? '🛡️ ŞİMDİ BLOKLA!' : '🛡️ BLOK BÖLGESİ'}
              </span>
            </div>
            {/* Düşen alevli kaya */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl drop-shadow-[0_0_16px_rgba(251,146,60,0.85)] pointer-events-none"
              style={{ top: `${kayaY}%` }}
              aria-hidden
            >
              🪨
            </div>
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
              onPointerDown={() => void gonder('savunma', aktif.takim, blokGucu(kayaY), false, false)}
            >
              🛡️ BLOKLA!
            </button>
          </div>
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
                      setD({ asama: 'savunma', takim: aktif.takim, sayi: aktif.sayi, teselli: aktif.teselli, sifir: aktif.sifir })
                    } else if (h === 'mancinik' && secili) {
                      setD({ asama: 'mancinik', takim: aktif.takim, sayi: aktif.sayi, hedef: secili, teselli: aktif.teselli, sifir: aktif.sifir })
                    } else if (secili) {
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
