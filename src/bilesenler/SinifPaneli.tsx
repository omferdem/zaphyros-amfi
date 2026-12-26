import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { sikildiSayisi, sikildiUyarisi, type SinifDurumu, type SinifKomutu, type SinifOlayi } from '../lib/sinif'
import { useSahne } from '../lib/katmanlar'
import { SORU_PANOSU_OLAYI, sonPanoDurumu, tazeleGonder, tazeleKonusu } from '../lib/tazele'
import { yayinGonder } from '../lib/yayin'
import { sahneNotuOku, sahneNotuYaz } from '../lib/sahneNotu'
import { toastGoster } from '../lib/hocaToast'
import {
  SINIF_NABIZ_KANALI,
  karisikSlaytOzeti,
  karistiUyarisiMi,
  soruKipiGonder,
  sorulariSirala,
  type PanoYayini,
  type SoruKipi,
} from '../lib/sinifNabzi'

export interface SinifNabizDurumu {
  soruKipi: SoruKipi
  kipDegistir: (yeni: SoruKipi) => void
  oylar: Record<string, number>
  karisti: (adimId: string | null) => { sayi: number; uyari: boolean }
}

/**
 * Sınıf etkileşiminin hoca tarafı durumu. Sahne giriş yapmış hoca olarak anahtarsız çağırır ve veritabanı
 * değişikliklerini canlı izler; kumanda anahtarıyla çağırır ve birkaç saniyede bir sorar.
 */
export function useSinifDurumu(oturum: string, anahtar: string | null, etkin: boolean, canli: boolean, aktifAdimId: string | null = null) {
  const [d, setD] = useState<SinifDurumu | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [soruKipi, setSoruKipi] = useState<SoruKipi>('zarf')
  const [oySayilari, setOySayilari] = useState<Record<string, number>>({})
  const [uzakKaristi, setUzakKaristi] = useState<{ adimId: string; sayi: number; uyari: boolean } | null>(null)
  const [karistiSayac, setKaristiSayac] = useState(0)
  const oyHaritasi = useRef<Map<string, Set<string>>>(new Map())
  const karistiHaritasi = useRef<Map<string, { etiket: string; kisiler: Set<string> }>>(new Map())
  const uyarılanAdimlar = useRef<Set<string>>(new Set())
  const sonIstek = useRef(0)

  // Sahne açılışında oturum notundaki soru kipini geri yükler
  useEffect(() => {
    if (!etkin || !canli || !oturum) return
    void sahneNotuOku(oturum).then((not) => {
      if (not.soruKipi === 'pano') setSoruKipi('pano')
    })
  }, [oturum, etkin, canli])

  // Sahne: öğrencilerin soru beğenilerini, slayt "anlamadım" bildirimlerini ve kumandanın kip seçimini dinler
  useEffect(() => {
    if (!etkin || !canli || !oturum) return
    const kanal = supabase
      .channel(SINIF_NABIZ_KANALI(oturum), { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'soru_oy' }, ({ payload }) => {
        const p = payload as { id?: string; k?: string; oy?: boolean } | null
        if (!p?.id || !p.k) return
        const kume = oyHaritasi.current.get(p.id) ?? new Set<string>()
        if (p.oy) kume.add(p.k)
        else kume.delete(p.k)
        oyHaritasi.current.set(p.id, kume)
        const yeni: Record<string, number> = {}
        for (const [id, s] of oyHaritasi.current) if (s.size > 0) yeni[id] = s.size
        setOySayilari(yeni)
      })
      .on('broadcast', { event: 'karisti' }, ({ payload }) => {
        const p = payload as { adimId?: string; etiket?: string; k?: string; durum?: boolean } | null
        if (!p?.adimId || !p.k) return
        const kayit = karistiHaritasi.current.get(p.adimId) ?? { etiket: p.etiket || 'Slayt', kisiler: new Set<string>() }
        if (p.etiket) kayit.etiket = p.etiket
        if (p.durum) kayit.kisiler.add(p.k)
        else kayit.kisiler.delete(p.k)
        karistiHaritasi.current.set(p.adimId, kayit)
        setKaristiSayac((x) => x + 1)
        void sahneNotuYaz(oturum, { karisik: karisikSlaytOzeti(karistiHaritasi.current) })
      })
      .on('broadcast', { event: 'soru_kipi' }, ({ payload }) => {
        const kip = (payload as { kip?: SoruKipi } | null)?.kip
        if (kip === 'zarf' || kip === 'pano') {
          setSoruKipi(kip)
          void sahneNotuYaz(oturum, { soruKipi: kip })
        }
      })
      .subscribe()
    return () => {
      void supabase.removeChannel(kanal)
    }
  }, [oturum, etkin, canli])

  // Kumanda: sahnenin tazele kanalından yayınladığı soru panosu ve "kafam karıştı" özetini dinler
  useEffect(() => {
    if (!etkin || canli) return
    const uygula = (veri: unknown) => {
      const p = veri as PanoYayini | null
      if (!p) return
      setSoruKipi(p.acik ? 'pano' : 'zarf')
      const o: Record<string, number> = {}
      for (const s of p.sorular ?? []) if (s.oy > 0) o[s.id] = s.oy
      setOySayilari(o)
      setUzakKaristi(p.karisti ?? null)
    }
    uygula(sonPanoDurumu())
    const dinle = (e: Event) => uygula((e as CustomEvent).detail)
    window.addEventListener(SORU_PANOSU_OLAYI, dinle)
    return () => window.removeEventListener(SORU_PANOSU_OLAYI, dinle)
  }, [etkin, canli])

  const yenile = useCallback(async () => {
    const n = ++sonIstek.current
    const { data, error } = await supabase.rpc('sinif_goster', { p_session: oturum, p_anahtar: anahtar })
    if (n !== sonIstek.current) return
    if (error || !data || (data as { hata?: string }).hata) return
    setD(data as SinifDurumu)
  }, [oturum, anahtar])

  useEffect(() => {
    if (!etkin) return
    yenile()
    // Veritabanını canlı dinlemek sunucuyu en çok yoran işti; parmak ve soru birkaç saniyede bir sorulur
    const t = setInterval(yenile, canli ? 5000 : 4000)
    return () => clearInterval(t)
  }, [oturum, etkin, canli, yenile])

  const komut = useCallback(
    async (k: SinifKomutu, id?: string): Promise<{ secilen?: string; hata?: string }> => {
      setHata(null)
      const { data, error } = await supabase.rpc('sinif_komut', { p_session: oturum, p_anahtar: anahtar, p_komut: k, p_id: id ?? null })
      tazeleGonder(oturum, 'sinif')
      await yenile()
      const sonuc = (data ?? {}) as { secilen?: string; hata?: string }
      if (error || sonuc.hata === 'yetki_yok') setHata('Komut gönderilemedi.')
      else if (sonuc.hata === 'kimse_yok') setHata('Çekilecek kimse kalmadı.')
      else if (sonuc.hata === 'sinir') setHata('En fazla 3 çekiliş yapılabilir.')
      return sonuc
    },
    [oturum, anahtar, yenile],
  )

  /** Başka telefondan gelen öğrenciye izin verir (kaydı o telefona taşınır) ya da denemeyi listeden kaldırır. */
  const girisYanitla = useCallback(
    async (cihaz: string, izin: boolean) => {
      setHata(null)
      const { data, error } = await supabase.rpc('girisi_yanitla', { p_session: oturum, p_cihaz: cihaz, p_izin: izin, p_anahtar: anahtar })
      const h = (data as { hata?: string } | null)?.hata
      if (error || (h && h !== 'deneme_yok')) setHata('Öğrenci serbest bırakılamadı.')
      await yenile()
    },
    [oturum, anahtar, yenile],
  )

  const kipDegistir = useCallback(
    (yeni: SoruKipi) => {
      setSoruKipi(yeni)
      if (canli) void sahneNotuYaz(oturum, { soruKipi: yeni })
      else soruKipiGonder(oturum, yeni)
    },
    [oturum, canli],
  )

  const katilan = d?.katilan ?? 0
  // Sahne: aktif slaytta takılanlar eşiği ilk kez aştığında kısa bildirim verir ve telefonlara/kumandaya durumu yayınlar
  useEffect(() => {
    if (!etkin || !canli || !oturum) return
    const sorular = sorulariSirala((d?.olaylar ?? []).filter((o) => o.tur === 'soru'), oySayilari)
    const aktifKayit = aktifAdimId ? karistiHaritasi.current.get(aktifAdimId) : undefined
    const sayi = aktifKayit?.kisiler.size ?? 0
    const uyari = sayi > 0 && karistiUyarisiMi(sayi, katilan)
    if (uyari && aktifAdimId && !uyarılanAdimlar.current.has(aktifAdimId)) {
      uyarılanAdimlar.current.add(aktifAdimId)
      toastGoster(`😕 Bu slaytta ${sayi} öğrenci zorlandı`)
    }
    const yayin: PanoYayini = {
      acik: soruKipi === 'pano',
      sorular: sorular.map((s) => ({ id: s.id, ad: s.ad, metin: s.metin, oy: s.oy })),
      karisti: aktifAdimId && sayi > 0 ? { adimId: aktifAdimId, sayi, uyari } : null,
    }
    void yayinGonder(tazeleKonusu(oturum), 'soru_panosu', { ...yayin })
  }, [oturum, etkin, canli, d, soruKipi, oySayilari, aktifAdimId, katilan, karistiSayac])

  const nabiz = useMemo<SinifNabizDurumu>(
    () => ({
      soruKipi,
      kipDegistir,
      oylar: oySayilari,
      karisti: (adimId: string | null) => {
        if (!adimId) return { sayi: 0, uyari: false }
        if (!canli) return uzakKaristi?.adimId === adimId ? { sayi: uzakKaristi.sayi, uyari: uzakKaristi.uyari } : { sayi: 0, uyari: false }
        const sayi = karistiHaritasi.current.get(adimId)?.kisiler.size ?? 0
        return { sayi, uyari: sayi > 0 && karistiUyarisiMi(sayi, katilan) }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [soruKipi, kipDegistir, oySayilari, canli, uzakKaristi, katilan, karistiSayac],
  )

  return { d, komut, hata, girisYanitla, nabiz }
}

/** Seçilen kişi: çekilişte "cekildi" durumundaki sıkıldım kaydı */
function secilenKisi(d: SinifDurumu): SinifOlayi | undefined {
  return d.olaylar.find((o) => o.tur === 'sikildim' && o.durum === 'cekildi')
}

/**
 * Hocanın görüp yönettiği sınıf etkileşimi. mod 'perde': perdenin üstünde kenarlarda yüzen parmaklar, zarflar,
 * sıkıldım göstergesi ve tam ekran uyarı ile mola. mod 'kumanda': telefonda sıradan bir kart.
 */
export default function SinifPaneli({
  d,
  komut,
  hata,
  girisYanitla,
  mod,
  nabiz,
  aktifAdimId = null,
}: {
  d: SinifDurumu | null
  komut: (k: SinifKomutu, id?: string) => Promise<unknown>
  hata: string | null
  girisYanitla: (cihaz: string, izin: boolean) => Promise<void>
  mod: 'perde' | 'kumanda'
  nabiz?: SinifNabizDurumu
  aktifAdimId?: string | null
}) {
  const [acikSoru, setAcikSoru] = useState<string | null>(null)
  const [susturulan, setSusturulan] = useState(false)
  const uyari = d ? sikildiUyarisi(d) : false

  // Uyarı yeniden çıkabilsin: sıkıldım sayısı eşiğin altına düşünce susturma kalkar
  useEffect(() => {
    if (!uyari) setSusturulan(false)
  }, [uyari])

  const molaKatmani = useSahne('menu', mod === 'perde' && !!d?.mola)
  const uyariKatmani = useSahne('menu', mod === 'perde' && uyari && !susturulan)
  const soruKatmani = useSahne('menu', mod === 'perde' && !!d?.olaylar.some((o) => o.tur === 'soru' && o.id === acikSoru))
  if (!d) return null
  const eller = d.olaylar.filter((o) => o.tur === 'el')
  const hamSorular = d.olaylar.filter((o) => o.tur === 'soru')
  const sorular = sorulariSirala(hamSorular, nabiz?.oylar ?? {})
  const acikPano = nabiz?.soruKipi === 'pano'
  const karistiDurum = nabiz ? nabiz.karisti(aktifAdimId) : { sayi: 0, uyari: false }
  const engelli = d.engelli ?? []
  const sikilan = sikildiSayisi(d)
  const secilen = secilenKisi(d)
  const soru = sorular.find((s) => s.id === acikSoru)
  const perde = mod === 'perde'

  const molaPaneli = d.mola && (
    <div {...molaKatmani} className={perde ? 'fixed inset-0 z-50 bg-slate-950/90 backdrop-blur flex items-center justify-center p-6' : ''}>
      <div className="cam-panel rounded-3xl p-6 sm:p-10 text-center space-y-4 max-w-2xl w-full girdi">
        <p className={`${perde ? 'text-8xl' : 'text-5xl'} suzul`} aria-hidden>
          {secilen ? '🎤' : '⏸️'}
        </p>
        <p className="text-sm font-mono uppercase tracking-widest text-slate-400">Mola · çekiliş {d.cekilis} / 3</p>
        {secilen ? (
          <>
            <p className={`${perde ? 'text-5xl sm:text-6xl' : 'text-3xl'} font-display font-extrabold renkli-yazi pb-2`}>{secilen.ad}</p>
            <p className="text-lg text-slate-200">fıkra anlatacak!</p>
          </>
        ) : (
          <p className="text-xl font-bold">Ders durdu. Sıkıldım diyenler arasından çekiliş yapılacak.</p>
        )}
        <div className="flex flex-wrap gap-3 justify-center pt-2">
          {secilen && (
            <button className="parlak-buton rounded-xl px-5 py-3 font-bold" onClick={() => komut('cekilis_anlatti')}>
              Anlattı, derse dön
            </button>
          )}
          <button className="ikincil-buton" disabled={d.cekilis >= 3} onClick={() => komut('cekilis')}>
            {secilen ? `Kabul etmedi, yeniden çek (${d.cekilis}/3)` : '🎲 Çekiliş yap'}
          </button>
          <button className="ikincil-buton" onClick={() => komut('derse_don')}>
            Derse dön
          </button>
        </div>
        {hata && <p className="text-sm text-rose-300">{hata}</p>}
      </div>
    </div>
  )

  const uyariPaneli = uyari && !susturulan && (
    <div {...uyariKatmani} className={perde ? 'fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6' : ''}>
      <div className="cam-panel rounded-3xl p-6 sm:p-10 text-center space-y-4 max-w-xl w-full pop">
        <p className={`${perde ? 'text-9xl' : 'text-6xl'} nabiz`} aria-hidden>
          😵
        </p>
        <p className="text-2xl sm:text-3xl font-display font-extrabold">Sınıf sıkıldı!</p>
        <p className="text-slate-300">
          {d.katilan > 0 ? `${sikilan} / ${d.katilan} kişi` : `${sikilan} kişi`} sıkıldım dedi.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            className="parlak-buton rounded-xl px-5 py-3 font-bold"
            onClick={async () => {
              await komut('mola_ac')
              await komut('cekilis')
            }}
          >
            ⏸ Dersi durdur, çekiliş yap
          </button>
          <button className="ikincil-buton" onClick={() => setSusturulan(true)}>
            Devam et
          </button>
        </div>
      </div>
    </div>
  )

  const sorularPaneli = sorular.length > 0 && (
    <div className={perde ? 'flex flex-col gap-2 items-end max-w-sm' : 'space-y-2'}>
      {nabiz && (
        <div className="flex items-center gap-1 rounded-full bg-slate-950/80 border border-white/15 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => nabiz.kipDegistir('zarf')}
            className={`rounded-full px-2.5 py-1 transition ${!acikPano ? 'bg-sky-500/35 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            ✉️ Zarf
          </button>
          <button
            type="button"
            onClick={() => nabiz.kipDegistir('pano')}
            className={`rounded-full px-2.5 py-1 transition ${acikPano ? 'bg-amber-400/35 text-amber-100' : 'text-slate-400 hover:text-white'}`}
          >
            📋 Açık pano
          </button>
        </div>
      )}
      {sorular.slice(0, perde ? 4 : sorular.length).map((s) =>
        acikPano ? (
          <button
            key={s.id}
            onClick={() => setAcikSoru(s.id)}
            className="pop w-full rounded-2xl bg-slate-950/85 border border-amber-300/45 px-4 py-2.5 text-left hover:border-amber-300 shadow-lg space-y-1"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-200 truncate">{s.ad}</span>
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 font-mono font-extrabold text-amber-200 shrink-0">👍 {s.oy}</span>
            </div>
            <p className={`${perde ? 'text-sm' : 'text-xs'} font-semibold text-slate-100 line-clamp-2`}>{s.metin}</p>
          </button>
        ) : (
          <button
            key={s.id}
            onClick={() => setAcikSoru(s.id)}
            className="pop flex items-center gap-2 rounded-2xl bg-sky-500/20 border border-sky-300/40 px-4 py-2 text-left hover:bg-sky-500/30"
          >
            <span className={perde ? 'text-3xl' : 'text-xl'} aria-hidden>
              ✉️
            </span>
            <span className="font-bold truncate">{s.ad}</span>
            {s.oy > 0 && <span className="text-xs font-mono font-bold text-amber-200">👍 {s.oy}</span>}
            {!perde && <span className="text-xs text-slate-300 truncate">{s.metin}</span>}
          </button>
        ),
      )}
      {perde && sorular.length > 4 && <span className="text-xs font-bold text-sky-200">+{sorular.length - 4} soru daha</span>}
    </div>
  )

  const ellerPaneli = eller.length > 0 && (
    <div className={perde ? 'flex flex-col gap-2 items-end' : 'space-y-2'}>
      {eller.slice(0, perde ? 5 : eller.length).map((o, i) => (
        <button
          key={o.id}
          onClick={() => komut('el_indir', o.id)}
          title="Söz verdim: eli indir"
          className="pop flex items-center gap-2 rounded-2xl bg-amber-400/20 border border-amber-300/50 px-4 py-2 hover:bg-amber-400/30"
        >
          <span className="text-xs font-mono text-amber-200">{i + 1}</span>
          <span className={perde ? 'text-3xl' : 'text-xl'} aria-hidden>
            ✋
          </span>
          <span className="font-bold">{o.ad}</span>
        </button>
      ))}
      {perde && eller.length > 5 && <span className="text-xs font-bold text-amber-200">+{eller.length - 5} el daha</span>}
      {eller.length > 1 && (
        <button className="text-xs text-slate-400 hover:text-white" onClick={() => komut('eller_indir')}>
          Hepsini indir
        </button>
      )}
    </div>
  )

  const engelliPaneli = engelli.length > 0 && (
    <div className={perde ? 'flex flex-col gap-2 items-end' : 'space-y-2'} data-denetim="engelli-giris">
      {engelli.slice(0, perde ? 3 : engelli.length).map((o) => (
        <div key={o.id} className="pop rounded-2xl bg-emerald-400/15 border border-emerald-300/50 px-4 py-2 space-y-1.5">
          <p className="text-sm">
            📱 <b>{o.ad}</b> başka telefondan girmek istiyor
          </p>
          <div className="flex gap-2">
            <button className="parlak-buton rounded-lg px-3 py-1.5 text-xs font-bold" onClick={() => void girisYanitla(o.id, true)} title="Kaydı ve puanı yeni telefona geçer, eski telefon dersten çıkar">
              Serbest bırak
            </button>
            <button className="ikincil-buton !py-1.5 text-xs" onClick={() => void girisYanitla(o.id, false)}>
              Yoksay
            </button>
          </div>
        </div>
      ))}
      {perde && engelli.length > 3 && <span className="text-xs font-bold text-emerald-200">+{engelli.length - 3} kişi daha</span>}
    </div>
  )

  const soruAyrinti = soru && (
    <div {...soruKatmani} className={perde ? 'fixed inset-0 z-50 bg-slate-950/85 backdrop-blur flex items-center justify-center p-6' : 'cam-panel rounded-2xl p-4'}>
      <div className="cam-panel rounded-3xl p-6 sm:p-10 max-w-3xl w-full space-y-5 pop">
        <p className="text-sm text-sky-300 font-bold">✉️ {soru.ad} soruyor</p>
        <p className={`${perde ? 'text-3xl sm:text-4xl' : 'text-lg'} font-display font-extrabold leading-snug`}>{soru.metin}</p>
        <div className="flex gap-3">
          <button
            className="parlak-buton rounded-xl px-5 py-3 font-bold"
            onClick={() => {
              setAcikSoru(null)
              komut('soru_tamam', soru.id)
            }}
          >
            Cevaplandı
          </button>
          <button className="ikincil-buton" onClick={() => setAcikSoru(null)}>
            Sonra bakarım
          </button>
        </div>
      </div>
    </div>
  )

  const gosterge = (sikilan > 0 || d.mola) && !d.mola && (
    <div
      className={
        perde
          ? 'fixed left-4 bottom-4 z-30 rounded-full bg-fuchsia-500/20 border border-fuchsia-300/40 px-4 py-1.5 text-sm font-bold'
          : 'text-sm font-bold text-fuchsia-200'
      }
    >
      😮‍💨 {sikilan}
      {d.katilan > 0 ? ` / ${d.katilan}` : ''} sıkıldı
    </div>
  )

  const karistiGostergesi = karistiDurum.sayi > 0 && !d.mola && (
    <div
      data-denetim="slayt-karisti-sayaci"
      className={
        perde
          ? `fixed left-4 ${sikilan > 0 ? 'bottom-14' : 'bottom-4'} z-30 rounded-full px-4 py-1.5 text-sm font-bold border ${
              karistiDurum.uyari ? 'bg-amber-400/25 border-amber-300 text-amber-100 nabiz' : 'bg-slate-900/80 border-white/20 text-slate-200'
            }`
          : `text-sm font-bold ${karistiDurum.uyari ? 'text-amber-300' : 'text-slate-300'}`
      }
    >
      😕 {karistiDurum.sayi} kişi bu slaytta zorlandı
    </div>
  )

  if (!perde) {
    const bos = !eller.length && !sorular.length && !sikilan && !karistiDurum.sayi && !d.mola && !engelli.length
    if (bos) return null
    return (
      <section className="cam-panel rounded-2xl p-4 space-y-3">
        <h2 className="font-bold text-sm">🙋 Sınıf</h2>
        {engelliPaneli}
        {ellerPaneli}
        {sorularPaneli}
        {karistiGostergesi}
        {gosterge}
        {sikilan > 0 && !d.mola && (
          <button
            className="ikincil-buton !py-2 text-sm"
            onClick={async () => {
              await komut('mola_ac')
              await komut('cekilis')
            }}
          >
            ⏸ Durdur ve çekiliş yap
          </button>
        )}
        {molaPaneli}
        {uyariPaneli}
        {soruAyrinti}
        {hata && !d.mola && <p className="text-xs text-rose-300">{hata}</p>}
      </section>
    )
  }

  return (
    <>
      {/* Perde yerleşim haritası: sağ sütun (üstten) el kaldırma, altında soru zarfları; sol altta sıkıldım göstergesi.
          Alt orta (oyun kontrol çubuğu) ve sağ alt (ders kodu) başka bileşenlere ayrılmıştır; hiçbiri üst üste binmez. */}
      {(eller.length > 0 || sorular.length > 0 || engelli.length > 0) && (
        <div className="fixed top-20 z-30 flex flex-col gap-3 items-end max-w-[30vw] max-sm:max-w-[62vw] max-h-[60vh] overflow-hidden" style={{ right: 'calc(var(--perde-sag, 0px) + 16px)' }}>
          {engelliPaneli}
          {ellerPaneli}
          {sorularPaneli}
        </div>
      )}
      {karistiGostergesi}
      {gosterge}
      {uyariPaneli}
      {molaPaneli}
      {soruAyrinti}
    </>
  )
}
