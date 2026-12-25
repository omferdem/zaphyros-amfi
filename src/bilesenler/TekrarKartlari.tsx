import { useState } from 'react'
import { createPortal } from 'react-dom'
import { calisilacaklar, kartlariOku, kartlariYaz, type TekrarKarti } from '../lib/tekrarKartlari'

/**
 * Öğrencinin telefonunda "Tekrar kartlarım": derste sorulan sorular. Soru okunur, cevap açılır, "Biliyorum" denen kart bir daha
 * sorulmaz. Kartlar yalnız bu telefondadır; hoca görmez, puan vermez. Kart yoksa hiçbir şey çizilmez.
 */
export default function TekrarKartlari({ ders }: { ders?: string }) {
  const [kartlar, setKartlar] = useState(kartlariOku)
  const [calisma, setCalisma] = useState<TekrarKarti[] | null>(null)
  const benim = ders ? kartlar.filter((k) => k.ders === ders) : kartlar
  const eksik = benim.filter((k) => !k.biliyor).length
  if (benim.length === 0) return null

  function isaretle(kart: TekrarKarti, biliyor: boolean) {
    const yeni = kartlariOku().map((k) => (k.soru === kart.soru && k.ders === kart.ders ? { ...k, biliyor } : k))
    kartlariYaz(yeni)
    setKartlar(yeni)
  }

  return (
    <section className="glass-panel p-5 space-y-3 text-left" data-denetim="tekrar-kartlari">
      <p className="font-display font-bold text-base">🃏 Tekrar kartların</p>
      <p className="text-sm text-slate-300">
        {eksik > 0 ? `Derste sorulan ${benim.length} sorudan ${eksik} tanesini kaçırdın.` : `Derste sorulan ${benim.length} sorunun hepsini biliyorsun.`} Kartlar yalnız bu telefonda durur, hocan görmez.
      </p>
      <div className="flex flex-wrap gap-2">
        {eksik > 0 && (
          <button className="btn-primary px-4 py-2.5 rounded-xl text-sm font-bold" onClick={() => setCalisma(calisilacaklar(benim, false))}>
            Kaçırdıklarımı çalış ({eksik})
          </button>
        )}
        <button className="ikincil-buton !py-2.5 text-sm" onClick={() => setCalisma(calisilacaklar(benim, true))}>
          Hepsini tekrar et ({benim.length})
        </button>
      </div>
      {calisma && <Calisma kartlar={calisma} isaretle={isaretle} kapat={() => setCalisma(null)} />}
    </section>
  )
}

function Calisma({ kartlar, isaretle, kapat }: { kartlar: TekrarKarti[]; isaretle: (k: TekrarKarti, biliyor: boolean) => void; kapat: () => void }) {
  const [sira, setSira] = useState(0)
  const [acik, setAcik] = useState(false)
  const [bilinen, setBilinen] = useState(0)
  const k = kartlar[sira]
  const cevapla = (biliyor: boolean) => {
    isaretle(k, biliyor)
    if (biliyor) setBilinen((n) => n + 1)
    setAcik(false)
    setSira((n) => n + 1)
  }
  // Cam panelin içinde "fixed" panele hapsolur: sayfanın köküne çizilir
  return createPortal(
    <div className="fixed inset-0 z-50 bg-ze-bg flex flex-col p-5 gap-5 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Tekrar kartları">
      <div className="flex items-center gap-3">
        <p className="flex-1 font-mono text-sm text-slate-300">{k ? `${sira + 1} / ${kartlar.length}` : 'Bitti'}</p>
        <button className="ikincil-buton !py-2" onClick={kapat}>
          Kapat
        </button>
      </div>
      {k ? (
        <>
          <div className="my-auto max-w-lg w-full mx-auto space-y-5">
            {k.baslik && <p className="text-xs text-slate-400">{k.baslik}</p>}
            <h2 className="font-display font-extrabold text-2xl leading-snug whitespace-pre-line">{k.soru}</h2>
            {acik ? (
              <div className="glass-panel p-4 space-y-1 border-ze-lime/40" data-denetim="tekrar-cevap">
                <p className="text-xs text-slate-300">Doğru cevap</p>
                <p className="text-xl font-bold text-ze-lime">{k.dogru}</p>
                {k.benim !== k.dogru && <p className="text-sm text-slate-300">{k.benim ? `Derste “${k.benim}” demiştin.` : 'Derste cevap vermemiştin.'}</p>}
              </div>
            ) : (
              <p className="text-sm text-slate-300">Önce cevabı içinden söyle, sonra aç.</p>
            )}
          </div>
          <div className="max-w-lg w-full mx-auto grid gap-2 grid-cols-2">
            {acik ? (
              <>
                <button className="ikincil-buton !py-4 font-bold" onClick={() => cevapla(false)}>
                  Yine sor
                </button>
                <button className="btn-primary py-4 rounded-xl font-bold" onClick={() => cevapla(true)}>
                  Biliyorum
                </button>
              </>
            ) : (
              <button className="btn-primary py-4 rounded-xl font-bold col-span-2" onClick={() => setAcik(true)}>
                Cevabı göster
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="m-auto text-center space-y-4">
          <p className="font-display font-extrabold text-3xl">
            {bilinen} / {kartlar.length}
          </p>
          <p className="text-slate-300">{bilinen === kartlar.length ? 'Hepsini bildin.' : `${kartlar.length - bilinen} kart bir dahaki tekrarda yine sorulacak.`}</p>
          <button className="btn-primary px-6 py-3 rounded-xl font-bold" onClick={kapat}>
            Tamam
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}
