import { useEffect, useState } from 'react'
import { useSayac } from '../lib/duraklatma'
import { supabase } from '../lib/supabase'
import { fikirAnahtari, oyAnahtari } from '../lib/cevapKaydi'
import { cikisSorusuMu } from '../lib/cikisSorusu'
import CikisFormu from './CikisFormu'
import { bulmacaOku } from '../lib/bulmaca'
import { cengelMi } from '../lib/cengel'
import BulmacaFormu from './BulmacaFormu'
import CengelFormu from './CengelFormu'
import { cihazKimligi, oku, sakla } from '../lib/cihaz'
import type { DersDurumu } from '../lib/tipler'
import { youtubeGomme } from '../lib/video'
import { gorselMi } from '../lib/foto'
import { bordaMatrisi, genelSiralama, siralamaOku, siralamaYaz } from '../lib/anket'
import { gelismisKip } from '../lib/etkinlikTurleri'
import { AKRAN_TUR2_OLAYI } from '../lib/tazele'
import { BarometreFormu, BarometreSonucu, EslestirmeFormu, PinFormu, useSonucAnahtari } from './GelismisEtkinlik'

type Adim = NonNullable<DersDurumu['adim']>

const RENKLER = ['text-rose-300', 'text-sky-300', 'text-amber-300', 'text-emerald-300', 'text-violet-300', 'text-cyan-300']

/** Fikirler kelime bulutu gibi dizilir: çok yazılan büyük görünür. */
/** Sunucunun bildirdiği kalan süreden (ms) saniye cinsinden geri sayım; süre yoksa null. */
export function useKalanSaniye(kalanMs: number | null | undefined, anahtar: string, durakladi = false): number | null {
  const [kalan, kur] = useSayac(durakladi)
  useEffect(() => {
    kur(kalanMs)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anahtar, kalanMs == null ? null : Math.round(kalanMs / 1500)])
  return kalan === null ? null : Math.ceil(kalan / 1000)
}

export function KelimeBulutu({
  fikirler,
  buyuk = false,
  gizle,
  mod = 'bulut',
}: {
  fikirler: { m: string; n: number }[]
  buyuk?: boolean
  gizle?: (metin: string) => void
  mod?: 'bulut' | 'firtina' | 'acik'
}) {
  if (fikirler.length === 0) return <p className="text-slate-400 text-center">Henüz {mod === 'acik' ? 'cevap' : 'fikir'} yok.</p>
  // Beyin fırtınası ve açık uçlu soruda cevaplar kart olarak, yazıldığı gibi okunur
  if (mod !== 'bulut') {
    return (
      <ul className={`grid gap-3 w-full ${buyuk ? 'sm:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}>
        {fikirler.map((f, i) => (
          <li
            key={f.m.toLowerCase()}
            className={`pop rounded-2xl border border-white/10 bg-white/7 p-4 leading-snug group relative ${buyuk ? 'text-xl' : 'text-sm'}`}
            style={{ animationDelay: `${Math.min(i, 20) * 40}ms` }}
          >
            <span className={`mr-2 ${RENKLER[i % RENKLER.length]}`} aria-hidden>
              ●
            </span>
            {f.m}
            {f.n > 1 && <span className="ml-2 text-xs text-slate-400">×{f.n}</span>}
            {gizle && (
              <button
                onClick={() => gizle(f.m)}
                aria-label="Bu cevabı gizle"
                className="absolute top-1 right-2 text-xs text-slate-400 hover:text-rose-300 opacity-0 group-hover:opacity-100 focus:opacity-100"
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
    )
  }
  const enCok = Math.max(...fikirler.map((f) => f.n))
  const taban = buyuk ? 1.4 : 0.95
  const aralik = buyuk ? 2.6 : 1.2
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 leading-tight">
      {fikirler.map((f, i) => (
        <li
          key={f.m.toLowerCase()}
          className={`pop font-display font-extrabold drop-shadow-[0_2px_12px_currentColor] ${RENKLER[i % RENKLER.length]} ${gizle ? 'group relative' : ''}`}
          style={{ animationDelay: `${Math.min(i, 20) * 40}ms`, fontSize: `${taban + (enCok > 1 ? (aralik * (f.n - 1)) / (enCok - 1) : 0)}rem` }}
          title={f.n > 1 ? `${f.n} kişi yazdı` : undefined}
        >
          {f.m}
          {gizle && (
            <button
              onClick={() => gizle(f.m)}
              aria-label={`"${f.m}" fikrini gizle`}
              className="ml-1 align-super text-[10px] text-slate-400 hover:text-rose-300 opacity-0 group-hover:opacity-100 focus:opacity-100"
            >
              ✕
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

/** İki taraflı oylamanın sonucu: oran çubuğu ve gerekçeler. */
export function OylamaSonucu({ adim, buyuk = false }: { adim: Adim; buyuk?: boolean }) {
  if (gelismisKip(adim.anket_secenekleri) === 'barometre') return <BarometreSonucu adim={adim} buyuk={buyuk} />
  if (adim.anket && adim.anket_secenekleri) return <AnketSonucu adim={adim} buyuk={buyuk} />
  const [sol, sag] = adim.etiketler ?? ['Katılıyorum', 'Katılmıyorum']
  const [a, b] = adim.sayilar ?? [0, 0]
  const toplam = a + b
  const oranSol = toplam ? (a / toplam) * 100 : 50
  return (
    <div className="space-y-4">
      <div className={`flex items-center justify-between font-extrabold ${buyuk ? 'text-3xl lg:text-5xl' : 'text-lg'}`}>
        <span className="text-sky-300">
          {sol} <span className="tabular-nums">{a}</span>
        </span>
        <span className="text-rose-300 text-right">
          <span className="tabular-nums">{b}</span> {sag}
        </span>
      </div>
      <div className={`flex overflow-hidden rounded-full bg-white/10 ${buyuk ? 'h-8' : 'h-4'}`}>
        <div className="bg-linear-to-r from-sky-400 to-blue-600 transition-[width] duration-1000" style={{ width: `${oranSol}%` }} />
        <div className="bg-linear-to-r from-pink-500 to-rose-600 flex-1" />
      </div>
      {adim.gerekceler && adim.gerekceler.length > 0 && (
        <ul className={`grid gap-2 ${buyuk ? 'sm:grid-cols-2 text-xl' : 'text-sm'}`}>
          {adim.gerekceler.slice(0, buyuk ? 8 : 20).map((g, i) => (
            <li key={i} className={`rounded-2xl px-4 py-2 border-l-4 bg-white/5 ${g.t === 0 ? 'border-sky-500' : 'border-rose-500'}`}>
              {g.m}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** YouTube ise gömülü oynatıcı, değilse bağlantı. */
export function VideoOynatici({ adres, baslik, className = '' }: { adres: string; baslik?: string | null; className?: string }) {
  // Fotoğraf adımı da bu bileşenle gösterilir
  if (gorselMi(adres))
    return <img src={adres} alt={baslik || 'Fotoğraf'} className={`mx-auto max-h-[75vh] w-auto max-w-full rounded-2xl object-contain ${className}`} />
  const gomme = youtubeGomme(adres)
  if (gomme)
    return (
      <iframe
        src={gomme}
        title={baslik || 'Video'}
        className={`w-full aspect-video rounded-2xl bg-black ${className}`}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    )
  return (
    <a href={adres} target="_blank" rel="noopener noreferrer" className="parlak-buton rounded-xl px-5 py-3 font-bold inline-block">
      Videoyu aç
    </a>
  )
}

// ---------------------------------------------------------------------------
// Öğrenci telefonu

const HATALAR: Record<string, string> = {
  duraklatildi: 'Hocan duraklattı. Devam edince gönder.',
  kapali: 'Bu etkinlik kapandı.',
  etkinlik_yok: 'Bu etkinlik artık perdede değil.',
  metin_kisa: 'En az 2 harf yaz.',
  metin_uzun: 'Biraz kısalt.',
  ayni: 'Bu fikri zaten yazdın.',
  sinir: 'Gönderme hakkın doldu.',
  sure_bitti: 'Süre doldu, cevabın alınamadı.',
  dolu: 'Etkinlik doldu.',
  taraf_gecersiz: 'Bir taraf seç.',
  siralama_gecersiz: 'Sıralaman geçersiz, yeniden sırala.',
  cihaz_gecersiz: 'Tarayıcın tanınamadı. Sayfayı yenile.',
}

// Anahtarlara oturum kimliği de girer: aynı akış adımı başka haftada ya da başka şubede açılınca eski fikirler ve "hakkın doldu"
// durumu gelmez. Oturum kimliği olmayan eski anahtarlar bir kez temizlenir.
export function DurakladiNotu() {
  return (
    <p role="status" data-denetim="duraklatildi" className="rounded-xl border border-amber-300/50 bg-amber-500/15 px-3 py-2 text-center text-sm font-bold text-amber-100">
      ⏸ Hocan duraklattı
    </p>
  )
}

/** Eski (oturumsuz) fikir ve oy kayıtlarını bir kez siler. */
function eskiKayitlariTemizle() {
  try {
    if (localStorage.getItem('amfi_fikir_temizlendi') === '1') return
    for (const k of Object.keys(localStorage)) {
      if (/^amfi_(fikir|oy)_[0-9a-f-]{36}$/.test(k)) localStorage.removeItem(k)
    }
    localStorage.setItem('amfi_fikir_temizlendi', '1')
  } catch {
    /* depolama kapalıysa önemsiz */
  }
}

/** Beyin fırtınası, oylama ve video için öğrenci ekranı. */
export function EtkinlikCevabi({ oturum, adim, telefonModu }: { oturum: string; adim: Adim; telefonModu: boolean }) {
  const acik = adim.soru_durum === 'acik'
  if (adim.tur === 'video') {
    return (
      <div className="space-y-3">
        {adim.soru && <h1 className={`${adim.video ? 'text-xl' : 'text-2xl leading-relaxed'} font-extrabold whitespace-pre-line`}>{adim.soru}</h1>}
        {!adim.video ? null : telefonModu ? (
          <VideoOynatici adres={adim.video} baslik={adim.soru} />
        ) : (
          <p className="text-slate-300">Perdedeki videoyu izle.</p>
        )}
      </div>
    )
  }
  const bulmaca = bulmacaOku(adim)
  return bulmaca ? (
    <BulmacaFormu oturum={oturum} adim={adim} b={bulmaca} />
  ) : cengelMi(adim) ? (
    <CengelFormu oturum={oturum} adim={adim} />
  ) : cikisSorusuMu(adim) ? (
    <CikisFormu oturum={oturum} adim={adim} />
  ) : adim.tur === 'fikir' ? (
    <FikirFormu oturum={oturum} adim={adim} acik={acik} />
  ) : (
    <OyFormu oturum={oturum} adim={adim} acik={acik} />
  )
}

function FikirFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const [yazilanlar, setYazilanlar] = useState<string[]>(() => {
    try {
      eskiKayitlariTemizle()
      return JSON.parse(oku(fikirAnahtari(oturum, adim.id)) ?? '[]') as string[]
    } catch {
      return []
    }
  })
  const [metin, setMetin] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const mod = adim.mod ?? 'bulut'
  const hak = mod === 'acik' ? 1 : 3
  const bitti = yazilanlar.length >= hak
  const durakladi = !!adim.duraklatildi
  const kalanSn = useKalanSaniye(adim.kalan_ms, adim.id, durakladi)
  const sureDoldu = kalanSn === 0

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    const m = metin.trim()
    if (!m) return
    setMesgul(true)
    setHata(null)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: m, p_taraf: null })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) {
      setHata('Sunucuya ulaşılamadı, tekrar dene.')
      return
    }
    if (s.hata) {
      setHata(HATALAR[s.hata] ?? 'Fikir alınamadı.')
      if (s.hata === 'sinir' && yazilanlar.length < hak) setYazilanlar((l) => [...l, ...Array(hak - l.length).fill('…')])
      return
    }
    const yeni = [...yazilanlar, m]
    setYazilanlar(yeni)
    sakla(fikirAnahtari(oturum, adim.id), JSON.stringify(yeni))
    setMetin('')
  }

  async function sil(m: string) {
    setHata(null)
    const { data, error } = await supabase.rpc('katki_sil', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: m })
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || !s.durum) {
      setHata(s.hata === 'kapali' ? 'Toplama kapandı, artık silinemez.' : 'Silinemedi, tekrar dene.')
      return
    }
    const yeni = yazilanlar.filter((y) => y !== m && y !== '…')
    setYazilanlar(yeni)
    sakla(fikirAnahtari(oturum, adim.id), JSON.stringify(yeni))
  }

  const etiket = mod === 'acik' ? 'Açık uçlu soru' : mod === 'firtina' ? 'Beyin fırtınası' : 'Kelime bulutu'
  const etiketRenk = mod === 'acik' ? 'text-ze-lime' : mod === 'firtina' ? 'text-ze-pink' : 'text-ze-cyan'
  return (
    <div className="glass-panel p-5 space-y-4 animate-pop">
      <div className="flex items-center justify-between gap-2">
        <span className={`font-mono text-[11px] uppercase font-bold ${etiketRenk}`}>{etiket}</span>
        {mod !== 'acik' && mod !== 'bulut' && (
          <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-white/10 text-ze-yellow font-bold">
            Fikir hakkı: {yazilanlar.filter((y) => y !== '…').length} / {hak}
          </span>
        )}
        {acik && adim.sure_sn != null && kalanSn !== null && (
          <span className={`font-mono text-xs px-2.5 py-1 rounded-lg font-bold ${kalanSn <= 10 ? 'bg-ze-danger/20 text-ze-danger' : 'bg-ze-pink/20 text-ze-pink'}`}>
            Kalan: {String(Math.floor(kalanSn / 60)).padStart(2, '0')}:{String(kalanSn % 60).padStart(2, '0')}
          </span>
        )}
        {acik && adim.sure_ezme ? (
          <span data-denetim="sure-bilgisi" className="text-xs font-bold text-fuchsia-200">
            Hocan süreyi {adim.sure_ezme} sn yaptı
          </span>
        ) : null}
      </div>
      <h1 className="font-display font-bold text-base leading-snug whitespace-pre-line">{adim.soru}</h1>
      {durakladi && <DurakladiNotu />}
      {acik && !bitti && !sureDoldu && (
        <form onSubmit={gonder} className="space-y-3">
          {mod === 'bulut' ? (
            <input
              autoFocus
              className="ze-input min-h-[52px] px-4 font-display font-bold text-base"
              placeholder="Tek kelime yaz (örn: Adalet)"
              maxLength={40}
              autoComplete="off"
              value={metin}
              onChange={(e) => setMetin(e.target.value)}
            />
          ) : (
            <div className="space-y-1">
              <textarea
                autoFocus
                className="ze-input p-3.5 text-sm"
                rows={mod === 'acik' ? 4 : 2}
                placeholder={mod === 'acik' ? 'Cevabını buraya detaylıca yazabilirsin…' : 'Kısa cümleni yaz…'}
                maxLength={mod === 'acik' ? 300 : 120}
                value={metin}
                onChange={(e) => setMetin(e.target.value)}
              />
              <p className="text-[11px] text-slate-400 text-right tabular-nums">
                {metin.length} / {mod === 'acik' ? 300 : 120}
              </p>
            </div>
          )}
          {mod === 'acik' && <p className="text-[11px] text-slate-300 bg-white/5 px-3 py-2 rounded-xl border border-white/10">Not: Cevapların hoca yansıtınca perdede görünür.</p>}
          <button disabled={durakladi || mesgul || metin.trim().length < 2} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold text-sm">
            {mod === 'acik' ? 'Cevabı gönder' : mod === 'bulut' ? 'Gönder' : `Fikir ekle (${hak - yazilanlar.length} hakkın kaldı)`}
          </button>
        </form>
      )}
      {acik && bitti && <p className="text-center text-xs text-ze-lime font-semibold">{mod === 'acik' ? 'Cevabın gönderildi. Perdeye bak.' : mod === 'bulut' ? 'Kelimen perdeye gönderildi!' : 'Fikir hakkın doldu. Perdeye bak.'}</p>}
      {acik && sureDoldu && !bitti && <p className="text-slate-400 text-sm text-center">Süre doldu. Perdeye bak.</p>}
      {!acik && <p className="text-slate-400 text-sm text-center">{mod === 'acik' ? 'Cevaplar toplandı. Hocan yansıtınca perdede görünecek.' : 'Fikir toplama kapandı. Perdeye bak.'}</p>}
      {hata && <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">{hata}</p>}
      {yazilanlar.filter((y) => y !== '…').length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <span className="text-[11px] text-slate-400">Gönderdiğin fikirler:</span>
          {yazilanlar.filter((y) => y !== '…').map((y, i) => (
            <div key={y} className="p-2.5 rounded-xl bg-white/5 text-xs text-slate-200 flex items-start gap-2">
              <span className="font-mono text-ze-cyan font-bold">#{i + 1}</span>
              <span className="flex-1">{y}</span>
              {acik && (
                <button type="button" onClick={() => void sil(y)} className="text-ze-danger font-bold px-1" aria-label="Fikri sil" title="Fikri sil">
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Anket sonucu: seçimde sayı ve yüzde çubukları; sıralamada her seçenek için hangi sıraya kaç kişi koydu matrisi. */
function AnketSonucu({ adim, buyuk }: { adim: Adim; buyuk: boolean }) {
  const secenekler = adim.anket_secenekleri ?? []
  const sayilar = adim.sayilar ?? secenekler.map(() => 0)
  const toplam = sayilar.reduce((t, x) => t + x, 0)
  const siralama = adim.anket === 'siralama'
  const matris = siralama ? bordaMatrisi(adim.siralamalar ?? [], secenekler.length) : null
  if (matris) {
    const n = secenekler.length
    const kisi = matris.length ? matris[0].reduce((t, x) => t + x, 0) : 0
    const enCok = matris.map((s) => Math.max(...s))
    const genel = genelSiralama(sayilar)
    // Sütun sayısı arttıkça yazı küçülür; 10 x 10 matris 1366x768'de taşmaz (hücreler kare, sütun başlığı yalnız numara)
    const yazi = buyuk ? (n <= 5 ? 'text-3xl' : n <= 7 ? 'text-2xl' : 'text-lg') : 'text-xs'
    const hucre = buyuk ? (n <= 5 ? 'py-1.5' : n <= 7 ? 'py-1' : 'py-0') : 'py-1'
    return (
      <div className={buyuk && n > 7 ? 'space-y-1.5' : 'space-y-3'} data-denetim="anket-sonucu">
        <p className={`text-slate-400 ${buyuk ? (n > 7 ? 'text-sm' : 'text-lg') : 'text-xs'}`}>Her satır bir seçenek, her sütun bir sıra: kaç kişi o seçeneği o sıraya koydu ({kisi} kişi)</p>
        <div className="overflow-x-auto">
          <table className={`w-full border-separate text-center tabular-nums ${buyuk && n > 7 ? 'border-spacing-x-1 border-spacing-y-0.5' : 'border-spacing-1'} ${yazi}`} data-denetim="anket-matris" data-sutun={n}>
            <thead>
              <tr className="text-slate-400">
                <th className="text-left font-semibold">Seçenek \ Sıra</th>
                {secenekler.map((_, k) => (
                  <th key={k} className="font-semibold">{k + 1}</th>
                ))}
                <th className="font-semibold">Puan</th>
              </tr>
            </thead>
            <tbody>
              {secenekler.map((s, i) => (
                <tr key={i}>
                  <td className="text-left font-extrabold whitespace-nowrap max-w-[14ch] truncate">{s.ad}</td>
                  {matris[i].map((c, k) => (
                    <td key={k} className={`rounded-lg ${hucre} ${c > 0 && c === enCok[i] ? 'bg-violet-500/50 font-extrabold' : 'bg-white/5'}`}>{c}</td>
                  ))}
                  <td className="font-extrabold text-amber-200">{sayilar[i] ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div data-denetim="genel-siralama" className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${buyuk ? (n > 7 ? 'text-sm' : 'text-xl') : 'text-xs'}`}>
          <span className="font-semibold text-slate-400">Genel sıralama:</span>
          {genel.map((g) => (
            <span key={g.secenek} className="font-extrabold whitespace-nowrap">
              {g.sira}. {secenekler[g.secenek].ad} <span className="font-normal text-slate-400">({g.puan})</span>
            </span>
          ))}
        </div>
        {!(buyuk && n > 7) && <p className={`text-slate-500 ${buyuk ? 'text-base' : 'text-[11px]'}`}>Puan: birinci sıra en yüksek puanı alır (Borda). Koyu hücre: o seçeneğin en çok konduğu sıra.</p>}
      </div>
    )
  }
  const sira = secenekler.map((_, i) => i).sort((x, y) => (sayilar[y] ?? 0) - (sayilar[x] ?? 0))
  return (
    <div className="space-y-3" data-denetim="anket-sonucu">
      <p className={`text-slate-400 ${buyuk ? 'text-lg' : 'text-xs'}`}>{toplam} kişi oy verdi</p>
      <ul className="space-y-2">
        {sira.map((i) => {
          const yuzde = toplam ? Math.round(((sayilar[i] ?? 0) / toplam) * 100) : 0
          return (
            <li key={i} className="flex items-center gap-3">
              {secenekler[i].gorsel && <img src={secenekler[i].gorsel} alt="" className={`rounded-xl object-cover shrink-0 ${buyuk ? 'h-20 w-20' : 'h-12 w-12'}`} />}
              <div className="min-w-0 flex-1">
                <div className={`flex justify-between gap-2 font-bold ${buyuk ? 'text-3xl' : 'text-sm'}`}>
                  <span className="truncate">{secenekler[i].ad}</span>
                  <span className="tabular-nums">{sayilar[i] ?? 0} kişi · %{yuzde}</span>
                </div>
                <div className={`rounded-full bg-white/10 overflow-hidden ${buyuk ? 'h-5' : 'h-3'}`}>
                  <div className="h-full bg-linear-to-r from-sky-400 to-violet-500 transition-[width] duration-1000" style={{ width: `${yuzde}%` }} />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {adim.gerekceler && adim.gerekceler.length > 0 && (
        <ul className={`grid gap-2 ${buyuk ? 'sm:grid-cols-2 text-xl' : 'text-sm'}`}>
          {adim.gerekceler.slice(0, buyuk ? 8 : 20).map((g, i) => (
            <li key={i} className="rounded-2xl px-4 py-2 border-l-4 border-sky-500 bg-white/5">{g.m}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Görselli seçim ve sıralama için öğrenci formu: görselli kartlar; sıralamada ↑ ↓ ile dizilir. */
function AnketFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const secenekler = adim.anket_secenekleri ?? []
  const siralama = adim.anket === 'siralama'
  const kayit = (() => {
    try {
      return JSON.parse(oku(oyAnahtari(oturum, adim.id)) ?? 'null') as { taraf: number; metin: string } | null
    } catch {
      return null
    }
  })()
  const [secilen, setSecilen] = useState<number | null>(siralama ? null : (kayit?.taraf ?? null))
  const [dizi, setDizi] = useState<number[]>(() => (siralama ? (siralamaOku(kayit?.metin ?? '', secenekler.length) ?? secenekler.map((_, i) => i)) : []))
  const [gonderildi, setGonderildi] = useState(!!kayit)
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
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
  const dogruSiraKipi = gelismisKip(secenekler) === 'dogru_sira'
  const ekAnahtar = useSonucAnahtari(oturum, adim.id, sonuc && dogruSiraKipi)
  const beklenenSira = ekAnahtar?.dogruSira ?? null

  function tasi(k: number, yon: -1 | 1) {
    const h = k + yon
    if (h < 0 || h >= dizi.length) return
    const y = [...dizi]
    ;[y[k], y[h]] = [y[h], y[k]]
    setDizi(y)
    setGonderildi(false)
  }

  async function gonder() {
    if (!siralama && secilen === null) return
    setMesgul(true)
    setHata(null)
    const metin = siralama ? siralamaYaz(dizi) : ''
    const taraf = siralama ? null : secilen
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: metin, p_taraf: taraf })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) return setHata('Sunucuya ulaşılamadı, tekrar dene.')
    if (s.hata) return setHata(HATALAR[s.hata] ?? 'Oy alınamadı.')
    sakla(oyAnahtari(oturum, adim.id), JSON.stringify({ taraf: taraf ?? 0, metin }))
    setGonderildi(true)
  }

  return (
    <div className="glass-panel p-5 space-y-4 animate-pop" data-denetim="anket-formu">
      <div className="space-y-1">
        <span className="font-mono text-[11px] uppercase text-ze-yellow font-bold">{siralama ? 'Sırala' : 'Birini seç'}</span>
        <h1 className="font-display font-bold text-base leading-snug whitespace-pre-line">{adim.soru}</h1>
      </div>
      {akranTur2 && !sonuc && (
        <p role="status" className="rounded-xl border border-cyan-300/50 bg-cyan-500/15 px-3 py-2 text-center text-xs font-bold text-cyan-100">
          🗣️ 2. Tur: Arkadaşınla tartış; fikrin değiştiyse seçimini güncelleyip yeniden gönder!
        </p>
      )}
      {sonuc ? (
        dogruSiraKipi && beklenenSira ? (
          <ol className="space-y-2" data-denetim="dogru-sira-sonuc">
            {beklenenSira.map((dogruIdx, k) => {
              const benimIdx = dizi[k]
              const ok = benimIdx === dogruIdx
              return (
                <li key={k} className={`rounded-2xl border px-3 py-2 text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${ok ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100' : 'border-rose-400/50 bg-rose-500/15 text-rose-100'}`}>
                  <span>
                    {k + 1}. {secenekler[dogruIdx]?.ad}
                  </span>
                  <span>{ok ? '✓ Doğru' : `✗ (Sen: ${secenekler[benimIdx]?.ad ?? '–'})`}</span>
                </li>
              )
            })}
          </ol>
        ) : (
          <AnketSonucu adim={adim} buyuk={false} />
        )
      ) : !siralama ? (
        <div className="grid grid-cols-2 gap-3">
          {secenekler.map((s, i) => (
            <button
              key={i}
              disabled={!acik || !!adim.duraklatildi}
              onClick={() => {
                setSecilen(i)
                setGonderildi(false)
              }}
              className={`pressable rounded-2xl border-2 overflow-hidden text-left disabled:opacity-60 ${secilen === i ? 'border-ze-lime bg-ze-lime/20' : 'border-white/10 bg-white/5'}`}
            >
              {s.gorsel && <img src={s.gorsel} alt="" className="w-full h-24 object-cover" />}
              <span className="block p-2 font-display font-extrabold text-sm">{s.ad}</span>
            </button>
          ))}
        </div>
      ) : (
        <ol className={dizi.length > 6 ? 'space-y-1' : 'space-y-2'} data-denetim="siralama-listesi">
          {dizi.map((idx, k) => (
            <li key={idx} className={`flex items-center gap-2 rounded-2xl bg-white/5 border border-white/10 ${dizi.length > 6 ? 'p-0.5 pl-2' : 'p-2'}`}>
              <span className="w-6 text-center font-extrabold text-ze-yellow">{k + 1}</span>
              {secenekler[idx].gorsel && <img src={secenekler[idx].gorsel} alt="" className={`${dizi.length > 6 ? 'h-9 w-9' : 'h-12 w-12'} rounded-xl object-cover`} />}
              <span className="flex-1 font-bold text-sm">{secenekler[idx].ad}</span>
              <button aria-label={`${secenekler[idx].ad} yukarı`} disabled={!acik || k === 0} onClick={() => tasi(k, -1)} className="min-h-12! min-w-12! rounded-xl bg-white/10 disabled:opacity-30">↑</button>
              <button aria-label={`${secenekler[idx].ad} aşağı`} disabled={!acik || k === dizi.length - 1} onClick={() => tasi(k, 1)} className="min-h-12! min-w-12! rounded-xl bg-white/10 disabled:opacity-30">↓</button>
            </li>
          ))}
        </ol>
      )}
      {!sonuc && acik && (siralama || secilen !== null) && (
        <button disabled={!!adim.duraklatildi || mesgul || gonderildi} onClick={gonder} className="btn-primary w-full py-3 rounded-2xl font-display font-bold text-sm">
          {gonderildi ? 'Cevabın alındı ✓' : kayit ? 'Cevabımı güncelle' : 'Gönder'}
        </button>
      )}
      {!sonuc && acik && !siralama && secilen === null && <p className="text-sm text-slate-400 text-center">Bir seçenek seç.</p>}
      {!sonuc && !acik && <p className="text-slate-400 text-sm text-center">Oylama kapandı. Perdeye bak.</p>}
      {hata && <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">{hata}</p>}
    </div>
  )
}

function OyFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const kip = gelismisKip(adim.anket_secenekleri)
  if (kip === 'pin') return <PinFormu oturum={oturum} adim={adim} acik={acik} />
  if (kip === 'barometre') return <BarometreFormu oturum={oturum} adim={adim} acik={acik} />
  if (kip === 'eslestir') return <EslestirmeFormu oturum={oturum} adim={adim} acik={acik} />
  if (adim.anket && adim.anket_secenekleri) return <AnketFormu oturum={oturum} adim={adim} acik={acik} />
  return <IkiTarafliOyFormu oturum={oturum} adim={adim} acik={acik} />
}

function IkiTarafliOyFormu({ oturum, adim, acik }: { oturum: string; adim: Adim; acik: boolean }) {
  const kayit = (() => {
    try {
      eskiKayitlariTemizle()
      return JSON.parse(oku(oyAnahtari(oturum, adim.id)) ?? 'null') as { taraf: number; metin: string } | null
    } catch {
      return null
    }
  })()
  const [taraf, setTaraf] = useState<number | null>(kayit?.taraf ?? null)
  const [metin, setMetin] = useState(kayit?.metin ?? '')
  const [gonderildi, setGonderildi] = useState(!!kayit)
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [akranTur2, setAkranTur2] = useState(false)
  const [sol, sag] = adim.etiketler ?? ['Katılıyorum', 'Katılmıyorum']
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
    if (taraf === null) return
    setMesgul(true)
    setHata(null)
    const { data, error } = await supabase.rpc('katki_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_metin: metin, p_taraf: taraf })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (error || (!s.durum && !s.hata)) {
      setHata('Sunucuya ulaşılamadı, tekrar dene.')
      return
    }
    if (s.hata) {
      setHata(HATALAR[s.hata] ?? 'Oy alınamadı.')
      return
    }
    sakla(oyAnahtari(oturum, adim.id), JSON.stringify({ taraf, metin }))
    setGonderildi(true)
  }

  return (
    <div className="glass-panel p-5 space-y-4 animate-pop">
      <div className="space-y-1">
        <span className="font-mono text-[11px] uppercase text-ze-yellow font-bold">Şeytanın avukatı oylaması</span>
        <h1 className="font-display font-bold text-base leading-snug whitespace-pre-line">{adim.soru}</h1>
      </div>
      {akranTur2 && !sonuc && (
        <p role="status" className="rounded-xl border border-cyan-300/50 bg-cyan-500/15 px-3 py-2 text-center text-xs font-bold text-cyan-100">
          🗣️ 2. Tur: Yanındaki arkadaşınla tartış; fikrin değiştiyse tarafını güncelleyip tekrar gönder!
        </p>
      )}
      {!sonuc && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {[sol, sag].map((e, i) => (
              <button
                key={i}
                disabled={!acik || !!adim.duraklatildi}
                onClick={() => {
                  setTaraf(i)
                  setGonderildi(false)
                }}
                className={`pressable min-h-[76px] p-3 rounded-2xl font-display font-extrabold text-sm flex flex-col items-center justify-center gap-1.5 border-2 transition-all ${
                  taraf === i
                    ? i === 0
                      ? 'bg-ze-lime/20 border-ze-lime shadow-[0_0_24px_rgba(184,255,74,0.25)]'
                      : 'bg-ze-pink/20 border-ze-pink shadow-[0_0_24px_rgba(255,77,157,0.25)]'
                    : 'bg-white/5 border-white/10 text-slate-300'
                } disabled:opacity-60`}
              >
                <span aria-hidden>{i === 0 ? '✓' : '✕'}</span>
                <span>{e}</span>
              </button>
            ))}
          </div>
          {acik && taraf !== null && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-300 font-medium block">Gerekçen (isteğe bağlı)</label>
                <textarea
                  className="ze-input p-3 text-xs"
                  rows={2}
                  maxLength={200}
                  placeholder="Neden bu tarafı seçtin? (kısa argümanın; perdede isimsiz görünür)"
                  value={metin}
                  onChange={(e) => {
                    setMetin(e.target.value)
                    setGonderildi(false)
                  }}
                />
              </div>
              <button disabled={!!adim.duraklatildi || mesgul || gonderildi} onClick={gonder} className="btn-primary w-full py-3 rounded-2xl font-display font-bold text-sm">
                {gonderildi ? 'Oyun alındı ✓' : kayit ? 'Oyumu güncelle' : 'Tarafımı ve gerekçemi gönder'}
              </button>
              {gonderildi && <p className="text-xs text-slate-400 text-center">Sonuç açıklanana kadar fikrini değiştirebilirsin.</p>}
            </div>
          )}
          {acik && taraf === null && <p className="text-sm text-slate-400 text-center">Bir taraf seç.</p>}
          {!acik && <p className="text-slate-400 text-sm text-center">Oylama kapandı. Perdeye bak.</p>}
        </>
      )}
      {sonuc && <OylamaSonucu adim={adim} />}
      {hata && <p role="alert" className="text-xs text-ze-danger bg-ze-danger/15 border border-ze-danger/40 rounded-xl p-3">{hata}</p>}
    </div>
  )
}
