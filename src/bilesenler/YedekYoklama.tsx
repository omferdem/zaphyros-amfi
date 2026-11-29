import { useState } from 'react'
import { kalanYazisi, type YoklamaOzeti } from '../lib/oturumBaglami'

/**
 * "Kodla yoklama (yedek)": karekod gösterilemiyorsa hoca ders kodunu sözlü söyler. Süre boyunca kodla ve numarayla girenler
 * yoklamaya "kodla" işaretiyle yazılır. Perdedeki menüde ve telefon kumandasında aynı bileşen kullanılır.
 */
export default function YedekYoklama({ ozet, ayarla }: { ozet: YoklamaOzeti; ayarla: (dk: number) => Promise<boolean> }) {
  const [hata, setHata] = useState(false)
  const [mesgul, setMesgul] = useState(false)
  async function git(dk: number) {
    setMesgul(true)
    setHata(!(await ayarla(dk)))
    setMesgul(false)
  }
  return (
    <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-3 space-y-2 text-left" data-denetim="yedek-yoklama">
      <p className="text-sm font-bold text-amber-100">⌨ Kodla yoklama (yedek)</p>
      {ozet.kod_acik ? (
        <>
          <p className="text-sm text-amber-100" role="status">
            Açık · <b className="font-mono tabular-nums">{kalanYazisi(ozet.kod_kalan_sn)}</b> · kodla yazılan <b>{ozet.kod_sayi}</b>
          </p>
          <button className="ikincil-buton w-full !py-2 text-sm" disabled={mesgul} onClick={() => void git(0)}>
            Kapat
          </button>
        </>
      ) : (
        <>
          <p className="text-xs text-slate-300">Yalnız karekod gösterilemiyorsa kullan; kod sınıf dışına paylaşılabilir.{ozet.kod_sayi > 0 ? ` Bu derste kodla yazılan: ${ozet.kod_sayi}.` : ''}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                [2, '2 dk'],
                [5, '5 dk'],
                [-1, 'Elle kapat'],
              ] as const
            ).map(([dk, ad]) => (
              <button key={dk} className="ikincil-buton !py-2 !px-1 text-sm" disabled={mesgul} onClick={() => void git(dk)}>
                {ad}
              </button>
            ))}
          </div>
        </>
      )}
      {hata && <p className="text-xs text-rose-300">Ayarlanamadı, tekrar dene.</p>}
    </div>
  )
}
