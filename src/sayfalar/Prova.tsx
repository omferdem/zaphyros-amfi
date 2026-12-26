// Canlı prova sayfası: solda gerçek perde, sağda gerçek öğrenci telefonu (istenirse kumanda). Sanal öğrenciler aynı
// derse katılır. Akış önizlemesi de budur: dersin adımları solda listelenir, perde gerçek dersteki gibi ilerler. Kurulan oturum gizli prova dersindedir; "Provayı bitir" oturumu kapatır.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { oku, sakla } from '../lib/cihaz'
import { OYUNLAR, type OyunAnahtari } from '../lib/oyun'
import { PROVA_NUMARASI, provaBitir, provaIstegiGonder, provaKur, type ProvaOturumu, type ProvaSecimi } from '../lib/prova'
import { provaBotlari, type BotDongusu } from '../lib/provaBot'
import { PROVA_CERCEVE_ONEKI } from '../lib/provaYalitim'
import { adimlariGetir, sorulariGetirIdIle } from '../lib/akis'
import { kartAdi } from '../lib/etkinlikKarti'
import { adimTusu } from '../lib/tuslar'
import type { Adim } from '../lib/tipler'
import NasilAnlatilir from '../bilesenler/NasilAnlatilir'
import OyunProvasi from '../bilesenler/OyunProvasi'

const BOT_SECENEKLERI = [0, 10, 20]
const YARDIM = ['Oyunu seç ve Dene', 'Telefonda bir kez cevap ver, atış katmanını gör', 'Perdede sonuca bak, Sıfırla']
const DERS_YARDIMI = ['Perdeyi ▶ ya da ok tuşuyla gerçek dersteki gibi ilerlet, soldan istediğin adıma atla', 'Telefonda öğrenci gibi katıl ve cevapla', `Quiz numara isterse ${PROVA_NUMARASI} yaz. Perdedeki karekod provada kapalıdır, yandaki telefonu kullan`]
type Cerceve = 'perde' | 'telefon' | 'kumanda'
const BOYUTLAR: Record<Cerceve, { en: number; boy: number; ad: string }> = {
  perde: { en: 1280, boy: 720, ad: 'Perde' },
  telefon: { en: 390, boy: 844, ad: 'Öğrenci telefonu' },
  kumanda: { en: 390, boy: 844, ad: 'Kumanda' },
}

interface AdimSatiri {
  id: string
  ad: string
  not?: string
}

function adimAdi(a: Adim, soru?: string): string {
  const metin = (soru ?? a.ayar.soru ?? '').slice(0, 40)
  const ad =
    a.tur === 'slayt' ? `Slayt ${a.sayfa_no ?? ''}`
    : a.tur === 'soru' ? 'Soru'
    : a.tur === 'fikir' ? (a.ayar.mod === 'acik' ? 'Açık uçlu' : a.ayar.mod === 'firtina' ? 'Beyin fırtınası' : 'Kelime bulutu')
    : a.tur === 'oylama' ? 'Oylama'
    : a.ayar.etkinlik ? kartAdi(a.ayar.etkinlik)
    : a.tur === 'video' ? (a.ayar.url ? 'Video' : (a.ayar.baslik ?? 'Metin kartı').slice(0, 40))
    : a.tur === 'oyun' ? (OYUNLAR[(a.ayar.oyun ?? 'takim') as OyunAnahtari]?.ad ?? 'Oyun')
    : 'Yoklama'
  return metin ? `${ad}: ${metin}` : ad
}

async function adimSatirlari(akisId: string): Promise<AdimSatiri[]> {
  const adimlar = (await adimlariGetir(akisId)).filter((a) => !a.tur_id)
  const sorular = new Map((await sorulariGetirIdIle(adimlar.flatMap((a) => (a.question_id ? [a.question_id] : [])))).map((s) => [s.id, s.soru]))
  return adimlar.map((a) => ({ id: a.id, ad: adimAdi(a, sorular.get(a.question_id ?? '')), not: a.ayar.not }))
}

export default function Prova() {
  const [parametreler] = useSearchParams()
  const git = useNavigate()
  const oyun = parametreler.get('oyun')
  const akisYolu = useParams().akisId
  const akisId = akisYolu ?? parametreler.get('akis')
  // Ana sayfadaki "Demo / prova"dan ya da başlatma kartından gelindiyse oraya dönülür
  const karttan = (useLocation().state as { donus?: string } | null)?.donus
  const anaSayfadan = parametreler.get('ana') === '1'
  const donus = karttan ?? (anaSayfadan || !akisYolu ? '/panel' : `/panel/akis/${akisYolu}`)
  // Listeden seçilen adım: perde oyundaysa prova o adımdan yeniden kurulur
  const [baslangic, setBaslangic] = useState(parametreler.get('adim'))
  const baslangicRef = useRef(baslangic)
  baslangicRef.current = baslangic
  const [adimlar, setAdimlar] = useState<AdimSatiri[]>([])
  const [yer, setYer] = useState<{ akis: string; adim: string } | null>(null)
  const [oyunlar, setOyunlar] = useState(false)
  const perde = useRef<HTMLDivElement>(null)
  const perdeye = useCallback((mesaj: Record<string, unknown>) => perde.current?.querySelector<HTMLIFrameElement>('iframe[data-cerceve="perde"]')?.contentWindow?.postMessage(mesaj, window.location.origin), [])
  const secimAnahtari = `${oyun}|${akisId}`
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
  // Gerçek ders sürerken önizleme botsuz açılır; hoca isterse düğmeyle ekler
  const [botIstendi, setBotIstendi] = useState(false)
  const etkinBot = p?.dersSuruyor && !botIstendi ? 0 : botSayisi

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
    setYer(null)
    const secim: ProvaSecimi | null = oyun && oyun in OYUNLAR ? { oyun: oyun as OyunAnahtari } : akisId ? { akisId, adimId: baslangicRef.current } : null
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
        if (!iptal) setHata(e?.code === '23514' ? 'Bu adım akıştan silinmiş. Listeden başka adım seç.' : 'Prova açılamadı. Bağlantını kontrol edip Sıfırla’ya bas.')
      })
    return () => {
      iptal = true
    }
  }, [secimAnahtari, tekrar, oyun, akisId])

  useEffect(() => {
    if (akisId) adimSatirlari(akisId).then(setAdimlar).catch(() => setAdimlar([]))
  }, [akisId, tekrar])

  useEffect(() => {
    if (!p) return
    botlar.current = provaBotlari(p.oturum, etkinBot, p.icerik ? 'ders' : p.takim)
    return () => botlar.current?.durdur()
  }, [p, etkinBot])

  // Perde hazır olunca oyunu başlatma isteği yazılır; perdedeki "Sıfırla" da buraya gelir
  const istekGonderildi = useRef<string | null>(null)
  useEffect(() => {
    function dinle(e: MessageEvent) {
      if (e.origin !== window.location.origin) return
      const v = e.data as { tur?: string; oturum?: string; akis?: string; adim?: string } | null
      if (v?.tur === 'prova-yer' && p && v.oturum === p.oturum) setYer({ akis: v.akis ?? '', adim: v.adim ?? '' })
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
    else git(donus)
  }, [git, donus])

  // Oyun ya da bulmaca sürerken perde gizli akıştadır: listede son ders adımı işaretli kalır
  const [sonAdim, setSonAdim] = useState<string | null>(null)
  useEffect(() => {
    if (yer?.akis === akisId && yer?.adim) setSonAdim(yer.adim)
  }, [yer, akisId])
  const sira = adimlar.findIndex((a) => a.id === sonAdim)
  function adimaGit(id: string) {
    if (yer?.akis === akisId) return perdeye({ tur: 'prova-git', adim: id })
    setBaslangic(id)
    setTekrar((t) => t + 1)
  }
  useEffect(() => {
    if (!akisId || oyunlar) return
    function tus(e: KeyboardEvent) {
      const yon = (e.target as HTMLElement | null)?.tagName === 'SELECT' ? null : adimTusu(e)
      if (!yon) return
      e.preventDefault()
      perdeye({ tur: `prova-${yon}` })
    }
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [akisId, oyunlar, perdeye])

  const taban = window.location.pathname
  const adresler: Record<Cerceve, string | null> = {
    perde: p ? `${taban}#/sahne/${p.oturum}?prova=1${p.icerik ? `&icerik=${p.icerik}` : ''}` : null,
    telefon: p ? `${taban}#/katil?s=${p.oturum}&prova=1` : null,
    kumanda: p && kumandaAnahtari ? `${taban}#/kumanda?s=${p.oturum}&k=${kumandaAnahtari}&prova=1` : null,
  }
  const liste: Cerceve[] = kumanda ? ['perde', 'telefon', 'kumanda'] : ['perde', 'telefon']
  const yardimMaddeleri = akisId ? DERS_YARDIMI : YARDIM

  return (
    <main className="h-dvh flex flex-col gap-2 p-2 overflow-hidden" data-denetim="prova">
      <header className="flex flex-wrap items-center gap-2">
        {akisYolu && (
          <Link to={donus} className="ikincil-buton !py-1 text-xs">
            {karttan ? '← Derse dön' : anaSayfadan ? '← Ana sayfa' : '← Düzenlemeye dön'}
          </Link>
        )}
        <h1 className="font-display font-extrabold text-lg min-w-0 truncate max-w-full lg:max-w-[45%]" title={p?.baslik}>
          {akisId ? '👁 Önizleme' : '🧪 Canlı prova'}
          {p ? `: ${p.baslik}` : ''}
        </h1>
        <div className="flex items-center gap-1 text-xs" role="group" aria-label="Kalabalık testi">
          <span className="text-slate-300">{akisId ? 'Sanal öğrenci:' : 'Kalabalık testi:'}</span>
          {BOT_SECENEKLERI.map((n) => (
            <button
              key={n}
              aria-pressed={etkinBot === n}
              className={`rounded-full border px-2.5 py-1 ${etkinBot === n ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/15 bg-white/5'}`}
              onClick={() => {
                sakla('amfi_prova_bot', String(n))
                setBotSayisi(n)
                setBotIstendi(true)
                setBaslangic(sonAdim ?? baslangic)
                setTekrar((t) => t + 1)
              }}
            >
              {n === 0 ? 'Yok' : `${n} bot`}
            </button>
          ))}
        </div>
        <span className="flex-1" />
        {akisId && (
          <button className="ikincil-buton !py-1 text-xs" onClick={() => setOyunlar(true)} title="Oyunları örnek sorular ve örnek öğrencilerle izle; bu dersten bağımsızdır">
            🎮 Oyunları izle
          </button>
        )}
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
            {yardimMaddeleri.map((m, i) => (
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
      {p?.dersSuruyor && !botIstendi && <p className="rounded-xl bg-amber-500/15 text-amber-100 px-3 py-2 text-sm">Şu anda açık bir dersin ya da etkinliğin var. Onu yavaşlatmasın diye önizleme sanal öğrencisiz açıldı.</p>}
      {hata && <p className="rounded-xl bg-rose-500/15 text-rose-200 p-3 text-sm">{hata}</p>}
      {!p && !hata && <p className="m-auto text-slate-400">Prova hazırlanıyor…</p>}
      {p && (
        <div ref={perde} inert={oyunlar} className={`flex-1 min-h-0 flex gap-2 ${dar ? 'flex-col' : ''}`}>
          {akisId && adimlar.length > 0 && (
            <aside className={dar ? 'flex items-center gap-2' : 'w-52 shrink-0 min-h-0 flex flex-col gap-2'} aria-label="Adımlar" data-denetim="prova-adimlari">
              <div className="flex items-center gap-2">
                <button className="ikincil-buton !py-1" onClick={() => perdeye({ tur: 'prova-geri' })} aria-label="Önceki adım">
                  ◀
                </button>
                <span className="font-mono text-sm tabular-nums whitespace-nowrap">
                  {sira + 1} / {adimlar.length}
                </span>
                <button className="ikincil-buton !py-1" onClick={() => perdeye({ tur: 'prova-ileri' })} aria-label="Sonraki adım">
                  ▶
                </button>
              </div>
              {dar ? (
                <select className="giris-kutusu !py-1 text-sm min-w-0 flex-1" value={sonAdim ?? ''} onChange={(e) => adimaGit(e.target.value)} aria-label="Adıma git">
                  {adimlar.map((a, k) => (
                    <option key={a.id} value={a.id}>
                      {k + 1}. {a.ad}
                    </option>
                  ))}
                </select>
              ) : (
                <ol className="cam-panel rounded-2xl p-1.5 flex-1 min-h-0 overflow-y-auto space-y-0.5">
                  {adimlar.map((a, k) => (
                    <li key={a.id}>
                      <button
                        ref={(el) => {
                          // Yalnız liste kayar; scrollIntoView sayfayı da kaydırıyordu
                          const l = el?.closest('ol')
                          if (!el || !l || k !== sira) return
                          const fark = el.getBoundingClientRect().top - l.getBoundingClientRect().top
                          if (fark < 0 || fark > l.clientHeight - el.offsetHeight) l.scrollTop += fark - l.clientHeight / 2
                        }}
                        aria-current={k === sira ? 'step' : undefined}
                        title={a.ad}
                        className={`w-full text-left rounded-lg px-2 py-1.5 text-xs flex gap-2 ${k === sira ? 'bg-indigo-500/30 font-bold' : 'hover:bg-white/10 text-slate-300'}`}
                        onClick={() => adimaGit(a.id)}
                      >
                        <span className="w-5 text-right font-mono text-slate-400">{k + 1}</span>
                        <span className="truncate">{a.ad}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              {!dar && adimlar[sira]?.not && (
                <p className="text-xs rounded-xl bg-amber-500/10 border border-amber-300/20 p-2 max-h-32 overflow-y-auto">
                  📝 <b>Hoca notu:</b> {adimlar[sira].not}
                </p>
              )}
            </aside>
          )}
          {liste.map((c) => (
            // Dar ekranda çerçeveler kapatılmaz, yalnız gizlenir: oyun ve telefon durumu kaybolmaz
            <div key={c} className={`min-w-0 min-h-0 flex flex-col gap-1 ${dar ? (gorunen === c ? 'flex-1' : 'hidden') : ''}`} style={dar ? undefined : { flex: c === 'perde' ? '3.4 1 0%' : '1 1 0%' }}>
              {adresler[c] && <OlcekliCerceve key={`${c}-${p.oturum}`} cerceve={c} adres={adresler[c]!} ad={c === 'telefon' ? `${PROVA_CERCEVE_ONEKI}ogrenci-${p.oturum}` : `prova-${c}`} />}
            </div>
          ))}
        </div>
      )}
      {oyunlar && <OyunProvasi kapat={() => setOyunlar(false)} />}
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
