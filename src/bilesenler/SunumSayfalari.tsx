import { useState } from 'react'
import type { Akis, Sunum } from '../lib/tipler'
import { adimlarEkle, akisOlustur } from '../lib/akis'
import { SlaytCizimi, usePdfBelgeleri } from './Slayt'

/**
 * Sunum kitaplığındaki bir sunumun sayfa kartları: tek tek ya da topluca seçilir, var olan bir akışa
 * (sonuna) ya da yeni bir akışa slayt olarak eklenir. Sunum yalnızca açılınca indirilir.
 */
export default function SunumSayfalari({ sunum, icerikId, akislar, bitti }: { sunum: Sunum; icerikId: string; akislar: Akis[]; bitti: (mesaj: string) => void }) {
  const { belgeler, hatalar } = usePdfBelgeleri(icerikId, [sunum.id])
  const belge = belgeler.get(sunum.id)
  const [secili, setSecili] = useState<Set<number>>(new Set())
  const [hedef, setHedef] = useState('')
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const sayfalar = Array.from({ length: sunum.sayfa_sayisi }, (_, i) => i + 1)
  const hepsiSecili = secili.size === sayfalar.length

  function degistir(no: number) {
    setSecili((s) => {
      const y = new Set(s)
      if (y.has(no)) y.delete(no)
      else y.add(no)
      return y
    })
  }

  async function ekle() {
    if (secili.size === 0 || !hedef) return
    setMesgul(true)
    setHata(null)
    try {
      let akisId = hedef
      let ad = akislar.find((a) => a.id === hedef)?.ad ?? ''
      if (hedef === '__yeni') {
        const yeni = await akisOlustur(icerikId, `${sunum.ad} (seçilen slaytlar)`)
        akisId = yeni.id
        ad = yeni.ad
      }
      const sirali = [...secili].sort((a, b) => a - b)
      await adimlarEkle(akisId, 0, sirali.map((no) => ({ tur: 'slayt' as const, presentation_id: sunum.id, sayfa_no: no })))
      bitti(`${sirali.length} slayt "${ad}" akışının sonuna eklendi.`)
      setSecili(new Set())
    } catch {
      setHata('Slaytlar akışa eklenemedi.')
    }
    setMesgul(false)
  }

  return (
    <div className="basis-full space-y-3 pt-2" data-denetim="sunum-sayfalari">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button className="ikincil-buton !py-1 !px-2" onClick={() => setSecili(hepsiSecili ? new Set() : new Set(sayfalar))}>
          {hepsiSecili ? 'Seçimi kaldır' : 'Hepsini seç'}
        </button>
        <span className="text-slate-400">{secili.size} slayt seçili</span>
        <select aria-label="Hedef akış" className="giris-kutusu !w-auto !py-1 !px-2 text-xs max-w-56" value={hedef} onChange={(e) => setHedef(e.target.value)}>
          <option value="">Hangi akışa eklensin…</option>
          {akislar.map((a) => (
            <option key={a.id} value={a.id}>
              {a.ad}
            </option>
          ))}
          <option value="__yeni">+ Yeni akış oluştur</option>
        </select>
        <button className="parlak-buton rounded-full px-4 py-1.5 text-xs disabled:opacity-50" disabled={mesgul || secili.size === 0 || !hedef} onClick={ekle}>
          Seçilenleri akışa ekle
        </button>
      </div>
      {hata && <p className="text-xs text-rose-300">{hata}</p>}
      {hatalar.has(sunum.id) && <p className="text-xs text-rose-300">Sunum dosyası açılamadı.</p>}
      {!belge && !hatalar.has(sunum.id) && <p className="text-xs text-slate-400">Sunum açılıyor…</p>}
      <ul className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 max-h-[28rem] overflow-y-auto pr-1">
        {sayfalar.map((no) => (
          <li key={no}>
            <label className={`block rounded-xl border p-1.5 cursor-pointer ${secili.has(no) ? 'border-violet-400 bg-violet-500/15' : 'border-white/10 bg-white/5'}`}>
              <div className="flex items-center gap-2 mb-1">
                <input type="checkbox" className="size-4 accent-violet-500" checked={secili.has(no)} onChange={() => degistir(no)} aria-label={`${no}. sayfayı seç`} />
                <span className="text-xs text-slate-300 font-mono">{no}</span>
              </div>
              <SlaytCizimi belge={belge} sayfaNo={no} className="w-full aspect-video rounded bg-slate-900" />
              {sunum.metinler[no - 1] && <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{sunum.metinler[no - 1]}</p>}
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
