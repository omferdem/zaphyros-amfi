import { useEffect, useMemo, useRef, useState } from 'react'
import { hizliTur, onerileriGetir, paketleriGetir, type SiraliPaket } from '../lib/oyunKullanimi'
import { oyunKisaAdi, type OyunOnerisi } from '../lib/oyunOnerisi'
import type { YarimOyun } from '../lib/oyunDevam'
import { bildir } from '../lib/pencere'
import type { TurIstegi } from './OyunSihirbazi'
import { OyunKapagi } from './UiGorsel'

/**
 * "Etkinlik" düğmesinin paneli: yarım kalan oyun, üç oyun önerisi (dokununca varsayılan ayarlarla lobi açılır) ve
 * Zapoot, bütün oyunlar, quiz. Panel ilk açılışta kurulur; geçmiş ve paketler o an okunur.
 */
export default function EtkinlikMenusu({
  oturumId,
  icerikId,
  hafta,
  soruSure,
  yarim,
  oyunaDon,
  ac,
  basla,
  hizliDurak,
  kapat,
}: {
  oturumId: string
  icerikId: string | undefined
  hafta: number | null
  soruSure: number | null
  yarim: YarimOyun | null
  oyunaDon: () => void
  ac: (hangisi: 'kahoot' | 'oyun' | 'quiz' | 'bulmaca') => void
  basla: (i: TurIstegi) => Promise<void>
  /** Slayt açık değilse null */
  hizliDurak: (() => void) | null
  kapat: () => void
}) {
  const [oneriler, setOneriler] = useState<OyunOnerisi[] | null>(null)
  const [paketler, setPaketler] = useState<SiraliPaket[] | null>(null)
  const [hata, setHata] = useState(false)
  const [secilen, setSecilen] = useState<string | null>(null)
  const [aciliyor, setAciliyor] = useState<string | null>(null)
  // Paketler gelmeden dokunulursa istek bekler, ikinci dokunuş gerekmez
  const bekleyen = useRef<Promise<SiraliPaket[]> | null>(null)

  useEffect(() => {
    let iptal = false
    void onerileriGetir().then((o) => !iptal && setOneriler(o))
    if (!icerikId) return
    const istek = paketleriGetir(icerikId, hafta)
    bekleyen.current = istek
    istek.then((p) => !iptal && setPaketler(p)).catch(() => !iptal && setHata(true))
    return () => {
      iptal = true
    }
  }, [icerikId, hafta])

  const paket = useMemo(() => paketler?.find((p) => p.ad === secilen) ?? paketler?.[0] ?? null, [paketler, secilen])

  async function baslat(o: OyunOnerisi) {
    if (aciliyor) return
    setAciliyor(o.oyun)
    try {
      const p = paket ?? (await bekleyen.current)?.[0]
      if (!p) return void bildir('Bu içerikte soru paketi yok. Ders düzenleme sayfasından ekleyebilirsin.')
      await basla(hizliTur(oturumId, o.oyun, o.grup, p, soruSure))
      kapat()
    } catch {
      void bildir('Oyun açılamadı. Bağlantını kontrol edip tekrar dene.')
    } finally {
      setAciliyor(null)
    }
  }

  return (
    <div className="grid gap-2" data-denetim="etkinlik-paneli">
      {yarim && (
        <button className="ikincil-buton text-left !border-amber-300/60 !text-amber-100" data-oyuna-don onClick={oyunaDon} title={`${yarim.ad}: ${yarim.soru}. soruda kaldı (${yarim.toplam} soru). Aynı puanlar ve takımlarla devam eder.`}>
          ↪ Oyuna dön: {yarim.ad} ({yarim.soru}/{yarim.toplam})
        </button>
      )}
      {icerikId && (
        <button
          className="ikincil-buton text-left disabled:opacity-50"
          data-hizli-durak
          disabled={!hizliDurak}
          onClick={() => {
            kapat()
            hizliDurak?.()
          }}
          title={hizliDurak ? 'Kısayol: D' : 'Slayt açıkken çalışır'}
        >
          <b className="block text-sm">⏱ Hızlı durak (D)</b>
          <span className="block text-xs text-slate-300">Haftanın paketinden tek soru, 20 sn; sonra bu slayta dönülür</span>
        </button>
      )}
      {!hata && paketler?.length !== 0 && icerikId && (
        <div className="grid gap-1.5" data-menu-acik>
          {/* Paket haftaya göre seçili gelir; değiştirmek isteyen buradan seçer */}
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="shrink-0 font-bold">Paket</span>
            <select className="giris-kutusu !py-1 !px-2 text-sm flex-1 min-w-0" value={paket?.ad ?? ''} onChange={(e) => setSecilen(e.target.value)} disabled={!paketler} aria-label="Soru paketi">
              {!paketler && <option value="">Yükleniyor…</option>}
              {[true, false].map((buHafta) => {
                const l = paketler?.filter((p) => p.onerilen === buHafta) ?? []
                return l.length === 0 ? null : (
                  <optgroup key={String(buHafta)} label={buHafta ? 'Bu hafta' : 'Diğer paketler'}>
                    {l.map((p) => (
                      <option key={p.ad} value={p.ad}>
                        {p.ad} ({p.sorular.length} soru)
                      </option>
                    ))}
                  </optgroup>
                )
              })}
            </select>
          </label>
          {oneriler ? (
            oneriler.map((o) => (
              <button key={o.oyun} disabled={aciliyor !== null} className="ikincil-buton text-left !flex items-center gap-3 !py-1.5" data-oneri={o.oyun} onClick={() => void baslat(o)}>
                <OyunKapagi oyun={o.oyun} boyut={40} className="shrink-0 rounded-lg" />
                <span className="min-w-0">
                  <b className="block text-sm">{aciliyor === o.oyun ? 'Lobi açılıyor…' : `${oyunKisaAdi(o.oyun)} ile başla`}</b>
                  <span className="block text-xs text-slate-300">
                    {o.neden}
                    {o.grup ? ` · ${o.grup} takım` : o.oyun === 'halat' ? ' · 2 takım' : ''}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <p className="text-sm text-slate-400 py-2">Öneriler yükleniyor…</p>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <button className="ikincil-buton !px-2" onClick={() => ac('kahoot')} title="Zapoot: bireysel ya da takım, hızlı bilgi yarışması">
          🎮 Zapoot
        </button>
        <button className="ikincil-buton !px-2" onClick={() => ac('oyun')} title="Bütün oyunlar; soru sayısı, süre, takım ve zorluk seçimi">
          🕹️ Oyunlar
        </button>
        <button className="ikincil-buton !px-2" onClick={() => ac('quiz')} title="Ciddi quizi başlat; bitince sonuçlar açıklanır">
          📝 Quiz
        </button>
        {icerikId && (
          <button className="ikincil-buton !px-2" data-bulmaca onClick={() => ac('bulmaca')} title="Kare bulmaca: ipucu perdede, herkes kelimeyi telefonundan yazar">
            🧩 Bulmaca
          </button>
        )}
      </div>
    </div>
  )
}
