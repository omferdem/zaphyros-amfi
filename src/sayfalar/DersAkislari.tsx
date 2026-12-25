import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Akis, Ders, Sunum } from '../lib/tipler'
import { adimlarEkle, adimlariGetir, sorulariGetir, akisOlustur, akisiCogalt, adimIsaretiniBosalt, akislariGetir, gorselleriHazirla, sunumSil, sunumlariGetir } from '../lib/akis'
import { tarihSaat } from '../lib/bicim'
import { icerigiDisaAktar, icerigiIceAktar, paketiOku } from '../lib/icerikAktar'
import SoruBankasi from './SoruBankasi'
import HaftaGetir from '../bilesenler/HaftaGetir'
import SunumSayfalari from '../bilesenler/SunumSayfalari'
import TopluAkis from '../bilesenler/TopluAkis'
import UiGorsel from '../bilesenler/UiGorsel'
import { onayla } from '../lib/pencere'
import { haftaninKartlari, kartAyari } from '../lib/etkinlikKarti'
import { sunumYazisiz } from '../lib/slaytYolu'

/** Ders sayfasındaki "Ders akışları" sekmesi: akışlar ve dersin sunum kitaplığı. */
export default function DersAkislari({ ders }: { ders: Ders }) {
  const navigate = useNavigate()
  const [akislar, setAkislar] = useState<Akis[] | null>(null)
  const [sunumlar, setSunumlar] = useState<Sunum[]>([])
  const [yeniAd, setYeniAd] = useState('')
  const [isleniyor, setIsleniyor] = useState<{ id: string; metin: string } | null>(null)
  const [donemler, setDonemler] = useState<{ id: string; ad: string; donem: string | null }[]>([])
  const [hata, setHata] = useState<string | null>(null)
  const [aktarmaDurumu, setAktarmaDurumu] = useState<string | null>(null)
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [acikSunum, setAcikSunum] = useState<string | null>(null)
  // İçe aktarmadan sonra soru paketleri listesi yeniden kurulsun
  const [bankaSurumu, setBankaSurumu] = useState(0)

  const yukle = useCallback(async () => {
    try {
      const [a, s, d] = await Promise.all([
        akislariGetir(ders.subject_id),
        sunumlariGetir(ders.subject_id),
        supabase.from('courses').select('id, ad, donem').eq('subject_id', ders.subject_id).order('olusturuldu'),
      ])
      setAkislar(a)
      setSunumlar(s)
      // Aynı dönemin şubeleri tek satır sayılır (ilk şubenin sayfasına gider).
      const tum = (d.data ?? []) as { id: string; ad: string; donem: string | null }[]
      setDonemler(tum.filter((x, i) => tum.findIndex((y) => y.donem === x.donem) === i))
    } catch {
      setHata('Akışlar yüklenemedi.')
    }
  }, [ders.subject_id])

  useEffect(() => {
    yukle()
  }, [yukle])

  async function olustur(e: React.FormEvent) {
    e.preventDefault()
    setHata(null)
    try {
      const akis = await akisOlustur(ders.subject_id, yeniAd || `${(akislar?.length ?? 0) + 1}. hafta`)
      navigate(`/panel/akis/${akis.id}`)
    } catch {
      setHata('Akış oluşturulamadı.')
    }
  }

  async function akisCogalt(a: Akis) {
    setHata(null)
    try {
      const yeni = await akisiCogalt(a, `${a.ad} (kopya)`)
      setBilgi(`"${yeni.ad}" oluşturuldu: bütün adımlar kopyalandı. Yeni dönemde ya da başka şubede düzenleyip kullanabilirsin.`)
      await yukle()
    } catch {
      setHata('Akış çoğaltılamadı.')
    }
  }

  // Her haftanın sonuna o haftanın bulmaca, Zapoot ve quiz kartı; geri almak için eklenenlerin kimlikleri tutulur
  const [kartMesgul, setKartMesgul] = useState(false)
  const [eklenenKartlar, setEklenenKartlar] = useState<string[]>([])
  async function haftaKartlariniEkle() {
    if (!akislar || kartMesgul) return
    setHata(null)
    setBilgi(null)
    setKartMesgul(true)
    try {
      const sorular = await sorulariGetir(ders.subject_id)
      const plan = (await Promise.all(akislar.map(async (a) => ({ akis: a, kartlar: haftaninKartlari(a.ad, sorular, await adimlariGetir(a.id)) })))).filter((p) => p.kartlar.length > 0)
      const toplam = plan.reduce((n, p) => n + p.kartlar.length, 0)
      if (toplam === 0) return setBilgi('Eklenecek kart yok: haftaların kartları zaten duruyor ya da haftaya ait paket bulunamadı.')
      if (!(await onayla({ baslik: `${plan.length} haftaya ${toplam} kart eklensin mi?`, metin: 'Her haftanın sonuna o haftanın bulmaca, Zapoot ve quiz kartı konur. Aynı türden kartı olan haftaya o tür eklenmez; slaytların ve öteki adımların yeri değişmez.', onayEtiketi: 'Ekle' }))) return
      const idler: string[] = []
      try {
        for (const p of plan) idler.push(...(await adimlarEkle(p.akis.id, 0, p.kartlar.map((k) => ({ tur: 'video' as const, ayar: kartAyari(k) })))))
      } finally {
        setEklenenKartlar(idler)
      }
      setBilgi(`${plan.length} haftaya ${toplam} kart eklendi. Yerlerini ve sorularını haftanın akışından değiştirebilirsin.`)
    } catch {
      setHata('Kartların hepsi eklenemedi. Bağlantını kontrol edip yeniden dene: eklenmiş olanlar yinelenmez.')
    } finally {
      setKartMesgul(false)
    }
  }
  async function kartlariGeriAl() {
    const { error } = await supabase.from('lesson_steps').delete().in('id', eklenenKartlar)
    if (error) return setHata('Geri alınamadı. Bağlantını kontrol edip tekrar dene.')
    setBilgi(`${eklenenKartlar.length} kart geri alındı.`)
    setEklenenKartlar([])
  }

  async function akisSil(a: Akis) {
    if (!(await onayla({ baslik: `"${a.ad}" akışı silinsin mi?`, metin: 'Sunum dosyaları kitaplıkta kalır.', onayEtiketi: 'Akışı sil', tehlike: true }))) return
    await adimIsaretiniBosalt([a.id]).catch(() => {})
    const { error } = await supabase.from('lessons').delete().eq('id', a.id)
    if (error) setHata('Akış silinemedi.')
    yukle()
  }

  async function disaAktar() {
    setHata(null)
    setBilgi(null)
    try {
      await icerigiDisaAktar(ders.subject_id, ders.ad, setAktarmaDurumu)
      setBilgi('Paket indirildi. Dosyayı başka bir hocaya gönderebilirsin; öğrenci listesi ve yoklama pakete girmez.')
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Dışa aktarılamadı.')
    }
    setAktarmaDurumu(null)
  }

  async function iceAktar(dosya: File) {
    setHata(null)
    setBilgi(null)
    try {
      setAktarmaDurumu('Paket okunuyor…')
      const { paket, dosyalar } = await paketiOku(dosya)
      const ozet = `${paket.akislar.length} akış, ${paket.sunumlar.length} sunum, ${paket.sorular.length} soru`
      if (!(await onayla({ baslik: `"${paket.ad}" paketi eklensin mi?`, metin: `Bu dersin içeriğine eklenecek: ${ozet}. Var olan içerik silinmez.`, onayEtiketi: 'Ekle' }))) {
        setAktarmaDurumu(null)
        return
      }
      const r = await icerigiIceAktar(ders.subject_id, paket, dosyalar, setAktarmaDurumu)
      setBilgi(`Eklendi: ${r.akis} akış, ${r.sunum} sunum, ${r.soru} soru.`)
      setBankaSurumu((n) => n + 1)
      yukle()
    } catch (e) {
      const ileti = e instanceof Error ? e.message : (e as { message?: string } | null)?.message
      setHata(ileti ? `İçe aktarılamadı: ${ileti}` : 'İçe aktarılamadı.')
      yukle()
    }
    setAktarmaDurumu(null)
  }

  async function gorselleriYap(s: Sunum) {
    setHata(null)
    setIsleniyor({ id: s.id, metin: 'Hazırlanıyor…' })
    try {
      await gorselleriHazirla(s, (metin) => setIsleniyor({ id: s.id, metin }))
    } catch {
      setHata('Telefon görselleri hazırlanamadı. İnternet bağlantını kontrol edip tekrar dene.')
    }
    setIsleniyor(null)
    yukle()
  }

  async function sunumuSil(s: Sunum) {
    if (!(await onayla({ baslik: `"${s.ad}" sunumu silinsin mi?`, metin: 'Bu sunumun slaytları bütün akışlardan da çıkar.', onayEtiketi: 'Sunumu sil', tehlike: true }))) return
    try {
      await sunumSil(s)
    } catch {
      setHata('Sunum silinemedi.')
    }
    yukle()
  }

  return (
    <div className="space-y-6">
      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">{hata}</p>}
      {bilgi && <p className="text-sm text-emerald-300 bg-emerald-500/10 rounded-xl p-3">{bilgi}</p>}

      <p className="text-sm text-slate-400">
        Akışlar ve sunumlar dönemden bağımsız ders içeriğinde durur; her yıl yeniden kullanılır.
        {donemler.length > 1 && (
          <>
            {' '}
            Bu içerik şu dönemlerle ortak:{' '}
            {donemler.map((d, i) => (
              <span key={d.id}>
                {i > 0 && ', '}
                {d.id === ders.id ? <b className="text-slate-200">{d.donem || d.ad}</b> : <Link to={`/panel/ders/${d.id}`} className="underline">{d.donem || d.ad}</Link>}
              </span>
            ))}
            . Burada yaptığın değişiklik hepsinde görünür.
          </>
        )}
      </p>

      <form onSubmit={olustur} className="cam-panel rounded-2xl p-5 space-y-3">
        <h2 className="font-bold">Yeni ders akışı</h2>
        <p className="text-sm text-slate-400">
          Akış, derste perdede sırayla göstereceğin adımlardır: slaytlar, Zapoot, oyun, quiz, bulmaca, beyin fırtınası, oylama ve video.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            maxLength={200}
            className="giris-kutusu"
            placeholder={`Akışın adı (ör. ${(akislar?.length ?? 0) + 1}. hafta: Tanrı'nın varlığı)`}
            value={yeniAd}
            onChange={(e) => setYeniAd(e.target.value)}
          />
          <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold whitespace-nowrap">Oluştur</button>
        </div>
      </form>

      <TopluAkis
        icerikId={ders.subject_id}
        mevcutSayi={akislar?.length ?? 0}
        eklendi={(n) => {
          setBilgi(`${n} akış açıldı. Her birinin içine slayt ve soru ekleyebilirsin.`)
          yukle()
        }}
      />

      {akislar && (
        <HaftaGetir
          hedef={ders.subject_id}
          akislar={akislar}
          sunumlar={sunumlar}
          bitti={(m) => {
            setBilgi(m)
            setBankaSurumu((n) => n + 1)
            void yukle()
          }}
        />
      )}

      {akislar && akislar.length > 0 && (
        <section className="cam-panel rounded-2xl p-5 flex flex-wrap items-center gap-3" data-denetim="hafta-kartlari">
          <div className="min-w-0 flex-1 basis-72">
            <h2 className="font-bold">✨ Haftaların oyun ve quiz kartları</h2>
            <p className="text-sm text-slate-400">Her haftanın sonuna kendi bulmaca, Zapoot ve quiz kartını tek seferde koyar.</p>
          </div>
          {eklenenKartlar.length > 0 && (
            <button className="ikincil-buton" onClick={() => void kartlariGeriAl()}>
              ↶ Geri al
            </button>
          )}
          <button className="ikincil-buton" disabled={kartMesgul} onClick={() => void haftaKartlariniEkle()}>
            {kartMesgul ? 'Hazırlanıyor…' : 'Bütün haftalara ekle'}
          </button>
        </section>
      )}

      {akislar === null ? (
        <p className="text-sm text-slate-400">Yükleniyor…</p>
      ) : akislar.length === 0 ? (
        <div className="flex items-center gap-3">
          <UiGorsel ad="bos-akis" boyut={88} />
          <p className="text-sm text-slate-400">Bu derste henüz akış yok.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {akislar.map((a) => (
            <li key={a.id} className="cam-panel rounded-2xl p-4 flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.ad}</p>
                <p className="text-xs text-slate-400">{tarihSaat(a.olusturuldu)}</p>
              </div>
              <Link to={`/panel/akis/${a.id}`} className="ikincil-buton">
                Düzenle
              </Link>
              <button className="ikincil-buton" title="Aynı ders içeriğinde bütün adımlarıyla kopyalar" onClick={() => akisCogalt(a)}>
                Çoğalt
              </button>
              <button className="tehlike-buton" onClick={() => akisSil(a)}>
                Sil
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="cam-panel rounded-2xl p-5 space-y-3">
        <h2 className="font-bold">Sunum kitaplığı</h2>
        <p className="text-sm text-slate-400">
          Yüklediğin sunumlar burada durur; aynı sunumu birden fazla akışta ve her yıl kullanabilirsin. Sunum yüklemek için bir akışı
          aç.
        </p>
        {sunumlar.length === 0 ? (
          <p className="text-sm text-slate-400">Henüz sunum yok.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {sunumlar.map((s) => (
              <li key={s.id} className="py-2 flex flex-wrap items-center gap-3 text-sm">
                <button
                  className="flex-1 min-w-0 truncate text-left hover:text-white text-slate-100"
                  aria-expanded={acikSunum === s.id}
                  title="Sayfalarını gör, seç ve akışa ekle"
                  onClick={() => setAcikSunum(acikSunum === s.id ? null : s.id)}
                >
                  {acikSunum === s.id ? '▾' : '▸'} {s.ad}
                </button>
                <span className="text-xs text-slate-400">{s.sayfa_sayisi} sayfa</span>
                {sunumYazisiz(s.metinler) && (
                  <span className="text-xs rounded-full bg-amber-400/15 text-amber-200 px-2 py-0.5" data-denetim="yazisiz-rozeti" title="Bu PDF'te seçilebilir yazı yok; öğrenciler telefonda slayt resmini görecek.">
                    yazısız
                  </span>
                )}
                {isleniyor?.id === s.id ? (
                  <span className="text-xs text-indigo-300">{isleniyor.metin}</span>
                ) : s.gorseller_hazir ? (
                  <span className="text-xs text-emerald-300" title="Slayt resmi öğrencilerin telefonunda görünür">
                    telefon görselleri hazır
                  </span>
                ) : (
                  <button className="ikincil-buton !py-1 !px-2 text-xs" disabled={!!isleniyor} onClick={() => gorselleriYap(s)}>
                    Telefon görsellerini hazırla
                  </button>
                )}
                <button className="tehlike-buton !py-1 !px-2 text-xs" onClick={() => sunumuSil(s)}>
                  Sil
                </button>
                {acikSunum === s.id && (
                  <SunumSayfalari sunum={s} icerikId={ders.subject_id} akislar={akislar ?? []} bitti={(m) => { setBilgi(m); void yukle() }} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="cam-panel rounded-2xl p-5 space-y-3">
        <h2 className="font-bold">İçeriği paylaş</h2>
        <p className="text-sm text-slate-400">
          Bu dersin akışlarını, sunumlarını ve soru bankasını tek bir .amfi dosyasına aktarıp başka bir hocaya verebilirsin. Hoca dosyayı
          kendi kurulumunda içe aktarır. Öğrenci listesi, şube ve yoklama verisi pakete girmez.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button className="ikincil-buton" disabled={!!aktarmaDurumu} onClick={disaAktar}>
            Dışa aktar
          </button>
          <label className={`ikincil-buton cursor-pointer ${aktarmaDurumu ? 'opacity-50 pointer-events-none' : ''}`}>
            İçe aktar
            <input
              type="file"
              accept=".amfi,.zip"
              className="hidden"
              disabled={!!aktarmaDurumu}
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) iceAktar(f)
              }}
            />
          </label>
          {aktarmaDurumu && <span className="text-sm text-indigo-300">{aktarmaDurumu}</span>}
        </div>
      </section>

      <SoruBankasi key={bankaSurumu} icerikId={ders.subject_id} />
    </div>
  )
}
