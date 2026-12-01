// Canlı prova sayfası: solda gerçek perde, sağda gerçek öğrenci telefonu (istenirse kumanda). Sanal öğrenciler aynı
// derse katılır. Kurulan oturum gizli prova dersindedir; "Provayı bitir" oturumu kapatır.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { oku, sakla } from '../lib/cihaz'
import { OYUNLAR, type OyunAnahtari } from '../lib/oyun'
import { provaBitir, provaIstegiGonder, provaKur, type ProvaOturumu, type ProvaSecimi } from '../lib/prova'
import { provaBotlari, type BotDongusu } from '../lib/provaBot'
import { PROVA_CERCEVE_ONEKI } from '../lib/provaYalitim'
import NasilAnlatilir from '../bilesenler/NasilAnlatilir'

const BOT_SECENEKLERI = [0, 10, 20]
const YARDIM = ['Oyunu seç ve Dene', 'Telefonda bir kez cevap ver, atış katmanını gör', 'Perdede sonuca bak, Sıfırla']
type Cerceve = 'perde' | 'telefon' | 'kumanda'
const BOYUTLAR: Record<Cerceve, { en: number; boy: number; ad: string }> = {
  perde: { en: 1280, boy: 720, ad: 'Perde' },
  telefon: { en: 390, boy: 844, ad: 'Öğrenci telefonu' },
  kumanda: { en: 390, boy: 844, ad: 'Kumanda' },
}

export default function Prova() {
  const [parametreler] = useSearchParams()
  const git = useNavigate()
  const oyun = parametreler.get('oyun')
  const akisId = parametreler.get('akis')
  const adimId = parametreler.get('adim')
  const secimAnahtari = `${oyun}|${akisId}|${adimId}`
  const [p, setP] = useState<ProvaOturumu | null>(null)
  const [kumandaAnahtari, setKumandaAnahtari] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [tekrar, setTekrar] = useState(0)
  const [botSayisi, setBotSayisi] = useState(() => {
    const k = Number(oku('amfi_prova_bot') ?? 20)
    return BOT_SECENEKLERI.includes(k) ? k : 20
  })
  const [kumanda, setKumanda] = useState(false)
  const [yardim, setYardim] = useState(() => oku('amfi_prova_yardim') !== '1')
  const [dar, setDar] = useState(() => window.innerWidth < 900)
  const [gorunen, setGorunen] = useState<Cerceve>('perde')
  const botlar = useRef<BotDongusu | null>(null)
  const oturumRef = useRef<string | null>(null)

  useEffect(() => {
    const f = () => setDar(window.innerWidth < 900)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])

  // Kurulum: her "Sıfırla" yeni bir prova oturumu açar (öğrenci de sıfırdan katılır)
  const kuruluyor = useRef<Promise<unknown>>(Promise.resolve())
  useEffect(() => {
    let iptal = false
    setP(null)
    setHata(null)
    setKumandaAnahtari(null)
    const secim: ProvaSecimi | null = oyun && oyun in OYUNLAR ? { oyun: oyun as OyunAnahtari } : akisId && adimId ? { akisId, adimId } : null
    if (!secim) {
      setHata('Denenecek oyun ya da adım seçilmedi.')
      return
    }
    // Kurulumlar sıraya girer: aynı anda iki kurulum birbirinin oturumunu kapatmasın
    kuruluyor.current = kuruluyor.current
      .catch(() => {})
      .then(async () => {
        if (iptal) return
        const yeni = await provaKur(secim)
        if (iptal) return void provaBitir(yeni.oturum)
        oturumRef.current = yeni.oturum
        setP(yeni)
        const { data } = await supabase.rpc('kumanda_anahtari', { p_session: yeni.oturum })
        if (!iptal) setKumandaAnahtari(typeof data === 'string' ? data : null)
      })
      .catch((e: { code?: string }) => {
        if (!iptal) setHata(e?.code === '23514' ? 'Bu adımın provası için veritabanı güncellemesi gerekiyor.' : 'Prova açılamadı. Bağlantını kontrol edip Sıfırla’ya bas.')
      })
    return () => {
      iptal = true
    }
  }, [secimAnahtari, tekrar, oyun, akisId, adimId])

  useEffect(() => {
    if (!p) return
    botlar.current = provaBotlari(p.oturum, botSayisi, p.takim)
    return () => botlar.current?.durdur()
  }, [p, botSayisi])

  // Perde hazır olunca oyunu başlatma isteği yazılır; perdedeki "Sıfırla" da buraya gelir
  const istekGonderildi = useRef<string | null>(null)
  useEffect(() => {
    function dinle(e: MessageEvent) {
      if (e.origin !== window.location.origin) return
      const v = e.data as { tur?: string; oturum?: string } | null
      if (v?.tur === 'prova-sifirla') setTekrar((t) => t + 1)
      if (v?.tur === 'prova-hazir' && p && v.oturum === p.oturum && istekGonderildi.current !== p.oturum) {
        istekGonderildi.current = p.oturum
        void provaIstegiGonder(p).catch(() => setHata('Oyun başlatılamadı. Sıfırla’ya bas.'))
      }
    }
    window.addEventListener('message', dinle)
    return () => window.removeEventListener('message', dinle)
  }, [p])

  // Sayfadan çıkılırsa prova oturumu açık kalmaz
  useEffect(
    () => () => {
      botlar.current?.durdur()
      if (oturumRef.current) void provaBitir(oturumRef.current)
    },
    [],
  )

  const bitir = useCallback(async () => {
    botlar.current?.durdur()
    if (oturumRef.current) await provaBitir(oturumRef.current)
    oturumRef.current = null
    if (window.opener) window.close()
    else git('/panel')
  }, [git])

  const taban = window.location.pathname
  const adresler: Record<Cerceve, string | null> = {
    perde: p ? `${taban}#/sahne/${p.oturum}?prova=1` : null,
    telefon: p ? `${taban}#/katil?s=${p.oturum}&prova=1` : null,
    kumanda: p && kumandaAnahtari ? `${taban}#/kumanda?s=${p.oturum}&k=${kumandaAnahtari}&prova=1` : null,
  }
  const liste: Cerceve[] = kumanda ? ['perde', 'telefon', 'kumanda'] : ['perde', 'telefon']

  return (
    <main className="h-dvh flex flex-col gap-2 p-2 overflow-hidden" data-denetim="prova">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="font-display font-extrabold text-lg">🧪 Canlı prova{p ? `: ${p.baslik}` : ''}</h1>
        <div className="flex items-center gap-1 text-xs" role="group" aria-label="Kalabalık testi">
          <span className="text-slate-300">Kalabalık testi:</span>
          {BOT_SECENEKLERI.map((n) => (
            <button
              key={n}
              aria-pressed={botSayisi === n}
              className={`rounded-full border px-2.5 py-1 ${botSayisi === n ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/15 bg-white/5'}`}
              onClick={() => {
                sakla('amfi_prova_bot', String(n))
                setBotSayisi(n)
                setTekrar((t) => t + 1)
              }}
            >
              {n === 0 ? 'Yok' : `${n} bot`}
            </button>
          ))}
        </div>
        <span className="flex-1" />
        <button className="ikincil-buton !py-1 text-xs" aria-pressed={kumanda} onClick={() => setKumanda((k) => !k)}>
          📱 Kumanda
        </button>
        <button className="ikincil-buton !py-1 text-xs" onClick={() => setYardim(true)}>
          ❓ Yardım
        </button>
        <button className="ikincil-buton !py-1 text-xs" onClick={() => setTekrar((t) => t + 1)}>
          ↺ Sıfırla
        </button>
        <button className="tehlike-buton !py-1 text-xs" onClick={() => void bitir()}>
          Provayı bitir
        </button>
      </header>
      {oyun && oyun in OYUNLAR && <NasilAnlatilir key={oyun} oyun={oyun as OyunAnahtari} />}
      {yardim && (
        <section className="cam-panel rounded-2xl p-3 flex flex-wrap items-center gap-3 text-sm" data-denetim="prova-yardim">
          <ol className="flex flex-wrap gap-x-4 gap-y-1">
            {YARDIM.map((m, i) => (
              <li key={m}>
                <b className="text-emerald-300">{i + 1}.</b> {m}
              </li>
            ))}
          </ol>
          <button
            className="parlak-buton rounded-xl px-3 py-1 text-xs font-bold ml-auto"
            onClick={() => {
              sakla('amfi_prova_yardim', '1')
              setYardim(false)
            }}
          >
            Anladım
          </button>
        </section>
      )}
      {dar && (
        <div className="flex gap-2" role="tablist">
          {liste.map((c) => (
            <button key={c} role="tab" aria-selected={gorunen === c} className={gorunen === c ? 'parlak-buton rounded-xl px-3 py-1 text-sm font-bold' : 'ikincil-buton !py-1 text-sm'} onClick={() => setGorunen(c)}>
              {BOYUTLAR[c].ad}
            </button>
          ))}
        </div>
      )}
      {hata && <p className="rounded-xl bg-rose-500/15 text-rose-200 p-3 text-sm">{hata}</p>}
      {!p && !hata && <p className="m-auto text-slate-400">Prova hazırlanıyor…</p>}
      {p && (
        <div className="flex-1 min-h-0 flex gap-2">
          {liste.map((c) => (
            // Dar ekranda çerçeveler kapatılmaz, yalnız gizlenir: oyun ve telefon durumu kaybolmaz
            <div key={c} className={`min-w-0 min-h-0 flex flex-col gap-1 ${dar ? (gorunen === c ? 'flex-1' : 'hidden') : ''}`} style={dar ? undefined : { flex: c === 'perde' ? '3.4 1 0%' : '1 1 0%' }}>
              {adresler[c] && <OlcekliCerceve key={`${c}-${p.oturum}`} cerceve={c} adres={adresler[c]!} ad={c === 'telefon' ? `${PROVA_CERCEVE_ONEKI}ogrenci-${p.oturum}` : `prova-${c}`} />}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

/** Gerçek boyutunda çizilen sayfa, kutusuna sığacak kadar küçültülür (dokunma noktaları ölçekle birlikte taşınır) */
function OlcekliCerceve({ cerceve, adres, ad }: { cerceve: Cerceve; adres: string; ad: string }) {
  const { en, boy, ad: baslik } = BOYUTLAR[cerceve]
  const kutu = useRef<HTMLDivElement>(null)
  const cercevesi = useRef<HTMLIFrameElement>(null)
  const [olcek, setOlcek] = useState(0)
  const [ses, setSes] = useState(false)
  useEffect(() => {
    const el = kutu.current
    if (!el) return
    const olc = () => setOlcek(Math.min(1, el.clientWidth / en, el.clientHeight / boy))
    olc()
    const g = new ResizeObserver(olc)
    g.observe(el)
    return () => g.disconnect()
  }, [en, boy])
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-bold truncate">{baslik}</span>
        {cerceve !== 'kumanda' && (
          <button
            className="ikincil-buton !py-0.5 !px-2 text-[11px] whitespace-nowrap"
            aria-pressed={ses}
            onClick={() => {
              cercevesi.current?.contentWindow?.postMessage({ tur: 'prova-ses', acik: !ses }, window.location.origin)
              setSes(!ses)
            }}
          >
            {ses ? '🔊 Ses açık' : '🔇 Sesi aç'}
          </button>
        )}
      </div>
      <div ref={kutu} className="flex-1 min-h-0 relative">
        <div className="relative mx-auto overflow-hidden rounded-xl border border-white/15" style={{ width: en * olcek, height: boy * olcek }}>
          <iframe ref={cercevesi} name={ad} title={baslik} data-cerceve={cerceve} src={adres} allow="autoplay" className="absolute top-0 left-0 bg-slate-950" style={{ width: en, height: boy, transform: `scale(${olcek})`, transformOrigin: 'top left', border: 0 }} />
        </div>
      </div>
    </>
  )
}
