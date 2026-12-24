import HazirlikKontrolu from '../bilesenler/HazirlikKontrolu'
import DemoSecici from '../bilesenler/DemoSecici'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BOLUMLER, GIZLI_KOD_ONEKI, type EtkinlikBolumu } from '../lib/etkinlik'
import { supabase } from '../lib/supabase'
import type { Donem, Icerik } from '../lib/tipler'
import { icerikSil } from '../lib/akis'
import { oku, sakla } from '../lib/cihaz'
import SubeBaslat from '../bilesenler/SubeBaslat'
import KumandaEslestir from '../bilesenler/KumandaEslestir'
import YedektenYukle from '../bilesenler/YedektenYukle'
import HesapYedegi, { YedekHatirlatma } from '../bilesenler/HesapYedegi'
import HaftaBaglama from '../bilesenler/HaftaBaglama'
import DersSaatleri from '../bilesenler/DersSaatleri'
import NotDefteri from '../bilesenler/NotDefteri'
import {
  bosDonemiSil,
  donemiDuzenle,
  donemDersleri,
  dersSaatleriniGetir,
  subeAdi,
  donemiPlanla,
  donemleriGetir,
  subeEtiketi,
  subeYerDegistir,
  subeleriAc,
  type DersSatiri,
} from '../lib/plan'
import UiGorsel from '../bilesenler/UiGorsel'
import type { UiAdi } from '../lib/uiGorsel'
import { onayla } from '../lib/pencere'
import { baslatmaBilgileri, type BaslatmaBilgisi } from '../lib/dersBaslatma'
import { donemTarihUyarisi, onerilenBaslangic } from '../lib/donemTarihi'
import { takvimHaftasi } from '../lib/dersOnerisi'
import { GUNLER, gununDersleri, haftaninGunu, saatleriCoz, saatMetni } from '../lib/dersSaati'
import { tarih } from '../lib/bicim'
import HocaGorunumu from '../bilesenler/HocaGorunumu'

const SECILI_DONEM = 'amfi_secili_donem'

/** Bugüne göre varsayılan dönem: başlamış dönemlerin en yenisi; hiçbiri başlamadıysa en yakın gelecek dönem. */
function varsayilanDonem(donemler: Donem[]): string {
  const bugun = new Date().toISOString().slice(0, 10)
  const baslamis = donemler.find((d) => d.baslangic <= bugun)
  return (baslamis ?? donemler[donemler.length - 1]).id
}

const VURGULAR = [
  'from-pink-500 to-violet-500',
  'from-cyan-400 to-blue-500',
  'from-amber-400 to-pink-500',
  'from-emerald-400 to-cyan-400',
  'from-violet-500 to-fuchsia-500',
  'from-orange-400 to-rose-500',
]

/** Her dersin kimliğinden sabit bir vurgu rengi (kartlar ayırt edilsin). */
function vurgu(id: string): string {
  let t = 0
  for (const c of id) t = (t * 31 + c.charCodeAt(0)) % 997
  return VURGULAR[t % VURGULAR.length]
}

function virguleBol(metin: string): string[] {
  return [...new Set(metin.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean))]
}

type YonetimBolumu = 'yeni' | 'kontrol' | 'araclar'

/** Ana sayfadaki serbest etkinlik kartları */
const ETKINLIK_KARTI: Record<EtkinlikBolumu, { gorsel: UiAdi; renk: string; not: string }> = {
  zapoot: { gorsel: 'zapoot', renk: 'from-amber-400 to-pink-500', not: 'Hızlı soru yarışması' },
  oyun: { gorsel: 'oyunlar', renk: 'from-violet-500 to-fuchsia-500', not: 'Ejderha, halat, merdiven ve diğerleri' },
  quiz: { gorsel: 'quiz', renk: 'from-cyan-400 to-blue-500', not: 'Süreli sınav, sonuç sende kalır' },
  ders: { gorsel: 'bos-akis', renk: 'from-emerald-400 to-cyan-400', not: 'Sınıf listesi olmadan slaytlı ders' },
}

const YONETIM_KARTI = 'cam-panel kart-hover rounded-2xl p-3.5 flex items-center gap-3 text-left w-full'

function BolumBasligi({ ad, not }: { ad: string; not: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      <h2 className="text-xl font-extrabold">{ad}</h2>
      <p className="text-sm text-slate-400">{not}</p>
    </div>
  )
}

function KartYazisi({ ad, not }: { ad: string; not: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-bold leading-tight">{ad}</span>
      <span className="block text-xs leading-snug text-slate-400 mt-0.5">{not}</span>
    </span>
  )
}

/** İçeriği kartların altında açılan yönetim kartı */
function YonetimKarti({ ad, not, gorsel, acik, tikla, denetim }: { ad: string; not: string; gorsel: React.ReactNode; acik: boolean; tikla: () => void; denetim?: string }) {
  return (
    <button type="button" aria-expanded={acik} className={`${YONETIM_KARTI} ${acik ? '!border-turkuaz/70' : ''}`} onClick={tikla} data-denetim={denetim}>
      {gorsel}
      <KartYazisi ad={ad} not={not} />
      <span aria-hidden className={`text-slate-400 transition-transform ${acik ? 'rotate-180' : ''}`}>▾</span>
    </button>
  )
}

/** Öteki görsellerle aynı çizgide alet çantası */
function AracCantasi() {
  return (
    <svg viewBox="0 0 48 48" width={44} height={44} className="shrink-0" aria-hidden fill="none" stroke="#141a4a" strokeWidth={2.5} strokeLinejoin="round">
      <path d="M17 14v-3a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v3" stroke="#22b8ff" strokeWidth={4} />
      <rect x="4" y="14" width="40" height="27" rx="5" fill="#ff4d9d" />
      <path d="M4 26V19a5 5 0 0 1 5-5h30a5 5 0 0 1 5 5v7z" fill="#7c5cff" />
      <rect x="19" y="21" width="10" height="10" rx="2.5" fill="#ffd23f" />
    </svg>
  )
}

/** Hocanın ana sayfası: önce bugünkü ders (açık ders ya da şubelerin "Derse başla" düğmeleri), sonra etkinlikler ve araçlar. */
export default function Panel() {
  const [donemler, setDonemler] = useState<Donem[] | null>(null)
  const [secili, setSecili] = useState<string | null>(null)
  const [dersler, setDersler] = useState<DersSatiri[] | null>(null)
  const [icerikler, setIcerikler] = useState<Icerik[]>([])
  const [hata, setHata] = useState<string | null>(null)
  const [bilgiler, setBilgiler] = useState<Map<string, BaslatmaBilgisi> | null>(null)
  // Şubelerin ders günü ve saati; null ise sütun yok ya da okunmadı (ders saati arayüzü çıkmaz)
  const [saatler, setSaatler] = useState<Map<string, string | null> | null>(null)
  // Yönetim kartlarından açık olan; undefined ise varsayılan (dersi olmayan dönemde ders ekleme formu açık gelir)
  const [bolum, setBolum] = useState<YonetimBolumu | null | undefined>(undefined)

  const donemleriYukle = useCallback(async (secilecek?: string) => {
    try {
      const d = await donemleriGetir()
      setDonemler(d)
      const kayitli = secilecek ?? oku(SECILI_DONEM)
      if (d.length) setSecili(d.some((x) => x.id === kayitli) ? (kayitli as string) : varsayilanDonem(d))
      else setSecili(null)
      const [{ data }, { data: gizli }] = await Promise.all([
        supabase.from('subjects').select('id, ad').order('ad'),
        supabase.from('courses').select('subject_id').like('kod', `${GIZLI_KOD_ONEKI}%`),
      ])
      const gizliIdler = new Set(((gizli ?? []) as { subject_id: string }[]).map((r) => r.subject_id))
      setIcerikler(((data ?? []) as Icerik[]).filter((i) => !gizliIdler.has(i.id)))
    } catch {
      setHata('Dönemler yüklenemedi.')
    }
  }, [])

  const dersleriYukle = useCallback(async (donemId: string) => {
    try {
      setDersler(await donemDersleri(donemId))
    } catch {
      setHata('Dersler yüklenemedi.')
    }
  }, [])

  useEffect(() => {
    donemleriYukle()
  }, [donemleriYukle])

  useEffect(() => {
    if (!secili) {
      setDersler(donemler ? [] : null)
      return
    }
    sakla(SECILI_DONEM, secili)
    setDersler(null)
    setBolum((b) => (b === 'araclar' ? b : undefined))
    dersleriYukle(secili)
  }, [secili, donemler, dersleriYukle])

  // "Derse başla" düğmelerinin verisi (akış, hafta, açık ders) bütün şubeler için birlikte okunur
  useEffect(() => {
    setBilgiler(null)
    if (!dersler) return
    let iptal = false
    Promise.all([baslatmaBilgileri(dersler), dersSaatleriniGetir(dersler.map((d) => d.id))])
      .then(([m, s]) => {
        if (iptal) return
        setSaatler(s)
        setBilgiler(m)
      })
      .catch(() => !iptal && setHata('Ders bilgileri yüklenemedi. Sayfayı yenile.'))
    return () => {
      iptal = true
    }
  }, [dersler])

  const donem = donemler?.find((d) => d.id === secili) ?? null

  // Derslere göre gruplama: aynı içeriğin şubeleri bir arada
  const gruplar = useMemo(() => {
    const m = new Map<string, DersSatiri[]>()
    for (const d of dersler ?? []) m.set(d.subject_id, [...(m.get(d.subject_id) ?? []), d])
    return [...m.values()]
  }, [dersler])
  const ogrenci = (g: DersSatiri[]) => g.reduce((n, s) => n + (s.students[0]?.count ?? 0), 0)
  // Öğrencisi olan dersler önce; öğrencisi de oturumu da olmayanlar "Hazırlık" altında
  const { asil, hazirlik } = useMemo(() => {
    const bos = (g: DersSatiri[]) => ogrenci(g) === 0 && g.every((s) => (bilgiler?.get(s.id)?.oturumlar.length ?? 0) === 0)
    const asilG = gruplar.filter((g) => !bos(g))
    return { asil: [...asilG.filter((g) => ogrenci(g) > 0), ...asilG.filter((g) => ogrenci(g) === 0)], hazirlik: gruplar.filter(bos) }
  }, [gruplar, bilgiler])
  const acikBolum = bolum === undefined ? (gruplar.length === 0 ? 'yeni' : null) : bolum
  const bolumAc = (b: YonetimBolumu) => setBolum(acikBolum === b ? null : b)
  // Kartlar sayfanın sonunda: açılan içerik ekranın altında kalmasın
  const yonetim = useRef<HTMLElement>(null)
  useEffect(() => {
    if (bolum) yonetim.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [bolum])
  const acikDersler = (dersler ?? []).filter((d) => bilgiler?.get(d.id)?.acik)
  // Bugün dersi olan şubeler en üste çıkar; yalnız süren dönemde (başlamış ve 20 haftayı geçmemiş)
  const { gunun, yapilan } = useMemo(() => {
    const simdi = new Date()
    const hafta = donem ? takvimHaftasi(donem.baslangic, simdi) : 0
    if (!dersler || !bilgiler || !saatler || hafta < 1 || hafta > 20) return { gunun: [], yapilan: new Set<string>() }
    const r = gununDersleri(
      dersler.map((d) => ({ id: d.id, saatler: saatleriCoz(saatler.get(d.id)), oturumlar: (bilgiler.get(d.id)?.oturumlar ?? []).map((o) => ({ basladi: o.basladi, katilan: o.attendance[0]?.count ?? 0 })) })),
      simdi,
    )
    return { gunun: r.dersler.filter((g) => !bilgiler.get(g.id)?.acik).map((g) => ({ ...g, ders: dersler.find((d) => d.id === g.id)! })), yapilan: r.yapilan }
  }, [dersler, bilgiler, saatler, donem])
  const gununSaati = useMemo(() => new Map(gunun.map((g) => [g.id, g.saat])), [gunun])
  const baglanacak = useMemo(() => (dersler ?? []).map((d) => ({ ...d, etiket: subeAdi(d) })), [dersler])
  const yoklamaVar = useMemo(() => [...(bilgiler?.values() ?? [])].some((b) => b.oturumlar.some((o) => (o.attendance[0]?.count ?? 0) > 0)), [bilgiler])

  // Hiçbir dönemde dersi olmayan içerikler (dönemleri silinmiş ya da kullanılmamış)
  const [kullanilanIcerikler, setKullanilanIcerikler] = useState<Set<string>>(new Set())
  useEffect(() => {
    supabase
      .from('courses')
      .select('subject_id')
      .then(({ data }) => setKullanilanIcerikler(new Set(((data ?? []) as { subject_id: string }[]).map((r) => r.subject_id))))
  }, [dersler])
  const kullanilmayan = icerikler.filter((i) => !kullanilanIcerikler.has(i.id))

  async function icerigiSil(i: Icerik) {
    if (!(await onayla({ baslik: `"${i.ad}" içeriği silinsin mi?`, metin: 'Bütün akışları ve sunumlarıyla birlikte silinir.', onayEtiketi: 'İçeriği sil', tehlike: true }))) return
    setHata(null)
    try {
      await icerikSil(i.id)
    } catch {
      setHata('İçerik silinemedi.')
    }
    donemleriYukle(secili ?? undefined)
  }

  const kart = (g: DersSatiri[]) => <DersKarti key={g[0].subject_id} subeler={g} donem={donem!} bilgiler={bilgiler} saatler={saatler} gunun={gununSaati} yapilan={yapilan} degisti={() => secili && dersleriYukle(secili)} hataVer={setHata} />

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold flex-1">Bugün</h1>
        {donemler && donemler.length > 0 && <KumandaEslestir />}
        {donemler && donemler.length > 0 && (
          <select aria-label="Dönem" className="giris-kutusu !w-auto !py-1.5 text-sm font-semibold" value={secili ?? ''} onChange={(e) => setSecili(e.target.value)}>
            {donemler.map((d) => (
              <option key={d.id} value={d.id}>
                {d.ad}
              </option>
            ))}
          </select>
        )}
      </div>

      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">{hata}</p>}
      {donem && <TarihUyarisi donem={donem} degisti={() => donemleriYukle(donem.id)} hataVer={setHata} />}

      {donemler === null || (secili && (dersler === null || (bilgiler === null && !hata))) ? (
        <p className="text-sm text-slate-400">Yükleniyor…</p>
      ) : donemler.length === 0 ? (
        <>
          <div className="flex items-center gap-3">
            <UiGorsel ad="bos-liste" boyut={88} />
            <p className="text-sm text-slate-400">Henüz dönem yok. Aşağıdan ilk dönemini aç.</p>
          </div>
          <YeniDonem donemler={[]} secili={null} tamam={(id) => donemleriYukle(id)} hataVer={setHata} acik />
        </>
      ) : (
        <div className="space-y-3" data-denetim="bugun">
          {acikDersler.length > 0 && (
            <section className="cam-panel rounded-2xl p-4 space-y-3 border border-emerald-300/40" data-denetim="acik-ders">
              {acikDersler.map((d) => (
                <div key={d.id} className="space-y-2">
                  <h2 className="font-bold">
                    Açık ders: {d.ad}
                    {d.sube?.trim() && <span className="text-indigo-300"> · {d.sube.trim()}</span>}
                  </h2>
                  <SubeBaslat sube={d} ogrenciSayisi={d.students[0]?.count ?? 0} bilgi={bilgiler!.get(d.id)!} />
                </div>
              ))}
            </section>
          )}
          {gunun.length > 0 && (
            <section className="cam-panel rounded-2xl p-4 space-y-4 border border-turkuaz/40" data-denetim="gunun-dersleri">
              {gunun.map((g) => (
                <div key={g.id} className="space-y-2">
                  <h2 className="font-bold">
                    <span className="text-turkuaz">
                      {GUNLER[haftaninGunu(new Date()) - 1]} {g.saat}
                    </span>{' '}
                    · {subeAdi(g.ders)}
                  </h2>
                  <SubeBaslat sube={g.ders} ogrenciSayisi={g.ders.students[0]?.count ?? 0} bilgi={bilgiler!.get(g.id)!} />
                </div>
              ))}
            </section>
          )}
          {bilgiler && <HaftaBaglama key={secili} subeler={baglanacak} bilgiler={bilgiler} degisti={() => dersleriYukle(secili!)} />}
          {gruplar.length === 0 && <p className="text-sm text-slate-400">Bu dönemde henüz ders yok. Aşağıdan ekle ya da Araçlar bölümünden bir önceki dönemin yapısını kopyala.</p>}
          {asil.map(kart)}
          {hazirlik.length > 0 && (
            // Dönemde yalnız hazırlık varsa (yeni açılmış dönem) liste açık gelir
            <details key={`${secili}-${asil.length === 0}`} open={asil.length === 0} data-denetim="hazirlik-dersleri">
              <summary className="arac-satiri">
                <span>Hazırlık ({hazirlik.length})</span>
                <span className="min-w-0 flex-1 text-xs font-normal text-slate-400">Öğrencisi ve oturumu olmayan dersler. Sınıf listesi yüklenince yukarıya çıkar.</span>
              </summary>
              <div className="mt-3 space-y-3">{hazirlik.map(kart)}</div>
            </details>
          )}
        </div>
      )}

      <section aria-label="Serbest etkinlik" className="space-y-3 pt-3" data-denetim="serbest-etkinlik">
        <BolumBasligi ad="Serbest etkinlik" not="Yoklama alınmaz, öğrenciler kodla girer." />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(Object.keys(BOLUMLER) as EtkinlikBolumu[]).map((k) => (
            <Link key={k} to={`/panel/etkinlik/${k}`} className="cam-panel kart-hover relative overflow-hidden rounded-3xl p-4 pt-5 flex flex-col items-center text-center gap-2">
              <span className={`absolute inset-x-0 top-0 h-1.5 bg-linear-to-r ${ETKINLIK_KARTI[k].renk}`} aria-hidden />
              <UiGorsel ad={ETKINLIK_KARTI[k].gorsel} boyut={96} />
              <span className="text-xl font-extrabold">{BOLUMLER[k].ad}</span>
              <span className="text-xs leading-snug text-slate-300">{ETKINLIK_KARTI[k].not}</span>
            </Link>
          ))}
        </div>
      </section>

      {donem && dersler && (
        <section ref={yonetim} aria-label="Yönetim" className="space-y-3 pt-3 scroll-mt-28 sm:scroll-mt-16" data-denetim="yonetim">
          <BolumBasligi ad="Yönetim" not="Ders açma, soru paketleri ve ayarlar." />
          {bilgiler && <YedekHatirlatma kayitVar={yoklamaVar} />}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <YonetimKarti ad="Yeni ders ekle" not="Bu döneme ders ve şube aç" gorsel={<UiGorsel ad="rozet-yoklama" boyut={44} />} acik={acikBolum === 'yeni'} tikla={() => bolumAc('yeni')} />
            <Link to="/panel/soru-arsivi" className={YONETIM_KARTI} data-denetim="soru-arsivi">
              <UiGorsel ad="bos-liste" boyut={44} />
              <KartYazisi ad="Soru arşivi" not="Quiz ve Zapoot paketleri" />
              <span aria-hidden className="text-slate-400">→</span>
            </Link>
            {gruplar.length > 0 && <YonetimKarti ad="Hazırlık kontrolü" not="Ders öncesi bağlantı ve ses" gorsel={<UiGorsel ad="maskot-goz" boyut={44} />} acik={acikBolum === 'kontrol'} tikla={() => bolumAc('kontrol')} />}
            <YonetimKarti ad="Araçlar" not="Prova, dönem, notlar, yedek" gorsel={<AracCantasi />} acik={acikBolum === 'araclar'} tikla={() => bolumAc('araclar')} denetim="araclar-dugmesi" />
          </div>
          {acikBolum === 'yeni' && (
            <YeniDers
              donem={donem}
              icerikler={icerikler}
              tamam={() => {
                setBolum(undefined)
                dersleriYukle(donem.id)
                donemleriYukle(donem.id)
              }}
              hataVer={setHata}
            />
          )}
          {acikBolum === 'kontrol' && <HazirlikKontrolu dersler={dersler.map((d) => ({ id: d.id, ad: [d.ad, d.sube].filter(Boolean).join(' · ') }))} />}
          {acikBolum === 'araclar' && (
            // Açılan araç tam satıra yayılır, kapalı olanlar ikişerli durur
            <div className="grid sm:grid-cols-2 gap-3 items-start" data-denetim="araclar">
              <div className="sm:col-span-2">
                <HocaGorunumu />
              </div>
              {icerikler.length > 0 && <DemoSecici icerikler={icerikler} />}
              <YeniDonem donemler={donemler!} secili={secili} tamam={(id) => donemleriYukle(id)} hataVer={setHata} />
              <details className="open:sm:col-span-2">
                <summary className="arac-satiri">📓 Genel notlarım</summary>
                <div className="mt-3">
                  <NotDefteri baslik="Genel notlar" />
                </div>
              </details>
              <YedektenYukle donemler={donemler!} secili={secili} icerikler={icerikler} tamam={() => secili && dersleriYukle(secili)} />
              <div className="cam-panel rounded-2xl p-5 space-y-2 sm:col-span-2">
                <h2 className="font-bold">Dönem: {donem.ad}</h2>
                <DonemAraclari donem={donem} bosMu={dersler.length === 0} degisti={(yeniId) => donemleriYukle(yeniId ?? donem.id)} hataVer={setHata} />
              </div>
              <div className="sm:col-span-2">
                <HesapYedegi />
              </div>
              {kullanilmayan.length > 0 && (
                <section className="cam-panel rounded-2xl p-5 space-y-2 sm:col-span-2">
                  <h2 className="font-bold">Hiçbir dönemde dersi olmayan içerikler</h2>
                  <p className="text-sm text-slate-400">
                    Bu içeriklerin akışları ve sunumları duruyor. Yeni bir ders açarken "Ders içeriği" listesinden seçerek yeniden kullanabilir ya da silebilirsin.
                  </p>
                  <ul className="divide-y divide-white/5">
                    {kullanilmayan.map((i) => (
                      <li key={i.id} className="py-2 flex items-center gap-3 text-sm">
                        <span className="flex-1">{i.ad}</span>
                        <button className="tehlike-buton !py-1 !px-2 text-xs" onClick={() => icerigiSil(i)}>
                          Sil
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------

/** Başlangıç tarihi dönemin adındaki yıllarla tutmuyorsa sorar; önerilen tarihe tek dokunuşla geçilir. */
function TarihUyarisi({ donem, degisti, hataVer }: { donem: Donem; degisti: () => void; hataVer: (m: string | null) => void }) {
  const anahtar = `zapedu_donem_tarihi_dogru_${donem.id}_${donem.baslangic}`
  const [kabul, setKabul] = useState<string | null>(null)
  const metin = donemTarihUyarisi(donem.ad, donem.baslangic)
  const oneri = onerilenBaslangic(donem.ad)
  if (!metin || kabul === anahtar || oku(anahtar)) return null
  async function duzelt() {
    hataVer(null)
    try {
      await donemiDuzenle(donem.id, { baslangic: oneri! })
      degisti()
    } catch {
      hataVer('Dönem tarihi değiştirilemedi.')
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-amber-100 bg-amber-500/10 rounded-xl p-3" data-denetim="donem-tarihi">
      <span>{metin}</span>
      {oneri && (
        <button className="ikincil-buton !py-1 text-xs" onClick={duzelt}>
          {tarih(oneri)} yap
        </button>
      )}
      <button
        className="text-xs underline"
        onClick={() => {
          sakla(anahtar, '1')
          setKabul(anahtar)
        }}
      >
        Doğru, böyle kalsın
      </button>
    </div>
  )
}

/** Seçili dönemin adını ve başlangıç tarihini değiştirme, boşsa silme. */
function DonemAraclari({
  donem,
  bosMu,
  degisti,
  hataVer,
}: {
  donem: Donem
  bosMu: boolean
  degisti: (yeniId?: string) => void
  hataVer: (m: string | null) => void
}) {
  const [duzenle, setDuzenle] = useState(false)
  const [ad, setAd] = useState(donem.ad)
  const [bas, setBas] = useState(donem.baslangic.slice(0, 10))

  useEffect(() => {
    setAd(donem.ad)
    setBas(donem.baslangic.slice(0, 10))
    setDuzenle(false)
  }, [donem.id, donem.ad, donem.baslangic])

  async function kaydet(e: React.FormEvent) {
    e.preventDefault()
    hataVer(null)
    try {
      await donemiDuzenle(donem.id, { ad, baslangic: bas })
      setDuzenle(false)
      degisti()
    } catch {
      hataVer('Dönem kaydedilemedi. Aynı adda başka bir dönem olabilir.')
    }
  }

  async function sil() {
    if (!(await onayla({ baslik: `"${donem.ad}" dönemi silinsin mi?`, onayEtiketi: 'Dönemi sil', tehlike: true }))) return
    hataVer(null)
    try {
      await bosDonemiSil(donem.id)
      degisti('')
    } catch {
      hataVer('Dönem silinemedi.')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
      <span>Başlangıç: {new Date(donem.baslangic).toLocaleDateString('tr-TR')}</span>
      {duzenle ? (
        <form onSubmit={kaydet} className="flex flex-wrap items-center gap-2">
          <input autoFocus required maxLength={40} className="giris-kutusu !py-1.5 !w-56" aria-label="Dönem adı" value={ad} onChange={(e) => setAd(e.target.value)} />
          <input required type="date" aria-label="Dönemin başlangıç tarihi" className="giris-kutusu !py-1.5 !w-44" value={bas} onChange={(e) => setBas(e.target.value)} />
          {donemTarihUyarisi(ad, bas) && <span className="text-xs text-amber-200">{donemTarihUyarisi(ad, bas)}</span>}
          <button className="ikincil-buton !py-1.5">Kaydet</button>
          <button type="button" className="ikincil-buton !py-1.5" onClick={() => setDuzenle(false)}>
            Vazgeç
          </button>
        </form>
      ) : (
        <button className="underline hover:text-white" onClick={() => setDuzenle(true)}>
          Dönemin adını ve tarihini değiştir
        </button>
      )}
      {bosMu && (
        <button className="underline hover:text-rose-300" onClick={sil}>
          Boş dönemi sil
        </button>
      )}
    </div>
  )
}

/** Bir dersin dönemdeki şubeleri: her şube kendi sınıf listesi ve yoklamasıyla ayrı bir ders sayfasıdır. */
function DersKarti({
  subeler,
  donem,
  bilgiler,
  saatler,
  gunun,
  yapilan,
  degisti,
  hataVer,
}: {
  subeler: DersSatiri[]
  donem: Donem
  bilgiler: Map<string, BaslatmaBilgisi> | null
  saatler: Map<string, string | null> | null
  /** Bugün dersi olup düğmesi yukarıda duran şubeler ve saatleri */
  gunun: Map<string, string>
  /** Bugünkü dersi yapılmış şubeler */
  yapilan: Set<string>
  degisti: () => void
  hataVer: (m: string | null) => void
}) {
  const ilk = subeler[0]
  const [ekle, setEkle] = useState(false)
  const [saatAcik, setSaatAcik] = useState(false)
  const [yeni, setYeni] = useState('')
  const toplam = subeler.reduce((t, s) => t + (s.students[0]?.count ?? 0), 0)

  async function subeEkle(e: React.FormEvent) {
    e.preventDefault()
    hataVer(null)
    try {
      await subeleriAc({ donemId: donem.id, ad: ilk.ad, kod: ilk.kod, icerikId: ilk.subject_id, subeler: virguleBol(yeni) })
      setYeni('')
      setEkle(false)
      degisti()
    } catch {
      hataVer('Şube eklenemedi. Aynı adda başka bir şube olabilir.')
    }
  }

  return (
    <section className="cam-panel kart-hover rounded-3xl p-4 pt-5 space-y-3 relative overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1.5 bg-linear-to-r ${vurgu(ilk.subject_id)}`} aria-hidden />
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="min-w-0 grow basis-full sm:basis-0">
          {ilk.kod && <p className="text-xs font-mono text-indigo-300">{ilk.kod}</p>}
          <h2 className="text-xl font-extrabold">{ilk.ad}</h2>
          <p className="text-xs text-slate-400">
            {subeler.length > 1 || ilk.sube ? `${subeler.length} şube · ` : ''}
            {toplam} öğrenci
          </p>
        </div>
        <Link to={`/panel/plan/${donem.id}/${ilk.subject_id}`} className="ikincil-buton max-sm:!px-3">
          Hafta planı
        </Link>
        {saatler && (
          <button className="ikincil-buton max-sm:!px-3" aria-expanded={saatAcik} onClick={() => setSaatAcik(!saatAcik)}>
            Ders saatleri
          </button>
        )}
        <button className="ikincil-buton max-sm:!px-3" onClick={() => setEkle(!ekle)}>
          + Şube
        </button>
      </div>
      {saatAcik && saatler && (
        <DersSaatleri
          subeler={subeler.map((s) => ({ id: s.id, etiket: subeEtiketi(s.sube, subeler.length) }))}
          saatler={saatler}
          bilgiler={bilgiler}
          kapat={() => setSaatAcik(false)}
          kaydedildi={() => {
            setSaatAcik(false)
            degisti()
          }}
        />
      )}

      <ul className="grid gap-2.5 sm:grid-cols-2">
        {subeler.map((s, si) => (
          <li key={s.id} className="rounded-xl bg-zemin/80 border border-white/10 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <Link to={`/panel/ders/${s.id}`} className="flex-1 flex justify-between items-baseline text-sm hover:text-turkuaz transition-colors">
                <strong>{subeEtiketi(s.sube, subeler.length)}</strong>
                <span className="font-mono text-xs text-slate-400 text-right">
                  {saatler?.get(s.id) && `${saatMetni(saatleriCoz(saatler.get(s.id)))} · `}
                  {s.students[0]?.count ?? 0} öğrenci
                </span>
              </Link>
              {subeler.length > 1 && (
                <span className="flex gap-1">
                  <button type="button" aria-label={`${subeEtiketi(s.sube, subeler.length)} şubesini yukarı al`} disabled={si === 0} className="text-xs px-1.5 rounded bg-white/5 disabled:opacity-30" onClick={async () => { try { await subeYerDegistir(subeler, si, si - 1); degisti() } catch { hataVer('Sıra kaydedilemedi.') } }}>↑</button>
                  <button type="button" aria-label={`${subeEtiketi(s.sube, subeler.length)} şubesini aşağı al`} disabled={si === subeler.length - 1} className="text-xs px-1.5 rounded bg-white/5 disabled:opacity-30" onClick={async () => { try { await subeYerDegistir(subeler, si, si + 1); degisti() } catch { hataVer('Sıra kaydedilemedi.') } }}>↓</button>
                </span>
              )}
            </div>
            {bilgiler?.get(s.id)?.acik && <p className="text-xs font-bold text-emerald-300">● Ders açık, düğmesi yukarıda</p>}
            {gunun.has(s.id) && <p className="text-xs font-bold text-turkuaz">● Bugün {gunun.get(s.id)}, düğmesi yukarıda</p>}
            {yapilan.has(s.id) && <p className="text-xs text-emerald-300">✓ Bugünkü ders yapıldı</p>}
            {bilgiler?.get(s.id) && !bilgiler.get(s.id)!.acik && !gunun.has(s.id) && <SubeBaslat sube={s} ogrenciSayisi={s.students[0]?.count ?? 0} bilgi={bilgiler.get(s.id)!} />}
          </li>
        ))}
      </ul>

      {ekle && (
        <form onSubmit={subeEkle} className="flex flex-wrap gap-2 items-center">
          <input
            autoFocus
            required
            maxLength={120}
            className="giris-kutusu !w-72"
            placeholder="Şube adı ya da virgülle birden çok: A, B, C"
            value={yeni}
            onChange={(e) => setYeni(e.target.value)}
          />
          <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold">Şube aç</button>
          <button type="button" className="ikincil-buton" onClick={() => setEkle(false)}>
            Vazgeç
          </button>
        </form>
      )}
    </section>
  )
}

/** Dönemde yeni ders: yeni içerikle ya da önceden hazırlanmış bir içerikle; şubeleri tek seferde açar. */
function YeniDers({
  donem,
  icerikler,
  tamam,
  hataVer,
}: {
  donem: Donem
  icerikler: Icerik[]
  tamam: () => void
  hataVer: (m: string | null) => void
}) {
  const [form, setForm] = useState({ ad: '', kod: '', subeler: '', icerik: '' })
  const [kaydediliyor, setKaydediliyor] = useState(false)

  async function ekle(e: React.FormEvent) {
    e.preventDefault()
    setKaydediliyor(true)
    hataVer(null)
    try {
      await subeleriAc({ donemId: donem.id, ad: form.ad, kod: form.kod, icerikId: form.icerik || null, subeler: virguleBol(form.subeler) })
      setForm({ ad: '', kod: '', subeler: '', icerik: '' })
      tamam()
    } catch {
      hataVer('Ders kaydedilemedi. Bu içeriğin aynı adlı şubesi bu dönemde zaten olabilir.')
    }
    setKaydediliyor(false)
  }

  return (
    <form onSubmit={ekle} className="cam-panel rounded-2xl p-5 space-y-3">
      <h2 className="font-bold">{donem.ad} dönemine ders ekle</h2>
      {icerikler.length > 0 && (
        <label className="block space-y-1">
          <span className="text-sm text-slate-300">Ders içeriği</span>
          <select
            className="giris-kutusu"
            value={form.icerik}
            onChange={(e) => {
              const ic = icerikler.find((i) => i.id === e.target.value)
              setForm({ ...form, icerik: e.target.value, ad: ic && !form.ad ? ic.ad : form.ad })
            }}
          >
            <option value="">Yeni içerik (akışlar ve sunumlar sıfırdan)</option>
            {icerikler.map((i) => (
              <option key={i.id} value={i.id}>
                {i.ad} içeriğini kullan (önceki dönemlerin akışları, sunumları ve soruları)
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <input
          required
          maxLength={200}
          className="giris-kutusu"
          placeholder="Ders adı (ör. Din Felsefesi)"
          value={form.ad}
          onChange={(e) => setForm({ ...form, ad: e.target.value })}
        />
        <input
          maxLength={40}
          className="giris-kutusu"
          placeholder="Kod (isteğe bağlı)"
          value={form.kod}
          onChange={(e) => setForm({ ...form, kod: e.target.value })}
        />
      </div>
      <input
        maxLength={300}
        className="giris-kutusu"
        placeholder="Şubeler: A, B, C (boş bırakırsan şubesiz tek ders açılır)"
        value={form.subeler}
        onChange={(e) => setForm({ ...form, subeler: e.target.value })}
      />
      <p className="text-xs text-slate-400">Her şubenin sınıf listesi, oturumları ve yoklaması ayrıdır; akışlar, sunumlar ve sorular şubeler arasında ortaktır.</p>
      <button disabled={kaydediliyor} className="parlak-buton rounded-xl px-5 py-2.5 font-bold disabled:opacity-60">
        Dersi ekle
      </button>
    </form>
  )
}

/** Yeni dönem planla: istersen bir önceki dönemin ders ve şube yapısını (boş listelerle) kopyalar. */
function YeniDonem({
  donemler,
  secili,
  tamam,
  hataVer,
  acik: baslangicta = false,
}: {
  donemler: Donem[]
  secili: string | null
  tamam: (yeniId: string) => void
  hataVer: (m: string | null) => void
  acik?: boolean
}) {
  const [acik, setAcik] = useState(baslangicta)
  const [ad, setAd] = useState('')
  const [baslangic, setBaslangic] = useState(() => new Date().toISOString().slice(0, 10))
  const [kaynak, setKaynak] = useState<string>(secili ?? '')
  const [mesgul, setMesgul] = useState(false)

  // Hoca tarihe dokunmadıysa ada göre önerilir: "Bahar" Şubat ortası, "Güz" Eylül sonu
  const [tarihElle, setTarihElle] = useState(false)
  useEffect(() => setKaynak(secili ?? ''), [secili])
  function adYaz(yeni: string) {
    setAd(yeni)
    const oneri = onerilenBaslangic(yeni)
    if (oneri && !tarihElle) setBaslangic(oneri)
  }

  async function planla(e: React.FormEvent) {
    e.preventDefault()
    setMesgul(true)
    hataVer(null)
    try {
      const id = await donemiPlanla(ad, baslangic, kaynak || null)
      setAd('')
      setTarihElle(false)
      setAcik(false)
      tamam(id)
    } catch {
      hataVer('Dönem açılamadı. Aynı adda başka bir dönem olabilir.')
    }
    setMesgul(false)
  }

  if (!acik)
    return (
      <button className="arac-satiri" onClick={() => setAcik(true)}>
        + Yeni dönem planla
      </button>
    )

  return (
    <form onSubmit={planla} className="cam-panel rounded-2xl p-5 space-y-3 sm:col-span-2">
      <h2 className="font-bold">Yeni dönem planla</h2>
      <p className="text-sm text-slate-400">
        Gelecek dönemleri önceden açabilirsin. İçerik (akışlar, sunumlar, sorular) zaten ortaktır; dönemi bir öncekinin ders ve şube
        yapısıyla başlatırsan yalnızca sınıf listeleri boş başlar.
      </p>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <input
          required
          autoFocus
          maxLength={40}
          className="giris-kutusu"
          placeholder="Dönem adı (ör. 2027-2028 Güz)"
          value={ad}
          onChange={(e) => adYaz(e.target.value)}
        />
        <input
          required
          type="date"
          aria-label="Başlangıç tarihi"
          className="giris-kutusu"
          value={baslangic}
          onChange={(e) => {
            setTarihElle(true)
            setBaslangic(e.target.value)
          }}
        />
      </div>
      {donemTarihUyarisi(ad, baslangic) && <p className="text-sm text-amber-200">{donemTarihUyarisi(ad, baslangic)}</p>}
      {donemler.length > 0 && (
        <label className="block space-y-1">
          <span className="text-sm text-slate-300">Ders ve şube yapısı</span>
          <select className="giris-kutusu" value={kaynak} onChange={(e) => setKaynak(e.target.value)}>
            <option value="">Boş dönem aç</option>
            {donemler.map((d) => (
              <option key={d.id} value={d.id}>
                {d.ad} dönemindeki ders ve şubeleri kopyala
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="flex gap-2">
        <button disabled={mesgul} className="parlak-buton rounded-xl px-5 py-2.5 font-bold disabled:opacity-60">
          Dönemi aç
        </button>
        <button type="button" className="ikincil-buton" onClick={() => setAcik(false)}>
          Vazgeç
        </button>
      </div>
    </form>
  )
}
