// Hoca paneli: "Beceri denemesi özeti" (Faz 0). Yalnız etkinlik oturumları; etkinlik verisi 24 saat sonra silindiği için
// özet de o süre içinde görülür.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { BECERI_OYUN_ADI, beceriCsv, beceriUyarilari, yuzde, type BeceriOturumu } from '../lib/beceriOzeti'

const sn = (ms: number | null) => (ms === null ? '-' : `${(ms / 1000).toFixed(1)} sn`)
const AILE: Record<string, string> = { android: 'Android', iphone: 'iPhone', diger: 'Diğer', bilinmiyor: 'Bilinmiyor (kayıt gelmedi)' }

/** Excel Türkçe karakterleri doğru okusun diye dosyanın başına bayt sırası işareti konur */
function indir(liste: BeceriOturumu[]) {
  const adres = URL.createObjectURL(new Blob(['\uFEFF', beceriCsv(liste)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = adres
  a.download = `beceri-ozeti-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(adres), 10_000)
}

export default function BeceriOzeti() {
  const [liste, setListe] = useState<BeceriOturumu[] | null>(null)
  const [hata, setHata] = useState(false)
  const yukle = useCallback(async () => {
    const { data, error } = await supabase.rpc('beceri_ozeti')
    const v = data as { oturumlar?: BeceriOturumu[] } | null
    setHata(!!error || !v?.oturumlar)
    if (v?.oturumlar) setListe(v.oturumlar)
  }, [])
  useEffect(() => {
    void yukle()
  }, [yukle])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/panel" className="text-sm text-slate-400 hover:text-white">
          ← Derslerim
        </Link>
        <h1 className="text-3xl font-extrabold flex-1">Beceri denemesi özeti</h1>
        <button className="ikincil-buton" onClick={() => void yukle()}>
          Yenile
        </button>
        <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-40" disabled={!liste?.length} onClick={() => liste && indir(liste)}>
          ⬇ Dosya olarak indir
        </button>
      </div>
      <p className="text-sm text-slate-300">
        Hedefi Vur, Keskin Nişancı ve Mahalle Kapışması'nın 8 saniyelik beceri aşaması. Yalnız etkinlikler. Etkinlik verisi bitişten 24 saat sonra silinir; özeti o süre içinde dosya olarak indir.
      </p>
      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">Özet yüklenemedi.</p>}
      {liste && liste.length === 0 && <p className="text-sm text-slate-400">Son 24 saatte beceri aşaması oynanan bir etkinlik yok.</p>}
      {liste?.map((o) => {
        const uyari = beceriUyarilari(o)
        return (
          <section key={o.id} className="cam-panel rounded-2xl p-5 space-y-3" data-denetim="beceri-oturumu">
            <h2 className="font-bold">
              {o.baslik ?? 'Etkinlik'} <span className="text-sm font-normal text-slate-400">· {new Date(o.basladi).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}{o.bitti ? '' : ' · sürüyor'}</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm whitespace-nowrap">
                <thead className="text-xs text-slate-400 text-left">
                  <tr>
                    <th className="py-1 pr-4">Oyun</th>
                    <th className="pr-4">Kişi / soru</th>
                    <th className="pr-4">Hak</th>
                    <th className="pr-4">Otomatik</th>
                    <th className="pr-4">Ort. tamamlama</th>
                    <th className="pr-4">İlk dokunma</th>
                    <th className="pr-4">3 sn altı</th>
                    <th className="pr-4">3 ile 6 sn</th>
                    <th>6 sn ve üstü</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {o.oyunlar.map((y) => (
                    <tr key={y.oyun} className="border-t border-white/10" data-oyun={y.oyun}>
                      <td className="py-1 pr-4 font-semibold">{BECERI_OYUN_ADI[y.oyun]}</td>
                      <td className="pr-4">
                        {y.kisi} / {y.soru}
                      </td>
                      <td className="pr-4">{y.hak}</td>
                      <td className="pr-4">
                        {y.otomatik} (%{yuzde(y.otomatik, y.hak)})
                      </td>
                      <td className="pr-4">{sn(y.ort_ms)}</td>
                      <td className="pr-4">{sn(y.ort_ilk_ms)}</td>
                      <td className="pr-4">{y.hizli}</td>
                      <td className="pr-4">{y.orta}</td>
                      <td>{y.sinirda}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {o.cihazlar && (
              <p className="text-sm text-slate-300" data-denetim="beceri-cihaz">
                Cihaza göre otomatik atış: {o.cihazlar.map((c) => `${AILE[c.tarayici] ?? c.tarayici}${c.dar ? ' (dar ekran)' : ''} ${c.otomatik}/${c.hak}`).join(' · ')}
              </p>
            )}
            <p className="text-sm text-slate-300" data-denetim="beceri-anket">
              {o.anket
                ? `Anket (${o.anket.sayi} kişi, 1 ile 5): açık ve anlaşılır ${o.anket.aciklik} · süre yeterliydi ${o.anket.sure} · haksızlık hissettim ${o.anket.haksizlik}`
                : 'Anketi dolduran yok.'}
            </p>
            {uyari.length > 0 && (
              <ul className="text-sm text-amber-200 bg-amber-500/10 rounded-xl p-3 space-y-1" data-denetim="beceri-uyari">
                {uyari.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
