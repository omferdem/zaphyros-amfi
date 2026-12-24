import { useEffect, useState } from 'react'
import { sorulariGetir } from '../lib/akis'
import { paketleriSirala } from '../lib/gecis'
import { hizliTur, type SiraliPaket } from '../lib/oyunKullanimi'
import { paketleriGrupla } from '../lib/paket'
import { bildir } from '../lib/pencere'
import type { TurIstegi } from './OyunSihirbazi'

/** "3. hafta: Konu | Zapoot" adının konusu; hafta zaten başlıkta yazar */
const konusu = (ad: string) => ad.replace(/^\s*\d{1,2}\s*\.\s*hafta\s*:?\s*/i, '') || ad

/** Akışın son adımında: bu haftanın soru paketleri, bulmacası ve quizi. Dokununca açılır; kapatılırsa bu derste bir daha çıkmaz. */
export default function HaftaninPaketleri({
  oturumId,
  icerikId,
  hafta,
  soruSure,
  basla,
  ac,
  kapat,
}: {
  oturumId: string
  icerikId: string
  hafta: number
  soruSure: number | null
  basla: (i: TurIstegi) => Promise<void>
  ac: (hangisi: 'quiz' | 'bulmaca') => void
  kapat: () => void
}) {
  const [paketler, setPaketler] = useState<SiraliPaket[]>([])
  const [mesgul, setMesgul] = useState(false)
  useEffect(() => {
    let iptal = false
    sorulariGetir(icerikId)
      .then((s) => !iptal && setPaketler(paketleriSirala(paketleriGrupla(s), 'kahoot', hafta).filter((p) => p.onerilen)))
      .catch(() => {})
    return () => {
      iptal = true
    }
  }, [icerikId, hafta])
  if (paketler.length === 0) return null

  async function ac1(p: SiraliPaket) {
    setMesgul(true)
    try {
      await basla(hizliTur(oturumId, null, null, p, soruSure))
    } catch {
      void bildir('Zapoot açılamadı. Bağlantını kontrol edip tekrar dene.')
      setMesgul(false)
    }
  }

  return (
    <aside className="fixed left-4 bottom-4 z-30 menu-paneli rounded-2xl p-3 w-[min(26rem,calc(100vw-2rem))] space-y-2 text-sm" data-denetim="haftanin-paketleri" aria-label={`${hafta}. haftanın soruları`}>
      <div className="flex items-center gap-2">
        <b className="flex-1">{hafta}. haftanın soruları</b>
        <button className="px-2 py-1 text-slate-300 hover:text-white" onClick={kapat} aria-label="Kapat">
          ✕
        </button>
      </div>
      <div className="grid gap-1.5 max-h-[40dvh] overflow-y-auto">
        {paketler.map((p) => (
          <button key={p.ad} disabled={mesgul} className="ikincil-buton text-left !whitespace-normal !leading-snug" onClick={() => void ac1(p)}>
            {konusu(p.ad)} <span className="text-slate-300">({p.sorular.length} soru)</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button className="ikincil-buton" onClick={() => ac('bulmaca')}>
          🧩 Bulmaca
        </button>
        <button className="ikincil-buton" onClick={() => ac('quiz')}>
          📝 Quiz
        </button>
      </div>
    </aside>
  )
}
