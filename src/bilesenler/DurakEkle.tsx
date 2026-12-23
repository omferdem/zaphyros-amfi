import { useMemo, useState } from 'react'
import { adimlarEkle, akisSirala } from '../lib/akis'
import { nabizMetni } from '../lib/akisNabzi'
import { DURAK_TURLERI, durakAdimi, durakMetni, durakSirasi, durakSorusuSec, durakTamMi, duraklariOner, haftaninSorulari, type DurakSatiri, type DurakTuru } from '../lib/durakOnerisi'
import { adaGoreHafta } from '../lib/gecis'
import { slaytBasligi } from '../lib/slaytMetni'
import { supabase } from '../lib/supabase'
import type { Adim, Akis, Soru, Sunum } from '../lib/tipler'

const TUR_ADI: Record<DurakTuru, string> = { soru: '🎯 Bilgi sorusu', bulut: '☁️ Kelime bulutu', oylama: '😈 Oylama' }

/**
 * Akış düzenleme sayfasının üstü: en uzun etkileşimsiz bölüm ve "Durak ekle". Öneriler önce listelenir; hoca satır satır
 * değiştirip çıkarır, "Ekle" deyince hepsi birden girer ve tek dokunuşla geri alınır.
 */
export default function DurakEkle({ akis, adimlar, sunumlar, sorular, yenile }: { akis: Akis; adimlar: Adim[]; sunumlar: Map<string, Sunum>; sorular: Soru[]; yenile: () => Promise<void> }) {
  const [satirlar, setSatirlar] = useState<DurakSatiri[] | null>(null)
  // Liste açıkken akış başka yerden değişirse öneriler yanlış slayta gider; hangi akış hâline göre üretildiği tutulur
  const [temel, setTemel] = useState<string[]>([])
  const [eklenen, setEklenen] = useState<string[]>([])
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)

  const nabiz = useMemo(() => nabizMetni(adimlar), [adimlar])
  const metinler = useMemo(() => adimlar.map((a) => (a.tur === 'slayt' ? (sunumlar.get(a.presentation_id ?? '')?.metinler[(a.sayfa_no ?? 1) - 1] ?? '') : '')), [adimlar, sunumlar])
  const adaylar = useMemo(() => haftaninSorulari(sorular, adaGoreHafta(akis.ad)), [sorular, akis.ad])
  const akistakiler = useMemo(() => new Set(adimlar.flatMap((a) => (a.question_id ? [a.question_id] : []))), [adimlar])

  const idler = adimlar.map((a) => a.id)
  const bayat = satirlar !== null && temel.join() !== idler.join()

  function ac() {
    setHata(null)
    setTemel(idler)
    setSatirlar(duraklariOner({ adimlar, metinler, sorular: adaylar, akisAdi: akis.ad }))
  }

  const degistir = (i: number, d: Partial<DurakSatiri>) => setSatirlar((l) => l && l.map((x, k) => (k === i ? { ...x, ...d } : x)))

  function turDegistir(i: number, tur: DurakTuru) {
    const { sonra } = satirlar![i]
    if (tur !== 'soru') return degistir(i, { tur, soruId: null, metin: durakMetni(tur, metinler[sonra] ?? '', akis.ad) })
    const dolu = new Set([...akistakiler, ...satirlar!.flatMap((d) => (d.soruId ? [d.soruId] : []))])
    degistir(i, { tur, soruId: durakSorusuSec(metinler[sonra] ?? '', '', adaylar, dolu)?.id ?? null, metin: '' })
  }

  async function ekle() {
    if (!satirlar?.length || mesgul || bayat) return
    setMesgul(true)
    setHata(null)
    let yeni: string[] = []
    try {
      yeni = await adimlarEkle(akis.id, 0, satirlar.map(durakAdimi))
      await akisSirala(akis.id, durakSirasi(idler, satirlar.map((d, i) => ({ sonra: d.sonra, id: yeni[i] }))))
      setEklenen(yeni)
      setSatirlar(null)
    } catch {
      // Yarım kalan ekleme akışın sonunda duraklar bırakmasın
      if (yeni.length) await supabase.from('lesson_steps').delete().in('id', yeni)
      setHata('Duraklar eklenemedi. Bağlantını kontrol edip tekrar dene.')
    }
    await yenile()
    setMesgul(false)
  }

  async function geriAl() {
    setMesgul(true)
    setHata(null)
    const { error } = await supabase.from('lesson_steps').delete().in('id', eklenen)
    if (error) setHata('Geri alınamadı. Bağlantını kontrol edip tekrar dene.')
    else setEklenen([])
    await yenile()
    setMesgul(false)
  }

  const kalan = eklenen.filter((id) => idler.includes(id)).length
  const eksik = satirlar?.some((d) => !durakTamMi(d)) ?? false

  if (!nabiz && !satirlar && !kalan && !hata) return null
  return (
    <section className="cam-panel rounded-2xl p-4 space-y-3" data-denetim="durak-paneli">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-48 text-sm">
          {kalan > 0 ? (
            <span className="text-emerald-300" role="status">
              {kalan} durak eklendi.
            </span>
          ) : (
            nabiz && (
              <span className="text-amber-200" data-denetim="akis-nabzi">
                {nabiz}
              </span>
            )
          )}
        </p>
        {kalan > 0 && (
          <button className="ikincil-buton" disabled={mesgul} onClick={() => void geriAl()}>
            ↶ Geri al
          </button>
        )}
        {nabiz && !satirlar && (
          <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold" disabled={mesgul} onClick={ac} title="Uzun slayt dizilerinin arasına tek soruluk duraklar önerir">
            + Durak ekle
          </button>
        )}
      </div>
      {satirlar && (
        <div className="space-y-2">
          <p className="text-xs text-slate-400">
            Öneriler henüz akışa girmedi. İstediğini değiştir ya da çıkar, sonra Ekle de.
            {adaylar.length === 0 && ' Bu haftanın soru paketi bulunamadı; yalnız kelime bulutu ve oylama önerildi.'}
          </p>
          <ol className="space-y-2">
            {satirlar.map((d, i) => (
              <li key={d.sonra} className="rounded-xl bg-slate-950/60 border border-white/10 p-3 space-y-2" data-denetim="durak-satiri">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex-1 min-w-40 text-xs text-slate-300">
                    <b className="text-white">{d.sonra + 1}. adımdan sonra</b> · {slaytBasligi(metinler[d.sonra], adimlar[d.sonra]?.sayfa_no, 60)}
                  </span>
                  <select className="giris-kutusu !w-auto !py-1 text-sm" value={d.tur} onChange={(e) => turDegistir(i, e.target.value as DurakTuru)} aria-label="Durak türü">
                    {DURAK_TURLERI.map((t) => (
                      <option key={t} value={t} disabled={t === 'soru' && adaylar.length === 0}>
                        {TUR_ADI[t]}
                      </option>
                    ))}
                  </select>
                  <button className="tehlike-buton !px-2 !py-1" onClick={() => setSatirlar((l) => l!.filter((_, k) => k !== i))} aria-label="Bu durağı çıkar">
                    ✕
                  </button>
                </div>
                {d.tur === 'soru' ? (
                  <select className="giris-kutusu !py-1.5 text-sm" value={d.soruId ?? ''} onChange={(e) => degistir(i, { soruId: e.target.value || null })} aria-label="Durak sorusu">
                    {!d.soruId && <option value="">Soru seç…</option>}
                    {adaylar.map((s) => (
                      <option key={s.id} value={s.id} disabled={s.id !== d.soruId && (akistakiler.has(s.id) || satirlar.some((x) => x.soruId === s.id))}>
                        {s.soru.replace(/\s+/g, ' ')}
                      </option>
                    ))}
                  </select>
                ) : (
                  <textarea className="giris-kutusu text-sm" rows={2} maxLength={300} value={d.metin} onChange={(e) => degistir(i, { metin: e.target.value })} aria-label="Durağın sorusu" />
                )}
              </li>
            ))}
          </ol>
          {bayat && <p className="text-sm text-amber-200">Akış bu arada değişti. Vazgeçip önerileri yeniden aç.</p>}
          <div className="flex flex-wrap gap-2">
            <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50" disabled={mesgul || eksik || bayat || satirlar.length === 0} onClick={() => void ekle()}>
              {mesgul ? 'Ekleniyor…' : `Ekle (${satirlar.length} durak)`}
            </button>
            <button className="ikincil-buton" disabled={mesgul} onClick={() => setSatirlar(null)}>
              Vazgeç
            </button>
          </div>
        </div>
      )}
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
    </section>
  )
}
