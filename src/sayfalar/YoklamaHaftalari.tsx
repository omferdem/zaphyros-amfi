import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Ders, Ogrenci, Oturum, Yoklama } from '../lib/tipler'
import { haftaYoklamasiAc } from '../lib/veri'
import { onayla } from '../lib/pencere'
import HaftaBaglama from '../bilesenler/HaftaBaglama'
import type { BaslatmaBilgisi } from '../lib/dersBaslatma'
import { bosDeneme } from '../lib/dersOnerisi'

/**
 * Şubenin yoklama haftaları: hoca kaç yoklama (hafta ya da ders) alacağını belirler; derse girdiği haftanın yoklamasını açar,
 * öğrenciler karekodu okutur, sonra hoca akışa geçer. Yoklama akıştan bağımsızdır: bir akış iki hafta sürebilir.
 * Aynı haftanın yoklaması yeniden açılırsa yeni gelenler aynı yoklamaya yazılır.
 */
export default function YoklamaHaftalari({
  ders,
  ogrenciler,
  oturumlar,
  yoklamalar,
  yenile,
  akis = null,
  bastan = false,
  siradaki = null,
  bilgi = null,
}: {
  ders: Ders
  ogrenciler: Ogrenci[]
  oturumlar: Oturum[]
  yoklamalar: Yoklama[]
  yenile: () => Promise<void>
  /** Yeni açılan haftaya bağlanacak akış (yukarıdaki kartta seçili olan) */
  akis?: { id: string; ad: string } | null
  bastan?: boolean
  /** "Derse başla" düğmesinin yazacağı hafta */
  siradaki?: number | null
  bilgi?: BaslatmaBilgisi | null
}) {
  const navigate = useNavigate()
  const sayi = ders.yoklama_sayisi ?? 15
  const birim = ders.yoklama_birimi ?? 'hafta'
  const [yeniSayi, setYeniSayi] = useState(String(sayi))
  const [yeniBirim, setYeniBirim] = useState<'hafta' | 'ders'>(birim)
  const [telefonModu, setTelefonModu] = useState(false)
  const [mesgul, setMesgul] = useState<number | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [ayarAcik, setAyarAcik] = useState(false)

  const haftaOturumu = useMemo(() => {
    // Kimsenin katılmadığı deneme "Alındı" görünmez; hafta yeniden açılabilir
    const deneme = new Set((bilgi?.oturumlar ?? []).filter(bosDeneme).map((o) => o.id))
    return new Map(oturumlar.filter((o) => o.hafta_no != null && !deneme.has(o.id)).map((o) => [o.hafta_no as number, o]))
  }, [oturumlar, bilgi])
  const katilan = useMemo(() => {
    const m = new Map<string, number>()
    for (const y of yoklamalar) if (!y.baska_sube) m.set(y.session_id, (m.get(y.session_id) ?? 0) + 1)
    return m
  }, [yoklamalar])
  const baglama = useMemo(() => (bilgi ? { subeler: [{ ...ders, etiket: ders.sube?.trim() || ders.ad }], bilgiler: new Map([[ders.id, bilgi]]) } : null), [ders, bilgi])

  async function ac(n: number) {
    if (ogrenciler.length === 0 && !(await onayla({ baslik: 'Sınıf listesi boş. Yine de açılsın mı?', metin: 'Listede olmayan numaralar yoklamaya giremez.', onayEtiketi: 'Yine de aç' }))) return
    setMesgul(n)
    setHata(null)
    try {
      const id = await haftaYoklamasiAc(ders.id, n, birim, telefonModu, akis, bastan)
      navigate(telefonModu ? `/kumanda?s=${id}` : `/sahne/${id}`)
    } catch {
      setHata('Yoklama açılamadı. Bağlantını kontrol edip tekrar dene.')
      setMesgul(null)
    }
  }

  /** Haftanın yoklamasını tamamen iptal eder: oturum ve bütün katılım kayıtları silinir, hafta yeniden başlatılabilir. */
  async function iptal(n: number, o: Oturum) {
    const k = katilan.get(o.id) ?? 0
    if (!(await onayla({ baslik: `${n}. ${birim} yoklaması tamamen iptal edilsin mi?`, metin: `Oturum ve ${k} katılım kaydı silinir. Sonra bu ${birim}in yoklamasını sıfırdan başlatabilirsin.`, onayEtiketi: 'Yoklamayı iptal et', tehlike: true }))) return
    setHata(null)
    const { error } = await supabase.from('sessions').delete().eq('id', o.id)
    if (error) setHata('Yoklama iptal edilemedi.')
    await yenile()
  }

  async function ayarKaydet(e: React.FormEvent) {
    e.preventDefault()
    setHata(null)
    const n = Math.round(Number(yeniSayi))
    if (!Number.isFinite(n) || n < 1 || n > 60) return setHata('Yoklama sayısı 1 ile 60 arasında olmalı.')
    const fazla = [...haftaOturumu.keys()].filter((h) => h > n)
    if (fazla.length > 0) return setHata(`${fazla.join(', ')}. ${birim} için yoklama alınmış; sayıyı bunların altına indiremezsin.`)
    const { error } = await supabase.from('courses').update({ yoklama_sayisi: n, yoklama_birimi: yeniBirim }).eq('id', ders.id)
    if (error) return setHata('Ayar kaydedilemedi.')
    setAyarAcik(false)
    await yenile()
  }

  const hafta = Array.from({ length: sayi }, (_, i) => i + 1)

  return (
    <section className="cam-panel rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-bold flex-1">
          Yoklama {birim === 'ders' ? 'dersleri' : 'haftaları'} ({sayi})
        </h2>
        <label className="flex items-center gap-1.5 text-xs text-slate-300">
          <input type="checkbox" className="accent-indigo-500" checked={telefonModu} onChange={(e) => setTelefonModu(e.target.checked)} />
          Projeksiyon yok (telefondan yönet)
        </label>
        <button className="ikincil-buton !py-1 text-xs" onClick={() => setAyarAcik((a) => !a)}>
          ⚙ Sayıyı ayarla
        </button>
      </div>
      <p className="text-sm text-slate-400">
        Derse girdiğin {birim === 'ders' ? 'dersin' : 'haftanın'} yoklamasını aç; öğrenciler karekodu okutup katılır, sonra derse geçersin.{' '}
        <span data-denetim="kutu-akisi">{akis ? <>Yeni açılan yoklamaya yukarıda seçili <b className="text-slate-200">{akis.ad}</b> bağlanır.</> : 'Yukarıda hafta seçilmediği için yoklama akışsız açılır.'}</span> Yoklama akıştan bağımsızdır: bir akış iki hafta sürebilir. Aynı yoklamayı sonradan yeniden açarsan yeni gelenler de var yazılır.
      </p>
      {baglama && <HaftaBaglama {...baglama} degisti={yenile} />}
      {ayarAcik && (
        <form onSubmit={ayarKaydet} className="rounded-xl bg-slate-950/60 border border-white/5 p-3 flex flex-wrap items-end gap-3">
          <label className="text-xs text-slate-300 space-y-1">
            <span className="block">Kaç yoklama?</span>
            <input className="giris-kutusu !py-1.5 !w-24 text-sm" type="number" min={1} max={60} value={yeniSayi} onChange={(e) => setYeniSayi(e.target.value)} />
          </label>
          <label className="text-xs text-slate-300 space-y-1">
            <span className="block">Birim</span>
            <select className="giris-kutusu !py-1.5 !w-auto text-sm" value={yeniBirim} onChange={(e) => setYeniBirim(e.target.value as 'hafta' | 'ders')}>
              <option value="hafta">Hafta (ör. 15 hafta)</option>
              <option value="ders">Ders (ör. 30 ders)</option>
            </select>
          </label>
          <button className="parlak-buton rounded-xl px-4 py-1.5 text-sm font-bold">Kaydet</button>
        </form>
      )}
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
      <ul className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {hafta.map((n) => {
          const o = haftaOturumu.get(n)
          const k = o ? (katilan.get(o.id) ?? 0) : 0
          const acik = !!o && o.yoklama_acik && !o.bitti
          return (
            <li
              key={n}
              className={`rounded-xl border p-3 space-y-2 ${
                acik ? 'border-emerald-300/50 bg-emerald-500/10' : n === siradaki ? 'border-indigo-300/60 bg-indigo-500/10' : 'border-white/10 bg-white/5'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg">{n}.</span>
                <span className="text-xs text-slate-400 flex-1">{birim === 'ders' ? 'ders' : 'hafta'}</span>
                {acik && <span className="text-[10px] font-bold text-emerald-300 nabiz">AÇIK</span>}
                {!o && n === siradaki && <span className="text-[10px] font-bold text-indigo-300">SIRADAKİ</span>}
              </div>
              {o ? (
                <p className="text-xs text-slate-300">
                  <b className="text-emerald-300">✓ Alındı:</b> <b>{k}</b> / {ogrenciler.length} katıldı
                </p>
              ) : (
                <p className="text-xs text-slate-400">Yoklama alınmadı</p>
              )}
              <div className="flex flex-wrap gap-1.5">
                <button className={o ? 'ikincil-buton !py-1 !px-2 text-xs' : 'parlak-buton rounded-lg px-3 py-1 text-xs font-bold'} disabled={mesgul === n} onClick={() => ac(n)}>
                  {mesgul === n ? 'Açılıyor…' : o ? (acik ? 'Sahneye git' : 'Yeniden aç') : 'Yoklamayı aç'}
                </button>
                {o && (
                  <Link to={`/panel/oturum/${o.id}`} className="ikincil-buton !py-1 !px-2 text-xs">
                    Liste
                  </Link>
                )}
                {o && (
                  <button className="tehlike-buton !py-1 !px-2 text-xs" onClick={() => iptal(n, o)} title="Bu haftanın yoklamasını tamamen sil ve yeniden başlat">
                    İptal et
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
