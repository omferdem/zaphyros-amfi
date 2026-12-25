import { useCallback, useEffect, useRef, useState } from 'react'
import { girisDenemeleri, ogrenciEkle, ogrenciKaydi, type GirisDenemesi, type OgrenciEkleIstegi, type OgrenciEkleSonucu } from '../lib/ogrenciEkle'

/**
 * Ders sürerken sınıf listesine öğrenci ekleme formu. Listede olmayan numarayla girmeyi deneyenler üstte düğme olarak durur:
 * dokununca numara yazılır, hoca yalnız adı girer. Kumanda işi köprüden yapar (`ekle`, `denemeler`), öbür sayfalar doğrudan.
 */
export default function OgrenciEkle({
  oturum,
  ekle = ogrenciEkle,
  denemeler = girisDenemeleri,
  eklendi,
}: {
  oturum: string
  ekle?: (i: OgrenciEkleIstegi) => Promise<OgrenciEkleSonucu>
  denemeler?: (oturum: string) => Promise<GirisDenemesi[]>
  eklendi?: () => void
}) {
  const [no, setNo] = useState('')
  const [ad, setAd] = useState('')
  const [varYaz, setVarYaz] = useState(true)
  const [mesgul, setMesgul] = useState(false)
  const [sonuc, setSonuc] = useState<OgrenciEkleSonucu | null>(null)
  const [liste, setListe] = useState<GirisDenemesi[]>([])
  const adKutusu = useRef<HTMLInputElement>(null)
  const oku = useRef(denemeler)
  oku.current = denemeler
  const yukle = useCallback(() => {
    void oku
      .current(oturum)
      .then(setListe)
      .catch(() => {})
  }, [oturum])
  useEffect(() => {
    yukle()
    const t = setInterval(() => !document.hidden && yukle(), 10_000)
    return () => clearInterval(t)
  }, [yukle])

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    if (mesgul) return
    if (!ogrenciKaydi(no, ad)) return setSonuc({ durum: 'hata', mesaj: 'Numara en az 3 rakam olmalı, ad soyad boş kalmamalı.' })
    setMesgul(true)
    setSonuc(null)
    const s = await ekle({ oturum, no, ad, varYaz }).catch(() => ({ durum: 'hata' as const, mesaj: 'Eklenemedi. Bilgisayarda ders ekranı açık mı, bağlantı var mı diye bak.' }))
    setMesgul(false)
    setSonuc(s)
    if (s.durum === 'hata') return
    setNo('')
    setAd('')
    yukle()
    eklendi?.()
  }

  return (
    <form className="space-y-3 text-left" onSubmit={(e) => void gonder(e)} data-denetim="ogrenci-ekle">
      {liste.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-amber-200">Listede olmadığı için giremeyenler: dokun, adını yaz</p>
          <div className="flex flex-wrap gap-1.5">
            {liste.map((d) => (
              <button
                key={d.no}
                type="button"
                aria-pressed={no === d.no}
                className={`rounded-full border px-3 py-1.5 font-mono text-sm ${no === d.no ? 'border-amber-300 bg-amber-500/30 font-bold' : 'border-amber-300/40 bg-amber-500/10'}`}
                onClick={() => {
                  setNo(d.no)
                  setSonuc(null)
                  adKutusu.current?.focus()
                }}
              >
                {d.no} <span className="text-xs text-slate-300">{d.saat}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="block space-y-1 text-xs text-slate-300">
        <span className="block">Öğrenci numarası</span>
        <input className="giris-kutusu" inputMode="numeric" autoComplete="off" maxLength={20} value={no} onChange={(e) => setNo(e.target.value)} />
      </label>
      <label className="block space-y-1 text-xs text-slate-300">
        <span className="block">Ad soyad</span>
        <input ref={adKutusu} className="giris-kutusu" autoComplete="off" autoCapitalize="words" maxLength={120} value={ad} onChange={(e) => setAd(e.target.value)} />
      </label>
      <label className="flex cursor-pointer items-center gap-2 py-1 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-emerald-400" checked={varYaz} onChange={(e) => setVarYaz(e.target.checked)} />
        Bugünkü yoklamaya "var" yaz
      </label>
      <button className="parlak-buton w-full rounded-xl py-3 font-bold disabled:opacity-40" disabled={mesgul || !no.trim() || !ad.trim()}>
        {mesgul ? 'Ekleniyor…' : 'Listeye ekle'}
      </button>
      {sonuc && (
        <p role="status" className={`text-sm font-bold ${sonuc.durum === 'hata' ? 'text-rose-300' : 'text-emerald-300'}`}>
          {sonuc.mesaj}
        </p>
      )}
    </form>
  )
}
