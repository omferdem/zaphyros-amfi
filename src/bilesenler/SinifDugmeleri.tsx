import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi, oku, sakla } from '../lib/cihaz'
import { takimBilgisi } from '../lib/takim'
import UiGorsel, { TakimAmblemi } from './UiGorsel'
import { SINIF_HIZLI, aralik } from '../lib/yoklamaAraligi'
import { periyodik } from '../lib/yukKalkani'
import { SORU_PANOSU_OLAYI, sonPanoDurumu, useTazele } from '../lib/tazele'
import { ENERJIM_OLAYI } from '../lib/telefonSonucu'
import { soruOyGonder, type PanoYayini } from '../lib/sinifNabzi'

interface Durumum {
  el: boolean
  sikildim: boolean
  secildim: boolean
  mola: boolean
  sorular: { metin: string; durum: 'bekliyor' | 'cekildi' | 'tamam' }[]
}

const HATALAR: Record<string, string> = {
  katilmadin: 'Düğmeleri kullanmak için önce giriş yap.',
  metin_kisa: 'Sorun çok kısa. Birkaç kelimeyle yaz.',
  metin_uzun: 'Sorun çok uzun (en fazla 280 harf).',
  sinir: 'Cevap bekleyen 3 sorun var. Birinin cevaplanmasını bekle.',
  ders_yok: 'Ders bitmiş görünüyor.',
  dolu: 'Şu an yeni istek alınamıyor.',
}

/** Derse katılmış öğrencinin düğmeleri: parmak kaldır, soru sor, sıkıldım. Mola ve çekiliş durumu da burada görünür. */
export default function SinifDugmeleri({ oturum, numarali = false, oyunda = false, slaytta = false, sikildimVar = true, elDurumu }: { oturum: string; /** Ders oturumu: kimlik için öğrenci numarası istenir */ numarali?: boolean; /** Soru ekrandayken seçilmiş takım değiştirilemez */ oyunda?: boolean; /** Slayt açıkken "Soru sor" öne çıkar */ slaytta?: boolean; /** Yoklamada, ders başında ve oyunda "Sıkıldım" görünmez */ sikildimVar?: boolean; /** Parmak kaldırma açılıp kapandıkça bildirilir (bekleme ekranındaki maskot) */ elDurumu?: (acik: boolean) => void }) {
  const [d, setD] = useState<Durumum | null>(null)
  const [takim, setTakim] = useState<{ sayi: number; takim: number | null }>({ sayi: 0, takim: null })
  const [soruAcik, setSoruAcik] = useState(false)
  const [metin, setMetin] = useState('')
  const [mesgul, setMesgul] = useState(false)
  const [mesaj, setMesaj] = useState<{ tur: 'iyi' | 'kotu'; metin: string } | null>(null)
  // Yoklaması ve takma adı olmayan öğrenci düğmeye basınca önce takma ad ister
  useEffect(() => {
    if (!mesaj) return
    const t = setTimeout(() => setMesaj(null), 8000)
    return () => clearTimeout(t)
  }, [mesaj])
  const [bekleyen, setBekleyen] = useState<{ tur: string; metin?: string } | null>(null)
  const [adGirdisi, setAdGirdisi] = useState('')
  const [pano, setPano] = useState<PanoYayini | null>(() => (sonPanoDurumu() as PanoYayini | null) ?? null)
  const oyKayitAnahtari = `amfi_soru_oy_${oturum}`
  const [begendiklerim, setBegendiklerim] = useState<string[]>(() => {
    try {
      return JSON.parse(oku(oyKayitAnahtari) ?? '[]') as string[]
    } catch {
      return []
    }
  })

  useEffect(() => {
    const dinle = (e: Event) => setPano(((e as CustomEvent).detail as PanoYayini | null) ?? null)
    window.addEventListener(SORU_PANOSU_OLAYI, dinle)
    return () => window.removeEventListener(SORU_PANOSU_OLAYI, dinle)
  }, [])

  function soruBegen(soruId: string) {
    const var_ = begendiklerim.includes(soruId)
    const yeni = var_ ? begendiklerim.filter((x) => x !== soruId) : [...begendiklerim, soruId]
    setBegendiklerim(yeni)
    sakla(oyKayitAnahtari, JSON.stringify(yeni))
    soruOyGonder(oturum, soruId, !var_)
    setPano((once) =>
      once
        ? {
            ...once,
            sorular: once.sorular
              .map((s) => (s.id === soruId ? { ...s, oy: Math.max(0, s.oy + (var_ ? -1 : 1)) } : s))
              .sort((a, b) => b.oy - a.oy),
          }
        : once,
    )
  }

  useEffect(() => {
    elDurumu?.(!!d?.el)
  }, [d?.el, elDurumu])

  const sor = useCallback(async () => {
    const cihaz = cihazKimligi()
    const [{ data }, { data: t }] = await Promise.all([
      supabase.rpc('sinif_durumum', { p_session: oturum, p_cihaz: cihaz }),
      supabase.rpc('takim_durumum', { p_session: oturum, p_cihaz: cihaz }),
    ])
    if (data && !(data as { hata?: string }).hata) setD(data as Durumum)
    if (t && !(t as { hata?: string }).hata) setTakim(t as { sayi: number; takim: number | null })
  }, [oturum])

  async function takimSec(no: number) {
    setMesgul(true)
    setMesaj(null)
    const { data } = await supabase.rpc('takim_sec', { p_session: oturum, p_cihaz: cihazKimligi(), p_takim: no })
    setMesgul(false)
    const hata = (data as { hata?: string } | null)?.hata
    if (hata) {
      setMesaj({ tur: 'kotu', metin: hata === 'kilitli' ? 'Oyun başladıktan sonra takım değiştirilemez.' : (HATALAR[hata] ?? 'Takım seçilemedi.') })
      return
    }
    setTakim((t) => ({ ...t, takim: no }))
    await sor()
    // Üstteki kimlik şeridi yeni takımı hemen göstersin
    void supabase.rpc('benim_enerjim', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data: e }) => {
      if (e) window.dispatchEvent(new CustomEvent(ENERJIM_OLAYI, { detail: e }))
    })
  }

  // Oyun başladıktan sonra gelen öğrenci en az kişili takıma kendiliğinden yerleşir; oyun akışı beklemez
  const atandi = useRef(false)
  useEffect(() => {
    // Takımı olan öğrenci için işaret sıfırlanır: oyun değişip takımı silinirse yeniden yerleştirilir
    if (takim.takim !== null || takim.sayi === 0) {
      atandi.current = false
      return
    }
    if (!oyunda || atandi.current) return
    atandi.current = true
    // En az kişili takımı sunucu seçer (aynı anda gelenler sırayla yerleşir)
    void supabase.rpc('takim_otomatik', { p_session: oturum, p_cihaz: cihazKimligi() }).then(async ({ data }) => {
      const v = data as { durum?: string; takim?: number } | null
      if (v?.durum && v.takim) {
        setMesaj({ tur: 'iyi', metin: `Oyun sürüyor: ${takimBilgisi(v.takim).emoji} ${takimBilgisi(v.takim).ad} takıma katıldın.` })
        await sor()
      } else atandi.current = false
    })
  }, [oyunda, takim.sayi, takim.takim, oturum, sor])

  // Oyun sürerken henüz takımı olmayan öğrenci sık sorulur: otomatik yerleştirme gecikmesin. Lobide bütün sınıf
  // takımsız olabildiği için orada olağan aralık korunur (sunucu yükü)
  const takimBekliyor = !!oyunda && takim.sayi > 0 && takim.takim === null
  useEffect(() => {
    sor()
    // Mola sırasında çekilişin sonucu çabuk görünsün
    return periyodik(sor, d?.mola || takimBekliyor ? () => SINIF_HIZLI : aralik('sinif'))
  }, [sor, d?.mola, takimBekliyor])
  useTazele('sinif', () => void sor())
  useTazele('oyun', () => void sor())

  async function gonder(tur: string, m?: string): Promise<boolean> {
    setMesgul(true)
    setMesaj(null)
    const { data, error } = await supabase.rpc('sinif_gonder', { p_session: oturum, p_cihaz: cihazKimligi(), p_tur: tur, p_metin: m ?? null })
    setMesgul(false)
    const hata = (data as { hata?: string } | null)?.hata
    if (hata === 'katilmadin') {
      setBekleyen({ tur, metin: m })
      return false
    }
    if (error || hata) {
      setMesaj({ tur: 'kotu', metin: (hata && HATALAR[hata]) || 'Gönderilemedi. İnternet bağlantını kontrol et.' })
      return false
    }
    await sor()
    return true
  }

  async function adAlVeDevamEt(e: React.FormEvent) {
    e.preventDefault()
    const ad = adGirdisi.trim()
    setMesgul(true)
    const { data } = numarali
      ? await supabase.rpc('numarayla_katil', { p_session: oturum, p_cihaz: cihazKimligi(), p_numara: ad })
      : await supabase.rpc('takma_ad_al', { p_session: oturum, p_cihaz: cihazKimligi(), p_ad: ad })
    setMesgul(false)
    const hata = (data as { hata?: string } | null)?.hata
    if (hata) {
      setMesaj({ tur: 'kotu', metin: hata === 'numara_gecersiz' ? 'Bu numara sınıf listesinde yok.' : hata === 'numara_kullanildi' ? 'Bu numarayla başka bir telefondan girilmiş.' : hata === 'ad_kullaniliyor' ? 'Bu ad başkasında. Başka bir ad dene.' : hata === 'ad_kisa' ? 'Ad en az 2 harf olmalı.' : 'Ad alınamadı.' })
      return
    }
    sakla(`amfi_takma_${oturum}`, (data as { ad?: string } | null)?.ad ?? ad)
    const b = bekleyen
    setBekleyen(null)
    setAdGirdisi('')
    setMesaj(null)
    if (b) await gonder(b.tur, b.metin)
  }

  async function soruGonder(e: React.FormEvent) {
    e.preventDefault()
    if (await gonder('soru', metin)) {
      setMetin('')
      setSoruAcik(false)
      setMesaj({ tur: 'iyi', metin: 'Sorun hocaya iletildi. Müsait olunca cevaplayacak.' })
    }
  }

  if (d?.mola) {
    return (
      <section className="cam-panel rounded-3xl p-5 text-center space-y-2 girdi">
        {d.secildim ? (
          <>
            <p className="text-6xl suzul" aria-hidden>
              🎤
            </p>
            <p className="text-2xl font-display font-extrabold renkli-yazi pb-1">Sıra sende!</p>
            <p className="text-slate-200">Çekilişte sen çıktın. Sınıfa bir fıkra anlat; istemezsen hoca yeniden çekecek.</p>
          </>
        ) : (
          <>
            <p className="text-5xl suzul" aria-hidden>
              ⏸️
            </p>
            <p className="text-xl font-display font-extrabold">Ders kısa bir mola verdi</p>
            <p className="text-slate-300 text-sm">Çekilişle biri fıkra anlatacak. Perdeye bak.</p>
          </>
        )}
      </section>
    )
  }

  const parmakDugmesi = (
    <button
      disabled={mesgul}
      onClick={() => gonder(d?.el ? 'el_indir' : 'el')}
      className={`rounded-2xl py-3 px-1 text-sm font-bold border transition active:scale-95 ${
        d?.el ? 'bg-amber-400/25 border-amber-300/60 text-amber-100 nabiz' : 'bg-white/5 border-white/10 hover:bg-white/10'
      }`}
    >
      <span className="flex justify-center h-10 items-center">
        <UiGorsel ad="dugme-parmak" boyut={40} />
      </span>
      {d?.el ? 'Elini indir' : 'Parmak kaldır'}
    </button>
  )
  const soruDugmesi = (
    <button
      disabled={mesgul}
      onClick={() => setSoruAcik((a) => !a)}
      className={`${slaytta ? 'col-span-full ' : ''}rounded-2xl py-3 px-1 text-sm font-bold border transition active:scale-95 ${
        soruAcik ? 'bg-sky-400/25 border-sky-300/60' : 'bg-white/5 border-white/10 hover:bg-white/10'
      }`}
    >
      <span className="flex justify-center h-10 items-center">
        <UiGorsel ad="dugme-soru" boyut={40} />
      </span>
      Soru sor
    </button>
  )
  const sikildimDugmesi = (
    <button
      disabled={mesgul}
      onClick={() => gonder(d?.sikildim ? 'sikildim_geri' : 'sikildim')}
      className={`rounded-2xl py-3 px-1 text-sm font-bold border transition active:scale-95 ${
        d?.sikildim ? 'bg-fuchsia-400/25 border-fuchsia-300/60 text-fuchsia-100' : 'bg-white/5 border-white/10 hover:bg-white/10'
      }`}
    >
      <span className="flex justify-center h-10 items-center">
        <UiGorsel ad="dugme-sikildim" boyut={40} />
      </span>
      {d?.sikildim ? 'Vazgeçtim' : 'Sıkıldım'}
    </button>
  )

  return (
    <section className="space-y-3">
      {takim.sayi > 0 && (
        <div className={`cam-panel rounded-2xl p-3 space-y-2 girdi ${takim.takim === null ? 'border-2 border-ze-cyan/70 bg-ze-cyan/10' : ''}`}>
          <p className="text-sm font-bold">
            {takim.takim ? (
              <>
                <TakimAmblemi no={takim.takim} boyut={28} /> {takimBilgisi(takim.takim).ad} takımdasın
              </>
            ) : (
              '🎯 Takımını seç'
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: takim.sayi }, (_, i) => i + 1).map((no) => {
              const b = takimBilgisi(no)
              return (
                <button
                  key={no}
                  disabled={mesgul || (oyunda && takim.takim !== null && takim.takim !== no)}
                  onClick={() => takim.takim !== no && takimSec(no)}
                  className={`rounded-xl px-3 py-2 text-sm font-bold border transition active:scale-95 ${
                    takim.takim === no ? `bg-gradient-to-br ${b.renk} border-white/40 text-white` : 'bg-white/5 border-white/10 hover:bg-white/10 disabled:opacity-35'
                  }`}
                >
                  <TakimAmblemi no={no} boyut={24} /> {b.ad}
                </button>
              )
            })}
          </div>
          {oyunda && takim.takim !== null && <p className="text-xs text-slate-400">Oyun sürerken takım değişmez.</p>}
        </div>
      )}
      {/* Bildirim düğmelerin üstündedir: alttaki tepki şeridi üzerine binmez */}
      {mesaj && (
        <p role="status" className={`text-sm rounded-xl p-3 ${mesaj.tur === 'iyi' ? 'text-emerald-200 bg-emerald-500/10' : 'text-rose-200 bg-rose-500/10'}`}>
          {mesaj.metin}
        </p>
      )}
      {/* Slaytta "Soru sor" ilk sırada ve bütün genişliktedir; "Sıkıldım" yoklamada, ders başında ve oyunda çizilmez */}
      <div className={`grid gap-2 ${sikildimVar && !slaytta ? 'grid-cols-3' : !sikildimVar && slaytta ? 'grid-cols-1' : 'grid-cols-2'}`} data-denetim="sinif-dugmeleri">
        {slaytta ? soruDugmesi : parmakDugmesi}
        {slaytta ? parmakDugmesi : soruDugmesi}
        {sikildimVar && sikildimDugmesi}
      </div>

      {soruAcik && (
        <form onSubmit={soruGonder} className="cam-panel rounded-2xl p-3 space-y-2 girdi">
          <textarea
            autoFocus
            rows={3}
            maxLength={280}
            placeholder={pano?.acik ? 'Sorunu yaz. Açık panoda arkadaşların da görüp +1 beğeni verebilir.' : 'Sorunu yaz. Adınla birlikte perdede zarf olarak görünür.'}
            className="giris-kutusu"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 flex-1">{metin.length} / 280</span>
            <button type="button" className="ikincil-buton !py-2" onClick={() => setSoruAcik(false)}>
              Vazgeç
            </button>
            <button disabled={mesgul || metin.trim().length < 3} className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold">
              Gönder
            </button>
          </div>
        </form>
      )}

      {bekleyen && (
        <form onSubmit={adAlVeDevamEt} className="cam-panel rounded-2xl p-3 space-y-2 girdi">
          <p className="text-sm font-bold">{numarali ? 'Önce öğrenci numaranı yaz' : 'Önce kendine bir takma ad seç'}</p>
          <p className="text-xs text-slate-400">{numarali ? 'Perdede adın ve soyadının baş harfiyle görünürsün.' : 'Perdede bu adla görünürsün.'}</p>
          <div className="flex gap-2">
            <input autoFocus required minLength={numarali ? 1 : 2} maxLength={numarali ? 20 : 24} inputMode={numarali ? 'numeric' : undefined} className="giris-kutusu" placeholder={numarali ? 'Öğrenci numaran' : 'Takma ad'} value={adGirdisi} onChange={(e) => setAdGirdisi(e.target.value)} />
            <button disabled={mesgul} className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold">Tamam</button>
          </div>
        </form>
      )}

      {pano?.acik && pano.sorular.length > 0 && (
        <div className="cam-panel rounded-2xl p-3 space-y-2" data-denetim="ogrenci-soru-panosu">
          <p className="text-xs font-bold text-amber-200">📋 Açık soru panosu (merak ettiğin soruya +1 ver, üste çıksın)</p>
          <ul className="space-y-1.5">
            {pano.sorular.slice(0, 8).map((s) => {
              const begendim = begendiklerim.includes(s.id)
              return (
                <li key={s.id} className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-start gap-2.5">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[11px] font-bold text-slate-400">{s.ad}</p>
                    <p className="text-xs text-slate-100 leading-snug break-words">{s.metin}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => soruBegen(s.id)}
                    className={`shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-mono font-extrabold border transition active:scale-95 ${
                      begendim ? 'bg-amber-400/25 border-amber-300 text-amber-100' : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    👍 {s.oy}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {d && d.sorular.length > 0 && (
        <ul className="text-xs text-slate-400 space-y-1">
          {d.sorular.slice(0, 3).map((s, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden>{s.durum === 'tamam' ? '✅' : '✉️'}</span>
              <span className="truncate flex-1">{s.metin}</span>
              <span>{s.durum === 'tamam' ? 'cevaplandı' : 'bekliyor'}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
