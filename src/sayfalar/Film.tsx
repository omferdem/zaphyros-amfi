import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { oku, sakla } from '../lib/cihaz'
import { tarih } from '../lib/bicim'
import { filmDosyaAdi, filmHtml } from '../lib/filmHtml'
import { filmKaynagiGetir, type FilmKaynagi } from '../lib/filmGetir'
import { adGecenSahne, EN_AZ_CEVAP, EN_AZ_KISI, filmSahneleri, filmVerisi, type Film as FilmTuru, type SahneTuru } from '../lib/sinifFilmi'

/** Hocanın bir sahnede yaptığı değişiklik. Kalıp saklanır: veri değişip kalıp değişirse eski cümle kullanılmaz. */
type Duzen = Partial<Record<SahneTuru, { kalip?: string; yorum?: string; kapali?: boolean }>>

function duzenOku(anahtar: string): Duzen {
  try {
    return (JSON.parse(oku(anahtar) ?? '{}') as Duzen | null) ?? {}
  } catch {
    return {}
  }
}

const DUGME = 'rounded-lg border border-[#f3dfbd]/40 px-4 py-2.5 font-bold text-[#f8efd9] hover:bg-[#5c0a10] disabled:opacity-40 disabled:hover:bg-transparent'

/** Filmi perdede oynatır: film kendi çerçevesinde çalışır, siteye ve hocanın girişine erişemez. */
function Oynatici({ html, kapat }: { html: string; kapat: () => void }) {
  const cerceve = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const mesaj = (e: MessageEvent) => {
      if (e.source === cerceve.current?.contentWindow && (e.data as { film?: string } | null)?.film === 'kapat') kapat()
    }
    // Odak çerçevenin dışında kalırsa da tuşlar ve sunum kumandası çalışsın
    const tus = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') return kapat()
      if (e.key === 'f' || e.key === 'F' || e.key === 'Tab') return void cerceve.current?.focus()
      cerceve.current?.contentWindow?.postMessage({ film: 'tus', tus: e.key }, '*')
      if ([' ', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault()
    }
    window.addEventListener('message', mesaj)
    window.addEventListener('keydown', tus)
    return () => {
      window.removeEventListener('message', mesaj)
      window.removeEventListener('keydown', tus)
    }
  }, [kapat])
  return (
    <div className="fixed inset-0 z-50 bg-[#1c0406]" role="dialog" aria-label="Sınıf filmi">
      <iframe ref={cerceve} title="Sınıf filmi" className="w-full h-full border-0" sandbox="allow-scripts" allow="fullscreen" srcDoc={html} onLoad={() => cerceve.current?.focus()} />
    </div>
  )
}

/** Sınıf filmi: hoca dersleri ve sahneleri seçer, yorumları düzenler, perdede oynatır ya da tek dosya olarak indirir. */
export default function Film() {
  const { icerikId = '' } = useParams()
  const [p] = useSearchParams()
  const hafta = Number(p.get('hafta')) || null
  const akis = p.get('akis')
  const donem = p.get('donem')
  const sube = p.get('sube')
  const anahtar = `zapedu_film_${icerikId}_${akis ?? hafta ?? donem ?? ''}`
  const [kaynak, setKaynak] = useState<FilmKaynagi | null | undefined>(undefined)
  const [hata, setHata] = useState(false)
  const [secili, setSecili] = useState<Set<string>>(new Set())
  const [duzen, setDuzen] = useState<Duzen>({})
  const [oynuyor, setOynuyor] = useState(false)

  useEffect(() => {
    let iptal = false
    setKaynak(undefined)
    setHata(false)
    setDuzen(duzenOku(anahtar))
    filmKaynagiGetir(icerikId, { hafta, akis, donem })
      .then((k) => {
        if (iptal) return
        setKaynak(k)
        setSecili(new Set(k?.oturumlar.filter((o) => !sube || o.subeId === sube).map((o) => o.id)))
      })
      .catch(() => !iptal && setHata(true))
    return () => {
      iptal = true
    }
  }, [icerikId, hafta, akis, donem, sube, anahtar])

  const { film, kaliplar } = useMemo(() => {
    if (!kaynak) return { film: null, kaliplar: [] }
    const veri = filmVerisi({ ...kaynak.girdi, oturumlar: kaynak.girdi.oturumlar.filter((o) => secili.has(o.id)) })
    const kaliplar = filmSahneleri(veri)
    const gunler = kaynak.oturumlar.filter((o) => secili.has(o.id) && o.cevap > 0).map((o) => o.basladi).sort()
    const ilk = gunler.length ? tarih(gunler[0]) : ''
    const son = gunler.length ? tarih(gunler[gunler.length - 1]) : ''
    const sahneler = kaliplar
      .filter((s) => !duzen[s.tur]?.kapali)
      .map((s) => {
        const d = duzen[s.tur]
        return d?.yorum !== undefined && d.kalip === s.yorum ? { ...s, yorum: d.yorum } : s
      })
    return { film: { ders: kaynak.ders, donem: kaynak.bolum, tarih: ilk === son ? ilk : `${ilk} - ${son}`, veri, sahneler } satisfies FilmTuru, kaliplar }
  }, [kaynak, secili, duzen])
  const adli = useMemo(() => (film && kaynak ? adGecenSahne(film, kaynak.ogrenciler) : null), [film, kaynak])
  const html = useMemo(() => (oynuyor && film ? filmHtml(film) : ''), [oynuyor, film])

  function degistir(tur: SahneTuru, d: Duzen[SahneTuru]) {
    const yeni = { ...duzen, [tur]: { ...duzen[tur], ...d } }
    setDuzen(yeni)
    sakla(anahtar, JSON.stringify(yeni))
  }
  function sec(idler: string[], ac: boolean) {
    const yeni = new Set(secili)
    for (const id of idler) if (ac) yeni.add(id)
    else yeni.delete(id)
    setSecili(yeni)
  }
  function indir() {
    if (!film) return
    const url = URL.createObjectURL(new Blob([filmHtml(film)], { type: 'text/html;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = filmDosyaAdi(film)
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const subeler = [...new Set(kaynak?.oturumlar.map((o) => o.subeId))].map((id) => ({ id, ad: kaynak!.oturumlar.find((o) => o.subeId === id)!.sube, oturumlar: kaynak!.oturumlar.filter((o) => o.subeId === id) }))
  const bos = kaliplar.length === 0
  const ortaVar = !!film?.sahneler.some((s) => s.tur !== 'acilis' && s.tur !== 'jenerik')
  const hazir = ortaVar && !adli

  return (
    <main className="min-h-screen bg-[#2a070b] text-[#f8efd9] px-4 py-6" data-denetim="film">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Link to="/panel" className="text-sm text-[#e2c9a6] hover:text-white">
            ← Derslerim
          </Link>
          <h1 className="text-3xl font-extrabold mt-2">{kaynak ? `${kaynak.bolum} filmi` : 'Sınıf filmi'}</h1>
          {kaynak && <p className="text-[#e2c9a6]">{kaynak.ders}</p>}
        </div>

        {hata && <p role="alert">Film için gereken cevaplar yüklenemedi. Sayfayı yenileyip bir daha dene.</p>}
        {!hata && kaynak === undefined && <p>Cevaplar toplanıyor…</p>}
        {kaynak === null && <p>Bu ders içeriği bulunamadı.</p>}

        {kaynak && film && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <button className="rounded-lg bg-[#f4b61c] text-[#2b1210] px-6 py-3 text-lg font-extrabold hover:bg-[#ffc93f] disabled:opacity-40" disabled={!hazir} onClick={() => setOynuyor(true)}>
                ▶ Oynat
              </button>
              <button className={DUGME} disabled={!hazir} onClick={indir}>
                Tek dosya indir
              </button>
            </div>
            {adli && (
              <p role="alert" className="rounded-lg bg-[#f8efd9] text-[#2b1210] p-3">
                "{adli.baslik}" sahnesinde bir öğrencinin adı ya da numarası geçiyor. Filmde kişi adı olmaz; cümleyi değiştir ya da sahneyi kapat.
              </p>
            )}
            {bos && (
              <p>
                {kaynak.oturumlar.length === 0 ? 'Bu seçimde yapılmış ders yok.' : `Seçili derslerde film için yeterli cevap yok (en az ${EN_AZ_CEVAP} cevap gerekir).`}
              </p>
            )}

            {!bos && (
              <section className="space-y-3">
                <h2 className="text-xl font-bold">Sahneler</h2>
                <p className="text-sm text-[#e2c9a6]">Cümleler hazır kalıptan gelir; oynatmadan önce istediğini değiştir. Değişiklikler bu bilgisayarda saklanır. Öğrenci adı yazma.</p>
                <ul className="divide-y divide-[#f3dfbd]/20 border-y border-[#f3dfbd]/20">
                  {kaliplar.map((s) => {
                    const d = duzen[s.tur]
                    const degisik = d?.yorum !== undefined && d.kalip === s.yorum
                    const sabit = s.tur === 'acilis' || s.tur === 'jenerik'
                    return (
                      <li key={s.tur} className="py-3 grid gap-2 sm:grid-cols-[13rem_1fr]" data-sahne={s.tur}>
                        <label className="flex items-start gap-2 font-bold min-h-9">
                          <input type="checkbox" className="mt-1 size-4 accent-[#f4b61c]" checked={!d?.kapali} disabled={sabit} onChange={(e) => degistir(s.tur, { kapali: !e.target.checked })} />
                          {s.baslik}
                        </label>
                        <div className="space-y-1 min-w-0">
                          <textarea
                            aria-label={`${s.baslik} cümlesi`}
                            className="w-full rounded-lg bg-[#1c0406] border border-[#f3dfbd]/30 p-2.5 text-[#f8efd9] disabled:opacity-40"
                            rows={2}
                            maxLength={240}
                            disabled={d?.kapali}
                            value={degisik ? d.yorum : s.yorum}
                            onChange={(e) => degistir(s.tur, { kalip: s.yorum, yorum: e.target.value })}
                          />
                          {s.not && <p className="text-sm text-[#e2c9a6]">Filmde ayrıca yazar: {s.not}</p>}
                          {degisik && d.yorum !== s.yorum && (
                            <button className="text-sm underline min-h-9" onClick={() => degistir(s.tur, { kalip: undefined, yorum: undefined })}>
                              Hazır cümleye dön
                            </button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
                {film.veri.azKatilimliSube > 0 && (
                  <p className="text-sm text-[#e2c9a6]">
                    {film.veri.azKatilimliSube} şube {EN_AZ_KISI} kişiden az katıldığı için yarışta görünmez.
                  </p>
                )}
              </section>
            )}

            {subeler.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-xl font-bold">Filme giren dersler</h2>
                {subeler.map((s) => (
                  <details key={s.id} open={subeler.length === 1 || s.oturumlar.length === 1} className="rounded-lg border border-[#f3dfbd]/20 px-3 py-2">
                    <summary className="cursor-pointer font-bold min-h-9 flex items-center gap-2">
                      <input
                        type="checkbox"
                        aria-label={`${s.ad} şubesinin bütün dersleri`}
                        className="size-4 accent-[#f4b61c]"
                        checked={s.oturumlar.every((o) => secili.has(o.id))}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => sec(s.oturumlar.map((o) => o.id), e.target.checked)}
                      />
                      {s.ad}
                      <span className="text-sm font-normal text-[#e2c9a6]">{s.oturumlar.filter((o) => secili.has(o.id)).length} / {s.oturumlar.length} ders</span>
                    </summary>
                    <ul>
                      {s.oturumlar.map((o) => (
                        <li key={o.id}>
                          <label className="flex items-center gap-2 min-h-9 text-sm">
                            <input type="checkbox" className="size-4 accent-[#f4b61c]" checked={secili.has(o.id)} onChange={(e) => sec([o.id], e.target.checked)} />
                            {tarih(o.basladi)} <span className="text-[#e2c9a6]">{o.cevap} cevap</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </section>
            )}

            <p className="text-sm text-[#e2c9a6]">
              Oynatırken: ok tuşları ya da sunum kumandası sahne değiştirir, boşluk duraklatır, F tam ekran yapar, Esc kapatır. Rövanşta B "bu kez bildik", Y "yine kaçtı" demektir.
            </p>
          </>
        )}
      </div>
      {oynuyor && film && <Oynatici html={html} kapat={() => setOynuyor(false)} />}
    </main>
  )
}
