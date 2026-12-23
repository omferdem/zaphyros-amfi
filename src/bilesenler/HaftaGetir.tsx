import { useEffect, useMemo, useState } from 'react'
import { digerIcerikler, dosyaAlani, DOSYA_SINIRI, haftalariGetir, isAnahtari, kaynakHaftalari, type AktarmaIsi, type DosyaAlani, type KaynakHafta } from '../lib/haftaGetir'
import { boyutYazisi, cakisanlar, kopyaKimligi, type Karar } from '../lib/haftaKopya'
import type { Akis, Sunum } from '../lib/tipler'

function isOku(hedef: string): AktarmaIsi | null {
  try {
    const is = JSON.parse(localStorage.getItem(isAnahtari(hedef)) ?? 'null') as AktarmaIsi | null
    return is?.hedef === hedef && Array.isArray(is.secimler) ? is : null
  } catch {
    return null
  }
}

function isYaz(is: AktarmaIsi) {
  try {
    if (is.secimler.every((s) => s.bitti)) localStorage.removeItem(isAnahtari(is.hedef))
    else localStorage.setItem(isAnahtari(is.hedef), JSON.stringify(is))
  } catch {
    /* saklanamazsa bu sayfa açık kaldıkça yine sürdürülebilir */
  }
}

/** Ders içeriği sayfası: başka bir içerikten seçilen haftaları bu içeriğe kopyalar. Kaynak değişmez. */
export default function HaftaGetir({ hedef, akislar, sunumlar, bitti }: { hedef: string; akislar: Akis[]; sunumlar: Sunum[]; bitti: (mesaj: string) => void }) {
  const [acik, setAcik] = useState(false)
  const [yarim, setYarim] = useState<AktarmaIsi | null>(() => isOku(hedef))
  const [icerikler, setIcerikler] = useState<{ id: string; ad: string; akis: number }[] | null>(null)
  const [alan, setAlan] = useState<DosyaAlani | null>(null)
  const [kaynak, setKaynak] = useState('')
  const [haftalar, setHaftalar] = useState<KaynakHafta[] | null>(null)
  /** Seçili haftalar; değer, hedefte aynı hafta varsa verilen karardır ('' henüz seçilmedi) */
  const [secim, setSecim] = useState<Map<string, Karar | ''>>(new Map())
  const [durum, setDurum] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)

  useEffect(() => {
    if (!acik) return
    digerIcerikler(hedef)
      .then(setIcerikler)
      .catch(() => setHata('İçerikler yüklenemedi. Sayfayı yenile.'))
    // Alan okunamazsa satır gösterilmez; aktarmayı engellemez
    dosyaAlani()
      .then(setAlan)
      .catch(() => setAlan(null))
  }, [acik, hedef])

  useEffect(() => {
    setHaftalar(null)
    setSecim(new Map())
    if (!kaynak) return
    let iptal = false
    kaynakHaftalari(kaynak)
      .then((h) => !iptal && setHaftalar(h))
      .catch(() => !iptal && setHata('Haftalar yüklenemedi. Tekrar dene.'))
    return () => {
      iptal = true
    }
  }, [kaynak])

  const secilenler = (haftalar ?? []).filter((h) => secim.has(h.akis.id))
  const mevcut = useMemo(() => new Set(sunumlar.map((s) => s.id)), [sunumlar])
  // Daha önce kopyalanmış sunum yeniden yer kaplamaz
  const eklenecek = alan ? [...new Set(secilenler.flatMap((h) => h.sunumlar))].filter((id) => !mevcut.has(kopyaKimligi(hedef, id))).reduce((t, id) => t + (alan.sunum.get(id) ?? 0), 0) : 0
  const sigmaz = !!alan && alan.toplam + eklenecek > DOSYA_SINIRI
  const kararsiz = secilenler.some((h) => cakisanlar(h.akis, akislar).length > 0 && !secim.get(h.akis.id))

  function sec(id: string, deger: Karar | '' | null) {
    setSecim((m) => {
      const y = new Map(m)
      if (deger === null) y.delete(id)
      else y.set(id, deger)
      return y
    })
  }

  async function yurut(is: AktarmaIsi) {
    setHata(null)
    setDurum('Başlıyor…')
    try {
      await haftalariGetir(is, setDurum, isYaz)
      setYarim(null)
      setAcik(false)
      setKaynak('')
      bitti(`${is.secimler.length} hafta getirildi: akış, sunum, telefon görselleri ve soru paketi kopyalandı. Kaynak içerik değişmedi.`)
    } catch (e) {
      const ileti = (e as { message?: string } | null)?.message
      setYarim(is)
      setHata(`Aktarma yarıda kaldı${ileti ? ` (${ileti})` : ''}. Tamamlananlar duruyor; kaldığı yerden sürdürebilirsin.`)
    }
    setDurum(null)
  }

  const baslat = () => void yurut({ kaynak, hedef, secimler: secilenler.map((h) => ({ akisId: h.akis.id, ad: h.akis.ad, karar: secim.get(h.akis.id) || 'yanina', yeniId: crypto.randomUUID(), bitti: false })) })

  const calisiyor = durum !== null
  return (
    <section className="cam-panel rounded-2xl p-5 space-y-3" data-denetim="hafta-getir">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-56">
          <h2 className="font-bold">Başka içerikten hafta getir</h2>
          <p className="text-sm text-slate-400">Seçtiğin haftaların akışı, sunumları, telefon görselleri ve soru paketi buraya kopyalanır. Kaynak içerik değişmez.</p>
        </div>
        {!yarim && (
          <button className="ikincil-buton" aria-expanded={acik} disabled={calisiyor} onClick={() => setAcik(!acik)}>
            {acik ? 'Kapat' : 'Hafta seç'}
          </button>
        )}
      </div>

      {yarim && !calisiyor && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-300/30 p-3 space-y-2" role="alert">
          <p className="text-sm text-amber-100">
            Yarım kalan aktarma var: {yarim.secimler.filter((s) => s.bitti).length} / {yarim.secimler.length} hafta tamamlandı.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold" onClick={() => void yurut(yarim)}>
              Kaldığı yerden sürdür
            </button>
            <button
              className="ikincil-buton"
              onClick={() => {
                localStorage.removeItem(isAnahtari(hedef))
                setYarim(null)
                setHata(null)
              }}
            >
              Vazgeç (getirilenler kalır)
            </button>
          </div>
        </div>
      )}

      {acik && !yarim && (
        <div className="space-y-3">
          <select className="giris-kutusu text-sm" value={kaynak} disabled={calisiyor} onChange={(e) => setKaynak(e.target.value)} aria-label="Kaynak içerik">
            <option value="">{icerikler ? 'Kaynak içeriği seç…' : 'Yükleniyor…'}</option>
            {icerikler?.map((i) => (
              <option key={i.id} value={i.id}>
                {i.ad} ({i.akis} akış)
              </option>
            ))}
          </select>
          {kaynak && !haftalar && !hata && <p className="text-sm text-slate-400">Haftalar yükleniyor…</p>}
          {haftalar && (
            <>
              <button className="ikincil-buton !py-1 text-xs" disabled={calisiyor} onClick={() => setSecim(secim.size === haftalar.length ? new Map() : new Map(haftalar.map((h) => [h.akis.id, secim.get(h.akis.id) ?? ''])))}>
                {secim.size === haftalar.length ? 'Seçimi kaldır' : 'Hepsini seç'}
              </button>
              <ul className="divide-y divide-white/5">
                {haftalar.map((h) => {
                  const c = cakisanlar(h.akis, akislar)
                  const secili = secim.has(h.akis.id)
                  return (
                    <li key={h.akis.id} className="py-2 space-y-2">
                      <label className="flex items-start gap-3 text-sm cursor-pointer">
                        <input type="checkbox" className="accent-indigo-500 mt-1" checked={secili} disabled={calisiyor} onChange={(e) => sec(h.akis.id, e.target.checked ? '' : null)} />
                        <span className="min-w-0 flex-1">
                          {h.akis.ad}
                          <span className="block text-xs text-slate-400">
                            {h.adim} adım · {h.sunumlar.length} sunum · {h.soru} soru
                          </span>
                        </span>
                      </label>
                      {secili && c.length > 0 && (
                        <div className="ml-7 flex flex-wrap items-center gap-2 text-sm" role="radiogroup" aria-label={`${h.akis.ad} için karar`}>
                          <span className="w-full text-xs text-amber-200">Bu hafta burada var: {c.map((a) => a.ad).join(', ')}</span>
                          {(
                            [
                              ['yanina', 'Yanına ekle', 'Yeni akışın adına "(yeni)" eklenir'],
                              ['yerine', 'Yerine geçsin', 'Eski akış silinmez: "(Arşiv)" ekiyle sona taşınır, geçmiş dersler ona bağlı kalır'],
                            ] as const
                          ).map(([k, ad, aciklama]) => (
                            <button key={k} type="button" role="radio" aria-checked={secim.get(h.akis.id) === k} title={aciklama} disabled={calisiyor} onClick={() => sec(h.akis.id, k)} className={`rounded-full border px-3 py-1 text-xs ${secim.get(h.akis.id) === k ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/15 bg-white/5'}`}>
                              {ad}
                            </button>
                          ))}
                          {secim.get(h.akis.id) === 'yerine' && <span className="text-xs text-slate-400">Eski akış silinmez, “(Arşiv)” ekiyle sona taşınır.</span>}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          {alan && (
            <p className={`text-xs ${sigmaz ? 'text-rose-300' : 'text-slate-400'}`} data-denetim="dosya-alani">
              Dosya alanın: {boyutYazisi(alan.toplam)} / 1 GB{eklenecek > 0 ? `. Bu seçim ${boyutYazisi(eklenecek)} ekler.` : '.'}
              {sigmaz && ' Ücretsiz sınır aşılıyor: daha az hafta seç ya da kullanmadığın sunumları sil.'}
            </p>
          )}
          {haftalar && (
            <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold disabled:opacity-50" disabled={calisiyor || secilenler.length === 0 || kararsiz || sigmaz} onClick={baslat}>
              {secilenler.length === 0 ? 'Hafta seç' : kararsiz ? 'Var olan haftalar için karar ver' : `${secilenler.length} haftayı getir`}
            </button>
          )}
        </div>
      )}
      {durum && (
        <p className="text-sm text-indigo-300" role="status">
          {durum.replace(/…$/, '')}. Bu sayfayı kapatma.
        </p>
      )}
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
    </section>
  )
}
