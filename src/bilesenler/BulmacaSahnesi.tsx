import { useEffect, useMemo, useRef, useState } from 'react'
import { bulmacaKarnesi, hedef, hucreleri, kelimeSonucu, sinifBuldu, type BulmacaKisisi, type KarneSatiri, type KelimeSonucu, type Yer } from '../lib/bulmaca'
import { bulmacaKisileri } from '../lib/bulmacaAc'
import { sesCal } from '../lib/ses'
import { supabase } from '../lib/supabase'
import type { Adim, DersDurumu } from '../lib/tipler'
import { useKalanSaniye } from './Etkinlik'
import Halka from './Halka'
import Konfeti from './Konfeti'

const YOKLAMA = 2000

/**
 * Perdede kare bulmaca: ızgara, sıradaki ipucu ve sınıfın durumu. Bilenler çoğaldıkça kelimenin harfleri açılır; dersteki
 * telefonların yarısı bilince ya da süre dolunca kelime tamamlanır. Bilenlerin adı bilme sırasıyla yazılır; yanlış yazanın adı
 * perdeye çıkmaz (hoca ders sonunda oturum sayfasında görür).
 */
export default function BulmacaSahnesi({
  oturumId,
  adimlar,
  sira,
  acik,
  durakladi,
  cevrimici,
  kelimeyiAc,
  ileri,
  don,
  donYazisi,
}: {
  oturumId: string
  adimlar: Adim[]
  /** Açık kelimenin sırası */
  sira: number
  /** Cevap toplanıyor mu */
  acik: boolean
  durakladi: boolean
  cevrimici: number
  kelimeyiAc: () => void
  ileri: () => void
  don: () => void
  donYazisi: string
}) {
  const kelimeler = useMemo(() => adimlar.map((a) => a.ayar.bulmaca as Yer), [adimlar])
  const [sonuclar, setSonuclar] = useState<Map<string, KelimeSonucu>>(new Map())
  const [kisiler, setKisiler] = useState<BulmacaKisisi[]>([])
  const [kalanMs, setKalanMs] = useState<{ adim: string; ms: number | null } | null>(null)
  const aktifId = adimlar[sira].id
  const k = kelimeler[sira]

  useEffect(() => {
    let iptal = false
    const bak = async () => {
      const [{ data }, { data: d }, kisi] = await Promise.all([
        supabase.from('contributions').select('step_id, kisi, metin').eq('session_id', oturumId).in('step_id', adimlar.map((a) => a.id)).order('id').limit(5000),
        supabase.rpc('ders_durumu', { p_session: oturumId }),
        bulmacaKisileri(oturumId),
      ])
      if (iptal) return
      if (kisi) setKisiler(kisi)
      if (data) {
        const satirlar = data as { step_id: string; kisi: string; metin: string }[]
        setSonuclar(new Map(adimlar.map((a, i) => [a.id, kelimeSonucu(kelimeler[i].kelime, satirlar.filter((s) => s.step_id === a.id))])))
      }
      const adim = (d as DersDurumu | null)?.adim
      if (adim) setKalanMs({ adim: adim.id, ms: adim.kalan_ms ?? null })
    }
    void bak()
    const t = acik ? setInterval(() => void bak(), YOKLAMA) : undefined
    return () => {
      iptal = true
      clearInterval(t)
    }
  }, [oturumId, adimlar, kelimeler, acik, aktifId])

  const karne = useMemo(() => bulmacaKarnesi(adimlar.map((a, i) => ({ id: a.id, kelime: kelimeler[i].kelime })), kisiler), [adimlar, kelimeler, kisiler])
  const bilenler = karne.kelimeler[sira].bilenler
  const s = sonuclar.get(aktifId) ?? { yazan: 0, bilen: 0 }
  const gerekli = hedef(cevrimici, s.yazan)
  const kalan = useKalanSaniye(acik && kalanMs?.adim === aktifId ? kalanMs.ms : null, aktifId, durakladi)

  // Yarısı bildi ya da süre doldu: kelime kendiliğinden açılır (bir kelime için bir kez)
  const acilan = useRef<string | null>(null)
  const yarisiBildi = s.bilen > 0 && s.bilen >= gerekli && (cevrimici > 1 || s.yazan > 1)
  useEffect(() => {
    if (!acik || durakladi || acilan.current === aktifId || !(yarisiBildi || kalan === 0)) return
    const t = setTimeout(() => {
      acilan.current = aktifId
      kelimeyiAc()
    }, 1200)
    return () => clearTimeout(t)
  }, [acik, durakladi, aktifId, yarisiBildi, kalan, kelimeyiAc])
  const ilk = useRef(true)
  useEffect(() => {
    if (ilk.current) return void (ilk.current = false)
    if (!acik) sesCal('dogru')
  }, [acik])

  // Görünen harfler: biten kelimeler, bir de açık kelimede bilen oranı kadar harf
  const gorunen = useMemo(() => {
    const m = new Map<string, { harf: string; tur: 'sinif' | 'sure' | 'ipucu' }>()
    kelimeler.forEach((w, i) => {
      const bitti = i < sira || (i === sira && !acik)
      const kac = bitti ? w.kelime.length : i === sira ? Math.min(w.kelime.length - 1, Math.floor((w.kelime.length * s.bilen) / gerekli)) : 0
      const tur = bitti ? (sinifBuldu(sonuclar.get(adimlar[i].id)) ? 'sinif' : 'sure') : 'ipucu'
      hucreleri(w)
        .slice(0, kac)
        .forEach((h) => {
          const a = `${h.x},${h.y}`
          if (!m.has(a) || tur === 'sinif') m.set(a, { harf: h.harf, tur })
        })
    })
    return m
  }, [kelimeler, adimlar, sira, acik, s.bilen, gerekli, sonuclar])

  const kutular = useMemo(() => {
    const m = new Map<string, { x: number; y: number; no: number | null }>()
    for (const w of kelimeler) for (const h of hucreleri(w)) if (!m.has(`${h.x},${h.y}`)) m.set(`${h.x},${h.y}`, { x: h.x, y: h.y, no: null })
    for (const w of kelimeler) m.get(`${w.x},${w.y}`)!.no = w.no
    return [...m.values()]
  }, [kelimeler])
  const en = Math.max(...kutular.map((h) => h.x)) + 1
  const boy = Math.max(...kutular.map((h) => h.y)) + 1
  const vurgu = new Set(hucreleri(k).map((h) => `${h.x},${h.y}`))
  const son = sira === kelimeler.length - 1
  const bitti = son && !acik
  const bulunan = adimlar.filter((a, i) => (i < sira || !acik) && i <= sira && sinifBuldu(sonuclar.get(a.id))).length

  return (
    <main className="min-h-full p-4 lg:p-6 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] items-center max-w-[1700px] mx-auto w-full" data-denetim="bulmaca-sahnesi">
      {bitti && bulunan * 2 >= kelimeler.length && <Konfeti />}
      <svg viewBox={`0 0 ${en} ${boy}`} className="w-full max-h-[78dvh] min-w-0" role="img" aria-label={`Kare bulmaca, ${kelimeler.length} kelime`} data-denetim="bulmaca-izgara">
        {kutular.map((h) => {
          const a = `${h.x},${h.y}`
          const g = gorunen.get(a)
          const aktif = vurgu.has(a) && !bitti
          return (
            <g key={a} transform={`translate(${h.x} ${h.y})`}>
              <rect
                x={0.04}
                y={0.04}
                width={0.92}
                height={0.92}
                rx={0.13}
                className={`transition-[fill] duration-500 ${g?.tur === 'sinif' ? 'fill-emerald-300' : g?.tur === 'sure' ? 'fill-amber-200' : aktif ? 'fill-white' : 'fill-slate-300'}`}
                stroke={aktif ? '#ff4d9d' : 'none'}
                strokeWidth={0.07}
              />
              {h.no !== null && (
                <text x={0.11} y={0.31} fontSize={0.25} fontWeight={700} className="fill-slate-700">
                  {h.no}
                </text>
              )}
              {g && (
                <text x={0.53} y={0.79} fontSize={0.62} fontWeight={800} textAnchor="middle" className="fill-slate-950 bulmaca-harf">
                  {g.harf}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <section className="cam-panel rounded-3xl p-5 lg:p-7 space-y-5 min-w-0" data-denetim="icerik">
        {bitti ? (
          <>
            <p className="text-sm font-bold text-amber-300">🧩 Bulmaca tamamlandı</p>
            <h1 className="text-4xl lg:text-6xl font-extrabold" data-denetim="bulmaca-skor">
              {bulunan} / {kelimeler.length}
            </h1>
            <p className="text-xl lg:text-2xl font-bold">kelimeyi sınıf buldu</p>
            {karne.katilan > 0 ? <Siralama satirlar={karne.kisiler} katilan={karne.katilan} toplam={kelimeler.length} /> : <Aciklama kelime={k} s={s} />}
            <button className="parlak-buton rounded-xl px-6 py-3 font-bold" onClick={don}>
              {donYazisi}
            </button>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <p className="text-base lg:text-lg font-bold text-amber-300">
                {k.no} {k.yatay ? 'soldan sağa →' : 'yukarıdan aşağı ↓'}
                <span className="block text-sm text-slate-300">
                  {k.kelime.length} harf · kelime {sira + 1} / {kelimeler.length}
                </span>
              </p>
              {acik && kalan !== null && <Halka oran={kalan / (adimlar[sira].ayar.sure_sn ?? 45)} etiket={kalan} boyut={84} />}
            </div>
            <h1 className={`${k.ipucu.length > 110 ? 'text-2xl lg:text-3xl' : 'text-3xl lg:text-4xl'} font-extrabold leading-snug break-words`} data-denetim="bulmaca-ipucu">
              {k.ipucu}
            </h1>
            {acik ? (
              <>
                <div>
                  <p className="text-lg font-bold tabular-nums" data-denetim="bulmaca-durum">
                    {s.bilen} telefon bildi · {s.yazan} yazdı
                  </p>
                  <span className="mt-2 block h-3 overflow-hidden rounded-full bg-white/15">
                    <span className="block h-full rounded-full bg-emerald-400 transition-[width] duration-700" style={{ width: `${Math.min(100, (100 * s.bilen) / gerekli)}%` }} />
                  </span>
                  <p className="mt-2 text-sm text-slate-300">Telefonların yarısı bilince kelime açılır. Bilenler arttıkça harfler belirir.</p>
                </div>
                <Bilenler adlar={bilenler} />
                <button className="ikincil-buton" onClick={kelimeyiAc}>
                  Kelimeyi aç
                </button>
              </>
            ) : (
              <>
                <Aciklama kelime={k} s={s} />
                <Bilenler adlar={bilenler} />
                <button className="parlak-buton rounded-xl px-6 py-3 font-bold" onClick={ileri}>
                  Sonraki kelime ▶
                </button>
              </>
            )}
          </>
        )}
      </section>
    </main>
  )
}

function Aciklama({ kelime, s }: { kelime: Yer; s: KelimeSonucu }) {
  return (
    <p className="text-lg text-slate-200" data-denetim="bulmaca-cevap">
      <b className="block text-3xl lg:text-4xl font-extrabold tracking-wide text-white break-words">{kelime.kelime}</b>
      {s.yazan === 0 ? 'Cevap gelmedi' : `${s.yazan} telefondan ${s.bilen} doğru`}
    </p>
  )
}

const EN_COK_AD = 12
/** Bilenler, bilme sırasıyla; ilk üçü madalyalı */
function Bilenler({ adlar }: { adlar: string[] }) {
  if (adlar.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Bilenler" data-denetim="bulmaca-bilenler">
      {adlar.slice(0, EN_COK_AD).map((ad, i) => (
        <li key={`${ad}-${i}`} className="girdi max-w-full truncate rounded-full bg-emerald-400/20 border border-emerald-300/50 px-3 py-1 text-base font-bold">
          {['🥇 ', '🥈 ', '🥉 '][i]}
          {ad}
        </li>
      ))}
      {adlar.length > EN_COK_AD && <li className="px-2 py-1 text-base text-slate-300">+{adlar.length - EN_COK_AD} kişi</li>}
    </ul>
  )
}

/** Bitişte en çok kelime bilen altı kişi. Hiç bilemeyenler yazılmaz. */
function Siralama({ satirlar, katilan, toplam }: { satirlar: KarneSatiri[]; katilan: number; toplam: number }) {
  const ilk = satirlar.filter((s) => s.bilinen > 0).slice(0, 6)
  return (
    <div className="space-y-2" data-denetim="bulmaca-siralama">
      <ol className="space-y-1.5">
        {ilk.map((s, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-1.5">
            <span className="w-7 text-center text-lg font-bold">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
            <span className="min-w-0 flex-1 truncate text-lg font-bold">{s.ad}</span>
            <span className="tabular-nums text-lg font-extrabold text-emerald-300">
              {s.bilinen} / {toplam}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-slate-300">
        {satirlar.length} kişiden {katilan} kişi yazdı.
      </p>
    </div>
  )
}
