import { useEffect, useMemo, useRef, useState } from 'react'
import { sorulariGetir } from '../lib/akis'
import { grupSayilari } from '../lib/oyunAc'
import { paketleriSirala } from '../lib/gecis'
import { OYUNLAR, OYUN_BASLIKLARI, type OyunAnahtari } from '../lib/oyun'
import { onerileriGetir } from '../lib/oyunKullanimi'
import type { OyunOnerisi } from '../lib/oyunOnerisi'
import { paketleriGrupla } from '../lib/paket'
import { dengeliSec, elleSecilenler, havuzSirasinaDiz, sonSorulanlar, turuKaydet } from '../lib/soruSec'
import { useDurakSorulari } from '../lib/useDurakSorulari'
import SoruSecici from './SoruSecici'
import { HIZLAR, HIZ_OYUNLARI, ZORLUKLAR, ZORLUK_ACIKLAMASI, ZORLUK_OYUNLARI, onerilenHiz, type Hiz, type Zorluk } from '../lib/zorluk'
import type { Soru } from '../lib/tipler'
import { useSahne } from '../lib/katmanlar'
import { OyunKapagi } from './UiGorsel'
import { bildir } from '../lib/pencere'
import NasilAnlatilir from './NasilAnlatilir'
import DeneDugmesi from './DeneDugmesi'
import { SURE_SECENEKLERI } from '../lib/sureEzme'
import { ROKET_KURALLARI, type RoketKurali } from '../lib/roket'

export interface TurIstegi {
  ad: string
  sorular: Soru[]
  /** Paketin bütün soruları: verilirse lobide soru sayısı değiştirilebilir (sihirbazda sayı zaten seçilir, boş kalır) */
  havuz?: Soru[]
  mod: OyunAnahtari | null
  grup: number | null
  /** Süreyle bitecek oyunlarda dakika; soru sayısıyla bitenlerde boş */
  sureDk: number | null
  /** Oyun zorluğu (rakibi olan oyunlarda); verilmezse orta */
  zorluk?: Zorluk
  /** Ejderha nişanı ve roket turbosunun hızı; verilmezse zorluğa göre önerilir */
  hiz?: Hiz
  /** Her sorunun süresi (sn); boşsa soruların kendi süresi (toplu süre ayarı) */
  soruSure?: number | null
  /** Roket yarışında bitiş kuralı (varsayılan ilk 3) */
  roketKurali?: RoketKurali
  /** Zombi Kaçışı'nda beceri aşaması (barikat ve kurtarma) kapalı mı; verilmezse açık */
  zombiBeceriKapali?: boolean
}

type Etiket = 'bireysel' | 'takim' | 'ikisi'
const OYUN_LISTESI: { anahtar: OyunAnahtari; etiket: Etiket }[] = [
  { anahtar: 'orman', etiket: 'bireysel' },
  { anahtar: 'zombi', etiket: 'bireysel' },
  { anahtar: 'roket', etiket: 'bireysel' },
  { anahtar: 'arena', etiket: 'bireysel' },
  { anahtar: 'kavga', etiket: 'takim' },
  { anahtar: 'nisan', etiket: 'ikisi' },
  { anahtar: 'okculuk', etiket: 'ikisi' },
  { anahtar: 'dart', etiket: 'ikisi' },
  { anahtar: 'ejderha', etiket: 'ikisi' },
  { anahtar: 'merdiven', etiket: 'ikisi' },
  { anahtar: 'hoca', etiket: 'ikisi' },
  { anahtar: 'halat', etiket: 'takim' },
  { anahtar: 'kule', etiket: 'takim' },
  { anahtar: 'kale', etiket: 'takim' },
  { anahtar: 'takim', etiket: 'takim' },
]
const ETIKETLER = Object.fromEntries(OYUN_LISTESI.map((o) => [o.anahtar, o.etiket])) as Record<OyunAnahtari, Etiket>
const ETIKET_METNI: Record<Etiket, string> = {
  bireysel: 'bireysel',
  takim: 'takım',
  ikisi: 'bireysel / takım',
}
const SORU_SAYILARI = [10, 20, 30, 40]
const SURELER = [5, 10, 15]

const RENKLER = {
  indigo: 'border-indigo-300 bg-indigo-500/25 font-bold',
  emerald: 'border-emerald-300 bg-emerald-500/25 font-bold',
}
const kart = (acik: boolean) => `text-left rounded-2xl border p-3 ${acik ? 'border-indigo-300 bg-indigo-500/20' : 'border-white/10 bg-white/5 hover:bg-white/10'}`
const dugme = (acik: boolean, renk: keyof typeof RENKLER = 'indigo') =>
  `rounded-full border px-3 py-1.5 text-sm ${acik ? RENKLER[renk] : 'border-white/10 bg-white/5 hover:bg-white/10'}`

/**
 * Perdede açılan sihirbaz. "zapoot": Bireysel/Takım, paket(ler), soru sayısı. "oyun": oyun kartı, paket(ler), soru sayısı ya da süre.
 * Seçilen paketlerden dengeli ve karışık soru çekilir; son iki turda sorulmayanlar önce gelir.
 */
export function OyunSihirbazi({
  tur,
  oturumId,
  icerikId,
  hafta,
  basla,
  kapat,
  baslangicOyun,
  mevcutSure = null,
}: {
  tur: 'zapoot' | 'oyun'
  oturumId: string
  icerikId: string
  hafta: number | null
  basla: (i: TurIstegi) => Promise<void>
  kapat: () => void
  baslangicOyun?: OyunAnahtari
  /** Oturumdaki geçerli toplu süre ayarı (sn); sihirbaz bununla açılır */
  mevcutSure?: number | null
}) {
  const katman = useSahne('menu')
  const [sorular, setSorular] = useState<Soru[] | null>(null)
  const [hata, setHata] = useState(false)
  const [takimli, setTakimli] = useState(false)
  const [grup, setGrup] = useState(3)
  const [oyun, setOyun] = useState<OyunAnahtari>(baslangicOyun ?? 'zombi')
  // Üstteki üç öneri; hoca kendisi seçmediyse son oynattığı oyun seçili gelir
  const [oneriler, setOneriler] = useState<OyunOnerisi[]>([])
  const oyunSecildi = useRef(!!baslangicOyun)
  useEffect(() => {
    if (tur !== 'oyun') return
    let iptal = false
    void onerileriGetir().then((o) => {
      if (iptal) return
      setOneriler(o)
      if (!oyunSecildi.current && o[0]) {
        setOyun(o[0].oyun)
        if (o[0].grup) setGrup(o[0].grup)
      }
    })
    return () => {
      iptal = true
    }
  }, [tur])
  const oyunSec = (o: OyunAnahtari) => {
    oyunSecildi.current = true
    setOyun(o)
  }
  const [oyunTakimi, setOyunTakimi] = useState(false)
  const [zorluk, setZorluk] = useState<Zorluk>('orta')
  const [hiz, setHiz] = useState<Hiz | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const [adet, setAdet] = useState(20)
  const [sureli, setSureli] = useState(false)
  const [sureDk, setSureDk] = useState(10)
  const [mesgul, setMesgul] = useState(false)
  const [kolaydanZora, setKolaydanZora] = useState(false)
  const [soruSure, setSoruSure] = useState<number | null>(mevcutSure)
  const [roketKurali, setRoketKurali] = useState<RoketKurali>('ilk3')
  const [zombiBeceri, setZombiBeceri] = useState(true)
  // null: soru sayısı kadar paketlerden otomatik çekilir; küme: yalnızca elle işaretlenen sorular
  const [secim, setSecim] = useState<Set<string> | null>(null)
  const durakta = useDurakSorulari(icerikId, oturumId)

  useEffect(() => {
    sorulariGetir(icerikId)
      .then(setSorular)
      .catch(() => setHata(true))
  }, [icerikId])
  const liste = useMemo(() => (sorular ? paketleriSirala(paketleriGrupla(sorular), 'kahoot', hafta) : []), [sorular, hafta])
  const oneri = liste.find((p) => p.onerilen)
  useEffect(() => {
    if (secili.length === 0 && oneri) setSecili([oneri.ad])
  }, [oneri, secili.length])

  const seciliPaketler = liste.filter((p) => secili.includes(p.ad))
  const toplam = seciliPaketler.reduce((a, p) => a + p.sorular.length, 0)
  const elle = secim ? elleSecilenler(seciliPaketler, secim) : null
  const secimAnahtari = secili.join('|')
  useEffect(() => setSecim(null), [secimAnahtari])
  const bilgi = OYUN_LISTESI.find((o) => o.anahtar === oyun)
  const oyunGruplu = tur === 'oyun' && bilgi?.etiket === 'takim'
  const takimiGerekli = tur === 'zapoot' ? takimli : oyunGruplu || (bilgi?.etiket === 'ikisi' && oyunTakimi)
  const mod: OyunAnahtari | null = tur === 'zapoot' ? (takimli ? 'takim' : null) : oyun
  const grupSayisi = takimiGerekli && mod !== 'halat' ? Math.min(grup, grupSayilari(mod).at(-1) ?? grup) : null

  async function baslat() {
    if (seciliPaketler.length === 0 || (elle && elle.length === 0)) return
    setMesgul(true)
    try {
      const istenen = tur === 'oyun' && sureli ? Math.min(60, toplam) : Math.min(adet, toplam)
      const secilen = elle
        ? [...elle]
        : dengeliSec(
            seciliPaketler.map((p) => ({ ad: p.ad, sorular: p.sorular })),
            istenen,
            (s) => s.id,
            sonSorulanlar(oturumId),
          )
      // Her turda havuzdan farklı sorular gelir; oynanma sırası paketin özgün sırasıdır (zorluk sırası seçilmediyse)
      if (!kolaydanZora && !elle) secilen.splice(0, secilen.length, ...havuzSirasinaDiz(secilen, seciliPaketler.flatMap((p) => p.sorular)))
      if (kolaydanZora) {
        const sira = (s: Soru) => ({ kolay: 0, orta: 1, zor: 2 })[String(s.ek?.zorluk ?? '').toLowerCase() as 'kolay'] ?? 1
        secilen.sort((a, b) => sira(a) - sira(b))
      }
      turuKaydet(
        oturumId,
        secilen.map((s) => s.id),
      )
      const ad = seciliPaketler.length === 1 ? seciliPaketler[0].ad : `${seciliPaketler[0].ad} +${seciliPaketler.length - 1}`
      await basla({
        ad,
        sorular: secilen,
        mod,
        grup: grupSayisi,
        sureDk: tur === 'oyun' && sureli ? sureDk : null,
        zorluk: tur === 'oyun' && ZORLUK_OYUNLARI.includes(oyun) ? zorluk : 'orta',
        hiz: tur === 'oyun' && HIZ_OYUNLARI.includes(oyun) ? (hiz ?? onerilenHiz(zorluk)) : undefined,
        soruSure,
        roketKurali: tur === 'oyun' && oyun === 'roket' ? roketKurali : undefined,
        zombiBeceriKapali: tur === 'oyun' && oyun === 'zombi' && !zombiBeceri ? true : undefined,
      })
    } catch {
      void bildir('Açılamadı. Bağlantını kontrol edip tekrar dene.')
      setMesgul(false)
    }
  }

  return (
    <div {...katman} className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur flex items-center justify-center p-4">
      <section className="cam-panel rounded-3xl p-6 w-full max-w-3xl max-h-[92vh] overflow-y-auto space-y-4 girdi">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-display font-extrabold flex-1">{tur === 'zapoot' ? '🎮 Zapoot' : '🕹️ Oyunlar'}</h2>
          <button className="ikincil-buton !py-1" onClick={kapat}>
            Kapat
          </button>
        </div>

        {tur === 'zapoot' ? (
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-300">1. Nasıl oynansın?</h3>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setTakimli(false)} className={dugme(!takimli)}>
                🧑 Bireysel
              </button>
              <button onClick={() => setTakimli(true)} className={dugme(takimli)}>
                👥 Takım
              </button>
              {takimli &&
                grupSayilari(mod).map((n) => (
                  <button key={n} onClick={() => setGrup(n)} className={dugme(Math.min(grup, grupSayilari(mod).at(-1) ?? grup) === n, 'emerald')}>
                    {n} takım
                  </button>
                ))}
            </div>
            <p className="text-xs text-slate-400">
              Doğru cevap 500 ile 1000 puan (hızlıya çok), 3'lü seride +100, 5'li seride +300 bonus. Takım puanı üye başına ortalamadır.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-300">1. Oyun seç</h3>
            {oneriler.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-3" data-denetim="oyun-onerileri">
                {oneriler.map((o) => (
                  <button key={o.oyun} onClick={() => {
                      oyunSec(o.oyun)
                      if (o.grup) setGrup(o.grup)
                    }} aria-pressed={oyun === o.oyun} className={kart(oyun === o.oyun)}>
                    <OyunKapagi oyun={o.oyun} boyut={48} className="float-left mr-3" />
                    <b className="block text-sm">{OYUNLAR[o.oyun].ad}</b>
                    <span className="block text-xs text-emerald-300">{o.neden}</span>
                  </button>
                ))}
              </div>
            )}
            {/* Seçilen oyun önerilerde yoksa listesi kapalıyken de hangi oyunun açılacağı görünsün */}
            {!oneriler.some((o) => o.oyun === oyun) && (
              <p className="text-sm">
                Seçili oyun: <b>{OYUNLAR[oyun].ad}</b>
              </p>
            )}
            <p className="text-xs text-slate-400">{OYUNLAR[oyun].kural}</p>
            <details data-denetim="butun-oyunlar" className="rounded-2xl border border-white/10 p-2">
              <summary className="cursor-pointer select-none px-1 py-1 text-sm font-bold">Bütün oyunlar ({OYUN_LISTESI.length})</summary>
              <div className="space-y-3 pt-2">
                {OYUN_BASLIKLARI.map((b) => (
                  <div key={b.grup} className="space-y-1.5">
                    <h4 className="text-xs font-bold text-indigo-200">{b.ad}</h4>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {b.oyunlar.map((a) => (
                        <button key={a} onClick={() => oyunSec(a)} aria-pressed={oyun === a} className={kart(oyun === a)}>
                          <OyunKapagi oyun={a} boyut={56} className="float-left mr-3 mb-1" />
                          <b className="text-sm">{OYUNLAR[a].ad}</b>
                          <span className="ml-2 text-[11px] rounded-full bg-white/10 px-2 py-0.5 text-slate-300">{ETIKET_METNI[ETIKETLER[a]]}</span>
                          <span className="block text-xs text-slate-400 mt-1">{OYUNLAR[a].kural}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </details>
            <div className="flex flex-wrap items-start gap-2">
              <div className="flex-1 min-w-52">
                <NasilAnlatilir key={oyun} oyun={oyun} />
              </div>
              <DeneDugmesi oyun={oyun} />
            </div>
            {oyun === 'roket' && (
              <div className="space-y-1.5 pt-1" data-denetim="roket-kurali">
                <p className="text-xs font-bold text-slate-300">Bitiş kuralı</p>
                <div className="flex flex-wrap gap-2 items-center">
                  {ROKET_KURALLARI.map((k) => (
                    <button key={k.anahtar} onClick={() => setRoketKurali(k.anahtar)} className={dugme(roketKurali === k.anahtar, 'emerald')} title={k.aciklama}>
                      {k.ad}
                    </button>
                  ))}
                  <span className="text-xs text-slate-400">{ROKET_KURALLARI.find((k) => k.anahtar === roketKurali)?.aciklama}. Kural sağlanınca "Podyum tamam" çıkar; oyunu sen bitirirsin ya da devam edersin.</span>
                </div>
              </div>
            )}
            {oyun === 'zombi' && (
              <div className="space-y-1.5 pt-1" data-denetim="zombi-beceri-anahtari">
                <p className="text-xs font-bold text-slate-300">Beceri aşaması</p>
                <div className="flex flex-wrap gap-2 items-center">
                  <button onClick={() => setZombiBeceri(true)} className={dugme(zombiBeceri, 'emerald')}>
                    Açık
                  </button>
                  <button onClick={() => setZombiBeceri(false)} className={dugme(!zombiBeceri, 'emerald')}>
                    Kapalı
                  </button>
                  <span className="text-xs text-slate-400">
                    {zombiBeceri ? 'Doğru bilen telefonda 12 saniyelik beceri kazanır: tek sorularda barikat (sürüyü geri iter), çift sorularda kurtarma (yakalanmış arkadaşı oyuna döndürür).' : 'Zombi eskisi gibi, yalnız soru cevaplanarak oynanır.'}
                  </span>
                </div>
              </div>
            )}
            {ZORLUK_OYUNLARI.includes(oyun) && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold text-slate-300">Zorluk</p>
                <div className="flex flex-wrap gap-2 items-center">
                  {ZORLUKLAR.map((z) => (
                    <button key={z.anahtar} onClick={() => setZorluk(z.anahtar)} className={dugme(zorluk === z.anahtar, 'emerald')}>
                      {z.ad}
                    </button>
                  ))}
                  <span className="text-xs text-slate-400">{ZORLUK_ACIKLAMASI[oyun]?.[zorluk]}</span>
                </div>
              </div>
            )}
            {tur === 'oyun' && HIZ_OYUNLARI.includes(oyun) && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold text-slate-300">Hız (nişan ve turbo)</p>
                <div className="flex flex-wrap gap-2 items-center">
                  {HIZLAR.map((h) => (
                    <button key={h.anahtar} onClick={() => setHiz(h.anahtar)} className={dugme((hiz ?? onerilenHiz(zorluk)) === h.anahtar, 'emerald')}>
                      {h.ad}
                    </button>
                  ))}
                  {hiz === null && <span className="text-xs text-slate-400">Zorluğa göre önerildi</span>}
                </div>
              </div>
            )}
            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-bold text-slate-300">Nasıl oynansın?</p>
              <div className="flex flex-wrap gap-2 items-center">
                {(
                  <>
                    <button
                      disabled={bilgi?.etiket === 'takim'}
                      onClick={() => setOyunTakimi(false)}
                      className={`${dugme(!takimiGerekli)} disabled:opacity-30`}
                      title={bilgi?.etiket === 'takim' ? 'Bu oyun yalnızca takımla oynanır' : undefined}
                    >
                      🧑 Bireysel
                    </button>
                    <button
                      disabled={bilgi?.etiket === 'bireysel'}
                      onClick={() => setOyunTakimi(true)}
                      className={`${dugme(takimiGerekli)} disabled:opacity-30`}
                      title={bilgi?.etiket === 'bireysel' ? 'Bu oyun yalnızca bireysel oynanır' : undefined}
                    >
                      👥 Takım
                    </button>
                    {takimiGerekli &&
                      (mod === 'halat' ? (
                        <span className="text-sm text-slate-300">Halat çekme her zaman 2 takımdır.</span>
                      ) : (
                        grupSayilari(mod).map((n) => (
                          <button key={n} onClick={() => setGrup(n)} className={dugme(Math.min(grup, grupSayilari(mod).at(-1) ?? grup) === n, 'emerald')}>
                            {n} takım
                          </button>
                        ))
                      ))}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <h3 className="text-xs font-bold text-slate-300">2. Paket(ler): birden çok konu işaretleyebilirsin</h3>
          {hata && <p className="text-rose-300 text-sm">Paketler yüklenemedi.</p>}
          {!sorular && !hata && <p className="text-slate-400 text-sm">Yükleniyor…</p>}
          {sorular && liste.length === 0 && (
            <p className="text-slate-400 text-sm">Bu içerikte Zapoot paketi yok. Ders düzenleme sayfasından soru paketi ekleyebilirsin.</p>
          )}
          <ul className="grid gap-2 sm:grid-cols-2">
            {liste.map((p) => {
              const acik = secili.includes(p.ad)
              return (
                <li key={p.ad}>
                  <button
                    onClick={() => setSecili((s) => (acik ? s.filter((x) => x !== p.ad) : [...s, p.ad]))}
                    className={`w-full text-left rounded-2xl border p-3 ${acik ? 'border-emerald-300 bg-emerald-500/15' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                  >
                    <b className="block text-sm">
                      {acik ? '☑' : '☐'} {p.ad}
                    </b>
                    <span className="text-xs text-slate-400">
                      {p.sorular.length} soru {p.onerilen && <span className="text-emerald-300 font-bold">· bu haftanın paketi</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {seciliPaketler.length > 0 && <SoruSecici gruplar={seciliPaketler} secim={secim} degistir={setSecim} durakta={durakta} />}
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xs font-bold text-slate-300">3. {tur === 'oyun' ? 'Ne zaman bitsin?' : 'Kaç soru?'}</h3>
          {elle && <p className="text-xs text-emerald-300">Elle {elle.length} soru seçtin; sayı ve süre seçimi bu tur için kullanılmaz.</p>}
          <div className="flex flex-wrap gap-2">
            {tur === 'oyun' && (
              <>
                <button onClick={() => setSureli(false)} className={dugme(!sureli)}>
                  Soru sayısıyla
                </button>
                <button onClick={() => setSureli(true)} className={dugme(sureli)}>
                  ⏱ Süreyle
                </button>
              </>
            )}
            {(tur === 'zapoot' || !sureli) &&
              [...SORU_SAYILARI, 0].map((n) => (
                <button
                  key={n}
                  onClick={() => setAdet(n === 0 ? toplam : n)}
                  className={dugme(n === 0 ? adet === toplam && !SORU_SAYILARI.includes(adet) : adet === n, 'emerald')}
                >
                  {n === 0 ? 'Hepsi' : `${n} soru`}
                </button>
              ))}
            {tur === 'oyun' &&
              sureli &&
              SURELER.map((n) => (
                <button key={n} onClick={() => setSureDk(n)} className={dugme(sureDk === n, 'emerald')}>
                  {n} dk
                </button>
              ))}
          </div>
          {tur === 'oyun' && sureli && <p className="text-xs text-slate-400">Süre dolunca o anki soru bitince oyun sona erer.</p>}
          <div className="flex flex-wrap gap-2 pt-1" aria-label="Soru sırası">
            <button onClick={() => setKolaydanZora(false)} className={dugme(!kolaydanZora)}>
              🔀 Karışık
            </button>
            <button onClick={() => setKolaydanZora(true)} className={dugme(kolaydanZora)} title="Sorular zorluk etiketine göre kolaydan zora sıralanır; etiketsizler ortada yer alır">
              📈 Kolaydan zora
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1" aria-label="Soru süresi" data-denetim="sihirbaz-sure">
            <span className="text-xs font-bold text-slate-300">⏱ Soru süresi</span>
            <button onClick={() => setSoruSure(null)} className={dugme(soruSure === null)} title="Her sorunun kendi süresi">
              Sorunun kendi süresi
            </button>
            {SURE_SECENEKLERI.map((s) => (
              <button key={s} onClick={() => setSoruSure(s)} className={dugme(soruSure === s)}>
                {s} sn
              </button>
            ))}
          </div>
        </div>

        <button disabled={mesgul || seciliPaketler.length === 0 || (elle !== null && elle.length === 0)} onClick={baslat} className="parlak-buton w-full rounded-2xl py-3 font-display font-extrabold">
          {mesgul
            ? 'Açılıyor…'
            : seciliPaketler.length === 0
              ? 'Önce paket seç'
              : elle && elle.length === 0
                ? 'En az bir soru işaretle'
                : `Lobiyi aç (${elle ? elle.length + ' soru, elle seçildi' : tur === 'oyun' && sureli ? 'süreli' : Math.min(adet, toplam) + ' soru'})`}
        </button>
      </section>
    </div>
  )
}
