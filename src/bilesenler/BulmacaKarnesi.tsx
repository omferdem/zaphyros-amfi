import { useEffect, useState } from 'react'
import { bulmacaKarnesi, karneCsv } from '../lib/bulmaca'
import { bulmacaKisileri, oturumunBulmacalari } from '../lib/bulmacaAc'
import { csvIndir } from './EtkinlikSonuclari'

type Karne = ReturnType<typeof bulmacaKarnesi>
const KISA = 10

/** Oturum sayfası: derste oynanan bulmacalarda hangi kelime ne kadar bilindi, kim kaç kelime bildi. */
export default function BulmacaKarnesi({ oturum }: { oturum: string }) {
  const [liste, setListe] = useState<{ id: string; ipuclari: string[]; karne: Karne }[]>([])

  useEffect(() => {
    let iptal = false
    ;(async () => {
      const bulmacalar = await oturumunBulmacalari(oturum)
      const kisiler = bulmacalar.length > 0 ? await bulmacaKisileri(oturum) : null
      if (iptal || !kisiler) return
      setListe(bulmacalar.map((b) => ({ id: b.id, ipuclari: b.kelimeler.map((k) => k.ipucu), karne: bulmacaKarnesi(b.kelimeler, kisiler) })).filter((b) => b.karne.katilan > 0))
    })().catch(() => {})
    return () => {
      iptal = true
    }
  }, [oturum])

  return liste.map((b, i) => <Bulmaca key={b.id} ad={liste.length > 1 ? `Kare bulmaca ${i + 1}` : 'Kare bulmaca'} ipuclari={b.ipuclari} karne={b.karne} />)
}

function Bulmaca({ ad, ipuclari, karne }: { ad: string; ipuclari: string[]; karne: Karne }) {
  const [hepsi, setHepsi] = useState(false)
  const satirlar = hepsi ? karne.kisiler : karne.kisiler.slice(0, KISA)
  return (
    <section className="cam-panel rounded-2xl p-5 space-y-4" data-denetim="bulmaca-karnesi">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold flex-1">🧩 {ad}</h2>
        <span className="text-sm text-slate-300">
          {karne.kisiler.length} kişiden {karne.katilan} kişi yazdı
        </span>
        <button className="ikincil-buton !py-1 text-xs" onClick={() => csvIndir(karneCsv(karne), ad)}>
          CSV indir
        </button>
      </div>
      <ul className="space-y-2">
        {karne.kelimeler.map((k, i) => (
          <li key={k.id} className="text-sm">
            <div className="flex items-center gap-3">
              <b className="w-36 max-w-[40%] truncate">
                {i + 1}. {k.kelime}
              </b>
              <span className="h-2 flex-1 rounded-full bg-white/10 overflow-hidden">
                <span className="block h-full bg-emerald-400" style={{ width: `${k.yazan ? (100 * k.bilen) / k.yazan : 0}%` }} />
              </span>
              <span className="tabular-nums whitespace-nowrap">{k.yazan ? `${k.yazan} kişiden ${k.bilen} doğru` : 'cevap yok'}</span>
            </div>
            <p className="text-xs text-slate-300">
              {ipuclari[i]}
              {k.yanlislar.length > 0 && ` · Sık yanlış: ${k.yanlislar.map((y) => `${y.metin} (${y.n})`).join(', ')}`}
            </p>
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-300">
              <th className="py-1 pr-3">Öğrenci</th>
              <th className="py-1 pr-3 whitespace-nowrap">Bildiği</th>
              {karne.kelimeler.map((k, i) => (
                <th key={k.id} className="px-1 text-center" title={k.kelime}>
                  {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {satirlar.map((s, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="py-1.5 pr-3">
                  {s.tam ?? s.ad} {s.no && <span className="text-xs text-slate-400">{s.no}</span>}
                </td>
                <td className="pr-3 whitespace-nowrap tabular-nums font-bold">{s.deneme === 0 ? <span className="font-normal text-slate-400">yazmadı</span> : `${s.bilinen} / ${karne.kelimeler.length}`}</td>
                {s.hucreler.map((h, j) => (
                  <td key={j} className="px-1 text-center" title={h === null ? 'Yazmadı' : h > 0 ? `${h}. denemede bildi` : 'Bilemedi'}>
                    {h === null ? <span className="text-slate-500">·</span> : h > 0 ? <span className="text-emerald-300">✓</span> : <span className="text-rose-300">✗</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {karne.kisiler.length > KISA && (
        <button className="ikincil-buton text-sm" onClick={() => setHepsi((h) => !h)}>
          {hepsi ? 'Kısalt' : `Hepsini göster (${karne.kisiler.length})`}
        </button>
      )}
    </section>
  )
}
