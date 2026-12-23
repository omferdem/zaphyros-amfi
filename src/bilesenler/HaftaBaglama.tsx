import { useMemo, useState } from 'react'
import type { BaslatmaBilgisi } from '../lib/dersBaslatma'
import { bosHaftalar } from '../lib/dersOnerisi'
import { bagsizDersler } from '../lib/haftaBaglama'
import { haftayaBagla } from '../lib/veri'

export interface BaglanacakSube {
  id: string
  etiket: string
  yoklama_sayisi?: number
  yoklama_birimi?: 'hafta' | 'ders'
}

const gunluTarih = (iso: string) => new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', hour: '2-digit', minute: '2-digit' })

/**
 * Yoklaması olup haftaya bağlanmamış dersler: her birine tarihinden hafta önerilir, hoca bakıp tek düğmeyle hepsini bağlar.
 * Onaylanmadan hiçbir şey yazılmaz.
 */
export default function HaftaBaglama({ subeler, bilgiler, degisti }: { subeler: BaglanacakSube[]; bilgiler: Map<string, BaslatmaBilgisi>; degisti: () => void | Promise<void> }) {
  const [acik, setAcik] = useState(false)
  // Hocanın değiştirdikleri; olmayanlarda öneri geçerlidir. null: bağlama
  const [secim, setSecim] = useState<Record<string, number | null>>({})
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)

  const satirlar = useMemo(
    () =>
      subeler.flatMap((sube) => {
        const b = bilgiler.get(sube.id)
        if (!b) return []
        const sayi = sube.yoklama_sayisi ?? 15
        const birim = sube.yoklama_birimi ?? 'hafta'
        const oturumlar = b.oturumlar.map((o) => ({ ...o, katilan: o.attendance[0]?.count ?? 0 }))
        const bos = bosHaftalar(oturumlar, sayi)
        return bagsizDersler(oturumlar, { donemBaslangici: b.donemBaslangici, yoklamaSayisi: sayi, birim }).map((d) => ({ ...d, sube, birim, bos }))
      }),
    [subeler, bilgiler],
  )
  if (satirlar.length === 0) return null

  const hafta = (s: (typeof satirlar)[number]) => (s.id in secim ? secim[s.id] : s.oneri)
  const secilen = satirlar.filter((s) => hafta(s) !== null)
  const anahtarlar = secilen.map((s) => `${s.sube.id}:${hafta(s)}`)
  const ayni = secilen.find((_, i) => anahtarlar.indexOf(anahtarlar[i]) !== i)

  async function hepsiniBagla() {
    setMesgul(true)
    setHata(null)
    let kalan = 0
    for (const s of secilen) {
      try {
        await haftayaBagla(s.sube.id, s.id, hafta(s)!)
      } catch {
        kalan++
      }
    }
    if (kalan > 0) setHata(`${kalan} ders bağlanamadı: haftası bu arada dolmuş olabilir ya da bağlantı koptu. Tekrar dene.`)
    setMesgul(false)
    await degisti()
  }

  return (
    <div className="text-sm text-amber-100 bg-amber-500/10 rounded-xl p-3 space-y-3" data-denetim="bagsiz-ders">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>{satirlar.length} dersin yoklaması haftaya bağlı değil.</span>
        <button type="button" className="underline text-turkuaz hover:text-white" aria-expanded={acik} onClick={() => setAcik(!acik)}>
          {acik ? 'Kapat' : 'Haftalarını bağla'}
        </button>
      </div>
      {acik && (
        <>
          <p className="text-xs text-slate-300">Haftalar dersin tarihine göre önerildi. Yanlış olanı değiştir, sonra hepsini birlikte bağla.</p>
          <ul className="space-y-2">
            {satirlar.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-zemin/60 p-2">
                <span className="flex-1 min-w-48">
                  <b className="text-slate-100">{s.sube.etiket}</b>
                  <span className="block text-xs text-slate-300">
                    {gunluTarih(s.basladi)} · {s.katilan} kişi
                    {s.oneri === null && ' · öneri yok: haftası dolu ya da dönem dışında'}
                  </span>
                </span>
                <select
                  className="giris-kutusu !w-auto !py-1.5 text-xs"
                  aria-label={`${s.sube.etiket}, ${gunluTarih(s.basladi)}: hafta seç`}
                  value={hafta(s) ?? ''}
                  onChange={(e) => setSecim({ ...secim, [s.id]: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">Şimdilik bağlama</option>
                  {s.bos.map((n) => (
                    <option key={n} value={n}>
                      {n}. {s.birim}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          {ayni && (
            <p className="text-xs text-rose-200">
              {ayni.sube.etiket} için {hafta(ayni)}. {ayni.birim} iki derse seçildi; birini değiştir.
            </p>
          )}
          <button type="button" className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50" disabled={mesgul || secilen.length === 0 || !!ayni} onClick={hepsiniBagla}>
            {mesgul ? 'Bağlanıyor…' : `${secilen.length} dersi haftasına bağla`}
          </button>
        </>
      )}
      {hata && <p className="text-xs text-rose-200">{hata}</p>}
    </div>
  )
}
