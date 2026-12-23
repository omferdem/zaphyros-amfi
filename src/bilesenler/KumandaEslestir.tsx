import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import QRCode from 'qrcode'
import { kokAdres } from '../lib/adres'
import { esYenile, useEsHoca, useKumandaEsi } from '../lib/kumandaEsi'

/** Hocanın telefonunu dersten önce bağlaması: karekod burada okutulur, ders başlayınca kumanda telefonda kendiliğinden açılır. */
export default function KumandaEslestir() {
  const [es, setEs] = useKumandaEsi()
  const { telefon, sor } = useEsHoca(es)
  const [acik, setAcik] = useState(false)
  const [qr, setQr] = useState<string | null>(null)
  const [hata, setHata] = useState(false)
  const [mesgul, setMesgul] = useState(false)

  useEffect(() => {
    if (!es) return setQr(null)
    void QRCode.toDataURL(`${kokAdres()}#/kumanda?e=${es}`, { margin: 1, width: 480 }).then(setQr)
  }, [es])

  async function yenile() {
    setMesgul(true)
    setHata(false)
    try {
      setEs(await esYenile())
    } catch {
      setHata(true)
    }
    setMesgul(false)
  }
  function ac() {
    setAcik(true)
    if (es) sor()
    else if (es === null) void yenile()
  }
  useEffect(() => {
    if (!acik) return
    const kapat = (e: KeyboardEvent) => e.key === 'Escape' && setAcik(false)
    window.addEventListener('keydown', kapat)
    return () => window.removeEventListener('keydown', kapat)
  }, [acik])

  return (
    <>
      <button type="button" className="ikincil-buton !py-1.5 text-sm hidden sm:inline-block" disabled={es === undefined} onClick={ac} data-denetim="kumanda-bagla">
        {telefon ? '📱 Kumanda bağlı ✓' : '📱 Kumandayı bağla'}
      </button>
      {/* Bulanık zeminli kart, içindeki sabit pencereyi kendi sınırında keser; pencere gövdeye çizilir */}
      {acik && createPortal(
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto" onClick={() => setAcik(false)}>
          <div role="dialog" aria-modal="true" aria-label="Kumandayı bağla" className="cam-panel rounded-3xl p-6 max-w-sm w-full text-center space-y-4 my-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold">Telefonunu kumanda yap</h2>
            {telefon ? (
              <p role="status" className="rounded-xl bg-emerald-500/15 border border-emerald-300/40 p-3 text-sm text-emerald-100">
                <b className="block text-base">✓ Telefonun bağlı</b>
                Dersi başlat; kumanda telefonunda kendiliğinden açılır.
              </p>
            ) : (
              <>
                <p className="text-sm text-slate-300">Dersi başlatmadan önce bu kodu kendi telefonunla okut. Ders başlayınca kumanda telefonunda kendiliğinden açılır.</p>
                <div className="bg-white rounded-2xl p-3 aspect-square flex items-center justify-center">
                  {qr ? <img src={qr} alt="Kumanda eşleştirme kodu" className="w-full" /> : <span className="text-slate-500 text-sm">{hata ? 'Kod alınamadı.' : 'Hazırlanıyor…'}</span>}
                </div>
                <p className="text-xs text-slate-400">Bir kez okutman yeter: telefonda kumanda sayfası açık kaldıkça sonraki derslere de bağlanır.</p>
              </>
            )}
            {hata && <p className="text-xs text-rose-300">Bağlantını kontrol edip tekrar dene.</p>}
            <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold w-full" onClick={() => setAcik(false)}>
              Kapat
            </button>
            {(es || hata) && (
              <button className="text-xs underline text-slate-400 hover:text-white" disabled={mesgul} onClick={() => void yenile()}>
                Başka telefon bağla (eskisi yeni derslere bağlanmaz)
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
