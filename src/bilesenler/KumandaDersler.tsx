import { useCallback, useEffect, useRef, useState } from 'react'
import { useGiris, useHocaMi } from '../lib/giris'
import type { Kopru } from '../lib/kopru'
import { dersAc, dersleriOku, type AcmaIstegi, type KopruListesi, type KopruSubesi } from '../lib/kopruIsleri'
import type { EsDersi } from '../lib/kumandaEsi'
import { akisDugmeAdi } from '../lib/dersOnerisi'
import { tarih } from '../lib/bicim'
import { onayla, secenekSor } from '../lib/pencere'

/** Bu telefonda hoca girişi yapılmış mı: yapılmışsa bilgisayar kapalıyken de ders açılır ve listeye öğrenci eklenir */
export function useTelefondaHoca(): boolean {
  const oturum = useGiris()
  return useHocaMi(oturum) === true
}

/** Kumandadan başka şubenin dersine geçme, sıradaki dersi ya da ana sayfa etkinliğini başlatma */
export default function KumandaDersler({ kopru, oturum, suruyor, gec }: { kopru: Kopru; /** Telefondaki ders */ oturum: string; suruyor: boolean; gec: (d: EsDersi) => void }) {
  const hoca = useTelefondaHoca()
  const [liste, setListe] = useState<KopruListesi | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState<string | null>(null)
  const { karsi, iste } = kopru
  const bilgisayar = !!karsi
  const olur = bilgisayar || hoca
  const okunuyor = useRef(false)

  const yukle = useCallback(async () => {
    if (!olur || okunuyor.current) return
    okunuyor.current = true
    setHata(null)
    try {
      setListe(await (hoca ? dersleriOku() : iste('dersler', {})))
    } catch {
      setHata('Dersler okunamadı.')
    }
    okunuyor.current = false
  }, [olur, hoca, iste])
  useEffect(() => {
    void yukle()
  }, [yukle])

  async function ac(anahtar: string, ad: string, istek: AcmaIstegi) {
    if (mesgul) return
    let bitir: string | null = null
    const baskaDers = suruyor && !(istek.tur === 'gec' && istek.oturum === oturum)
    if (baskaDers) {
      const s = await secenekSor({
        baslik: `${ad} açılsın mı?`,
        metin: 'Şu an süren bir ders var. Bitirirsen öğrencilerin telefonunda "Ders bitti" görünür; sonra yeniden açabilirsin.',
        dugmeler: [
          { deger: 'bitir', etiket: 'Bu dersi bitir ve geç' },
          { deger: 'kalsin', etiket: 'Bu ders açık kalsın, geç' },
        ],
      })
      if (!s) return
      if (s === 'bitir') bitir = oturum
    }
    if (!bilgisayar && !(await onayla({ baslik: 'Bilgisayar cevap vermiyor', metin: 'Ders projeksiyonsuz açılır ve bu telefondan yönetilir. Projeksiyon kullanacaksan önce bilgisayarda ZAPEDU sayfasını aç.', onayEtiketi: 'Telefondan aç' }))) return
    setMesgul(anahtar)
    setHata(null)
    try {
      const yolla = (i: AcmaIstegi) => (bilgisayar ? iste('ac', { ...i, bitir }) : dersAc({ ...i, bitir, telefon: true }))
      let s = await yolla(istek)
      if ('dolu' in s && istek.tur === 'ders') {
        const d = s.dolu
        const sube = liste?.subeler.find((x) => x.id === istek.sube)
        const bos = sube?.bos.find((n) => n !== d.hafta)
        const c = await secenekSor({
          baslik: `${d.hafta}. ${sube?.birim === 'ders' ? 'dersin' : 'haftanın'} oturumu daha önce açılmış`,
          metin: `${tarih(d.tarih)}${d.akis ? `, ${d.akis}` : ''}`,
          dugmeler: [{ deger: 'devam', etiket: 'O derse devam et' }, ...(bos ? [{ deger: 'bos', etiket: `Boş olan ${bos}. ${sube?.birim === 'ders' ? 'derse' : 'haftaya'} yaz` }] : []), { deger: 'ek', etiket: 'Haftaya yazmadan aç (ek ders)' }],
        })
        if (c) s = await yolla(c === 'devam' ? { ...istek, surdur: d.oturum } : { ...istek, hafta: c === 'bos' ? bos! : null })
      }
      if ('s' in s) gec({ s: s.s, k: s.k, h: s.h })
      else if ('hata' in s) setHata(s.hata)
    } catch {
      setHata('Bilgisayardan cevap gelmedi. Perdeye bak: ders açıldıysa kumanda birazdan geçer, açılmadıysa tekrar dene.')
      void yukle()
    }
    setMesgul(null)
  }

  if (!olur)
    return (
      <section className="cam-panel space-y-2 rounded-2xl p-4 text-sm text-slate-300" data-denetim="dersler-bilgisayar-yok">
        {karsi === undefined ? (
          'Bilgisayar aranıyor…'
        ) : (
          <>
            <p>
              <b className="block text-white">Bilgisayar cevap vermiyor</b>
              Bilgisayarda ZAPEDU açık olunca derslerin burada listelenir. Bu telefonda hoca girişi yaparsan bilgisayar kapalıyken de ders açabilirsin.
            </p>
            <button className="ikincil-buton w-full" onClick={() => void kopru.ara()}>
              Yeniden bak
            </button>
          </>
        )}
      </section>
    )
  return (
    <div className="space-y-3" data-denetim="kumanda-dersler">
      {!liste && !hata && <p className="text-sm text-slate-400">Dersler yükleniyor…</p>}
      {hata && (
        <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-200">
          {hata}{' '}
          <button className="underline" onClick={() => void yukle()}>
            Yenile
          </button>
        </p>
      )}
      {liste?.subeler.map((s) => (
        <SubeKarti key={s.id} s={s} bu={suruyor && s.acik?.id === oturum} mesgul={mesgul} ac={(i, ad) => void ac(s.id, ad, i)} />
      ))}
      {liste && liste.subeler.length === 0 && <p className="text-sm text-slate-400">{liste.donem ? `${liste.donem} döneminde şube yok.` : 'Henüz dönem açılmamış.'}</p>}
      {!!liste?.etkinlikler.length && (
        <details className="cam-panel rounded-2xl p-3">
          <summary className="cursor-pointer text-sm font-bold">🎉 Ana sayfa etkinlikleri ({liste.etkinlikler.length})</summary>
          <p className="py-2 text-xs text-slate-400">Yoklama almaz, sınıf listesi gerekmez; öğrenciler kodla girer.</p>
          <ul className="space-y-1.5">
            {liste.etkinlikler.map((e) => (
              <li key={e.id}>
                <button className="w-full rounded-xl border border-white/10 bg-white/5 p-3 text-left active:scale-[0.99]" disabled={!!mesgul} onClick={() => void ac(e.id, `"${e.ad}"`, { tur: 'etkinlik', etkinlik: e.id })}>
                  <b className="block text-sm">{mesgul === e.id ? 'Açılıyor…' : e.ad}</b>
                  <span className="text-xs text-slate-400">{e.bolum}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function SubeKarti({ s, bu, mesgul, ac }: { s: KopruSubesi; bu: boolean; mesgul: string | null; ac: (i: AcmaIstegi, ad: string) => void }) {
  const [akisId, setAkisId] = useState(s.akis ?? '')
  const [hafta, setHafta] = useState<number | null>(s.hafta)
  const [bastan, setBastan] = useState(false)
  const [yeni, setYeni] = useState(false)
  const [degistir, setDegistir] = useState(false)
  const akis = s.akislar.find((a) => a.id === akisId)
  const ad = s.sube ? `${s.ad} · ${s.sube}` : s.ad
  const acik = s.acik
  const baslat = () => ac({ tur: 'ders', sube: s.id, akis: akis?.id ?? null, akisAd: akis?.ad ?? null, hafta, bastan: akis?.durum === 'yarim' && bastan }, ad)
  return (
    <section className={`cam-panel space-y-2 rounded-2xl p-3 ${bu ? '!border-emerald-300/60' : ''}`} data-denetim="kumanda-sube">
      <div className="flex items-baseline gap-2">
        <h3 className="min-w-0 flex-1 font-bold">{ad}</h3>
        <span className="shrink-0 text-xs text-slate-400">{bu ? '● Şu anki ders' : s.bugun ? `Bugün ${s.bugun}` : `${s.mevcut} öğrenci`}</span>
      </div>
      {acik && !bu && (
        <button className="parlak-buton w-full rounded-xl px-3 py-3 text-left text-sm font-bold" disabled={!!mesgul} onClick={() => ac({ tur: 'gec', oturum: acik.id }, ad)}>
          {mesgul === s.id ? 'Açılıyor…' : `▶ Açık derse geç${acik.baslik ? `: ${akisDugmeAdi(acik.baslik)}` : ''}`}
        </button>
      )}
      {acik && !yeni ? (
        <button className="py-1 text-xs text-slate-300 underline" onClick={() => setYeni(true)}>
          {bu ? 'Bu şubede başka bir ders başlat' : 'Yeni ders başlat'}
        </button>
      ) : (
        <>
          <button className={acik ? 'ikincil-buton w-full !py-3 text-left font-bold' : 'parlak-buton w-full rounded-xl px-3 py-3 text-left text-sm font-bold'} disabled={!!mesgul} onClick={baslat} data-denetim="kumanda-ders-baslat">
            {mesgul === s.id ? 'Açılıyor…' : `${acik ? '▶ Açık dersi kapat, başlat' : '▶ Dersi başlat'}: ${akis ? akisDugmeAdi(akis.ad) : 'akış seçilmedi'}${akis?.durum === 'yarim' && !bastan ? ` (${akis.yer}. adımdan)` : ''}`}
          </button>
          <button className="py-1 text-xs text-slate-300 underline" aria-expanded={degistir} onClick={() => setDegistir(!degistir)}>
            {hafta ? `Yoklama ${hafta}. ${s.birim === 'ders' ? 'derse' : 'haftaya'} yazılır` : 'Yoklama haftaya yazılmaz'} · {degistir ? 'kapat' : 'değiştir'}
          </button>
          {degistir && (
            <>
          <label className="block space-y-1 text-xs text-slate-300">
            <span className="block">İşlenecek hafta</span>
            <select
              className="giris-kutusu !py-2 text-sm"
              value={akisId}
              onChange={(e) => {
                setAkisId(e.target.value)
                setBastan(false)
              }}
            >
              <option value="">Akış yok</option>
              {s.akislar.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.ad}
                  {a.durum === 'bitti' ? ' (işlendi)' : a.durum === 'yarim' ? ` (yarım, ${a.yer})` : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <label className="block min-w-0 flex-1 space-y-1 text-xs text-slate-300">
              <span className="block">Yoklama {s.birim === 'ders' ? 'dersi' : 'haftası'}</span>
              <select className="giris-kutusu !py-2 text-sm" value={hafta ?? ''} onChange={(e) => setHafta(e.target.value ? Number(e.target.value) : null)}>
                {Array.from({ length: s.sayi }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}. {s.birim}
                    {s.bos.includes(n) ? '' : ' (dolu)'}
                  </option>
                ))}
                <option value="">Haftaya yazma</option>
              </select>
            </label>
            {akis?.durum === 'yarim' && (
              <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-xs">
                <input type="checkbox" className="h-5 w-5 accent-emerald-400" checked={bastan} onChange={(e) => setBastan(e.target.checked)} />
                Baştan başla
              </label>
            )}
          </div>
            </>
          )}
        </>
      )}
    </section>
  )
}
