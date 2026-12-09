import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cihazKimligi } from '../lib/cihaz'
import { HEDEF_SURESI_MS, halkaAdi, hedefKonumu, ruzgar, type HedefBicimi } from '../lib/hedef'
import { supabase } from '../lib/supabase'
import HedefTahtasi from './HedefTahtasi'
import FazSeridi from './FazSeridi'
import { titresimAcikMi, titresimAyarla, titret } from '../lib/titresim'
import { gorselAdresi } from './Gorsel'
import { useBeceriKaydi } from '../lib/beceriKaydi'
import { atisZamani } from '../lib/atisSaati'

interface Atis {
  halka: number
  puan: number
  x: number
  y: number
  otomatik?: boolean
}

type Durum = { asama: 'yok' } | { asama: 'hak_yok' } | { asama: 'nisan'; bicim: HedefBicimi; tohum: number; sifir: number; teselli: boolean } | { asama: 'sonuc'; bicim: HedefBicimi; atis: Atis; toplam: number | null }

/** Süre dolduktan sonra sunucunun atışı "otomatik" sayması için beklenen an (ms) */
const OTOMATIK_ANI = 10_700

/**
 * Telefondaki beceri aşaması: soru sonucu açılınca doğru bilen öğrenci 8 saniye içinde nişan noktasını durdurur.
 * Oyun "Hedefi Vur" değilse hiçbir şey çizmez. Dokunuşta yalnızca geçen süre gönderilir; puanı sunucu hesaplar.
 */
export default function HedefAtisi({ oturum, kaydet = false, soruPuani = null, durduruldu = false }: { oturum: string; /** Etkinlikte beceri denemesi kaydı tutulur */ kaydet?: boolean; /** Bu sorudan alınan puan */ soruPuani?: number | null; durduruldu?: boolean }) {
  const [d, setD] = useState<Durum>({ asama: 'yok' })
  const [ms, setMs] = useState(0)
  const [hata, setHata] = useState(false)
  const atildi = useRef(false)
  const [titresim, setTitresim] = useState(titresimAcikMi)
  const bicimRef = useRef<HedefBicimi>('okculuk')

  const ilkDokunma = useBeceriKaydi(oturum, 'hedef', kaydet, d.asama === 'nisan' ? d.sifir : null, d.asama === 'sonuc')

  const sonucuGoster = useCallback(
    async (atis: Atis) => {
      const { data } = await supabase.rpc('hedef_benim', { p_session: oturum, p_cihaz: cihazKimligi() })
      const toplam = (data as { puan?: number } | null)?.puan
      setD({ asama: 'sonuc', bicim: bicimRef.current, atis, toplam: typeof toplam === 'number' ? toplam : null })
    },
    [oturum],
  )

  useEffect(() => {
    let iptal = false
    void supabase.rpc('hedef_baslat', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      const v = data as (Partial<Atis> & { hata?: string; bicim?: HedefBicimi; tohum?: number; gecen_ms?: number; teselli?: boolean; atildi?: boolean }) | null
      if (iptal || !v) return
      if (v.hata === 'hak_yok') return setD({ asama: 'hak_yok' })
      if (v.hata || !v.bicim || v.tohum === undefined) return
      bicimRef.current = v.bicim
      if (v.atildi) {
        atildi.current = true
        void sonucuGoster(v as Atis)
        return
      }
      setD({ asama: 'nisan', bicim: v.bicim, tohum: v.tohum, sifir: atisZamani() - (v.gecen_ms ?? 0), teselli: !!v.teselli })
    })
    return () => {
      iptal = true
    }
  }, [oturum, sonucuGoster])

  const gonder = useCallback(
    async (gecen: number | null) => {
      const { data, error } = await supabase.rpc('hedef_at', { p_session: oturum, p_cihaz: cihazKimligi(), p_ms: gecen })
      const v = data as (Partial<Atis> & { hata?: string; durum?: string }) | null
      if (v && (v.durum || v.hata === 'zaten_atildi')) {
        titret((v.halka ?? 0) >= 10 ? [60, 40, 60, 40, 120] : 80)
        return sonucuGoster(v as Atis)
      }
      // Soru değiştiyse atış perdede kendiliğinden tamamlanır; bağlantı sorunuysa yeniden denenebilir
      if (v?.hata === 'atis_yok') return setD({ asama: 'yok' })
      if (error || v?.hata) {
        setHata(true)
        atildi.current = false
      }
    },
    [oturum, sonucuGoster],
  )

  const nisan = d.asama === 'nisan' && !durduruldu ? d : null
  useEffect(() => {
    if (!nisan) return
    let kare = 0
    const don = () => {
      if (atildi.current) return
      setMs(Math.min(HEDEF_SURESI_MS, atisZamani() - nisan.sifir))
      kare = requestAnimationFrame(don)
    }
    kare = requestAnimationFrame(don)
    const kalan = OTOMATIK_ANI - (atisZamani() - nisan.sifir)
    const t = setTimeout(
      () => {
        if (atildi.current) return
        atildi.current = true
        void gonder(null)
      },
      Math.max(0, kalan),
    )
    return () => {
      cancelAnimationFrame(kare)
      clearTimeout(t)
    }
  }, [nisan, gonder])

  function at() {
    if (!nisan || atildi.current) return
    const gecen = Math.round(atisZamani() - nisan.sifir)
    if (gecen > HEDEF_SURESI_MS) return
    atildi.current = true
    setHata(false)
    setMs(gecen)
    void gonder(gecen)
  }

  if (d.asama === 'yok') return null
  if (d.asama === 'hak_yok') return <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-yok">🎯 Bu soruda atışın yok. Sonraki soruyu bilirsen kazanırsın.</p>
  if (d.asama === 'nisan' && durduruldu) return <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-durdu">✋ Hocan atışları durdurdu.</p>

  if (d.asama === 'sonuc') {
    const a = d.atis
    return (
      <div className="glass-panel p-4 space-y-2 text-center animate-pop" data-denetim="hedef-sonuc">
        <HedefTahtasi bicim={d.bicim} className="w-40 h-40 mx-auto">
          <circle cx={a.x * 100} cy={a.y * 100} r="7" fill="#22e3d2" stroke="#0f172a" strokeWidth="3" />
        </HedefTahtasi>
        <p className="font-display font-extrabold text-2xl">{halkaAdi(a.halka)}</p>
        <p className="font-mono font-bold text-ze-lime" data-denetim="sonuc-satiri">
          {soruPuani !== null ? `Soru +${soruPuani} · ` : ''}Atış +{a.puan}
        </p>
        {a.otomatik && <p className="text-xs text-slate-400">Süre doldu: otomatik atış, puanı yarım.</p>}
        {d.toplam !== null && <p className="text-xs text-slate-300">Toplam nişan puanın: {d.toplam}</p>}
        <button
          className="text-xs text-slate-400 underline py-1"
          aria-pressed={!titresim}
          onClick={() => {
            titresimAyarla(!titresim)
            setTitresim(!titresim)
          }}
        >
          {titresim ? 'Titreşimi kapat' : 'Titreşim kapalı. Aç'}
        </button>
      </div>
    )
  }

  const k = hedefKonumu(d.bicim, d.tohum, ms)
  const r = ruzgar(d.bicim, d.tohum)
  const kalan = Math.max(0, HEDEF_SURESI_MS - ms)
  const bitti = kalan <= 0
  // Gövdeye taşınır: üstteki kartların hareket efekti "fixed" katmanı kendi içine hapseder, tepki şeridi de üstüne binerdi
  return createPortal(
    <div onPointerDownCapture={ilkDokunma} className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2 select-none touch-none" data-denetim="hedef-nisan" role="dialog" aria-label="Nişan al">
      <FazSeridi mod={d.bicim} asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-lg flex items-center gap-2">
          <img src={gorselAdresi(d.bicim === 'dart' ? 'ok-dart.webp' : 'ok-yay.webp')} alt="" width={40} height={40} className="w-10 h-10 object-contain" onError={(e) => (e.currentTarget.hidden = true)} />
          {d.bicim === 'dart' ? 'Dartını at' : 'Okunu at'}
        </p>
        <p className="font-mono font-extrabold text-xl tabular-nums" aria-live="off">
          {Math.ceil(kalan / 1000)}s
        </p>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / HEDEF_SURESI_MS) * 100}%` }} />
      </div>
      {d.bicim === 'okculuk' && (
        <p className="text-center text-sm text-slate-200" data-denetim="ruzgar">
          Rüzgâr: <b className="inline-block text-xl align-middle" style={{ transform: `rotate(${(Math.atan2(r.y, r.x) * 180) / Math.PI}deg)` }}>➤</b>{' '}
          {Math.hypot(r.x, r.y) < 0.1 ? 'hafif' : Math.hypot(r.x, r.y) < 0.22 ? 'orta' : 'sert'}
        </p>
      )}
      {d.bicim === 'dart' && (
        <p className="text-center text-sm text-slate-200" data-denetim="dart-puan">
          Puan halkanın karesi: kenar 1, merkez 100
        </p>
      )}
      {d.teselli && <p className="text-center text-xs text-ze-yellow">Teselli atışı: puanı dörtte bir.</p>}
      <button className="flex-1 min-h-0 flex items-center justify-center" onPointerDown={at} disabled={bitti} aria-label="Nişan tahtası: dokununca atış yapılır">
        <HedefTahtasi bicim={d.bicim} className="w-full h-full">
          <g transform={`translate(${k.x * 100} ${k.y * 100})`}>
            <circle r="9" fill="none" stroke="#0f172a" strokeWidth="4.5" />
            <circle r="9" fill="none" stroke="#22e3d2" strokeWidth="2.5" />
            <path d="M-15 0H-4M4 0H15M0-15V-4M0 4V15" stroke="#22e3d2" strokeWidth="2.5" />
            <circle r="2" fill="#22e3d2" />
          </g>
        </HedefTahtasi>
      </button>
      {hata && <p className="text-sm text-ze-danger text-center">Gönderilemedi, tekrar bas.</p>}
      <button className="parlak-buton rounded-2xl py-5 font-display font-extrabold text-2xl disabled:opacity-60" onPointerDown={at} onClick={(e) => e.detail === 0 && at()} disabled={bitti}>
        {bitti ? 'Süre doldu, otomatik atış…' : 'AT!'}
      </button>
    </div>,
    document.body,
  )
}
