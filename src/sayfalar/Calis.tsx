import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { hucreleri, izgaraKur, kelimeYap, type Izgara } from '../lib/bulmaca'
import { cengelDogruMu } from '../lib/cengel'
import { calismaPaketiCoz, type CalismaPaketi, type CalismaSorusu } from '../lib/calismaPaketi'
import Konfeti from '../bilesenler/Konfeti'

type Kip = 'kart' | 'test' | 'eslestir' | 'cengel'

function karisik<T>(dizi: readonly T[]): T[] {
  const k = [...dizi]
  for (let i = k.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[k[i], k[j]] = [k[j], k[i]]
  }
  return k
}

/**
 * Öğrencinin ders dışında telefonundan ya da bilgisayarından giriş yapmadan kendi hızında çalıştığı sayfa (/calis?v=...).
 * Dört mod içerir: Kartlarla Öğren, Kendini Dene (Test), Kavram Eşleştirme ve (tek kelimelik sorular varsa) Çengel Bulmaca.
 */
export default function Calis() {
  const [parametreler] = useSearchParams()
  const veri = parametreler.get('v')
  const [paket, setPaket] = useState<CalismaPaketi | null | undefined>(undefined)
  const [kip, setKip] = useState<Kip>('kart')

  useEffect(() => {
    let iptal = false
    calismaPaketiCoz(veri).then((p) => {
      if (!iptal) setPaket(p)
    })
    return () => {
      iptal = true
    }
  }, [veri])

  const cengelIzgara = useMemo<Izgara | null>(() => {
    if (!paket) return null
    const adaylar = paket.sorular
      .map((s) => ({ kelime: kelimeYap(s.dogru), ipucu: s.soru }))
      .filter((k): k is { kelime: string; ipucu: string } => !!k.kelime)
    if (adaylar.length < 3) return null
    const iz = izgaraKur(adaylar, Math.min(25, adaylar.length))
    return iz && iz.kelimeler.length >= 3 ? iz : null
  }, [paket])

  const testSorulari = useMemo(() => (paket ? paket.sorular.filter((s) => s.yanlislar.length >= 1) : []), [paket])

  if (paket === undefined) {
    return <main className="min-h-screen flex items-center justify-center p-6 text-slate-300">Çalışma paketi açılıyor…</main>
  }

  if (!paket) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="cam-panel rounded-3xl p-6 max-w-md w-full text-center space-y-3">
          <p className="text-4xl" aria-hidden>
            📚
          </p>
          <h1 className="text-xl font-extrabold">Çalışma bağlantısı okunamadı</h1>
          <p className="text-sm text-slate-300">Bağlantı eksik kopyalanmış olabilir. Hocanın paylaştığı bağlantının tamamını aç.</p>
          <Link to="/" className="ikincil-buton inline-block">
            Ana sayfaya dön
          </Link>
        </div>
      </main>
    )
  }

  const sekmeler: { k: Kip; ad: string; uygun: boolean }[] = [
    { k: 'kart', ad: '🃏 Kartlar', uygun: true },
    { k: 'test', ad: '📝 Kendini dene', uygun: testSorulari.length > 0 },
    { k: 'eslestir', ad: '🔗 Eşleştir', uygun: paket.sorular.length >= 2 },
    { k: 'cengel', ad: '🗂️ Çengel bulmaca', uygun: !!cengelIzgara },
  ]

  return (
    <main className="min-h-screen max-w-3xl mx-auto p-4 sm:p-6 space-y-5" data-denetim="calis-sayfasi">
      <header className="space-y-1">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-300">ZAPEDU · Kendi hızında tekrar</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">{paket.baslik}</h1>
        <p className="text-xs text-slate-400">{paket.sorular.length} soru · Giriş gerekmez, istediğin kadar tekrar edebilirsin.</p>
      </header>

      <nav className="flex flex-wrap gap-1.5 bg-white/5 p-1.5 rounded-2xl border border-white/10" role="tablist" aria-label="Çalışma modu">
        {sekmeler
          .filter((s) => s.uygun)
          .map((s) => (
            <button
              key={s.k}
              role="tab"
              aria-selected={kip === s.k}
              onClick={() => setKip(s.k)}
              className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                kip === s.k ? 'parlak-buton text-white' : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {s.ad}
            </button>
          ))}
      </nav>

      {kip === 'kart' && <KartlarlaCalis sorular={paket.sorular} />}
      {kip === 'test' && testSorulari.length > 0 && <TestleCalis sorular={testSorulari} />}
      {kip === 'eslestir' && paket.sorular.length >= 2 && <EslestirCalis sorular={paket.sorular} />}
      {kip === 'cengel' && cengelIzgara && <CengelCalis izgara={cengelIzgara} />}
    </main>
  )
}

function KartlarlaCalis({ sorular }: { sorular: CalismaSorusu[] }) {
  const [deste, setDeste] = useState<CalismaSorusu[]>(sorular)
  const [sira, setSira] = useState(0)
  const [acik, setAcik] = useState(false)
  const [tekrar, setTekrar] = useState<CalismaSorusu[]>([])
  const [ogrenilen, setOgrenilen] = useState(0)

  useEffect(() => {
    setDeste(sorular)
    setSira(0)
    setAcik(false)
    setTekrar([])
    setOgrenilen(0)
  }, [sorular])

  const aktif = deste[sira]
  function ilerle(bildi: boolean) {
    if (!aktif) return
    if (bildi) setOgrenilen((n) => n + 1)
    else setTekrar((l) => [...l, aktif])
    setAcik(false)
    setSira((n) => n + 1)
  }

  if (!aktif) {
    return (
      <section className="cam-panel rounded-3xl p-6 text-center space-y-4">
        {tekrar.length === 0 && <Konfeti adet={30} />}
        <p className="text-3xl font-extrabold">{tekrar.length === 0 ? '🎉 Bütün kartları öğrendin!' : `${ogrenilen} kart tamam, ${tekrar.length} kart tekrar bekliyor`}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {tekrar.length > 0 && (
            <button
              className="parlak-buton rounded-xl px-5 py-3 font-bold"
              onClick={() => {
                setDeste(karisik(tekrar))
                setTekrar([])
                setSira(0)
              }}
            >
              Zorlandığım {tekrar.length} kartı çalış
            </button>
          )}
          <button
            className="ikincil-buton"
            onClick={() => {
              setDeste(karisik(sorular))
              setTekrar([])
              setOgrenilen(0)
              setSira(0)
            }}
          >
            Baştan karıştır
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="cam-panel rounded-3xl p-6 space-y-5">
      <div className="flex items-center justify-between text-xs font-mono text-slate-400">
        <span>
          Kart {sira + 1} / {deste.length}
        </span>
        <span className="text-emerald-300">✓ {ogrenilen} öğrenildi</span>
      </div>
      <div className="min-h-40 flex flex-col justify-center space-y-4">
        <h2 className="text-xl sm:text-2xl font-extrabold leading-snug whitespace-pre-line">{aktif.soru}</h2>
        {acik ? (
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 space-y-1">
            <span className="text-xs text-emerald-200">Doğru cevap</span>
            <p className="text-xl font-extrabold text-emerald-100">{aktif.dogru}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-400">Cevabı aklından söyle, sonra kartı çevir.</p>
        )}
      </div>
      {acik ? (
        <div className="grid grid-cols-2 gap-3">
          <button className="ikincil-buton !py-3.5 font-bold" onClick={() => ilerle(false)}>
            🔄 Tekrar sor
          </button>
          <button className="parlak-buton rounded-xl py-3.5 font-bold" onClick={() => ilerle(true)}>
            ✓ Öğrendim
          </button>
        </div>
      ) : (
        <button className="parlak-buton w-full rounded-xl py-3.5 font-bold" onClick={() => setAcik(true)}>
          Cevabı göster
        </button>
      )}
    </section>
  )
}

function TestleCalis({ sorular }: { sorular: CalismaSorusu[] }) {
  const [havuz, setHavuz] = useState(() => karisik(sorular))
  const [sira, setSira] = useState(0)
  const [secim, setSecim] = useState<string | null>(null)
  const [dogruSayisi, setDogruSayisi] = useState(0)
  const [yanlislar, setYanlislar] = useState<CalismaSorusu[]>([])

  const aktif = havuz[sira]
  const siklar = useMemo(() => (aktif ? karisik([aktif.dogru, ...aktif.yanlislar]) : []), [aktif])

  function sec(sik: string) {
    if (secim !== null || !aktif) return
    setSecim(sik)
    if (sik === aktif.dogru) setDogruSayisi((n) => n + 1)
    else setYanlislar((l) => [...l, aktif])
  }

  function sonraki() {
    setSecim(null)
    setSira((n) => n + 1)
  }

  if (!aktif) {
    const oran = Math.round((dogruSayisi / havuz.length) * 100)
    return (
      <section className="cam-panel rounded-3xl p-6 text-center space-y-4">
        {oran >= 80 && <Konfeti adet={35} />}
        <p className="text-4xl font-extrabold text-emerald-300">
          {dogruSayisi} / {havuz.length} (%{oran})
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {yanlislar.length > 0 && (
            <button
              className="parlak-buton rounded-xl px-5 py-3 font-bold"
              onClick={() => {
                setHavuz(karisik(yanlislar))
                setYanlislar([])
                setDogruSayisi(0)
                setSecim(null)
                setSira(0)
              }}
            >
              Yanlış yaptığım {yanlislar.length} soruyu çöz
            </button>
          )}
          <button
            className="ikincil-buton"
            onClick={() => {
              setHavuz(karisik(sorular))
              setYanlislar([])
              setDogruSayisi(0)
              setSecim(null)
              setSira(0)
            }}
          >
            Testi yeniden başlat
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="cam-panel rounded-3xl p-6 space-y-4">
      <div className="flex justify-between text-xs font-mono text-slate-400">
        <span>
          Soru {sira + 1} / {havuz.length}
        </span>
        <span>Doğru: {dogruSayisi}</span>
      </div>
      <h2 className="text-lg sm:text-xl font-extrabold leading-snug whitespace-pre-line">{aktif.soru}</h2>
      <div className="grid gap-2.5">
        {siklar.map((sik, i) => {
          const bitti = secim !== null
          const buDogru = sik === aktif.dogru
          const buSecildi = sik === secim
          return (
            <button
              key={i}
              disabled={bitti}
              onClick={() => sec(sik)}
              className={`rounded-2xl border-2 px-4 py-3 text-left font-bold text-sm sm:text-base transition ${
                bitti && buDogru
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                  : bitti && buSecildi
                    ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              {sik}
              {bitti && buDogru && ' ✓'}
              {bitti && buSecildi && !buDogru && ' ✗'}
            </button>
          )
        })}
      </div>
      {secim !== null && (
        <button className="parlak-buton w-full rounded-xl py-3 font-bold" onClick={sonraki}>
          {sira + 1 < havuz.length ? 'Sonraki soru ▶' : 'Sonucu gör'}
        </button>
      )}
    </section>
  )
}

function EslestirCalis({ sorular }: { sorular: CalismaSorusu[] }) {
  const [turSorulari, setTurSorulari] = useState<CalismaSorusu[]>(() => karisik(sorular).slice(0, 5))
  const [saglar, setSaglar] = useState<string[]>(() => karisik(turSorulari.map((s) => s.soru)))
  const [seciliSol, setSeciliSol] = useState<number | null>(null)
  const [cozulen, setCozulen] = useState<Set<number>>(new Set())
  const [yanlisCift, setYanlisCift] = useState<string | null>(null)

  function yeniTur() {
    const secilen = karisik(sorular).slice(0, Math.min(5, sorular.length))
    setTurSorulari(secilen)
    setSaglar(karisik(secilen.map((s) => s.soru)))
    setSeciliSol(null)
    setCozulen(new Set())
    setYanlisCift(null)
  }

  function sagSec(sagIdx: number) {
    if (seciliSol === null) return
    setYanlisCift(null)
    if (turSorulari[seciliSol].soru === saglar[sagIdx]) {
      setCozulen((once) => new Set([...once, seciliSol]))
      setSeciliSol(null)
    } else {
      setYanlisCift(`${seciliSol}-${sagIdx}`)
      setTimeout(() => setYanlisCift(null), 700)
    }
  }

  const bitti = cozulen.size >= turSorulari.length

  return (
    <section className="cam-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-300">Soldan bir kavram seç, sağdan doğru açıklamasını bul.</p>
        <button className="ikincil-buton !py-1 text-xs" onClick={yeniTur}>
          🔄 Yeni 5'li
        </button>
      </div>
      {bitti ? (
        <div className="text-center py-6 space-y-3">
          <Konfeti adet={25} />
          <p className="text-2xl font-extrabold text-emerald-300">✓ Hepsini doğru eşleştirdin!</p>
          <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold" onClick={yeniTur}>
            Yeni tur başlat
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
          <div className="space-y-2">
            {turSorulari.map((s, i) => {
              const tamam = cozulen.has(i)
              return (
                <button
                  key={i}
                  disabled={tamam}
                  onClick={() => setSeciliSol(i)}
                  className={`w-full rounded-xl border-2 px-3 py-2.5 text-left text-xs sm:text-sm font-bold transition ${
                    tamam
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 opacity-60'
                      : seciliSol === i
                        ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {tamam ? '✓ ' : ''}
                  {s.dogru}
                </button>
              )
            })}
          </div>
          <div className="space-y-2">
            {saglar.map((metin, j) => {
              const tamam = [...cozulen].some((solIdx) => turSorulari[solIdx].soru === metin)
              const hatali = yanlisCift === `${seciliSol}-${j}`
              return (
                <button
                  key={j}
                  disabled={tamam || seciliSol === null}
                  onClick={() => sagSec(j)}
                  className={`w-full rounded-xl border-2 px-3 py-2.5 text-left text-xs sm:text-sm transition ${
                    tamam
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 opacity-50'
                      : hatali
                        ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                        : 'border-indigo-400/30 bg-indigo-500/10 hover:bg-indigo-500/20'
                  }`}
                >
                  {metin}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

function CengelCalis({ izgara }: { izgara: Izgara }) {
  const [cozulen, setCozulen] = useState<Set<number>>(new Set())
  const [ipucuHarfler, setIpucuHarfler] = useState<Map<string, string>>(new Map())
  const [seciliIdx, setSeciliIdx] = useState<number>(0)
  const [tahmin, setTahmin] = useState('')
  const [uyari, setUyari] = useState<string | null>(null)

  const acikHarfler = useMemo(() => {
    const m = new Map<string, string>(ipucuHarfler)
    for (const idx of cozulen) {
      const k = izgara.kelimeler[idx]
      if (!k) continue
      hucreleri(k).forEach((h, i) => m.set(`${h.x},${h.y}`, k.kelime[i]))
    }
    return m
  }, [izgara, cozulen, ipucuHarfler])

  const kutular = useMemo(() => {
    const m = new Map<string, { x: number; y: number; no: number | null; idxler: number[] }>()
    izgara.kelimeler.forEach((w, idx) => {
      for (const h of hucreleri(w)) {
        const a = `${h.x},${h.y}`
        const var_ = m.get(a)
        if (var_) var_.idxler.push(idx)
        else m.set(a, { x: h.x, y: h.y, no: null, idxler: [idx] })
      }
    })
    izgara.kelimeler.forEach((w) => {
      m.get(`${w.x},${w.y}`)!.no = w.no
    })
    return [...m.values()]
  }, [izgara])

  const aktifKelime = izgara.kelimeler[seciliIdx]
  const vurgu = useMemo(() => new Set(aktifKelime ? hucreleri(aktifKelime).map((h) => `${h.x},${h.y}`) : []), [aktifKelime])
  const bitti = cozulen.size >= izgara.kelimeler.length

  function dene(e: React.FormEvent) {
    e.preventDefault()
    if (!aktifKelime) return
    if (cengelDogruMu(aktifKelime.kelime, tahmin)) {
      const yeni = new Set([...cozulen, seciliIdx])
      setCozulen(yeni)
      setTahmin('')
      setUyari(null)
      const siradaki = izgara.kelimeler.findIndex((_, i) => !yeni.has(i))
      if (siradaki >= 0) setSeciliIdx(siradaki)
    } else {
      setUyari('Harfler uymadı, tekrar dene ya da bir harf ipucu aç.')
    }
  }

  function harfIpucu() {
    if (!aktifKelime) return
    const kapali = hucreleri(aktifKelime)
      .map((h, i) => ({ anahtar: `${h.x},${h.y}`, harf: aktifKelime.kelime[i] }))
      .filter((h) => !acikHarfler.has(h.anahtar))
    if (kapali.length === 0) return
    const secilen = kapali[Math.floor(Math.random() * kapali.length)]
    setIpucuHarfler((once) => new Map(once).set(secilen.anahtar, secilen.harf))
  }

  return (
    <section className="cam-panel rounded-3xl p-5 space-y-4">
      {bitti && <Konfeti adet={40} />}
      <div className="flex items-center justify-between">
        <p className="font-extrabold text-lg">
          {cozulen.size} / {izgara.kelimeler.length} kelime çözüldü
        </p>
        {!bitti && (
          <button type="button" className="ikincil-buton !py-1.5 text-xs" onClick={harfIpucu}>
            💡 Seçili kelimeden harf aç
          </button>
        )}
      </div>

      <svg viewBox={`0 0 ${izgara.en} ${izgara.boy}`} className="w-full max-h-[48dvh] mx-auto">
        {kutular.map((h) => {
          const a = `${h.x},${h.y}`
          const harf = acikHarfler.get(a)
          const secili = vurgu.has(a)
          return (
            <g
              key={a}
              transform={`translate(${h.x} ${h.y})`}
              className="cursor-pointer"
              onClick={() => {
                setSeciliIdx((once) => (once === h.idxler[0] && h.idxler.length > 1 ? h.idxler[1] : h.idxler[0]))
                setUyari(null)
              }}
            >
              <rect
                x={0.04}
                y={0.04}
                width={0.92}
                height={0.92}
                rx={0.13}
                className={harf ? 'fill-emerald-300' : secili ? 'fill-white' : 'fill-slate-200'}
                stroke={secili ? '#ff4d9d' : 'none'}
                strokeWidth={0.07}
              />
              {h.no !== null && (
                <text x={0.11} y={0.31} fontSize={0.24} fontWeight={700} className="fill-slate-700">
                  {h.no}
                </text>
              )}
              {harf && (
                <text x={0.53} y={0.79} fontSize={0.62} fontWeight={800} textAnchor="middle" className="fill-slate-950">
                  {harf}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {aktifKelime && !cozulen.has(seciliIdx) && (
        <form onSubmit={dene} className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
          <p className="text-xs font-mono text-amber-300">
            {aktifKelime.no}. {aktifKelime.yatay ? 'Soldan sağa' : 'Yukarıdan aşağı'} ({aktifKelime.kelime.length} harf)
          </p>
          <p className="text-sm font-bold">{aktifKelime.ipucu}</p>
          <div className="flex gap-2">
            <input
              className="giris-kutusu font-mono uppercase"
              maxLength={aktifKelime.kelime.length + 3}
              placeholder={`${aktifKelime.kelime.length} harfli cevap`}
              value={tahmin}
              onChange={(e) => {
                setTahmin(e.target.value)
                setUyari(null)
              }}
            />
            <button className="parlak-buton rounded-xl px-4 py-2 font-bold text-sm shrink-0">Çöz</button>
          </div>
          {uyari && <p className="text-xs text-rose-300">{uyari}</p>}
        </form>
      )}

      <ul className="grid gap-1.5 sm:grid-cols-2 max-h-56 overflow-y-auto text-xs">
        {izgara.kelimeler.map((k, idx) => (
          <li key={idx}>
            <button
              type="button"
              onClick={() => {
                setSeciliIdx(idx)
                setUyari(null)
              }}
              className={`w-full rounded-xl px-3 py-2 text-left border transition ${
                cozulen.has(idx)
                  ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                  : seciliIdx === idx
                    ? 'border-pink-400 bg-pink-500/15 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              <b>
                {k.no} {k.yatay ? '→' : '↓'}
              </b>{' '}
              {k.ipucu} {cozulen.has(idx) && `✓ (${k.kelime})`}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
