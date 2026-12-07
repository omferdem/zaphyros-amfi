import { useCallback, useRef, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { OYUN_OLAYI } from '../lib/oyun'
import { oku, sakla } from '../lib/cihaz'
import Gorsel, { arkaPlan } from './Gorsel'
import { HalatSahnesi } from './HalatSahnesi'
import { kaleHaritaVerisi, type KaleHaritaGirdisi } from './KaleHaritasi'
import type { KaleOyuncusu } from '../lib/kaleHarita'
import { TAKIM_SAYILARI, takimBilgisi, type HalatDurumu, type TakimDurumu } from '../lib/takim'
import { halatTurHesapla, type TakimOzeti } from '../lib/takimOyunlari'
import { TakimAmblemi } from './UiGorsel'
import { tazeleGonder, useTazele } from '../lib/tazele'
import { oyunSkoruSil, oyunSkoruYayinla } from '../lib/oyunSkoru'

/** Takım yarışması: hoca takım sayısını seçer, takımların üye başına ortalama puanı canlı görünür. */
export default function TakimPaneli({ oturum, anahtar, mod, dugme = true, kaydir = false, oyun = null }: { /** Süren oyun: takım sayısı seçenekleri ona göre daralır */ oyun?: string | null; oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda'; dugme?: boolean; /** Perdede enerji paneli açıkken düğme panelin soluna alınır */ kaydir?: boolean }) {
  const [d, setD] = useState<TakimDurumu | null>(null)
  const [menu, setMenu] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  // Halat çekme (yalnızca 2 takımla): halat, soru açıkken kıpırdamasın diye son "kapalı" andaki değerlerle çizilir
  // Sayfa yenilense de halat sahnesi geri gelsin diye açık olduğu tarayıcıda saklanır
  const halatKaydi = `amfi_halat_${oturum}`
  const [halat, setHalat] = useState(() => oku(halatKaydi) === '1')
  useEffect(() => sakla(halatKaydi, halat ? '1' : '0'), [halatKaydi, halat])
  const [snap, setSnap] = useState<HalatDurumu | null>(null)
  const ipHazir = useRef(false)
  const [sahneOyuncu, setSahneOyuncu] = useState<KaleOyuncusu[]>([])
  const [oynanan, setOynanan] = useState(0)
  const [soruAcik, setSoruAcik] = useState(false)

  // Takım modu kapalıyken yalnız takım ayarı seyrek sorulur (ders durumu ve sahne verisi istenmez); açılınca 5 saniyede bir
  const takimAcik = useRef(false)
  const yenile = useCallback(async () => {
    const { data } = await supabase.rpc('takim_goster', { p_session: oturum, p_anahtar: anahtar })
    if (data && !(data as { hata?: string }).hata) {
      const g = data as TakimDurumu
      setD(g)
      takimAcik.current = g.sayi > 0
      if (g.sayi === 0) {
        setSoruAcik(false)
        return
      }
      const { data: durum } = await supabase.rpc('ders_durumu', { p_session: oturum })
      const acikMi = (durum as { adim?: { tur?: string; soru_durum?: string | null } | null } | null)?.adim?.soru_durum === 'acik'
      setSoruAcik(acikMi)
      // İp, soru açıkken kımıldamaz; ama sahne ilk soruda da hazır olmalı, yoksa sonuç açılınca perde birkaç saniye boş kalır
      if (g.sayi === 2 && (!acikMi || !ipHazir.current)) {
        const { data: oz } = await supabase.rpc('takim_soru_ozeti', { p_session: oturum, p_anahtar: anahtar })
        if (oz && !(oz as { hata?: string }).hata) {
          const h = halatTurHesapla(oz as TakimOzeti)
          if (h) {
            ipHazir.current = true
            setSnap({ konum: h.konum, kazanan: h.kazanan })
            setOynanan(h.oynanan)
          }
        }
      }
      // Sahnedeki kişiler soru açıkken de yenilenir (sonradan katılan hemen ipe geçer; açık sorunun sonucu sunucudan gelmez)
      if (g.sayi === 2) {
        const v: KaleHaritaGirdisi | null = await kaleHaritaVerisi(oturum, anahtar)
        if (v) setSahneOyuncu(v.oyuncular)
      }
    }
  }, [oturum, anahtar])

  useEffect(() => {
    let durdu = false
    let t: ReturnType<typeof setTimeout>
    const don = async () => {
      await yenile()
      if (!durdu) t = setTimeout(don, takimAcik.current ? 5000 : 15000)
    }
    void don()
    return () => {
      durdu = true
      clearTimeout(t)
    }
  }, [yenile])
  // Takım sayısı başka cihazdan (kumanda) değişince hemen yenilenir
  useTazele('sinif', () => void yenile(), 800)
  useTazele('oyun', () => void yenile(), 800)

  // Akıştaki "oyun" adımı takım ya da halat çekmeyi başlatınca tablo hemen yenilenir, halat açılır
  useEffect(() => {
    function dinle(e: Event) {
      const oyun = (e as CustomEvent<{ oyun: string }>).detail?.oyun
      setHalat(oyun === 'halat')
      if (oyun === 'halat' || oyun === 'takim') setTimeout(yenile, 400)
    }
    window.addEventListener(OYUN_OLAYI, dinle)
    return () => window.removeEventListener(OYUN_OLAYI, dinle)
  }, [yenile])

  async function ayarla(sayi: number) {
    setHata(null)
    const { data, error } = await supabase.rpc('takim_ayarla', { p_session: oturum, p_anahtar: anahtar, p_sayi: sayi })
    tazeleGonder(oturum, 'sinif')
    if (error || (data as { hata?: string })?.hata) setHata('Ayar yapılamadı.')
    setMenu(false)
    await yenile()
  }

  // Halatın konumu takımların oyun puanıdır (skor tablosu ve final buna göre sıralar)
  const konum = halat && mod === 'perde' && d?.sayi === 2 ? snap?.konum : undefined
  useEffect(() => {
    if (konum === undefined) return
    const taraf = (takim: number, k: number) => ({ takim, deger: k, yazi: String(Math.round(Math.max(0, k) * 100)) })
    oyunSkoruYayinla('halat', { baslik: 'Halat', takimlar: [taraf(1, -konum), taraf(2, konum)] })
    return () => oyunSkoruSil('halat')
  }, [konum])

  if (!d) return null
  const acik = d.sayi > 0
  // dugme=false: takım modu kapalıyken kısayol düğmeleri gösterilmez (sahnede yalnızca Zapoot oturumunda görünür)
  if (!acik && !dugme) return null
  const perde = mod === 'perde'

  const secenekler = menu && (
    <div className="menu-paneli rounded-2xl p-3 space-y-2 pop">
      <p className="text-xs text-slate-300">Kaç takım olsun? Öğrenciler telefonlarından takımını seçer.</p>
      <div className="flex flex-wrap gap-2">
        {(oyun === 'kavga' ? [2, 3] : oyun === 'halat' ? [2] : TAKIM_SAYILARI).map((n) => (
          <button key={n} className={n === d.sayi ? 'parlak-buton rounded-xl px-3 py-1.5 text-sm font-bold' : 'ikincil-buton !py-1.5'} onClick={() => ayarla(n)}>
            {n === 0 ? 'Kapat' : n}
          </button>
        ))}
      </div>
      {hata && <p className="text-xs text-rose-300">{hata}</p>}
    </div>
  )

  const halatGorunumu = halat && acik && d.sayi === 2 && snap && !perde && <Halat h={snap} kucuk />
  const halatSahnesi = halat && acik && d.sayi === 2 && snap && perde && (
    <HalatSahnesi h={{ konum: snap.konum, kazanan: snap.kazanan, oynanan }} oyuncular={sahneOyuncu} zorlaniyor={soruAcik} kucult={() => setHalat(false)} />
  )

  const puanTablosu = acik && (
    <ul className="menu-paneli rounded-2xl p-3 space-y-1.5 min-w-52">
      {d.takimlar.map((t) => {
        const b = takimBilgisi(t.takim)
        return (
          <li key={t.takim} className="flex items-center gap-2 text-sm">
            <span className="font-mono text-xs text-slate-400 w-4">{t.sira}</span>
            <TakimAmblemi no={t.takim} boyut={22} />
            <span className="font-bold flex-1">{b.ad}</span>
            <span className="tabular-nums font-extrabold">{t.ortalama}</span>
            <span className="text-[11px] text-slate-400 tabular-nums" title="Toplam puan · üye sayısı">
              ({t.puan} · {t.uye} kişi)
            </span>
          </li>
        )
      })}
      <li className="text-[10px] text-slate-500">Sıralama üye başına ortalama puana göredir.</li>
    </ul>
  )

  return (
    <div className={perde ? 'fixed bottom-24 z-30 flex flex-col items-end gap-2' : 'space-y-2'} style={perde ? { right: `calc(var(--perde-sag, 0px) + ${kaydir ? 'var(--enerji-sag, 0px) + ' : ''}16px)`, marginBottom: 'calc(var(--perde-alt, 0px) + var(--kadro-alt, 0px))' } : undefined}>
      {halatSahnesi}
      {halatGorunumu}
      {/* Sıralama kartı yalnızca "takım" düğmesiyle açılır; sahnedeki karakterlerin üstüne kendiliğinden binmez */}
      {menu && puanTablosu}
      {secenekler}
      <div className="flex gap-2">
        {d.sayi === 2 && (
          <button className={halat ? 'parlak-buton rounded-xl px-3 py-1.5 text-sm font-bold' : 'ikincil-buton !py-1.5 text-sm'} onClick={() => setHalat((h) => !h)}>
            🪢 Halat çekme
          </button>
        )}
        <button className="ikincil-buton !py-1.5 text-sm" onClick={() => setMenu((m) => !m)}>
          👥 {acik ? `${d.sayi} takım` : 'Takım modu'}
        </button>
      </div>
    </div>
  )
}

/** İki takımın halat çekme görünümü: doğru cevaplar halatı kendi tarafına çeker; fark eşiği aşınca takım kazanır. */
export function Halat({ h, kucuk }: { h: HalatDurumu; kucuk: boolean }) {
  const a = takimBilgisi(1)
  const b = takimBilgisi(2)
  // Düğüm: konum -1 (sol uç) ile +1 (sağ uç) arasında; kenarlara taşmasın diye %6 ile %94 arasına yerleşir
  const yuzde = 50 + h.konum * 44
  return (
    <div className={`cam-panel rounded-3xl p-4 space-y-2 ${kucuk ? 'w-full' : 'w-[min(52rem,92vw)] mb-2'}`} style={arkaPlan('arka-halat.webp', 'transparent')}>
      <div className="flex items-center justify-between text-sm font-bold">
        <span>
          <TakimAmblemi no={1} /> {a.ad}
        </span>
        <span className="text-xs text-slate-400">🪢 Halat çekme</span>
        <span>
          {b.ad} <TakimAmblemi no={2} />
        </span>
      </div>
      <div className={`relative ${kucuk ? 'h-14' : 'h-24'}`}>
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-rose-500 via-slate-600 to-sky-500" />
        <Gorsel ad="halat.webp" emoji="" className="absolute inset-x-[12%] top-1/2 -translate-y-1/2 h-7 w-[76%] object-fill" />
        <Gorsel ad="takim-halat-sol.webp" emoji="" className="absolute left-0 top-1/2 -translate-y-1/2 h-full w-auto" />
        <Gorsel ad="takim-halat-sag.webp" emoji="" className="absolute right-0 top-1/2 -translate-y-1/2 h-full w-auto" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-white/30" title="Orta çizgi" />
        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl transition-all duration-700 ease-out"
          style={{ left: `${yuzde}%` }}
          aria-hidden
        >
          🪢
        </div>
      </div>
      {h.kazanan && (
        <p className="text-center text-xl font-display font-extrabold pop pb-1">
          <TakimAmblemi no={h.kazanan} /> <span className="renkli-yazi">{takimBilgisi(h.kazanan).ad} takım halatı çekti!</span>
        </p>
      )}
    </div>
  )
}
