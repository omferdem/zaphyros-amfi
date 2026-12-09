import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cihazKimligi } from '../lib/cihaz'
import { supabase } from '../lib/supabase'
import { HAMLELER, HAMLE_BILGISI, KAVGA_SURESI_MS, kavgaHesapla, type Dovuscu, type Hamle, type KavgaOzeti } from '../lib/kavga'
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
  hamle?: Hamle | null
  hedef?: number | null
}

type Durum =
  | { asama: 'yok' }
  | { asama: 'bilgi'; metin: string }
  | { asama: 'secim'; takim: number; sayi: number; teselli: boolean; sifir: number }
  | { asama: 'sonuc'; hamle: Hamle; hedef: number; kalkis: boolean; otomatik: boolean }

/** Süre dolunca otomatik hamlenin gönderildiği an (ms) */
const OTOMATIK_ANI = KAVGA_SURESI_MS

async function dovusculeriGetir(oturum: string): Promise<Dovuscu[]> {
  const { data } = await supabase.rpc('kavga_goster', { p_session: oturum })
  const v = data as (KavgaOzeti & { hata?: string }) | null
  return v && !v.hata && v.sorular ? kavgaHesapla(v).dovusculer : []
}

/**
 * Telefondaki hamle ekranı: soru sonucu açılınca doğru bilen öğrenci 8 saniye içinde bir hareket ve (üç takımda) hedef
 * seçer; tek mesaj gider. Oyun "Mahalle Kapışması" değilse hiçbir şey çizmez.
 */
export default function KavgaHamlesi({ oturum, kaydet = false, durduruldu = false }: { oturum: string; /** Etkinlikte beceri denemesi kaydı tutulur */ kaydet?: boolean; durduruldu?: boolean }) {
  const [d, setD] = useState<Durum>({ asama: 'yok' })
  const [takimlar, setTakimlar] = useState<Dovuscu[]>([])
  const [hedef, setHedef] = useState<number | null>(null)
  const [ms, setMs] = useState(0)
  const [hata, setHata] = useState(false)
  const gonderildi = useRef(false)

  useEffect(() => {
    let iptal = false
    void supabase.rpc('kavga_baslat', { p_session: oturum, p_cihaz: cihazKimligi() }).then(async ({ data }) => {
      const v = data as Hak | null
      if (iptal || !v) return
      if (v.hata === 'hak_yok' || v.hata === 'cevap_yok') return setD({ asama: 'bilgi', metin: '🥋 Bu soruda hamlen yok. Sonraki soruyu bilirsen kazanırsın.' })
      if (v.hata === 'takim_yok') return setD({ asama: 'bilgi', metin: '🥋 Hamle yapmak için bir takımda olmalısın.' })
      if (v.hata || !v.takim || !v.takim_sayisi) return
      const liste = await dovusculeriGetir(oturum)
      if (iptal) return
      setTakimlar(liste)
      if (v.atildi && v.hamle && v.hedef) {
        gonderildi.current = true
        return setD({ asama: 'sonuc', hamle: v.hamle, hedef: v.hedef, kalkis: false, otomatik: false })
      }
      setD({ asama: 'secim', takim: v.takim, sayi: v.takim_sayisi, teselli: !!v.teselli, sifir: atisZamani() - (v.gecen_ms ?? 0) })
    })
    return () => {
      iptal = true
    }
  }, [oturum])

  const ilkDokunma = useBeceriKaydi(oturum, 'kavga', kaydet, d.asama === 'secim' ? d.sifir : null, d.asama === 'sonuc')

  const secim = d.asama === 'secim' && !durduruldu ? d : null
  const rakipler = secim ? Array.from({ length: secim.sayi }, (_, i) => i + 1).filter((t) => t !== secim.takim) : []
  const canOf = (t: number) => takimlar.find((x) => x.takim === t)?.can ?? 100
  const yerdeMi = (t: number) => takimlar.find((x) => x.takim === t)?.yerde ?? false
  // Seçilmediyse hedef: ayaktaki rakiplerden canı en yüksek olan
  const varsayilan = [...rakipler].sort((a, b) => Number(yerdeMi(a)) - Number(yerdeMi(b)) || canOf(b) - canOf(a))[0]
  const secili = hedef && rakipler.includes(hedef) ? hedef : varsayilan
  const kalkis = secim ? yerdeMi(secim.takim) : false

  const gonder = useCallback(
    async (hamle: Hamle, hedefTakim: number, otomatik: boolean, yerden: boolean) => {
      if (gonderildi.current) return
      gonderildi.current = true
      setHata(false)
      const { data, error } = await supabase.rpc('kavga_hamle', { p_session: oturum, p_cihaz: cihazKimligi(), p_hamle: hamle, p_hedef: hedefTakim, p_otomatik: otomatik })
      const v = data as Hak | null
      if (v && (v.durum || v.hata === 'zaten_atildi')) {
        titret(80)
        return setD({ asama: 'sonuc', hamle: v.hamle ?? hamle, hedef: v.hedef ?? hedefTakim, kalkis: yerden, otomatik })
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
    if (secili) void gonder(HAMLELER[Math.floor(Math.random() * HAMLELER.length)], secili, true, kalkis)
  }
  useEffect(() => {
    if (!secim) return
    const t = setInterval(() => setMs(atisZamani() - secim.sifir), 100)
    const son = setTimeout(() => otomatikRef.current(), Math.max(0, OTOMATIK_ANI - (atisZamani() - secim.sifir)))
    return () => {
      clearInterval(t)
      clearTimeout(son)
    }
  }, [secim])

  if (d.asama === 'yok') return null
  if (d.asama === 'bilgi') return <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-yok">{d.metin}</p>
  if (d.asama === 'secim' && durduruldu) return <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-durdu">✋ Hocan hamleleri durdurdu.</p>
  if (d.asama === 'sonuc') {
    const b = takimBilgisi(d.hedef)
    return (
      <div className="glass-panel p-4 space-y-1 text-center animate-pop" data-denetim="kavga-sonuc">
        <p className="font-display font-extrabold text-2xl">{d.kalkis ? '💪 Takımını ayağa kaldırdın!' : `${HAMLE_BILGISI[d.hamle].emoji} ${HAMLE_BILGISI[d.hamle].ad}`}</p>
        {!d.kalkis && (
          <p className="text-sm">
            Hedef:{' '}
            <b className={b.yazi}>
              <TakimAmblemi no={d.hedef} /> {b.ad}
            </b>
          </p>
        )}
        {d.otomatik && <p className="text-xs text-slate-400">Süre doldu: otomatik hamle, gücü yarım.</p>}
        <p className="text-xs text-slate-300">Sonucu perdede izle.</p>
      </div>
    )
  }

  if (!secim) return null
  const kalan = Math.max(0, KAVGA_SURESI_MS - ms)
  const benim = takimBilgisi(d.takim)
  return createPortal(
    <div onPointerDownCapture={ilkDokunma} className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2 select-none overflow-y-auto" data-denetim="kavga" role="dialog" aria-label="Hamleni seç">
      <FazSeridi mod="kavga" asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-lg">
          <span className={benim.yazi}>
            <TakimAmblemi no={d.takim} boyut={26} /> {benim.ad}
          </span>{' '}
          · {canOf(d.takim)} can
        </p>
        <p className="font-mono font-extrabold text-xl tabular-nums">{Math.ceil(kalan / 1000)}s</p>
      </div>
      <div className="h-2 shrink-0 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / KAVGA_SURESI_MS) * 100}%` }} />
      </div>
      {d.teselli && <p className="text-center text-xs text-ze-yellow">Teselli hamlesi: gücü dörtte bir.</p>}
      {kalkis ? (
        <button className="parlak-buton flex-1 rounded-3xl font-display font-extrabold text-3xl px-4" onClick={() => secili && void gonder('yumruk', secili, false, true)}>
          💫 Takımın yerde!
          <span className="block text-lg mt-2">Ayağa kaldır</span>
        </button>
      ) : (
        <>
          {rakipler.length > 1 && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Hedef takım">
              {rakipler.map((t) => {
                const b = takimBilgisi(t)
                return (
                  <button key={t} aria-pressed={secili === t} className={`rounded-2xl border-2 py-2.5 font-bold ${secili === t ? 'bg-white/15 border-white' : 'bg-white/5 border-white/10'}`} onClick={() => setHedef(t)} disabled={yerdeMi(t)}>
                    <span className={b.yazi}>
                      <TakimAmblemi no={t} boyut={26} /> {b.ad}
                    </span>
                    <span className="block text-xs text-slate-300">{yerdeMi(t) ? 'yerde' : `${canOf(t)} can`}</span>
                  </button>
                )
              })}
            </div>
          )}
          <div className="flex-1 min-h-0 grid grid-rows-3 gap-2">
            {HAMLELER.map((h) => (
              <button key={h} className="rounded-3xl border border-white/15 bg-white/10 active:bg-white/25 px-4 py-2 flex items-center gap-4 text-left" onClick={() => secili && void gonder(h, secili, false, false)}>
                <span className="text-5xl" aria-hidden>
                  {HAMLE_BILGISI[h].emoji}
                </span>
                <span>
                  <span className="block font-display font-extrabold text-2xl">{HAMLE_BILGISI[h].ad}</span>
                  <span className="block text-xs text-slate-300">{HAMLE_BILGISI[h].kural}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {hata && <p className="text-sm text-ze-danger text-center">Gönderilemedi, tekrar bas.</p>}
    </div>,
    document.body,
  )
}
