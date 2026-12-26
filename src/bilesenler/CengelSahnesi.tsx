import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { hucreleri, type Izgara } from '../lib/bulmaca'
import { CENGEL_KANALI, cengelDogruMu, cengelDurumuKur, cengelSiralama, cengelTakimSiralamasi, cengelTakimi, rastgeleKapaliHucre, type CengelCozum } from '../lib/cengel'
import { sesCal } from '../lib/ses'
import { supabase } from '../lib/supabase'
import { takimBilgisi } from '../lib/takim'
import Halka from './Halka'
import Konfeti from './Konfeti'

/**
 * Perdede serbest çengel bulmaca: bütün ızgara ve numaralı ipuçları baştan açıktır. Öğrenciler telefonlarından istedikleri
 * numaralı kelimeyi seçip çözer; bir kelime çözülünce harfleri anında tahtaya oturur ve kesişen kelimelerde herkese açılır.
 * Takımlı modda (takimSayisi >= 2) çözülen kelimeler takımın rengiyle boyanır ve takım sıralaması canlı tutulur.
 */
export default function CengelSahnesi({
  oturumId,
  adimId,
  izgara,
  sureSn,
  takimSayisi = 0,
  durakladi,
  don,
  donYazisi,
}: {
  oturumId: string
  adimId: string
  izgara: Izgara
  sureSn: number
  takimSayisi?: number
  durakladi: boolean
  don: () => void
  donYazisi: string
}) {
  const [cozulenler, setCozulenler] = useState<Map<number, CengelCozum>>(() => new Map())
  const [ipucuHarfleri, setIpucuHarfleri] = useState<Map<string, string>>(() => new Map())
  const [bitti, setBitti] = useState(false)
  const [seciliIdx, setSeciliIdx] = useState<number | null>(null)
  const [kalanSn, setKalanSn] = useState(sureSn)
  const [sonCozum, setSonCozum] = useState<{ no: number; kelime: string; kisi: string; takim: number | null } | null>(null)
  const kanalRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const takimli = takimSayisi >= 2

  const durum = useMemo(
    () => cengelDurumuKur(adimId, izgara, cozulenler, ipucuHarfleri, bitti, kalanSn, takimSayisi),
    [adimId, izgara, cozulenler, ipucuHarfleri, bitti, kalanSn, takimSayisi],
  )
  const durumRef = useRef(durum)
  durumRef.current = durum

  const yayinla = useCallback(() => {
    void kanalRef.current?.send({ type: 'broadcast', event: 'durum', payload: durumRef.current })
  }, [])

  // Geri sayım: süre dolunca tahta kendiliğinden tamamlanır
  useEffect(() => {
    if (bitti || durakladi) return
    const t = setInterval(() => {
      setKalanSn((s) => {
        if (s <= 1) {
          setBitti(true)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [bitti, durakladi])

  // Bütün kelimeler çözülünce otomatik bitir
  useEffect(() => {
    if (!bitti && cozulenler.size >= izgara.kelimeler.length && izgara.kelimeler.length > 0) {
      setBitti(true)
      sesCal('dogru')
    }
  }, [bitti, cozulenler.size, izgara.kelimeler.length])

  // Durum değiştikçe telefonlara hemen yayınla
  useEffect(() => {
    yayinla()
  }, [durum, yayinla])

  // Realtime Broadcast kanalı: telefonlar "istek" ile tahtayı alır, "coz" ile kelime çözer
  useEffect(() => {
    const k = supabase
      .channel(CENGEL_KANALI(oturumId))
      .on('broadcast', { event: 'istek' }, () => yayinla())
      .on('broadcast', { event: 'coz' }, ({ payload }) => {
        const p = payload as { idx?: number; kelime?: string; kisi?: string; cihaz?: string } | null
        if (!p || typeof p.idx !== 'number' || typeof p.kelime !== 'string') return
        const hedef = izgara.kelimeler[p.idx]
        if (!hedef || !cengelDogruMu(hedef.kelime, p.kelime)) return
        setCozulenler((once) => {
          if (once.has(p.idx!)) return once
          const yeni = new Map(once)
          const ad = (p.kisi ?? '').trim() || 'Öğrenci'
          const cihaz = p.cihaz || ad
          const takim = takimli ? cengelTakimi(cihaz, takimSayisi) : null
          yeni.set(p.idx!, { kisi: ad, cihaz, z: Date.now(), takim })
          setSonCozum({ no: hedef.no, kelime: hedef.kelime, kisi: ad, takim })
          sesCal('dogru')
          return yeni
        })
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') yayinla()
      })
    kanalRef.current = k
    const nabiz = setInterval(() => yayinla(), 4000)
    return () => {
      clearInterval(nabiz)
      kanalRef.current = null
      void supabase.removeChannel(k)
    }
  }, [oturumId, izgara, takimli, takimSayisi, yayinla])

  function harfAc() {
    if (bitti) return
    const h = rastgeleKapaliHucre(izgara, durum.acikHarfler)
    if (!h) return
    setIpucuHarfleri((once) => {
      const yeni = new Map(once)
      yeni.set(h.anahtar, h.harf)
      return yeni
    })
  }

  const kutular = useMemo(() => {
    const m = new Map<string, { x: number; y: number; no: number | null; idxler: number[] }>()
    izgara.kelimeler.forEach((w, idx) => {
      for (const h of hucreleri(w)) {
        const a = `${h.x},${h.y}`
        const mevcut = m.get(a)
        if (mevcut) mevcut.idxler.push(idx)
        else m.set(a, { x: h.x, y: h.y, no: null, idxler: [idx] })
      }
    })
    izgara.kelimeler.forEach((w) => {
      m.get(`${w.x},${w.y}`)!.no = w.no
    })
    return [...m.values()]
  }, [izgara])

  const siralama = useMemo(() => cengelSiralama(cozulenler), [cozulenler])
  const takimSirasi = useMemo(() => cengelTakimSiralamasi(cozulenler, takimSayisi), [cozulenler, takimSayisi])
  const yataylar = useMemo(() => durum.kelimeler.filter((k) => k.yatay).sort((a, b) => a.no - b.no), [durum.kelimeler])
  const dikeyler = useMemo(() => durum.kelimeler.filter((k) => !k.yatay).sort((a, b) => a.no - b.no), [durum.kelimeler])
  const vurgu = useMemo(() => (seciliIdx === null ? new Set<string>() : new Set(hucreleri(izgara.kelimeler[seciliIdx]).map((h) => `${h.x},${h.y}`))), [seciliIdx, izgara])
  const hucreTakimi = useMemo(() => {
    const m = new Map<string, number | null>()
    for (const [idx, c] of cozulenler) for (const h of hucreleri(izgara.kelimeler[idx])) m.set(`${h.x},${h.y}`, c.takim ?? null)
    return m
  }, [cozulenler, izgara])

  const dk = Math.floor(kalanSn / 60)
  const sn = kalanSn % 60
  const sureYazisi = `${dk}:${String(sn).padStart(2, '0')}`
  const kazananTakim = takimli && takimSirasi[0]?.sayi > 0 ? takimBilgisi(takimSirasi[0].takim) : null

  return (
    <main className="min-h-full p-4 lg:p-6 grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] items-start max-w-[1750px] mx-auto w-full" data-denetim="cengel-sahnesi">
      {bitti && cozulenler.size * 2 >= izgara.kelimeler.length && <Konfeti />}
      <div className="space-y-3 min-w-0">
        <svg viewBox={`0 0 ${izgara.en} ${izgara.boy}`} className="w-full max-h-[76dvh] min-w-0" role="img" aria-label={`Serbest çengel bulmaca, ${izgara.kelimeler.length} kelime`} data-denetim="cengel-izgara">
          {kutular.map((h) => {
            const a = `${h.x},${h.y}`
            const harf = durum.acikHarfler[a]
            const sinifCozdu = hucreTakimi.has(a)
            const tNo = hucreTakimi.get(a) ?? null
            const ipucuAcildi = !sinifCozdu && ipucuHarfleri.has(a)
            const aktif = vurgu.has(a) && !bitti
            const ozelDolgu = sinifCozdu && tNo ? takimBilgisi(tNo).hex : undefined
            return (
              <g
                key={a}
                transform={`translate(${h.x} ${h.y})`}
                className="cursor-pointer"
                onClick={() => setSeciliIdx((once) => (once === h.idxler[0] && h.idxler.length > 1 ? h.idxler[1] : h.idxler[0]))}
              >
                <rect
                  x={0.04}
                  y={0.04}
                  width={0.92}
                  height={0.92}
                  rx={0.13}
                  style={ozelDolgu ? { fill: ozelDolgu } : undefined}
                  className={`transition-[fill] duration-500 ${ozelDolgu ? '' : sinifCozdu ? 'fill-emerald-300' : ipucuAcildi ? 'fill-sky-200' : bitti && harf ? 'fill-amber-200' : aktif ? 'fill-white' : 'fill-slate-200'}`}
                  stroke={aktif ? '#ff4d9d' : 'none'}
                  strokeWidth={0.07}
                />
                {h.no !== null && (
                  <text x={0.11} y={0.31} fontSize={0.24} fontWeight={700} className={ozelDolgu ? 'fill-white/90' : 'fill-slate-700'}>
                    {h.no}
                  </text>
                )}
                {harf && (
                  <text x={0.53} y={0.79} fontSize={0.62} fontWeight={800} textAnchor="middle" className={`${ozelDolgu ? 'fill-white' : 'fill-slate-950'} bulmaca-harf`}>
                    {harf}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {sonCozum && !bitti && (
          <p className="text-center text-sm lg:text-base font-bold text-emerald-300 girdi" data-denetim="cengel-son">
            ✓ {sonCozum.no}. kelime ({sonCozum.kelime}) · {sonCozum.takim ? `${takimBilgisi(sonCozum.takim).emoji} ${takimBilgisi(sonCozum.takim).ad} (${sonCozum.kisi})` : sonCozum.kisi} çözdü!
          </p>
        )}
      </div>

      <section className="cam-panel rounded-3xl p-5 space-y-4 min-w-0 max-h-[82dvh] flex flex-col" data-denetim="icerik">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-amber-300">
              {takimli ? `🏆 Takımlı çengel bulmaca (${takimSayisi} takım)` : '🗂️ Serbest çengel bulmaca'}
            </p>
            <h1 className="text-2xl lg:text-3xl font-extrabold tabular-nums" data-denetim="cengel-skor">
              {cozulenler.size} / {izgara.kelimeler.length} kelime
            </h1>
          </div>
          {!bitti && <Halka oran={kalanSn / Math.max(1, sureSn)} etiket={sureYazisi} boyut={80} />}
        </div>

        {takimli && (
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${takimSayisi}, minmax(0, 1fr))` }} data-denetim="cengel-takimlar">
            {takimSirasi.map((t, i) => {
              const info = takimBilgisi(t.takim)
              return (
                <div key={t.takim} className={`rounded-2xl bg-gradient-to-br ${info.renk} p-2.5 text-white text-center shadow`}>
                  <div className="text-xs font-bold truncate">
                    {bitti && i === 0 && t.sayi > 0 ? '🏆 ' : ''}
                    {info.emoji} {info.ad}
                  </div>
                  <div className="text-2xl font-extrabold tabular-nums leading-tight">{t.sayi}</div>
                </div>
              )
            })}
          </div>
        )}

        {bitti ? (
          <div className="space-y-4 overflow-y-auto pr-1">
            <p className="text-lg font-bold text-slate-200">
              {kazananTakim
                ? `Kazanan: ${kazananTakim.emoji} ${kazananTakim.ad} Takımı (${takimSirasi[0].sayi} kelime)!`
                : cozulenler.size === izgara.kelimeler.length
                  ? 'Tahtanın tamamı çözüldü!'
                  : `Süre doldu; sınıf ${cozulenler.size} kelimeyi çözdü.`}
            </p>
            {siralama.length > 0 && (
              <ol className="space-y-1.5" data-denetim="cengel-siralama">
                {siralama.slice(0, 8).map((s, i) => (
                  <li key={s.cihaz} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-1.5">
                    <span className="w-7 text-center text-lg font-bold">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-base font-bold">
                      {s.takim ? `${takimBilgisi(s.takim).emoji} ` : ''}
                      {s.ad}
                    </span>
                    <span className="tabular-nums text-base font-extrabold text-emerald-300">{s.sayi} kelime</span>
                  </li>
                ))}
              </ol>
            )}
            <button className="parlak-buton rounded-xl px-6 py-3 font-bold" onClick={don}>
              {donYazisi}
            </button>
          </div>
        ) : (
          <>
            {!takimli && siralama.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="En çok çözenler">
                {siralama.slice(0, 5).map((s, i) => (
                  <li key={s.cihaz} className="rounded-full bg-emerald-400/20 border border-emerald-300/40 px-3 py-0.5 text-xs font-bold">
                    {['🥇 ', '🥈 ', '🥉 '][i]}
                    {s.ad} ({s.sayi})
                  </li>
                ))}
              </ul>
            )}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1 text-sm">
              <IpucuGrubu baslik="Soldan sağa →" liste={yataylar} secili={seciliIdx} sec={setSeciliIdx} />
              <IpucuGrubu baslik="Yukarıdan aşağı ↓" liste={dikeyler} secili={seciliIdx} sec={setSeciliIdx} />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
              <button className="ikincil-buton !py-1.5 text-sm" onClick={harfAc} title="Tahtada kapalı bir harfi ipucu olarak aç">
                💡 Harf aç
              </button>
              <button className="parlak-buton rounded-xl px-4 py-1.5 text-sm font-bold ml-auto" onClick={() => setBitti(true)}>
                Tümünü aç ve bitir
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  )
}

function IpucuGrubu({
  baslik,
  liste,
  secili,
  sec,
}: {
  baslik: string
  liste: ReturnType<typeof cengelDurumuKur>['kelimeler']
  secili: number | null
  sec: (idx: number) => void
}) {
  if (liste.length === 0) return null
  return (
    <div className="space-y-1">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{baslik}</h2>
      <ul className="space-y-1">
        {liste.map((k) => (
          <li key={k.idx}>
            <button
              type="button"
              onClick={() => sec(k.idx)}
              className={`w-full text-left rounded-xl px-2.5 py-1.5 transition ${secili === k.idx ? 'bg-fuchsia-500/25 border border-fuchsia-300/60' : k.cozuldu ? 'bg-emerald-500/10 text-slate-400 line-through' : 'bg-white/5 hover:bg-white/10'}`}
            >
              <span className="font-mono font-bold text-amber-300 mr-1.5">{k.no}.</span>
              <span>{k.ipucu}</span>
              <span className="ml-1.5 text-xs text-slate-400">({k.uzunluk})</span>
              {k.cozen && (
                <span className="ml-1.5 text-xs text-emerald-300 no-underline inline-block">
                  ✓ {k.takim ? `${takimBilgisi(k.takim).emoji} ` : ''}
                  {k.cozen}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
