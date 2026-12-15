import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { takimBilgisi } from '../lib/takim'
import { OYUNLAR } from '../lib/oyun'
import {
  KALE_HAMLE_BILGISI,
  kaleCanlari,
  kaleKusatmaHesapla,
  type KaleKusatmaDurumu,
  type KaleKusatmaOzeti,
  type KaleTakimDurumu,
} from '../lib/kaleKusatma'
import { kaleHaritasiHesapla, type KaleOyuncusu } from '../lib/kaleHarita'
import type { EnerjiliOyuncu } from '../lib/takimEnerjisi'
import { useSahne } from '../lib/katmanlar'
import { sesCal, useOyunSesi } from '../lib/ses'
import Gorsel, { adIndeksi, arkaPlan, gorselAdresi } from './Gorsel'
import { Sinema, merkez, rastgele } from './Sinema'
import Konfeti from './Konfeti'
import { HavaiFisek } from './FinalEfekti'
import { OyunKapagi, TakimAmblemi } from './UiGorsel'
import SahneKisisi from './SahneKisisi'

const W = 1200
const H = 620

/** Takım kalelerinin harita üzerindeki koordinatları (W x H). */
function kaleKonumu(index: number, toplam: number): { x: number; y: number } {
  if (toplam === 2) {
    return index === 0 ? { x: 255, y: 295 } : { x: 945, y: 295 }
  }
  if (toplam === 3) {
    return [
      { x: 265, y: 185 },
      { x: 935, y: 185 },
      { x: 600, y: 395 },
    ][index]
  }
  const aci = -Math.PI / 2 + (index * 2 * Math.PI) / toplam
  return {
    x: Math.round(W / 2 + Math.cos(aci) * 390),
    y: Math.round(H / 2 - 10 + Math.sin(aci) * 165),
  }
}

export interface KaleHaritaGirdisi {
  takimSayisi: number
  toplamSoru: number
  oyuncular: KaleOyuncusu[]
}

/** Sunucudan takım oyuncu sonuçlarını çeker (EnerjiPaneli ve TakimPaneli de kullanır). */
export async function kaleHaritaVerisi(oturum: string, anahtar: string | null, takimsizDa = false): Promise<KaleHaritaGirdisi | null> {
  const { data } = await supabase.rpc('takim_oyuncu_sonuclari', { p_session: oturum, p_anahtar: anahtar })
  const v = data as { sayi?: number; sorular?: unknown[]; oyuncular?: KaleOyuncusu[]; hata?: string } | null
  if (!v || v.hata || !v.oyuncular || !v.sorular) return null
  // Takımsız (bireysel) oyunda sayi 0'dır: yanıt geldi, yalnız takım yok. Bunu hata saymak perdede sahte "Bağlantı sorunu" bandı çıkarır
  if (!v.sayi && !takimsizDa) return null
  return { takimSayisi: v.sayi ?? 0, toplamSoru: v.sorular.length, oyuncular: v.oyuncular }
}

/** Sunucudan kale_goster (0072) verisini çeker; 0072 henüz uygulanmadıysa eski takim_oyuncu_sonuclari'na yedek düşer. */
export async function kaleKusatmaVerisi(oturum: string, anahtar: string | null): Promise<KaleKusatmaDurumu | null> {
  const { data, error } = await supabase.rpc('kale_goster', { p_session: oturum })
  const v = data as (KaleKusatmaOzeti & { hata?: string }) | null
  if (!error && v && !v.hata && Array.isArray(v.sorular)) {
    return kaleKusatmaHesapla(v)
  }
  // Yedek yol: 0072 migration henüz canlı DB'ye uygulanmadıysa mevcut oyun kırılmaz
  const e = await kaleHaritaVerisi(oturum, anahtar)
  if (!e) return null
  const h = kaleHaritasiHesapla(e.oyuncular, e.takimSayisi, e.toplamSoru)
  if (!h) return null
  return {
    oynanan: h.oynanan,
    toplamSoru: h.toplamSoru,
    bekleyen: 0,
    kaleler: h.kaleler.map((k) => ({
      takim: k.takim,
      uye: k.uye,
      sur: k.sur,
      icKale: k.icKale,
      surTam: kaleCanlari(h.toplamSoru).sur,
      icTam: kaleCanlari(h.toplamSoru).icKale,
      direnis: 0,
      direnisEsik: null,
      isyanKullandi: false,
      kalanCan: k.kalanCan,
      gedikAcildi: k.gedikAcildi,
      dustu: k.dustu,
      fetheden: k.fetheden,
      verilenHasar: k.verilenHasar,
      fetih: k.fetih,
      sonHamle: k.sonVurus > 0 ? 'mancinik' : k.sonKalkan > 0 ? 'savunma' : null,
      sonVurus: k.sonVurus,
      sonHedef: k.sonHedef,
      sonKritik: false,
      sonAlinan: k.sonAlinan,
      sonKalkan: k.sonKalkan,
      sonOnarim: k.sonOnarim,
      kurtardi: k.kurtardi,
      yeniGedik: false,
      yeniDustu: false,
      sira: k.sira,
    })),
    siralama: [],
    sonOlaylar: h.sonAtislar.map((a) => ({
      saldiran: a.saldiran,
      hedef: a.hedef,
      hamle: 'mancinik',
      hasar: a.hasar,
      kritik: false,
      baskin: false,
      kalkanKesildi: false,
      adet: a.tasSayisi,
    })),
    turOzeti: null,
    kusatan: h.kusatan,
    bitti: h.bitti,
    kazanan: h.kazanan,
  }
}

export const kaleKusatmaDurumu = (v: KaleKusatmaDurumu) => v

function kartDurumMetni(k: KaleTakimDurumu): string {
  if (k.dustu) return k.fetheden ? `🚩 ${takimBilgisi(k.fetheden).ad} kuşattı` : '🚩 Kale düştü'
  if (k.kurtardi) return '⚔️ Direnişle kurtuldu!'
  if (k.sonVurus > 0 && k.sonHedef !== null) {
    const hedefAd = takimBilgisi(k.sonHedef).ad
    const on = k.sonKritik ? '🔥' : k.sonHamle === 'hucum' ? '⚔️' : '🪨'
    return `${on} ${hedefAd} −${k.sonVurus}${k.sonKalkan > 0 ? ' · 🛡️' : ''}`
  }
  if (k.sonOnarim > 0) return `🛡️ Kalkan · +${k.sonOnarim} sur`
  if (k.sonKalkan > 0) return '🛡️ Savunma kalkanı'
  if (k.gedikAcildi) return '🔥 Dış sur yıkıldı!'
  return '⚔️ Komuta bekliyor'
}

export function KaleHaritaSahnesi({
  d,
  takimSayisi,
  kucult,
  askerler = [],
}: {
  d: KaleKusatmaDurumu
  takimSayisi?: number
  kucult: () => void
  askerler?: EnerjiliOyuncu[]
}) {
  const katman = useSahne('oyun')
  useOyunSesi(d.oynanan, d.bitti, true, 'kale')
  const n = takimSayisi ?? d.kaleler.length
  const kaleRef = useRef<Map<number, HTMLElement>>(new Map())
  const [haber, setHaber] = useState<string | null>(null)
  const [kalkanAktif, setKalkanAktif] = useState<Set<number>>(new Set())

  // Tur imzası: yeni soru ya da yeni hamleler geldikçe 3 aşamalı canlı savaş koreografisi oynar
  const imza = `${d.oynanan}|${d.sonOlaylar.map((o) => `${o.saldiran}-${o.hedef}-${o.hamle}-${o.hasar}`).join(',')}|${d.kaleler.map((k) => `${k.sur}-${k.icKale}-${k.sonOnarim}`).join(',')}`
  const sonImza = useRef(imza)

  useEffect(() => {
    if (imza === sonImza.current) return
    sonImza.current = imza
    if (d.oynanan === 0) return

    const s = new Sinema()
    const savunanlar = d.kaleler.filter((k) => !k.dustu && (k.sonKalkan > 0 || k.sonOnarim > 0))
    const hucumlar = d.sonOlaylar.filter((o) => o.hamle === 'hucum')
    const manciniklar = d.sonOlaylar.filter((o) => o.hamle === 'mancinik')
    const yeniFetih = d.kaleler.some((k) => k.yeniDustu)
    const yeniGedik = d.kaleler.some((k) => k.yeniGedik)

    if (d.turOzeti) setHaber(d.turOzeti)
    if (savunanlar.length > 0) setKalkanAktif(new Set(savunanlar.map((k) => k.takim)))

    const haberTimer = setTimeout(() => setHaber(null), 4000)
    const kalkanTimer = setTimeout(() => setKalkanAktif(new Set()), 4500)

    void (async () => {
      // 1) Kalkan ve sur onarımı
      for (const k of savunanlar) {
        const p = merkez(kaleRef.current.get(k.takim))
        if (!p) continue
        void s.patlama(p, { resim: 'efekt-kalkan.webp', emoji: '🛡️', boyut: 118, sure: 820 })
        const metin = k.sonOnarim > 0 ? `🛡️ KALKAN · +${k.sonOnarim} SUR` : `🛡️ KALKAN %${Math.round(k.sonKalkan * 100)}`
        void s.yazi({ x: p.x, y: p.y - 52 }, metin, { boyut: 28, renk: '#7dd3fc', sure: 1750 })
      }

      // 2) Asker hücumları: gerçek asker mangaları kaleler arasında koşup çarpışır
      hucumlar.forEach((o, idx) => {
        const a = merkez(kaleRef.current.get(o.saldiran))
        const b = merkez(kaleRef.current.get(o.hedef))
        if (!a || !b) return
        const askerSayisi = Math.min(3, Math.max(1, o.adet))
        for (let i = 0; i < askerSayisi; i++) {
          const gecik = 180 + idx * 200 + i * 130
          const hedefNokta = { x: b.x + rastgele(-26, 26), y: b.y + rastgele(-18, 18) }
          void s
            .ucur({
              from: { x: a.x + rastgele(-16, 16), y: a.y + rastgele(-12, 12) },
              to: hedefNokta,
              resim: 'kale-asker.webp',
              emoji: '⚔️',
              boyut: 46,
              sure: 780,
              gecik,
              yay: 32,
              don: 0,
              iz: '💨',
              olcek: 1.05,
            })
            .then(() => {
              if (s.durdu) return
              void s.patlama(hedefNokta, {
                resim: o.kalkanKesildi ? 'efekt-kalkan.webp' : 'efekt-darbe.webp',
                emoji: o.kalkanKesildi ? '🛡️' : '⚔️',
                boyut: o.kalkanKesildi ? 96 : 78,
                sure: 500,
              })
              s.sars(kaleRef.current.get(o.hedef), { siddet: o.baskin ? 11 : o.kalkanKesildi ? 4 : 7, sure: 420 })
              if (i === 0) {
                sesCal('tik')
                const etiket = o.baskin
                  ? `⚔️ BASKIN −${o.hasar}`
                  : o.kalkanKesildi
                    ? `🛡️ KALKAN KESTİ! −${o.hasar}`
                    : o.kritik
                      ? `🔥 KAPI YARILDI −${o.hasar}`
                      : `⚔️ −${o.hasar}`
                void s.yazi({ x: b.x, y: b.y - 34 }, etiket, {
                  boyut: o.baskin || o.kritik ? 34 : 28,
                  renk: o.kalkanKesildi ? '#7dd3fc' : o.baskin || o.kritik ? '#fbbf24' : '#fda4af',
                  sure: 1550,
                })
              }
            })
        }
      })

      // 3) Mancınık yaylım ateşi: kritik atışlar alevli kaya olarak düşer
      const mancinikBasla = hucumlar.length > 0 ? 680 : 120
      let sesCalindi = false
      manciniklar.forEach((o, idx) => {
        const a = merkez(kaleRef.current.get(o.saldiran))
        const b = merkez(kaleRef.current.get(o.hedef))
        if (!a || !b) return
        const tasAdedi = Math.min(3, Math.max(1, o.adet))
        for (let i = 0; i < tasAdedi; i++) {
          const gecik = mancinikBasla + idx * 220 + i * 190
          const hedefNokta = { x: b.x + rastgele(-22, 22), y: b.y + rastgele(-16, 16) }
          void s
            .ucur({
              from: a,
              to: hedefNokta,
              resim: o.kritik ? 'efekt-ates.webp' : undefined,
              emoji: o.kritik ? '🔥' : '🪨',
              boyut: o.kritik ? 58 : 42,
              sure: 920,
              gecik,
              yay: o.kritik ? 185 : 145,
              don: 360,
              iz: o.kritik ? '🔥' : '💨',
              olcek: o.kritik ? 1.35 : 1.1,
            })
            .then(() => {
              if (s.durdu) return
              void s.patlama(hedefNokta, {
                resim: o.kalkanKesildi ? 'efekt-kalkan.webp' : o.kritik ? 'efekt-ates.webp' : 'efekt-darbe.webp',
                emoji: o.kalkanKesildi ? '🛡️' : '💥',
                boyut: o.kritik ? 116 : 92,
                sure: 580,
              })
              s.sars(kaleRef.current.get(o.hedef), { siddet: o.kalkanKesildi ? 5 : o.kritik ? 15 : 9, sure: 580 })
              if (i === 0) {
                if (!sesCalindi) {
                  sesCalindi = true
                  sesCal(yeniFetih ? 'fetih' : yeniGedik ? 'gedik' : 'vurus')
                }
                const metin = o.kalkanKesildi
                  ? `🛡️ KALKAN KESTİ! −${o.hasar}`
                  : o.kritik
                    ? `🔥 KRİTİK −${o.hasar}!`
                    : `🪨 −${o.hasar}`
                void s.yazi({ x: b.x, y: b.y - 48 }, metin, {
                  boyut: o.kritik && !o.kalkanKesildi ? 40 : 30,
                  renk: o.kalkanKesildi ? '#7dd3fc' : o.kritik ? '#fde047' : '#fda4af',
                  sure: 1650,
                })
              }
            })
        }
      })
    })()

    return () => {
      clearTimeout(haberTimer)
      clearTimeout(kalkanTimer)
      s.durdur()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imza])

  const sutunSayisi = n <= 4 ? n : Math.ceil(n / 2)
  const askerLimiti = n <= 4 ? 6 : 4
  const kazananBilgi = d.kazanan ? takimBilgisi(d.kazanan) : null

  return (
    <div {...katman} data-denetim="sahne" className="perde-alan z-40 bg-slate-950/95 flex flex-col p-3 sm:p-4 gap-2">
      {d.bitti && (
        <>
          <Konfeti />
          <HavaiFisek patlama={6} />
        </>
      )}

      {/* Üst başlık */}
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-xl sm:text-3xl font-display font-extrabold kule-baslik">
          <OyunKapagi oyun="kale" boyut={36} className="mr-2" />
          {OYUNLAR.kale.ad}
        </h2>
        <span className="text-sm text-slate-300 tabular-nums">
          Biten soru {d.oynanan} / {d.toplamSoru}
        </span>
        {d.bekleyen > 0 && (
          <span className="text-xs sm:text-sm font-bold text-amber-300 bg-amber-500/15 border border-amber-400/40 rounded-full px-3 py-0.5 animate-pulse">
            ⏳ {d.bekleyen} komutan hamle seçiyor…
          </span>
        )}
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kucult}>
          Küçült
        </button>
      </div>

      {/* Takım kale dayanıklılık kartları (HUD) */}
      <div
        className="grid gap-1.5 shrink-0"
        style={{ gridTemplateColumns: `repeat(${sutunSayisi}, minmax(0, 1fr))` }}
      >
        {d.kaleler.map((k) => {
          const t = takimBilgisi(k.takim)
          const lider = k.sira === 1 && !k.dustu && (k.verilenHasar > 0 || k.sonOnarim > 0)
          return (
            <div
              key={k.takim}
              className={`rounded-2xl border px-2.5 py-1.5 bg-slate-900/80 transition-all ${
                k.dustu
                  ? 'border-rose-500/40 opacity-65'
                  : kalkanAktif.has(k.takim)
                    ? 'border-sky-300/80 shadow-[0_0_16px_rgba(56,189,248,0.3)]'
                    : k.gedikAcildi
                      ? 'border-amber-400/50'
                      : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-xs sm:text-sm">
                <span className={`font-bold truncate ${t.yazi}`}>
                  {lider && <span className="mr-1" aria-hidden>👑</span>}
                  <TakimAmblemi no={k.takim} boyut={18} /> {t.ad}
                </span>
                <span className="font-mono font-bold tabular-nums text-[11px] sm:text-xs text-slate-200 whitespace-nowrap">
                  🛡️ {k.sur} · 🏰 {k.icKale}
                </span>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-1 h-2" aria-hidden>
                <div className="rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-700"
                    style={{ width: `${(k.sur / k.surTam) * 100}%` }}
                  />
                </div>
                <div className="rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-700"
                    style={{ width: `${(k.icKale / k.icTam) * 100}%`, background: t.hex }}
                  />
                </div>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-300 truncate">{kartDurumMetni(k)}</p>
            </div>
          )
        })}
      </div>

      {/* Canlı Savaş Meydanı (kesik çizgi yok, gerçek hareket ve efektler) */}
      <div
        className="relative flex-1 min-h-0 rounded-3xl overflow-hidden border border-white/10 flex flex-col"
        style={{ containerType: 'size', ...arkaPlan('arka-kale-harita.webp') }}
      >
        {haber && (
          <div className="absolute left-1/2 -translate-x-1/2 top-2 z-20 rounded-full bg-slate-950/90 border border-amber-300/50 px-4 py-1 text-xs sm:text-base font-display font-extrabold text-amber-200 shadow-xl whitespace-nowrap animate-pop">
            {haber}
          </div>
        )}

        <div className="relative flex-1 min-h-0" data-denetim="oyun-alani">
          {d.kaleler.map((k, idx) => {
            const pos = kaleKonumu(idx, n)
            const t = takimBilgisi(k.takim)
            const kalkanli = kalkanAktif.has(k.takim) || (k.sonKalkan > 0 && !k.dustu)
            const leftPct = (pos.x / W) * 100
            const topPct = (pos.y / H) * 100
            const surOran = k.sur / k.surTam
            const cevre = 2 * Math.PI * 52

            return (
              <div
                key={`kale-${k.takim}`}
                ref={(el) => {
                  if (el) kaleRef.current.set(k.takim, el)
                  else kaleRef.current.delete(k.takim)
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                {/* Kale gövdesi + dış sur halkası + kalkan kubbesi */}
                <div className={`relative w-[clamp(6.8rem,15.5cqh,10.5rem)] h-[clamp(6.8rem,15.5cqh,10.5rem)] flex items-center justify-center ${k.dustu ? 'grayscale opacity-70' : ''}`}>
                  {/* Savunma kalkan kubbesi + efekt görseli + üst etiket */}
                  {kalkanli && !k.dustu && (
                    <>
                      <div
                        className="absolute -inset-3 rounded-full border-[3px] border-sky-300 bg-sky-400/25 shadow-[0_0_36px_rgba(56,189,248,0.8)] animate-pulse pointer-events-none"
                        aria-hidden
                      />
                      <img
                        src={gorselAdresi('efekt-kalkan.webp')}
                        alt=""
                        className="absolute inset-0 w-full h-full object-contain opacity-65 pointer-events-none"
                        onError={(e) => (e.currentTarget.hidden = true)}
                      />
                      <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky-400 text-slate-950 font-extrabold text-[11px] px-2.5 py-0.5 shadow-lg pointer-events-none">
                        🛡️ KALKAN %{Math.max(20, Math.round(k.sonKalkan * 100))}
                        {k.sonOnarim > 0 ? ` · +${k.sonOnarim}` : ''}
                      </span>
                    </>
                  )}
                  {/* Dış sur çemberi */}
                  <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 120 120" aria-hidden>
                    <circle cx="60" cy="60" r="52" fill="rgba(15,23,42,0.45)" stroke="rgba(255,255,255,0.14)" strokeWidth="6" />
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke={k.gedikAcildi ? '#f59e0b' : '#38bdf8'}
                      strokeWidth="6"
                      strokeDasharray={cevre}
                      strokeDashoffset={cevre * (1 - surOran)}
                      strokeLinecap="round"
                      style={{ transition: 'stroke-dashoffset 700ms ease' }}
                    />
                  </svg>
                  {/* Kale görseli */}
                  <Gorsel
                    ad="kale-merkez.webp"
                    emoji="🏰"
                    className="w-[78%] h-[78%] object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
                    emojiClass="text-6xl"
                  />
                  {/* Takım sancağı (sağ üst) */}
                  <span
                    className="absolute -top-1 -right-1 rounded-full bg-slate-950/90 border-2 p-1 shadow-lg"
                    style={{ borderColor: k.dustu && k.fetheden ? takimBilgisi(k.fetheden).hex : t.hex }}
                  >
                    <TakimAmblemi no={k.dustu && k.fetheden ? k.fetheden : k.takim} boyut={22} />
                  </span>
                  {/* Gedik alevi */}
                  {k.gedikAcildi && !k.dustu && (
                    <img
                      src={gorselAdresi('efekt-ates.webp')}
                      alt=""
                      className="absolute -bottom-1 left-1 w-9 h-9 object-contain pointer-events-none animate-pulse"
                      onError={(e) => (e.currentTarget.hidden = true)}
                    />
                  )}
                  {/* Son tur strateji simgesi (sol üst) */}
                  {k.sonHamle && !k.dustu && (
                    <span
                      className="absolute -top-1 -left-1 rounded-full bg-slate-950/90 border border-white/25 px-1.5 py-0.5 text-sm shadow-lg"
                      title={KALE_HAMLE_BILGISI[k.sonHamle].ad}
                    >
                      {KALE_HAMLE_BILGISI[k.sonHamle].emoji}
                    </span>
                  )}
                </div>

                {/* Kale alt etiketi */}
                <span
                  className="mt-1 rounded-full bg-slate-950/90 border px-2.5 py-0.5 text-xs font-extrabold whitespace-nowrap shadow-md"
                  style={{ borderColor: t.hex, color: '#fff' }}
                >
                  {t.ad} · {k.dustu ? 'Düştü' : k.kalanCan}
                </span>
              </div>
            )
          })}
        </div>

        {/* Altta takımlara göre dizilmiş askerler (isimler her zaman görünür) */}
        {askerler.length > 0 && (
          <div className="relative z-10 flex items-end justify-around gap-2 px-3 py-1.5 bg-slate-950/55 border-t border-white/10">
            {d.kaleler.map((k) => {
              const t = takimBilgisi(k.takim)
              const takimAskerleri = askerler.filter((o) => o.takim === k.takim)
              const kisiler = takimAskerleri.slice(0, askerLimiti)
              return (
                <div key={k.takim} className="flex items-end justify-center gap-1.5 flex-wrap">
                  {kisiler.map((o, i) => (
                    <SahneKisisi
                      key={`${o.ad}-${i}`}
                      o={o}
                      raund={d.oynanan}
                      gorsel={
                        <Gorsel
                          ad={`ogrenci-${adIndeksi(o.ad, 8)}.webp`}
                          poz={k.dustu ? 'dus' : o.son === 'arti' ? 'sevin' : o.son === 'eksi' ? 'dus' : 'kos'}
                          emoji="🛡️"
                          className="w-full aspect-square rounded-full border-2 object-cover"
                          emojiClass="text-2xl"
                        />
                      }
                      dogruSinifi="kule-sevin"
                      yanlisSinifi="kule-of"
                      dogruSimgesi={
                        <span className="text-[11px] font-bold" style={{ color: t.hex }}>
                          ⚔️
                        </span>
                      }
                      genislik="clamp(50px, 7.4cqh, 68px)"
                    />
                  ))}
                  {takimAskerleri.length > askerLimiti && (
                    <span className="self-center rounded-full bg-slate-950/80 border border-white/15 px-2 py-0.5 text-[clamp(10px,1.7cqh,14px)] font-bold whitespace-nowrap" style={{ color: t.hex }} data-denetim="asker-fazla">
                      +{takimAskerleri.length - askerLimiti}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Final ekranı */}
        {d.bitti && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] z-20">
            <div className="cam-panel rounded-[2rem] p-7 text-center space-y-2 girdi max-w-lg">
              <p className="text-6xl">{kazananBilgi ? '🏆' : '⚔️'}</p>
              <p className="text-3xl sm:text-4xl font-display font-extrabold">
                {kazananBilgi ? (
                  <>
                    <TakimAmblemi no={d.kazanan!} /> {kazananBilgi.ad} kaleyi fethetti!
                  </>
                ) : (
                  'Kuşatma berabere bitti'
                )}
              </p>
              <p className="text-sm text-slate-300">
                {d.kusatan
                  ? 'Sahada ayakta kalan tek kale zaferi aldı.'
                  : d.siralama
                      .map((k) => `${takimBilgisi(k.takim).ad}: ${k.dustu ? 'düştü' : `${k.kalanCan} can`}`)
                      .join(' · ')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
