import { useEffect, useState } from 'react'
import { dersSuresiOku, dersSuresiYaz } from '../lib/dersBitisi'
import { GUNLER, gecmistenSaat, saatleriCoz, saatleriYaz, type DersSaati } from '../lib/dersSaati'
import type { BaslatmaBilgisi } from '../lib/dersBaslatma'
import { dersSaatleriniKaydet } from '../lib/plan'

/** Dersin bütün şubelerinin haftalık gün ve saati tek formda. Boş şubeye son dersin gününden öneri gelir; kaydedilmeden yazılmaz. */
export default function DersSaatleri({
  subeler,
  saatler,
  bilgiler,
  kapat,
  kaydedildi,
}: {
  subeler: { id: string; etiket: string }[]
  saatler: Map<string, string | null>
  bilgiler: Map<string, BaslatmaBilgisi> | null
  kapat: () => void
  kaydedildi: () => void
}) {
  const [baslangic] = useState(() =>
    subeler.map((s) => {
      const kayitli = saatleriCoz(saatler.get(s.id))
      const oneri = kayitli.length ? null : gecmistenSaat((bilgiler?.get(s.id)?.oturumlar ?? []).map((o) => ({ basladi: o.basladi, katilan: o.attendance[0]?.count ?? 0 })))
      return { ...s, onerildi: !!oneri, liste: oneri ? [oneri] : kayitli }
    }),
  )
  const [form, setForm] = useState<Record<string, DersSaati[]>>(() => Object.fromEntries(baslangic.map((s) => [s.id, s.liste])))
  const [sure, setSure] = useState('')
  const [eskiSure, setEskiSure] = useState<number | null>(null)
  useEffect(() => {
    void dersSuresiOku().then((n) => {
      setEskiSure(n)
      setSure((v) => v || String(n))
    })
  }, [])
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const yaz = (id: string, liste: DersSaati[]) => setForm({ ...form, [id]: liste })

  async function kaydet(e: React.FormEvent) {
    e.preventDefault()
    setMesgul(true)
    setHata(null)
    try {
      for (const s of subeler) {
        const yeni = saatleriYaz(form[s.id])
        if (yeni !== (saatler.get(s.id) ?? null)) await dersSaatleriniKaydet(s.id, yeni)
      }
      if (sure && Number(sure) !== eskiSure) await dersSuresiYaz(Number(sure))
      kaydedildi()
    } catch {
      setHata('Ders saatleri kaydedilemedi. Bağlantını kontrol edip tekrar dene.')
      setMesgul(false)
    }
  }

  return (
    <form onSubmit={kaydet} className="rounded-xl bg-slate-950/60 border border-white/10 p-3 space-y-3" data-denetim="ders-saatleri">
      <p className="text-xs text-slate-300">
        Dersi olduğu gün şube ana sayfanın en üstüne çıkar; ders açılınca perdede ve kumandada bitişe kalan süre kendiliğinden saymaya başlar.
        {baslangic.some((s) => s.onerildi) && ' Boş şubelere son dersin günü ve saati yazıldı; bakıp kaydet.'}
      </p>
      <ul className="space-y-2">
        {subeler.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
            <b className="w-24 truncate" title={s.etiket}>
              {s.etiket}
            </b>
            {form[s.id].map((d, i) => (
              <span key={i} className="flex items-center gap-1">
                <select aria-label={`${s.etiket}: ders günü`} className="giris-kutusu !w-auto !py-1.5 text-sm" value={d.gun} onChange={(e) => yaz(s.id, form[s.id].map((x, n) => (n === i ? { ...x, gun: Number(e.target.value) } : x)))}>
                  {GUNLER.map((g, n) => (
                    <option key={g} value={n + 1}>
                      {g}
                    </option>
                  ))}
                </select>
                <input required type="time" aria-label={`${s.etiket}: ders saati`} className="giris-kutusu !w-36 !py-1.5 text-sm" value={d.saat} onChange={(e) => yaz(s.id, form[s.id].map((x, n) => (n === i ? { ...x, saat: e.target.value } : x)))} />
                <button type="button" aria-label={`${s.etiket}: bu günü kaldır`} className="px-2 py-1 text-slate-400 hover:text-rose-300" onClick={() => yaz(s.id, form[s.id].filter((_, n) => n !== i))}>
                  ✕
                </button>
              </span>
            ))}
            {form[s.id].length < 7 && (
              <button type="button" className="text-xs underline text-slate-300 hover:text-white" onClick={() => yaz(s.id, [...form[s.id], { gun: 1, saat: '10:00' }])}>
                + gün ekle
              </button>
            )}
          </li>
        ))}
      </ul>
      <label className="flex flex-wrap items-center gap-2 text-sm">
        Ders kaç dakika sürüyor?
        <input required type="number" min={20} max={300} step={1} className="giris-kutusu !w-24 !py-1.5 text-sm" value={sure} onChange={(e) => setSure(e.target.value)} data-denetim="ders-suresi" />
        <span className="text-xs text-slate-400">Ara dahil toplam süre; bütün şubelerde aynıdır.</span>
      </label>
      {hata && <p className="text-xs text-rose-300">{hata}</p>}
      <div className="flex gap-2">
        <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-60" disabled={mesgul}>
          {mesgul ? 'Kaydediliyor…' : 'Ders saatlerini kaydet'}
        </button>
        <button type="button" className="ikincil-buton" onClick={kapat}>
          Vazgeç
        </button>
      </div>
    </form>
  )
}
