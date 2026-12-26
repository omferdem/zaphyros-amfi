import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { OYUNLAR, OYUN_BASLIKLARI, type OyunAnahtari } from '../lib/oyun'
import { HIZLAR, HIZ_OYUNLARI } from '../lib/zorluk'
import { baslatmaOzeti, hizAdi, zorlukOzeti } from '../lib/zorlukOzeti'
import { akisOlustur, sorulariGetir } from '../lib/akis'
import { supabase } from '../lib/supabase'
import { metniIndir, soruMetniYaz } from '../lib/soruBicimi'
import type { Soru } from '../lib/tipler'
import { paketleriGrupla } from '../lib/paket'
import { kartPaketleri } from '../lib/etkinlikKarti'
import { EN_AZ_KELIME, EN_COK_KELIME, KELIME_SURELERI, haftaninKelimeleri } from '../lib/bulmaca'
import { CENGEL_SURELERI } from '../lib/cengel'
import { oturumBaslat } from '../lib/veri'
import {
  BOLUMLER,
  acikEtkinlik,
  BECERI_DENEMESI,
  BULMACA_VARSAYILAN,
  beceriDenemesiKur,
  etkinlikAlani,
  etkinlikEkle,
  etkinlikGuncelle,
  etkinlikleriGetir,
  etkinlikKopyala,
  etkinlikSil,
  type EtkinlikBolumu,
  type EtkinlikSatiri,
} from '../lib/etkinlik'
import SoruBankasi from './SoruBankasi'
import UiGorsel from '../bilesenler/UiGorsel'
import { onayla } from '../lib/pencere'

const ZORLUKLAR = [
  { anahtar: 'kolay', ad: 'Kolay' },
  { anahtar: 'orta', ad: 'Orta' },
  { anahtar: 'zor', ad: 'Zor' },
] as const

/** Bölümün oyun modu seçenekleri. Quizde mod yoktur. */
function modSecenekleri(bolum: EtkinlikBolumu): { anahtar: string; ad: string }[] {
  if (bolum === 'quiz') return []
  if (bolum === 'bulmaca')
    return [
      ...KELIME_SURELERI.map((s) => ({ anahtar: String(s), ad: `🧩 Kare bulmaca · ${s} sn/kelime` })),
      ...CENGEL_SURELERI.map((s) => ({ anahtar: `cengel:${s}`, ad: `🗂️ Çengel · ${Math.round(s / 60)} dk (Bireysel)` })),
      ...[300, 480].flatMap((s) => [2, 3, 4].map((t) => ({ anahtar: `cengel:${s}:${t}`, ad: `🏆 Çengel ${t} Takım · ${Math.round(s / 60)} dk` }))),
    ]
  if (bolum === 'zapoot') return [{ anahtar: 'oneri', ad: '✨ Paketin önerilen modu' }, { anahtar: 'bireysel', ad: '🧑 Bireysel' }]
  return (Object.keys(OYUNLAR) as OyunAnahtari[]).map((k) => ({ anahtar: k, ad: `${OYUNLAR[k].emoji} ${OYUNLAR[k].ad}` }))
}

/**
 * Hocanın etkinlik alanı (Zapoot / Oyunlar / Quiz): derse bağlı olmayan, yoklamasız, yalnızca kodla girilen oturumlar.
 * Her satır bir etkinliktir: adı, soru paketi, oyun modu, soru sayısı ve zorluğu. Satıra basınca perde açılır ve etkinlik kendiliğinden başlar.
 */
export default function Etkinlikler() {
  const { bolum = '' } = useParams()
  if (!(bolum in BOLUMLER)) return <Navigate to="/panel" replace />
  return <EtkinlikAlani key={bolum} bolum={bolum as EtkinlikBolumu} />
}

function EtkinlikAlani({ bolum }: { bolum: EtkinlikBolumu }) {
  const navigate = useNavigate()
  const b = BOLUMLER[bolum]
  const [alan, setAlan] = useState<{ courseId: string; icerikId: string } | null>(null)
  const [satirlar, setSatirlar] = useState<EtkinlikSatiri[] | null>(null)
  const [paketAdlari, setPaketAdlari] = useState<string[]>([])
  const [paketModlari, setPaketModlari] = useState<Record<string, string>>({})
  const [paketKelimeSayisi, setPaketKelimeSayisi] = useState<Record<string, number>>({})
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState<string | null>(null)
  const [yenileniyor, setYenileniyor] = useState<string | null>(null)
  const [yeniAd, setYeniAd] = useState('')
  const [yeniPaket, setYeniPaket] = useState('')
  const [arsivde, setArsivde] = useState(false)
  const [arsivSayisi, setArsivSayisi] = useState(0)
  const [tumSorular, setTumSorular] = useState<Soru[]>([])
  const [yeniAkisAd, setYeniAkisAd] = useState('')
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [bankaSurum, setBankaSurum] = useState(0)
  const [denemePaketi, setDenemePaketi] = useState('')

  const soruSayisi = useRef<number | null>(null)
  /** Yeni satırın modu ve soru (bulmacada kelime) sayısı */
  const ilkAyar = (sayi = 20) => (bolum === 'bulmaca' ? { ...BULMACA_VARSAYILAN, adet: Math.min(BULMACA_VARSAYILAN.adet, sayi) } : { mod: modSecenekleri(bolum)[0]?.anahtar ?? 'bireysel', adet: Math.min(20, sayi) })

  const yukle = useCallback(async () => {
    try {
      const a = await etkinlikAlani(bolum)
      setAlan(a)
      const [l, sorular, digerleri] = await Promise.all([etkinlikleriGetir(a.courseId, arsivde), sorulariGetir(a.icerikId), etkinlikleriGetir(a.courseId, !arsivde)])
      setSatirlar(l)
      setArsivSayisi(arsivde ? l.length : digerleri.length)
      setTumSorular(sorular)
      soruSayisi.current = sorular.length
      // Bulmacada yalnız yeterli tek kelimelik cevabı olan paketler seçilir
      const gruplar = bolum === 'bulmaca' ? kartPaketleri(sorular, 'bulmaca') : paketleriGrupla(sorular).filter((g) => g.ad)
      setPaketAdlari(gruplar.map((g) => g.ad))
      setPaketModlari(Object.fromEntries(gruplar.map((g) => [g.ad, String(g.sorular[0]?.ek?.mod ?? '')])))
      setPaketKelimeSayisi(bolum === 'bulmaca' ? Object.fromEntries(gruplar.map((g) => [g.ad, haftaninKelimeleri(g.sorular, null).length])) : {})
    } catch {
      setHata('Etkinlikler yüklenemedi. Sayfayı yenileyip tekrar dene.')
    }
  }, [bolum, arsivde])

  useEffect(() => {
    yukle()
  }, [yukle])

  // Soru bankasında paket silinince ya da eklenince üstteki etkinlik listesi de tazelenir
  const bankaDegisti = useCallback(
    (sayi: number) => {
      if (soruSayisi.current !== null && soruSayisi.current !== sayi) void yukle()
    },
    [yukle],
  )
  const paketiSilinmis = (e: EtkinlikSatiri) => !e.akis_id && !!e.paket && !paketAdlari.includes(e.paket)

  const modlar = modSecenekleri(bolum)
  /** Satırın gerçekten oynanacak modu: "önerilen" ise paketin kendi modu */
  const cozulenMod = (e: EtkinlikSatiri): string => (e.mod === 'oneri' ? (paketModlari[e.paket] ?? 'bireysel') : e.mod)

  async function ekle() {
    if (!alan || !yeniAd.trim()) return
    setHata(null)
    try {
      await etkinlikEkle(
        alan.courseId,
        { ad: yeniAd.trim(), paket: yeniPaket, ...ilkAyar(), zorluk: 'orta' },
        (satirlar?.length ?? 0) + 1,
      )
      setYeniAd('')
      setYeniPaket('')
      await yukle()
    } catch {
      setHata('Etkinlik eklenemedi.')
    }
  }

  async function beceriDenemesiHazirla() {
    if (!alan || !denemePaketi) return
    setHata(null)
    setBilgi(null)
    try {
      const mevcut = [...(await etkinlikleriGetir(alan.courseId, false)), ...(await etkinlikleriGetir(alan.courseId, true))]
      const n = await beceriDenemesiKur(alan.courseId, denemePaketi, mevcut)
      setBilgi(n > 0 ? `Beceri denemesi için ${n} etkinlik eklendi. Aşağıdaki listeden sırayla ▶ Başlat de.` : 'Beceri denemesi etkinlikleri zaten var. Aşağıdaki listeden ▶ Başlat de.')
      await yukle()
    } catch {
      setHata('Beceri denemesi kurulamadı.')
    }
  }

  /** Yeni paket yüklenince, o paketi kullanan bir etkinlik yoksa paketin adıyla etkinlik satırı açar. */
  async function paketYuklendi(paketAdi: string, sayi: number) {
    if (!alan) return
    try {
      if (bolum === 'bulmaca' && !kartPaketleri(await sorulariGetir(alan.icerikId), 'bulmaca').some((g) => g.ad === paketAdi)) {
        setHata(`"${paketAdi}" paketinde yeterli tek kelimelik cevap yok, bulmaca kurulamaz.`)
        return void (await yukle())
      }
      const mevcut = await etkinlikleriGetir(alan.courseId)
      if (!mevcut.some((e) => e.paket === paketAdi)) {
        await etkinlikEkle(alan.courseId, { ad: paketAdi, paket: paketAdi, ...ilkAyar(sayi), zorluk: 'orta' }, mevcut.length + 1)
      }
      await yukle()
    } catch {
      setHata('Etkinlik satırı açılamadı; paket bankaya eklendi.')
    }
  }

  async function degistir(e: EtkinlikSatiri, alanlar: Partial<EtkinlikSatiri>) {
    setSatirlar((l) => l?.map((x) => (x.id === e.id ? { ...x, ...alanlar } : x)) ?? l)
    try {
      await etkinlikGuncelle(e.id, alanlar)
    } catch {
      setHata('Değişiklik kaydedilemedi.')
      yukle()
    }
  }

  async function arsivle(e: EtkinlikSatiri, arsiv: boolean) {
    try {
      await etkinlikGuncelle(e.id, { arsiv })
      await yukle()
    } catch {
      setHata('Arşiv işlemi yapılamadı.')
    }
  }

  async function kopyala(e: EtkinlikSatiri, hedef: EtkinlikBolumu) {
    if (!alan) return
    setHata(null)
    setBilgi(null)
    try {
      await etkinlikKopyala(e, alan.icerikId, hedef)
      setBilgi(`"${e.ad}" ${BOLUMLER[hedef].ad} bölümüne kopyalandı (sorularıyla birlikte).`)
    } catch {
      setHata('Etkinlik kopyalanamadı.')
    }
  }

  function disaAktar(e: EtkinlikSatiri) {
    const sorular = tumSorular.filter((q) => (q.ek?.paket ?? '') === e.paket)
    if (sorular.length === 0) return setHata('Bu etkinliğin paketinde soru yok.')
    metniIndir(soruMetniYaz(sorular, 'zomr'), e.paket || e.ad)
  }

  async function akisliEtkinlikEkle() {
    if (!alan || !yeniAkisAd.trim()) return
    setHata(null)
    try {
      const akis = await akisOlustur(alan.icerikId, yeniAkisAd.trim())
      await etkinlikEkle(alan.courseId, { ad: yeniAkisAd.trim(), paket: '', mod: 'bireysel', adet: 20, zorluk: 'orta', akis_id: akis.id }, (satirlar?.length ?? 0) + 1)
      setYeniAkisAd('')
      await yukle()
    } catch {
      setHata('Slaytlı etkinlik eklenemedi.')
    }
  }

  async function sil(e: EtkinlikSatiri) {
    if (!alan) return
    if (!(await onayla({ baslik: `"${e.ad}" etkinliği silinsin mi?`, metin: 'İçeriği (soru paketi, slayt akışı) de silinir. Başka bir etkinliğin kullandığı içerik korunur. Saklamak istiyorsan arşive kaldır.', onayEtiketi: 'Etkinliği sil', tehlike: true }))) return
    try {
      await etkinlikSil(e, alan.icerikId)
      setBankaSurum((n) => n + 1)
      await yukle()
    } catch {
      setHata('Etkinlik silinemedi.')
    }
  }

  async function baslat(e: EtkinlikSatiri) {
    if (!alan) return
    if (!e.akis_id && !e.paket) return setHata('Önce bu etkinliğe bir soru paketi seç.')
    setMesgul(e.id)
    setHata(null)
    try {
      // Bir bölümün bütün etkinlikleri aynı gizli şubeyi paylaşır ve yeni oturum açıktakini bitirir: sorulmadan
      // yapılırsa süren etkinlik katılanların telefonunda kendiliğinden "bitti" olur
      const acik = await acikEtkinlik(alan.courseId)
      if (acik) {
        const ayni = acik.baslik === e.ad
        const don = await onayla({
          baslik: `Şu anda açık bir etkinlik var: "${acik.baslik ?? 'Etkinlik'}"`,
          metin: ayni ? undefined : 'Açık etkinliğe dönersen yenisi başlatılmaz.',
          onayEtiketi: 'Açık etkinliğe dön',
          vazgecEtiketi: 'Seçenekleri gör',
        })
        if (don) {
          navigate(`/sahne/${acik.id}`)
          return
        }
        if (!(await onayla({ baslik: `"${acik.baslik ?? 'Etkinlik'}" bitirilip "${e.ad}" yeniden başlatılsın mı?`, metin: 'Katılanların ekranında "Etkinlik bitti" görünür.', onayEtiketi: 'Bitir ve başlat', tehlike: true }))) {
          setMesgul(null)
          return
        }
      }
      const oturum = await oturumBaslat(alan.courseId, e.ad, null, false)
      if (e.akis_id) {
        // Slaytlı etkinlik: önce giriş ekranı (kod ve karekod); hoca "Derse geç" ile akışı açar. Yoklama alınmaz.
        await supabase.from('sessions').update({ lesson_id: e.akis_id }).eq('id', oturum)
        navigate(`/sahne/${oturum}`)
      } else navigate(`/sahne/${oturum}?etkinlik=${e.id}`)
    } catch {
      setHata('Etkinlik başlatılamadı.')
      setMesgul(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/panel" className="text-sm text-slate-400 hover:text-white">
          ← Derslerim
        </Link>
        <h1 className="text-3xl font-extrabold">
          {bolum === 'ders' ? <span aria-hidden>📚</span> : <UiGorsel ad={bolum === 'oyun' ? 'oyunlar' : (bolum as 'zapoot' | 'quiz' | 'bulmaca')} boyut={48} />} {b.ad}
        </h1>
      </div>
      <p className="text-sm text-slate-300">
        {b.aciklama} Yoklama alınmaz ve şube listelerine yazılmaz; öğrenciler perdedeki kodu girer ve bir takma adla katılır.
      </p>

      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">{hata}</p>}

      {bolum === 'oyun' && !arsivde && (
        <section className="cam-panel rounded-2xl p-4 space-y-2" data-denetim="beceri-denemesi">
          <h2 className="text-lg font-bold">🎯 Beceri denemesi</h2>
          <p className="text-sm text-slate-300">
            Hedefi Vur, Keskin Nişancı ve Mahalle Kapışması'nın 8 saniyelik atış aşamasını gerçek öğrencilerle denemek için üç hazır etkinlik kurar ({BECERI_DENEMESI.map((b) => b.ad.replace('Beceri denemesi: ', '')).join(', ')}; her biri {8} soru). Sırayla oynat; telefonlardaki otomatik atış oranı, tamamlama süresi ve cihazlar kaydedilir.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select className="giris-kutusu !w-auto text-sm max-w-64" value={denemePaketi} onChange={(e) => setDenemePaketi(e.target.value)} aria-label="Deneme için soru paketi">
              <option value="">Soru paketi seç…</option>
              {paketAdlari.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-40" disabled={!denemePaketi || !alan} onClick={() => void beceriDenemesiHazirla()}>
              Üç oyunu hazırla
            </button>
            <Link to="/panel/beceri-ozeti" className="text-sm text-slate-300 underline hover:text-white">
              Beceri denemesi özeti →
            </Link>
          </div>
          {paketAdlari.length === 0 && <p className="text-xs text-amber-200">Önce aşağıdaki soru bankasına en az {8} soruluk bir paket yükle.</p>}
          <p className="text-[11px] text-slate-400">Kayıtlar yalnız etkinliklerde tutulur ve 24 saat sonra silinir; özeti o süre içinde dosya olarak indir.</p>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-bold">{arsivde ? 'Arşiv' : 'Etkinliklerim'}</h2>
          <button className="text-xs text-slate-300 underline hover:text-white" onClick={() => setArsivde((a) => !a)}>
            {arsivde ? '← Etkinliklerime dön' : `📦 Arşiv (${arsivSayisi})`}
          </button>
        </div>
        {bilgi && <p className="text-sm text-emerald-300">{bilgi}</p>}
        {satirlar === null ? (
          <p className="text-sm text-slate-400">Yükleniyor…</p>
        ) : satirlar.length === 0 ? (
          <div className="flex items-center gap-3">
            <UiGorsel ad="bos-liste" boyut={88} />
            <p className="text-sm text-slate-400">{bolum === 'ders' ? 'Henüz ders yok. Aşağıdan bir ad yazıp ekle, sonra slaytlarını ve sorularını düzenle.' : 'Henüz etkinlik yok. Aşağıdan ekle; önce soru bankasına bir paket yüklemen gerekir.'}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {satirlar.map((e) => (
              <li key={e.id} className="rounded-2xl border border-white/10 bg-white/5 p-3 flex flex-wrap items-center gap-2">
                <input
                  className="giris-kutusu !w-48 !py-1.5 font-semibold"
                  defaultValue={e.ad}
                  aria-label="Etkinlik adı"
                  onBlur={(ev) => ev.target.value.trim() && ev.target.value.trim() !== e.ad && degistir(e, { ad: ev.target.value.trim() })}
                />
                {e.akis_id && (
                  <Link to={`/panel/akis/${e.akis_id}`} className="ikincil-buton !py-1.5 text-sm" title="Slayt, video ve soru adımlarını düzenle">
                    🎞 Akışı düzenle (slayt ekle)
                  </Link>
                )}
                {!e.akis_id && <select className="giris-kutusu !w-auto !py-1.5 text-sm max-w-56" value={e.paket} onChange={(ev) => degistir(e, { paket: ev.target.value })} aria-label="Soru paketi">
                  <option value="">Paket seç…</option>
                  {paketiSilinmis(e) && <option value={e.paket}>{e.paket} (soruları silinmiş)</option>}
                  {paketAdlari.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>}
                {!e.akis_id && modlar.length > 0 && (
                  <select className="giris-kutusu !w-auto !py-1.5 text-sm" value={e.mod} onChange={(ev) => degistir(e, { mod: ev.target.value })} aria-label={bolum === 'bulmaca' ? 'Bulmaca türü ve süresi' : 'Oyun modu'}>
                    {bolum !== 'bulmaca' && !modlar.some((m) => m.anahtar === e.mod) && <option value={e.mod}>✨ Paketin önerilen modu</option>}
                    {bolum === 'oyun'
                      ? OYUN_BASLIKLARI.map((g) => (
                          <optgroup key={g.grup} label={g.ad}>
                            {g.oyunlar.map((k) => (
                              <option key={k} value={k}>
                                {OYUNLAR[k].emoji} {OYUNLAR[k].ad}
                              </option>
                            ))}
                          </optgroup>
                        ))
                      : modlar.map((m) => (
                          <option key={m.anahtar} value={m.anahtar}>
                            {m.ad}
                          </option>
                        ))}
                  </select>
                )}
                {!e.akis_id && e.mod === 'oneri' && (
                  <span className="text-xs text-amber-200" title="Paketin hazırlanmış oyun modu; yoksa bireysel oynanır">
                    Önerilen: {paketModlari[e.paket] && paketModlari[e.paket] in OYUNLAR ? OYUNLAR[paketModlari[e.paket] as OyunAnahtari].ad : 'yok (bireysel)'}
                  </span>
                )}
                {paketiSilinmis(e) && <span className="text-xs text-amber-200" data-denetim="paketi-silinmis">Soru yok: başka paket seç ya da satırı sil</span>}
                {!e.akis_id && bolum === 'bulmaca' && !paketiSilinmis(e) && (
                  <label className="flex items-center gap-1 text-xs text-slate-300">
                    Kelime
                    <input
                      type="number"
                      min={EN_AZ_KELIME}
                      max={Math.min(EN_COK_KELIME, Math.max(EN_AZ_KELIME, paketKelimeSayisi[e.paket] || EN_COK_KELIME))}
                      className="giris-kutusu !w-20 !px-3 !py-1.5 text-sm"
                      aria-label="Kelime sayısı"
                      key={`${e.id}-${e.adet}`}
                      defaultValue={e.adet}
                      onBlur={(ev) => {
                        const ust = Math.min(EN_COK_KELIME, Math.max(EN_AZ_KELIME, paketKelimeSayisi[e.paket] || EN_COK_KELIME))
                        const n = Math.min(ust, Math.max(EN_AZ_KELIME, Math.round(Number(ev.target.value)) || BULMACA_VARSAYILAN.adet))
                        if (n !== e.adet) degistir(e, { adet: n })
                        else ev.target.value = String(n)
                      }}
                    />
                    {paketKelimeSayisi[e.paket] > 0 && <span className="text-slate-400">/ {paketKelimeSayisi[e.paket]}</span>}
                  </label>
                )}
                {!e.akis_id && bolum !== 'bulmaca' && !paketiSilinmis(e) && <label className="flex items-center gap-1 text-xs text-slate-300">
                  Soru
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="giris-kutusu !w-20 !px-3 !py-1.5 text-sm"
                    defaultValue={e.adet}
                    onBlur={(ev) => {
                      const n = Math.min(100, Math.max(1, Number(ev.target.value) || 20))
                      if (n !== e.adet) degistir(e, { adet: n })
                    }}
                  />
                </label>}
                {!e.akis_id && bolum !== 'quiz' && bolum !== 'bulmaca' && (
                  <select className="giris-kutusu !w-auto !py-1.5 text-sm" value={e.zorluk} onChange={(ev) => degistir(e, { zorluk: ev.target.value as EtkinlikSatiri['zorluk'] })} aria-label="Zorluk">
                    {ZORLUKLAR.map((z) => (
                      <option key={z.anahtar} value={z.anahtar}>
                        {z.ad}
                      </option>
                    ))}
                  </select>
                )}
                {!e.akis_id && bolum !== 'quiz' && HIZ_OYUNLARI.includes(cozulenMod(e) as OyunAnahtari) && (
                  <select className="giris-kutusu !w-auto !py-1.5 text-sm" value={e.hiz ?? ''} onChange={(ev) => degistir(e, { hiz: (ev.target.value || null) as EtkinlikSatiri['hiz'] })} aria-label="Nişan ve turbo hızı">
                    <option value="">Hız: zorluğa göre ({hizAdi(null, e.zorluk)})</option>
                    {HIZLAR.map((h) => (
                      <option key={h.anahtar} value={h.anahtar}>
                        Hız: {h.ad}
                      </option>
                    ))}
                  </select>
                )}
                {!e.akis_id && bolum !== 'quiz' && e.paket && !paketiSilinmis(e) && zorlukOzeti(cozulenMod(e), e.zorluk, e.adet) && (
                  <span className="text-xs text-slate-300" data-denetim="zorluk-ozeti">
                    {zorlukOzeti(cozulenMod(e), e.zorluk, e.adet)}
                  </span>
                )}
                <span className="flex-1" />
                {!e.akis_id && e.paket && !paketiSilinmis(e) && !arsivde && cozulenMod(e) in OYUNLAR && (
                  <span className="text-xs text-slate-400 hidden xl:inline" data-denetim="baslatma-ozeti">
                    {baslatmaOzeti(OYUNLAR[cozulenMod(e) as OyunAnahtari].ad, cozulenMod(e), e.zorluk, e.hiz, e.adet)}
                  </span>
                )}
                {!arsivde && (
                  <button className="parlak-buton rounded-full px-4 py-1.5 text-sm" disabled={mesgul === e.id || paketiSilinmis(e)} onClick={() => baslat(e)}>
                    {mesgul === e.id ? 'Açılıyor…' : '▶ Başlat'}
                  </button>
                )}
                {!e.akis_id && e.paket && (
                  <button className="text-xs text-slate-300 hover:text-white px-2" onClick={() => disaAktar(e)} title="Paketin sorularını .txt (ZOMR) olarak indir">
                    ⬇ Dışa aktar
                  </button>
                )}
                {!e.akis_id && bolum !== 'bulmaca' && (
                  <select
                    className="giris-kutusu !w-auto !py-1 text-xs"
                    value=""
                    aria-label="Başka bölüme kopyala"
                    onChange={(ev) => ev.target.value && void kopyala(e, ev.target.value as EtkinlikBolumu)}
                  >
                    <option value="">Kopyala…</option>
                    {(Object.keys(BOLUMLER) as EtkinlikBolumu[])
                      .filter((k) => k !== bolum && k !== 'ders' && k !== 'bulmaca')
                      .map((k) => (
                        <option key={k} value={k}>
                          → {BOLUMLER[k].ad}
                        </option>
                      ))}
                  </select>
                )}
                <button className="text-xs text-amber-200 hover:text-amber-100 px-2" onClick={() => arsivle(e, !arsivde)} title={arsivde ? 'Arşivden çıkar' : 'Silmeden sakla'}>
                  {arsivde ? '↩ Arşivden çıkar' : '📦 Arşive kaldır'}
                </button>
                <button className="text-xs text-rose-300 hover:text-rose-200 px-2" onClick={() => sil(e)}>
                  Sil
                </button>
              </li>
            ))}
          </ul>
        )}

        {bolum !== 'ders' && <div className="flex flex-wrap items-center gap-2 pt-1">
          <input className="giris-kutusu !w-56" placeholder="Yeni etkinlik adı (ör. Hafta 3 ısınma)" value={yeniAd} onChange={(e) => setYeniAd(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ekle()} />
          <select className="giris-kutusu !w-auto text-sm max-w-56" value={yeniPaket} onChange={(e) => setYeniPaket(e.target.value)} aria-label="Yeni etkinliğin paketi">
            <option value="">Paket (sonra da seçilir)</option>
            {paketAdlari.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button className="ikincil-buton" disabled={!yeniAd.trim() || !alan} onClick={ekle}>
            + Etkinlik ekle
          </button>
          <button className="text-xs text-slate-400 hover:text-white px-2" disabled={yenileniyor !== null} onClick={() => { setYenileniyor('…'); void Promise.resolve(yukle()).then(() => setYenileniyor('✓ Liste güncel')).finally(() => setTimeout(() => setYenileniyor(null), 2000)) }} title="Soru bankasına yeni paket yükledinse listeyi tazele">
            {yenileniyor ?? '↻ Paketleri yenile'}
          </button>
        </div>}
        {!arsivde && bolum !== 'bulmaca' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input className="giris-kutusu !w-56" placeholder={bolum === 'ders' ? 'Yeni ders adı (ör. Açık ders: Teodise)' : 'Slaytlı etkinlik adı (ders gibi işlenir)'} value={yeniAkisAd} onChange={(e) => setYeniAkisAd(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void akisliEtkinlikEkle()} />
            <button className="ikincil-buton" disabled={!yeniAkisAd.trim() || !alan} onClick={() => void akisliEtkinlikEkle()} title="Slayt, video ve soru adımlarından oluşan bir akış kurar; yoklama aranmaz, kod ve karekodla girilir">
              {bolum === 'ders' ? '+ Ders ekle' : '+ Slaytlı etkinlik ekle'}
            </button>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{bolum === 'ders' ? 'Soru bankası' : `${b.ad} soru bankası`}</h2>
        <p className="text-sm text-slate-400">{bolum === 'ders' ? 'Derslerine soru adımı eklerken kullanacağın paketler.' : bolum === 'bulmaca' ? 'Derslerindeki bulmaca paketlerini "Başka dersten paket çek" ile buraya al ya da yeni paket yükle; paket gelince yukarıda etkinliği hazır olur.' : 'Bu bölümün soru paketleri. Etkinlik satırları buradaki paketlerden seçer.'}</p>
        {alan && <SoruBankasi key={bankaSurum} icerikId={alan.icerikId} yuklendi={paketYuklendi} bulmaca={bolum === 'bulmaca'} sayiDegisti={bankaDegisti} />}
      </section>
    </div>
  )
}

