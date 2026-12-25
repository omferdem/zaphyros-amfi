import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Kopru, PerdeIsi } from '../lib/kopru'

/** Perdede bir pencere ya da oyun açıkken gereken düğmeler: lobi, podyum, quiz ve yarım oyun bilgisayara gidilmeden yönetilir. */
export default function KumandaPerde({ kopru, derseDon, araclar, telefonSahnesi }: { kopru: Kopru; derseDon: () => void; /** Perde araçları (puan tablosu, karekod, tahta) da görünsün */ araclar: boolean; /** Bu telefonda hoca girişi varsa sahnenin adresi: bilgisayar yokken oyun ve quiz telefondan açılır */ telefonSahnesi: string | null }) {
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const p = kopru.perde
  async function yap(is: PerdeIsi, deger?: string) {
    if (mesgul) return
    setMesgul(true)
    setHata(null)
    try {
      const s = await kopru.iste('perde', { is, deger })
      if (!s.tamam) setHata('Perdede şu an yapılamadı.')
    } catch {
      setHata('Perdeden cevap gelmedi. Tekrar dene.')
    }
    setMesgul(false)
  }
  const perdeYok = !p
  // Perde yeni açılıyorken uyarı yanıp sönmesin
  const [gecti, setGecti] = useState(false)
  useEffect(() => {
    setGecti(false)
    if (!perdeYok) return
    const t = setTimeout(() => setGecti(true), 5000)
    return () => clearTimeout(t)
  }, [perdeYok])
  if (!p && (kopru.karsi === undefined || !gecti)) return null
  if (!p)
    return (
      <section className="flex items-center gap-3 rounded-2xl border border-amber-300/40 bg-amber-500/10 p-3 text-sm text-amber-100" data-denetim="perde-yok">
        <p className="flex-1">
          <b className="block">Bilgisayardaki sahne ekranı görünmüyor</b>
          Slaytları yine değiştirebilirsin; oyun ve quiz için bilgisayarda ders ekranı açık olmalı.
        </p>
        <span className="flex shrink-0 flex-col gap-1.5">
          {telefonSahnesi && (
            <Link to={telefonSahnesi} className="parlak-buton rounded-xl px-3 py-2 text-center text-xs font-bold">
              Sahneyi bu telefonda aç
            </Link>
          )}
          <button className="ikincil-buton !py-2 text-xs" onClick={() => void kopru.ara()}>
            Yeniden bak
          </button>
        </span>
      </section>
    )
  const ana = 'parlak-buton w-full rounded-xl py-3.5 font-bold disabled:opacity-50'
  const yan = 'ikincil-buton w-full !py-2.5 text-sm'
  const dugme = (metin: string, is: PerdeIsi, sinif = yan) => (
    <button className={sinif} disabled={mesgul} onClick={() => void yap(is)}>
      {metin}
    </button>
  )
  const don = (sinif = yan) => (
    <button className={sinif} disabled={mesgul} onClick={derseDon}>
      ↩ Derse dön
    </button>
  )
  const kutu = (baslik: string, icerik: React.ReactNode) => (
    <section className="cam-panel space-y-2 rounded-2xl p-3" data-denetim="kumanda-perde-kart">
      <p className="text-sm font-bold">{baslik}</p>
      {icerik}
    </section>
  )
  const ac = (acik: boolean, metin: string, is: PerdeIsi) => (
    <button key={is} aria-pressed={acik} disabled={mesgul} onClick={() => void yap(is)} className={`rounded-xl border px-2 py-2.5 text-xs font-bold ${acik ? 'border-emerald-300 bg-emerald-500/25' : 'border-white/10 bg-white/5 text-slate-200'}`}>
      {metin}
    </button>
  )
  return (
    <>
      {p.lobi
        ? kutu(
            `🎮 ${p.lobi}: lobi açık, öğrenciler bekliyor`,
            <>
              {dugme('▶ Başlat', 'basla', ana)}
              {dugme('Vazgeç, derse dön', 'vazgec')}
            </>,
          )
        : p.final
          ? kutu(
              '🏆 Podyum perdede',
              <>
                {don(ana)}
                {dugme('Yalnız podyumu kapat', 'final_kapat')}
              </>,
            )
          : p.quiz
            ? kutu(
                '📝 Quiz penceresi perdede',
                <div className="grid grid-cols-2 gap-2">
                  {dugme('⏹ Bitir, sonucu göster', 'quiz_bitir')}
                  {dugme('✕ Pencereyi kapat', 'quiz_kapat')}
                </div>,
              )
            : p.oyun
              ? kutu(
                  `🎮 ${p.oyun} sürüyor`,
                  <div className="grid grid-cols-2 gap-2">
                    {dugme('🏁 Bitir, podyumu göster', 'final_ac')}
                    {don()}
                  </div>,
                )
              : p.yarim && dugme(`▶ Yarım oyuna dön: ${p.yarim}`, 'oyuna_don')}
      {araclar && (
        <details className="cam-panel rounded-2xl p-3" data-denetim="perde-araclari">
          <summary className="cursor-pointer text-sm font-bold">🖥 Perde araçları</summary>
          <div className="grid grid-cols-3 gap-2 pt-2.5">
            {p.karekod !== null && ac(p.karekod, '📱 Karekod', 'karekod')}
            {ac(p.kod, '🔢 Ders kodu', 'kod')}
            {p.puanVar && ac(p.puan, '🏆 Puanlar', 'puan')}
            {ac(p.tahta, '🖍️ Tahta', 'tahta')}
            {ac(p.sade, '🧼 Sade', 'sade')}
            {ac(false, '🧹 Temizle', 'temizle')}
          </div>
          <p className="pt-2 text-xs text-slate-400">Yeşil olan perdede açık. "Temizle" açık kalmış pencereleri kapatır, slayt kalır.</p>
        </details>
      )}
      {hata && (
        <p role="status" className="text-sm font-bold text-rose-300">
          {hata}
        </p>
      )}
    </>
  )
}
