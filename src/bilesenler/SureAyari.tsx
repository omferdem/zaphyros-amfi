import { useState } from 'react'
import { SURE_SECENEKLERI, sureEzmeAyarla } from '../lib/sureEzme'

/**
 * ⏱ Süre: bütün soruların süresini tek ayarla değiştirir (sorunun kendi süresi dokunulmaz, "Sıfırla" eskisine döner).
 * "Şimdiki soruya da uygula" açıksa açık soru da yeni süreye göre sürer (geçen süre korunur).
 */
export default function SureAyari({ oturumId, deger, degisti }: { oturumId: string; deger: number | null; degisti: (v: number | null) => void }) {
  const [simdiki, setSimdiki] = useState(true)
  const [mesgul, setMesgul] = useState(false)
  async function uygula(sn: number | null) {
    setMesgul(true)
    if (await sureEzmeAyarla(oturumId, sn, simdiki)) degisti(sn)
    setMesgul(false)
  }
  return (
    <div className="space-y-1 px-1" data-denetim="sure-ayari">
      <label className="flex items-center gap-2 text-sm" title="Bütün soruların süresini tek ayarla değiştirir; sorunun kendi süresi dokunulmaz">
        <span aria-hidden>⏱</span>
        <span className="shrink-0">Süre</span>
        <select
          className="giris-kutusu !py-1 !px-2 text-sm flex-1 min-w-0"
          value={deger ?? ''}
          disabled={mesgul}
          onChange={(e) => void uygula(e.target.value === '' ? null : Number(e.target.value))}
          aria-label="Soru süresi"
        >
          <option value="">Soruların kendi süresi</option>
          {SURE_SECENEKLERI.map((s) => (
            <option key={s} value={s}>
              {s} sn
            </option>
          ))}
          {deger !== null && !SURE_SECENEKLERI.some((s) => s === deger) && <option value={deger}>{deger} sn</option>}
        </select>
      </label>
      <div className="flex items-center gap-3 text-xs text-slate-300 pl-6">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={simdiki} onChange={(e) => setSimdiki(e.target.checked)} className="accent-fuchsia-500" />
          Şimdiki soruya da uygula
        </label>
        {deger !== null && (
          <button type="button" className="underline text-fuchsia-200 disabled:opacity-50" disabled={mesgul} onClick={() => void uygula(null)}>
            Sıfırla
          </button>
        )}
      </div>
    </div>
  )
}
