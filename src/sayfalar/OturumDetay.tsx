import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Ders, Ogrenci, Oturum, PuanSatiri, Yoklama } from '../lib/tipler'
import { eskiAcikOturum } from '../lib/eskiOturum'
import BulmacaKarnesi from '../bilesenler/BulmacaKarnesi'
import DersRaporu from '../bilesenler/DersRaporu'
import DersSonuKarti from '../bilesenler/DersSonuKarti'
import EtkinlikSonuclari from '../bilesenler/EtkinlikSonuclari'
import KayipDenemeleri from '../bilesenler/KayipDenemeleri'
import OgrenciEkle from '../bilesenler/OgrenciEkle'
import { bitirOnayi, ogrencileriGetir, ortakTelefonlar, oturumGetir, oturumlariGetir, oturumYoklamalari, oturumuBitir, oturumuYenidenAc } from '../lib/veri'
import { oturumuExceleAktar, yarismayiExceleAktar } from '../lib/rapor'
import { dersEtiketi, oturumAdi, saat, tarihSaat } from '../lib/bicim'
import { onayla } from '../lib/pencere'

/** Bir oturumun yoklama listesi: kim var, kim yok; hoca elle düzeltebilir. */
const BITIS_NEDENI: Record<string, string> = {
  hoca: 'hoca bitirdi (düğme ya da kumanda)',
  yeni_etkinlik: 'aynı şubede yeni bir oturum açıldı',
  sure: 'süresi doldu',
  hata: 'bir hata sonucu',
}

export default function OturumDetay() {
  const { oturumId = '' } = useParams()
  const [oturum, setOturum] = useState<(Oturum & { courses: Ders }) | null | undefined>(undefined)
  const [ogrenciler, setOgrenciler] = useState<Ogrenci[]>([])
  const [yoklamalar, setYoklamalar] = useState<Yoklama[]>([])
  const [filtre, setFiltre] = useState<'hepsi' | 'var' | 'yok' | 'kod'>('hepsi')
  const [hata, setHata] = useState<string | null>(null)
  const [neden, setNeden] = useState<string | null>(null)
  const [puanlar, setPuanlar] = useState<PuanSatiri[]>([])
  const [ortak, setOrtak] = useState<Map<string, Set<string>>>(new Map())

  const yukle = useCallback(async () => {
    try {
      const o = await oturumGetir(oturumId)
      setOturum(o)
      if (!o) return
      // Bitiş nedeni (0062): oturumun kendiliğinden kapandığı sanılan durumlarda nedeni gösterir
      void supabase
        .from('sessions')
        .select('bitis_nedeni')
        .eq('id', o.id)
        .maybeSingle()
        .then(({ data }) => setNeden((data as { bitis_nedeni?: string | null } | null)?.bitis_nedeni ?? null))
      const [og, y] = await Promise.all([ogrencileriGetir(o.course_id), oturumYoklamalari(o.id)])
      setOgrenciler(og)
      setYoklamalar(y)
      const { data: p } = await supabase.rpc('puan_tablosu', { p_session: o.id, p_limit: 1000 })
      setPuanlar((p as PuanSatiri[] | null) ?? [])
      // Aynı telefondan birden çok öğrenci adına verilen yoklamalar işaretlenir (başarısız olursa işaret görünmez)
      oturumlariGetir(o.course_id)
        .then((l) => ortakTelefonlar(l.map((x) => x.id)))
        .then(setOrtak)
        .catch(() => {})
    } catch {
      setHata('Yoklama listesi yüklenemedi.')
    }
  }, [oturumId])

  useEffect(() => {
    yukle()
  }, [yukle])

  const kayit = useMemo(() => new Map(yoklamalar.map((y) => [y.student_id, y])), [yoklamalar])

  async function degistir(o: Ogrenci) {
    setHata(null)
    const { error } = kayit.has(o.id)
      ? await supabase.from('attendance').delete().eq('session_id', oturumId).eq('student_id', o.id)
      : await supabase.from('attendance').insert({ session_id: oturumId, student_id: o.id, yontem: 'elle' })
    if (error) setHata('Değişiklik kaydedilemedi.')
    yukle()
  }

  async function yoklamaDurumu(acik: boolean) {
    const { error } = await supabase
      .from('sessions')
      .update(acik ? { yoklama_acik: true, bitti: null } : { yoklama_acik: false })
      .eq('id', oturumId)
    if (error) setHata('Oturum güncellenemedi.')
    yukle()
  }

  async function dersiBitir() {
    if (!(await onayla(bitirOnayi(oturum?.tur === 'etkinlik')))) return
    try {
      await oturumuBitir(oturumId)
    } catch {
      setHata('Ders bitirilemedi.')
    }
    yukle()
  }

  async function dersiYenidenAc() {
    try {
      await oturumuYenidenAc(oturumId)
    } catch {
      setHata('Ders yeniden açılamadı.')
    }
    yukle()
  }

  if (oturum === undefined) return <p className="text-sm text-slate-400">{hata ?? 'Yükleniyor…'}</p>
  if (oturum === null)
    return (
      <p className="text-sm text-slate-400">
        Oturum bulunamadı. <Link to="/panel" className="underline">Derslerime dön</Link>
      </p>
    )

  const gorunen = ogrenciler.filter((o) => filtre === 'hepsi' || (filtre === 'kod' ? kayit.get(o.id)?.yontem === 'kod' : (filtre === 'var') === kayit.has(o.id)))
  const acik = oturum.yoklama_acik && !oturum.bitti

  return (
    <div className="space-y-6">
      <div>
        <Link to={`/panel/ders/${oturum.course_id}`} className="text-xs text-slate-400 hover:text-white">
          ← {dersEtiketi(oturum.courses)}{oturum.courses.donem ? ` · ${oturum.courses.donem}` : ''}
        </Link>
        <h1 className="text-2xl font-extrabold mt-3">{oturumAdi(oturum)}</h1>
        <p className="text-xs text-slate-400">{tarihSaat(oturum.basladi)}</p>
      </div>

      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">{hata}</p>}
      {eskiAcikOturum(oturum) && (
        <p className="text-sm text-amber-200 bg-amber-500/10 rounded-xl p-3" data-denetim="eski-acik">
          Bu ders 12 saatten uzun süredir açık görünüyor. Unutulmuşsa "Dersi bitir" ile kapat; açık etkinlikler de kapanır.
        </p>
      )}

      <section className="cam-panel rounded-2xl p-5 flex flex-wrap items-center gap-3">
        <p className="text-3xl font-extrabold">
          {yoklamalar.length}
          <span className="text-lg text-slate-400 font-semibold"> / {ogrenciler.length}</span>
        </p>
        <p className="text-sm text-slate-400 flex-1">
          {acik ? 'Yoklama açık, öğrenciler QR ile katılabilir.' : 'Yoklama kapalı.'}
          {yoklamalar.some((y) => y.yontem === 'kod') && <span className="block text-amber-200">⌨ Kodla yazılan: {yoklamalar.filter((y) => y.yontem === 'kod').length}</span>}
        </p>
        {oturum.bitti && neden && (
          <p className="w-full text-xs text-slate-400" data-denetim="bitis-nedeni">
            Kapanma nedeni: {BITIS_NEDENI[neden] ?? neden}
          </p>
        )}
        <Link to={`/sahne/${oturum.id}`} className="ikincil-buton">
          Sahneyi aç
        </Link>
        <button className="ikincil-buton" onClick={() => yoklamaDurumu(!acik)}>
          {acik ? 'Yoklamayı kapat' : 'Yoklamayı yeniden aç'}
        </button>
        {oturum.bitti ? (
          <button className="ikincil-buton" onClick={dersiYenidenAc}>
            Dersi yeniden aç
          </button>
        ) : (
          <button className="tehlike-buton" onClick={dersiBitir}>
            ⏹ Dersi bitir
          </button>
        )}
        <button
          className="ikincil-buton"
          title="Oturum bilgisi, yoklama ve puanlar tek JSON dosyasına iner (ders sonrası yedek)"
          onClick={() => {
            const veri = { surum: 1, oturum: { id: oturum.id, baslik: oturum.baslik, basladi: oturum.basladi, bitti: oturum.bitti }, ders: dersEtiketi(oturum.courses), yoklama: yoklamalar.map((y) => ({ ogrenci: ogrenciler.find((o) => o.id === y.student_id)?.ogrenci_no ?? y.student_id, yontem: y.yontem })), puanlar }
            const url = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' }))
            const a = document.createElement('a')
            a.href = url
            a.download = `oturum-ozeti-${oturum.id.slice(0, 8)}.json`
            a.click()
            setTimeout(() => URL.revokeObjectURL(url), 1000)
          }}
        >
          Özeti JSON indir
        </button>
        <button className="ikincil-buton" onClick={() => oturumuExceleAktar(oturum.courses, oturum, ogrenciler, yoklamalar)}>
          Excel'e aktar
        </button>
      </section>

      {oturum.tur !== 'etkinlik' && oturum.bitti && <DersSonuKarti oturumId={oturumId} lessonId={oturum.lesson_id ?? null} adimId={oturum.aktif_adim ?? null} yoklama={yoklamalar.length} mevcut={ogrenciler.length} />}

      {oturum.tur !== 'etkinlik' && (
        <DersRaporu
          oturumId={oturumId}
          icerikId={oturum.courses.subject_id}
          ders={dersEtiketi(oturum.courses)}
          oturumAdi={oturumAdi(oturum)}
          tarih={tarihSaat(oturum.basladi)}
          ogrenciler={ogrenciler}
          yoklamalar={yoklamalar}
          puanlar={puanlar}
        />
      )}

      <BulmacaKarnesi oturum={oturumId} />
      <EtkinlikSonuclari oturum={oturumId} />

      <KayipDenemeleri oturum={oturumId} ogrenciler={ogrenciler} varOlanlar={new Set(kayit.keys())} degisti={() => void yukle()} />
      {oturum.tur !== 'etkinlik' && (
        <details className="cam-panel rounded-2xl p-4">
          <summary className="cursor-pointer font-bold">➕ Sınıf listesine öğrenci ekle</summary>
          <div className="max-w-md pt-3">
            <OgrenciEkle oturum={oturumId} eklendi={() => void yukle()} />
          </div>
        </details>
      )}

      {puanlar.length > 0 && (
        <section className="cam-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-3">
            <h2 className="font-bold flex-1">Bilgi yarışması ({puanlar.length} kişi)</h2>
            <button className="ikincil-buton" onClick={() => yarismayiExceleAktar(oturum.courses, oturum, puanlar)}>
              Excel'e aktar
            </button>
          </div>
          <table className="w-full text-sm">
            <tbody>
              {puanlar.map((p, i) => (
                <tr key={`${p.ad}-${i}`} className="border-t border-white/5">
                  <td className="py-1.5 w-10 font-mono text-slate-400">{p.sira}</td>
                  <td className="py-1.5">{p.ad}</td>
                  <td className="py-1.5 w-24 text-right font-mono">{p.puan}</td>
                  <td className="py-1.5 w-24 text-right text-xs text-slate-400">{p.dogru} doğru</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="cam-panel rounded-2xl p-5 space-y-3">
        <div className="flex gap-2 text-sm">
          {(['hepsi', 'var', 'yok', ...(yoklamalar.some((y) => y.yontem === 'kod') ? (['kod'] as const) : [])] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFiltre(f)}
              className={`rounded-full px-3 py-1 ${filtre === f ? 'bg-indigo-500/30 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              {f === 'hepsi' ? 'Hepsi' : f === 'var' ? 'Gelenler' : f === 'kod' ? '⌨ Kodla girenler' : 'Gelmeyenler'}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">Telefonu olmayan ya da QR okutamayan öğrenciyi satırdaki düğmeyle elle ekleyebilirsin.</p>
        <table className="w-full text-sm">
          <tbody>
            {gorunen.map((o) => {
              const y = kayit.get(o.id)
              return (
                <tr key={o.id} className="border-t border-white/5">
                  <td className="py-1.5 pr-3 font-mono text-slate-300 w-32">{o.ogrenci_no}</td>
                  <td className="py-1.5">
                    {o.ad_soyad}
                    {ortak.has(o.id) && (
                      <span
                        className="ml-2 text-[11px] font-bold text-amber-300 bg-amber-500/15 rounded-full px-2 py-0.5"
                        title={`Bu telefondan başka öğrenci(ler) adına da yoklama verilmiş: ${[...(ortak.get(o.id) ?? [])].map((id) => ogrenciler.find((x) => x.id === id)?.ogrenci_no ?? '?').join(', ')}`}
                      >
                        ⚠ ortak telefon
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 text-xs text-slate-400 w-28">
                    {y && `${saat(y.zaman)} ${y.yontem === 'elle' ? '(elle)' : ''}`}
                    {y?.yontem === 'kod' && (
                      <span className="ml-1 rounded-md bg-amber-500/20 text-amber-200 font-bold px-1.5" title="Kodla yoklamayla yazıldı; hatalıysa sağdaki düğmeyle Yok yap">
                        ⌨ kodla
                      </span>
                    )}
                    {y?.ara_dogrulama && <span className="block text-emerald-300">✓ ders ortası {saat(y.ara_dogrulama)}</span>}
                  </td>
                  <td className="py-1.5 text-right w-24">
                    <button
                      onClick={() => degistir(o)}
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        y ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {y ? 'Var' : 'Yok'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
