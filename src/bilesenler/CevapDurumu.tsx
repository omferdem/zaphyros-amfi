import { useState } from 'react'
import { EN_COK_HATIRLATMA, hakKullan, hatirlatGonder, hatirlatmaSayisi } from '../lib/hatirlat'

/** Kumanda: açık soruda kaç telefonun cevapladığı ve "Hatırlat". Cevaplamayanların adı gösterilmez. */
export default function CevapDurumu({ oturum, adim, telefon }: { oturum: string; adim: { id: string; soru_durum?: string | null; cevap_sayisi?: number; duraklatildi?: unknown }; telefon: number | null }) {
  const [kullanilan, setKullanilan] = useState(() => hatirlatmaSayisi('kumanda', oturum, adim.id))
  if (adim.soru_durum !== 'acik') return null
  const cevap = adim.cevap_sayisi ?? 0
  // Cevap verip ayrılan telefon da cevaplayanlardadır; payda cevaptan küçük görünmesin
  const payda = telefon === null ? null : Math.max(telefon, cevap)
  const kalan = EN_COK_HATIRLATMA - kullanilan
  return (
    <div className="flex items-center justify-between gap-3" data-denetim="cevap-durumu">
      <p className="text-sm font-bold">{payda ? `${cevap} / ${payda} telefon cevapladı` : 'Telefonlar sayılıyor…'}</p>
      {!!payda && cevap < payda && (
        <button
          className="ikincil-buton shrink-0 !py-2 text-xs"
          disabled={kalan <= 0 || !!adim.duraklatildi}
          title="Yalnız cevap vermeyen telefonlar titrer"
          onClick={() => {
            if (!hakKullan('kumanda', oturum, adim.id)) return
            setKullanilan(kullanilan + 1)
            void hatirlatGonder(oturum, adim.id)
          }}
        >
          {kalan <= 0 ? 'Hatırlatıldı' : kullanilan ? 'Bir kez daha hatırlat' : 'Hatırlat'}
        </button>
      )}
    </div>
  )
}
