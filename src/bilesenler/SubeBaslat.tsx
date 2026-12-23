import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { dersiBaslat, HaftaDoluHatasi, oturumuSurdur } from '../lib/veri'
import type { BaslatmaBilgisi } from '../lib/dersBaslatma'
import { akisDugmeAdi, bosHaftalar, gundenBeri } from '../lib/dersOnerisi'
import { tarih } from '../lib/bicim'
import { useAkisNabzi } from '../lib/useAkisNabzi'
import { kalanMetni } from '../lib/dersHizi'

export interface BaslatSubesi {
  id: string
  yoklama_sayisi?: number
  yoklama_birimi?: 'hafta' | 'ders'
}

export interface SecilenAkis {
  akis: { id: string; ad: string } | null
  bastan: boolean
}

/** Soru ekranın altında kalmasın */
const gorunureKaydir = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })

/** Görseli hazır olmayan sunum varsa öğrenci telefonunda yalnız yazıyı görür; başlamadan uyarılır. */
function useGorselsiz(akisId: string | null, acik: boolean): string[] {
  const [adlar, setAdlar] = useState<string[]>([])
  useEffect(() => {
    setAdlar([])
    if (!akisId || !acik) return
    let iptal = false
    supabase
      .from('lesson_steps')
      .select('presentations(ad, gorseller_hazir)')
      .eq('lesson_id', akisId)
      .not('presentation_id', 'is', null)
      .then(({ data }) => {
        if (iptal) return
        const k = new Set<string>()
        for (const r of (data ?? []) as unknown as { presentations: { ad: string; gorseller_hazir: boolean } | null }[]) if (r.presentations && !r.presentations.gorseller_hazir) k.add(r.presentations.ad)
        setAdlar([...k])
      })
    return () => {
      iptal = true
    }
  }, [akisId, acik])
  return adlar
}

/**
 * Şubenin tek düğmeyle ders başlatması. Açık ders varsa ona döner; yoksa sıradaki akışı bugünün yoklama haftasına yazarak
 * başlatır. İşlenecek hafta (akış) ve yoklama haftası başlatmadan önce kartta görünür ve değiştirilir; yarım kalan akışta "kaldığın
 * yerden" ya da "baştan" seçilir. Başlık, "yoklama alma" ve "projeksiyon yok" "diğer ayarlar" altındadır.
 */
export default function SubeBaslat({ sube, ogrenciSayisi, bilgi, baslangicAkis = null, secimDegisti }: { sube: BaslatSubesi; ogrenciSayisi: number; bilgi: BaslatmaBilgisi; baslangicAkis?: string | null; /** Seçili akış ve "Baştan" değişince haber verir (hafta kutuları da aynı seçimi kullanır) */ secimDegisti?: (s: SecilenAkis) => void }) {
  const gezin = useNavigate()
  const yer = useLocation()
  const { oneri, akislar, acik, unutulan } = bilgi
  const sayi = sube.yoklama_sayisi ?? 15
  const birim = sube.yoklama_birimi ?? 'hafta'
  // Hocanın elle seçtikleri; undefined ise öneri geçerlidir
  const [secilenAkis, setSecilenAkis] = useState<string | null | undefined>(baslangicAkis && akislar.some((a) => a.id === baslangicAkis) ? baslangicAkis : undefined)
  const [secilenHafta, setSecilenHafta] = useState<number | null | undefined>(undefined)
  const [yoklamaAl, setYoklamaAl] = useState(true)
  const [telefonModu, setTelefonModu] = useState(false)
  const [baslik, setBaslik] = useState('')
  const [bastan, setBastan] = useState(false)
  const [ayar, setAyar] = useState(false)
  const [cakisma, setCakisma] = useState<HaftaDoluHatasi | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)

  const akisId = secilenAkis === undefined ? oneri.akisId : secilenAkis
  const akis = akislar.find((a) => a.id === akisId) ?? null
  const hafta = !yoklamaAl ? null : secilenHafta === undefined ? oneri.yoklamaHaftasi : secilenHafta
  const bos = bosHaftalar(bilgi.oturumlar, sayi)
  const ilerleme = akis ? bilgi.ilerleme.get(akis.id) : undefined
  const yarim = ilerleme?.durum === 'yarim' ? ilerleme : null
  const akisAdi = akis?.ad ?? ''
  const bastanMi = !!yarim && bastan
  useEffect(() => {
    secimDegisti?.({ akis: akis ? { id: akis.id, ad: akisAdi } : null, bastan: bastanMi })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [akis?.id, akisAdi, bastanMi, secimDegisti])
  const gorselsiz = useGorselsiz(akis?.id ?? null, ayar)
  // Açık derste yalnız yeni ders açılırken gösterilir
  const akisOzeti = useAkisNabzi(!acik || ayar ? (akis?.id ?? null) : null)
  const nabiz = akisOzeti?.nabiz
  const kalan = akisOzeti && kalanMetni(akisOzeti.adimSayisi - (yarim && !bastan ? yarim.sira : 0), bilgi.hiz)
  const birimAdi = birim === 'ders' ? 'dersi' : 'haftası'

  const git = (id: string, telefon: boolean) => gezin(telefon ? `/kumanda?s=${id}` : `/sahne/${id}`)

  async function calistir(is: () => Promise<string>) {
    if (mesgul) return
    setMesgul(true)
    setHata(null)
    setCakisma(null)
    try {
      git(await is(), telefonModu)
    } catch (e) {
      if (e instanceof HaftaDoluHatasi) setCakisma(e)
      else setHata('Ders başlatılamadı. Bağlantını kontrol edip tekrar dene.')
      setMesgul(false)
    }
  }
  const istek = (haftaNo: number | null) => ({ dersId: sube.id, akisId: akis?.id ?? null, haftaNo, yoklamaAl, telefonModu, baslik: baslik.trim() || akis?.ad || (haftaNo ? `${haftaNo}. ${birim}` : ''), bastan: !!yarim && bastan })
  const baslat = (haftaNo = hafta) => calistir(() => dersiBaslat(istek(haftaNo)))

  const dersAdi = akis ? akisDugmeAdi(akis.ad) : hafta ? `${hafta}. ${birim} yoklaması` : 'akış seçilmedi'
  const akisEki = (id: string) => {
    const i = bilgi.ilerleme.get(id)
    return !i || i.durum === 'baslamadi' ? '' : i.durum === 'bitti' ? ' (işlendi)' : ` (yarım, ${i.sira}/${i.toplam})`
  }

  const onizle = akis && (
    <Link to={`/panel/akis/${akis.id}/onizle`} state={{ donus: yer.pathname.startsWith('/panel/ders/') ? `${yer.pathname}?akis=${akis.id}` : yer.pathname }} className="inline-block text-xs underline text-turkuaz hover:text-white" data-denetim="baslat-onizle">
      👁 Dersi önizle
    </Link>
  )
  // Önizleme bu satırdadır: ayrı satır olunca telefonda ikinci "Derse başla" ekranın altında kalıyordu
  const altSatir = (
    <p className="text-xs text-slate-300 flex flex-wrap items-center gap-x-1.5">
      <span>
        {!yoklamaAl ? 'Yoklama alınmayacak' : hafta ? `Yoklama ${birimAdi} ${hafta}` : bos.length === 0 && secilenHafta === undefined ? `Boş yoklama ${birimAdi} kalmadı` : 'Yoklama haftasına yazılmayacak'}
        {telefonModu && ' · projeksiyonsuz'} ·
      </span>
      <button type="button" className="underline text-turkuaz hover:text-white" aria-expanded={ayar} onClick={() => setAyar(!ayar)}>
        {ayar ? 'kapat' : 'diğer ayarlar'}
      </button>
      {onizle}
    </p>
  )

  const nabizSatiri = akis && (nabiz || kalan) && (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {nabiz && (
        <p className="text-amber-200" data-denetim="akis-nabzi">
          {nabiz} ·{' '}
          <Link to={`/panel/akis/${akis.id}`} className="underline hover:text-white">
            Durak ekle
          </Link>
        </p>
      )}
      {kalan && (
        <p className="text-slate-300" data-denetim="ders-hizi">
          {kalan}
        </p>
      )}
    </div>
  )

  const cakismaSorusu = cakisma && (
    <div role="alert" ref={gorunureKaydir} className="rounded-xl bg-amber-500/10 border border-amber-300/30 p-3 space-y-2" data-denetim="hafta-dolu">
      <p className="text-sm text-amber-100">
        {cakisma.haftaNo}. {birim === 'ders' ? 'dersin' : 'haftanın'} oturumu var ({tarih(cakisma.basladi)}
        {cakisma.akisAd ? `, ${cakisma.akisAd}` : ''}).
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="parlak-buton rounded-lg px-3 py-1.5 text-xs font-bold" onClick={() => calistir(() => oturumuSurdur(cakisma.oturumId, istek(null)))}>
          O oturuma devam et
        </button>
        {bos.find((n) => n !== cakisma.haftaNo) && (
          <button className="ikincil-buton !py-1.5 text-xs" onClick={() => baslat(bos.find((n) => n !== cakisma.haftaNo)!)}>
            İlk boş {birim === 'ders' ? 'derse' : 'haftaya'} yaz ({bos.find((n) => n !== cakisma.haftaNo)}.)
          </button>
        )}
      </div>
    </div>
  )

  const secimler = (
    <div className="space-y-2" data-denetim="baslat-secim">
      <div className="flex flex-wrap gap-2">
      <label className="block flex-[3_1_9rem] min-w-0 text-xs text-slate-300 space-y-1">
        <span className="block">İşlenecek hafta</span>
        <select
          className="giris-kutusu !py-1.5 text-sm"
          value={akis?.id ?? ''}
          onChange={(e) => {
            setSecilenAkis(e.target.value || null)
            setBastan(false)
          }}
        >
          <option value="">Akış yok (sahneden seçerim)</option>
          {akislar.map((a) => (
            <option key={a.id} value={a.id}>
              {a.ad}
              {akisEki(a.id)}
            </option>
          ))}
        </select>
      </label>
      {yoklamaAl && (
        <label className="block flex-[1_1_6.5rem] min-w-0 text-xs text-slate-300 space-y-1">
          <span className="block">Yoklama {birimAdi}</span>
          <select className="giris-kutusu !py-1.5 text-sm" value={hafta ?? ''} onChange={(e) => setSecilenHafta(e.target.value ? Number(e.target.value) : null)}>
            {Array.from({ length: sayi }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}. {birim}
                {bos.includes(n) ? '' : ' (dolu)'}
              </option>
            ))}
            <option value="">Haftaya yazma (ek ders)</option>
          </select>
        </label>
      )}
      </div>
      {yarim && (
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Nereden başlansın?">
          {([false, true] as const).map((b) => (
            <button
              key={String(b)}
              type="button"
              aria-pressed={bastan === b}
              onClick={() => setBastan(b)}
              className={`rounded-lg border px-2 py-1.5 text-xs ${bastan === b ? 'border-turkuaz bg-turkuaz/15 font-bold text-white' : 'border-white/10 bg-white/5 text-slate-300'}`}
            >
              {b ? 'Baştan' : `Kaldığın yerden (${yarim.sira}/${yarim.toplam})`}
            </button>
          ))}
        </div>
      )}
    </div>
  )

  const ayarlar = ayar && (
    <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3 space-y-2.5" data-denetim="baslat-ayar">
      <label className="block text-xs text-slate-300 space-y-1">
        <span className="block">Başlık (isteğe bağlı)</span>
        <input maxLength={200} className="giris-kutusu !py-1.5 text-sm" placeholder={akis?.ad ?? (hafta ? `${hafta}. ${birim}` : 'Ek ders')} value={baslik} onChange={(e) => setBaslik(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-200 w-fit cursor-pointer">
        <input type="checkbox" checked={!yoklamaAl} onChange={(e) => setYoklamaAl(!e.target.checked)} className="accent-indigo-500" />
        Yoklama alma (gerekirse dersin içinde açılır)
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-200 w-fit cursor-pointer">
        <input type="checkbox" checked={telefonModu} onChange={(e) => setTelefonModu(e.target.checked)} className="accent-indigo-500" />
        Projeksiyon yok (telefondaki kumandadan yönetirim)
      </label>
      {gorselsiz.length > 0 && <p className="text-xs text-amber-300">Telefon görselleri hazır olmayan sunum: {gorselsiz.join(', ')}. Öğrenciler bu slaytların yalnız yazısını görür.</p>}
    </div>
  )

  const anaDugme = 'parlak-buton w-full rounded-xl px-3 py-2.5 text-sm font-bold text-left leading-snug disabled:opacity-50'
  // Açık ders varken yenisi yalnız "yeni ders" açılınca görünür
  if (acik)
    return (
      <div className="space-y-2" data-denetim="sube-baslat">
        <button className={anaDugme} onClick={() => gezin(`/sahne/${acik.id}`)} title="Açık dersin sahnesine dön">
          ▶ Devam{acik.hafta_no ? ` (${acik.hafta_no}. ${birim})` : ''}
        </button>
        <button type="button" className="text-xs underline text-slate-300 hover:text-white" aria-expanded={ayar} onClick={() => setAyar(!ayar)}>
          {ayar ? 'Vazgeç' : 'Bunu kapatıp yeni ders başlat'}
        </button>
        {ayar && secimler}
        {ayar && onizle}
        {ayarlar}
        {nabizSatiri}
        {ayar && (
          <button className="ikincil-buton w-full text-left" disabled={mesgul} onClick={() => baslat()}>
            {mesgul ? 'Açılıyor…' : `▶ Yeni ders: ${dersAdi}`}
          </button>
        )}
        {cakismaSorusu}
        {hata && <p className="text-xs text-rose-300">{hata}</p>}
      </div>
    )

  return (
    <div className="space-y-2" data-denetim="sube-baslat">
      {unutulan && <p className="text-xs font-bold text-amber-200">{gundenBeri(unutulan.basladi)} açık kalmış ders var</p>}
      {secimler}
      <button className={anaDugme} disabled={mesgul} onClick={() => baslat()} title={akis?.ad}>
        <span className="line-clamp-2">{mesgul ? 'Açılıyor…' : unutulan ? `▶ Kapat ve bugünün dersini başlat: ${dersAdi}` : `▶ Derse başla: ${dersAdi}`}</span>
      </button>
      {altSatir}
      {nabizSatiri}
      {unutulan && (
        <button type="button" className="ikincil-buton !py-1.5 text-xs" onClick={() => gezin(`/sahne/${unutulan.id}`)}>
          O derse dön
        </button>
      )}
      {ogrenciSayisi === 0 && yoklamaAl && <p className="text-xs text-amber-300">Sınıf listesi boş: listede olmayan numara yoklamaya giremez.</p>}
      {cakismaSorusu}
      {ayarlar}
      {hata && <p className="text-xs text-rose-300">{hata}</p>}
    </div>
  )
}
