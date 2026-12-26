import { kartPaketleri } from '../lib/etkinlikKarti'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Soru } from '../lib/tipler'
import { adimlarEkle, akisOlustur, digerIcerikPaketleri, paketiKopyala, paketiSil, soruKullanimi, paketiYenidenAdlandir, soruPaketiniDegistir, sorulariEkle, sorulariGetir } from '../lib/akis'
import { etkinlikGuncelle, etkinlikSatirlariniSil, paketEtkinlikleri } from '../lib/etkinlik'
import { otomatikSure, paketleriGrupla, type PaketGrubu } from '../lib/paket'
import { bulmacaPaketiMi, paketTuru } from '../lib/gecis'
import SoruFormu, { type SoruDegisikligi } from '../bilesenler/SoruFormu'
import { BICIMLER, metniIndir, soruMetniOku, soruMetniYaz, type SoruBicimi } from '../lib/soruBicimi'
import { metinSor, onayla } from '../lib/pencere'
import { soruCevaplari } from '../lib/veri'
import { zorlukEtiketi, zorlukOzeti, type ZorlukKaydi } from '../lib/soruZorlugu'
import { EN_COK_CALISMA_SORUSU, calismaAdresi, calismaPaketiKodla, zorlanilanSorularSec } from '../lib/calismaPaketi'

const SURELER = [10, 15, 20, 30, 45, 60, 90, 120]

/** "3. hafta sorulari.txt" -> "3. hafta sorulari" */
function dosyadanPaketAdi(ad: string): string {
  return ad.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim()
}

function toplamSure(sorular: Soru[]): string {
  const sn = sorular.reduce((t, s) => t + s.sure_sn, 0)
  return sn >= 60 ? `yaklaşık ${Math.round(sn / 60)} dk` : `${sn} sn`
}

/** Ders içeriğinin soru bankası: soru paketleri (hafta ya da konu başına), ZOMR içe aktarma, yarışma akışı. */
export default function SoruBankasi({ icerikId, yuklendi, sayiDegisti, bulmaca = false }: { icerikId: string; /** Başka dersten yalnız bulmaca kurulabilen paketler listelenir */ bulmaca?: boolean; /** Sorular her okunduğunda toplamı bildirir */ sayiDegisti?: (sayi: number) => void; /** Paket yüklenince çağrılır (etkinlik alanı paketten etkinlik satırı açar) */ yuklendi?: (paketAdi: string, sayi: number) => void | Promise<void> }) {
  const navigate = useNavigate()
  const [sorular, setSorular] = useState<Soru[] | null>(null)
  const [metin, setMetin] = useState('')
  const [paketAdi, setPaketAdi] = useState('')
  const [bicim, setBicim] = useState<SoruBicimi>('otomatik')
  const [kopyalandi, setKopyalandi] = useState(false)
  const [sure, setSure] = useState(20)
  const [hata, setHata] = useState<string | null>(null)
  const [mesaj, setMesaj] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [duzenlenen, setDuzenlenen] = useState<string | null>(null)
  const [arama, setArama] = useState('')
  const [sekme, setSekme] = useState<'tumu' | 'quiz' | 'kahoot' | 'bulmaca' | 'paketsiz'>('tumu')
  const [kullanim, setKullanim] = useState<Map<string, string[]>>(new Map())
  const [zorluk, setZorluk] = useState<Map<string, ZorlukKaydi>>(new Map())
  const [secili, setSecili] = useState<Map<string, Soru>>(new Map())
  const [acikBaska, setAcikBaska] = useState<string | null>(null)
  const [baska, setBaska] = useState<{ icerik: { id: string; ad: string }; sorular: Soru[] }[] | null>(null)
  const [kopyalananLink, setKopyalananLink] = useState<string | null>(null)

  const yukle = useCallback(async () => {
    try {
      const l = await sorulariGetir(icerikId)
      setSorular(l)
      sayiDegisti?.(l.length)
    } catch {
      setHata('Sorular yüklenemedi.')
    }
  }, [icerikId, sayiDegisti])

  useEffect(() => {
    yukle()
  }, [yukle])
  useEffect(() => {
    if (sorular) soruKullanimi(icerikId, sorular).then(setKullanim).catch(() => setKullanim(new Map()))
  }, [sorular])

  // Kimlikler aynıysa (süre, paket düzenlemesi) geçmiş cevaplar yeniden çekilmez
  const soruKimlikleri = (sorular ?? []).map((s) => s.id).join(',')
  useEffect(() => {
    (soruKimlikleri ? soruCevaplari(icerikId) : Promise.resolve([]))
      .then((c) => setZorluk(zorlukOzeti(c)))
      .catch(() => setZorluk(new Map()))
  }, [soruKimlikleri])

  const onizleme = useMemo(() => (metin.trim() ? soruMetniOku(metin, bicim) : null), [metin, bicim])
  const gruplar = useMemo(() => paketleriGrupla(sorular ?? []), [sorular])
  const zorlanilanlar = useMemo(() => zorlanilanSorularSec(sorular ?? [], zorluk), [sorular, zorluk])

  async function calismaLinkiKopyala(baslik: string, liste: Soru[]) {
    setHata(null)
    try {
      const kod = await calismaPaketiKodla({
        baslik,
        sorular: liste.map((s) => ({ soru: s.soru, dogru: s.dogru, yanlislar: s.yanlislar })),
      })
      const adres = calismaAdresi(kod)
      await navigator.clipboard.writeText(adres)
      setKopyalananLink(baslik)
      setMesaj(
        `📲 "${baslik}" için öğrenci çalışma bağlantısı kopyalandı (${Math.min(liste.length, EN_COK_CALISMA_SORUSU)} soru; kart, test, eşleştirme ve bulmaca modlarıyla). OBS ya da WhatsApp grubunda paylaşabilirsin.`,
      )
      setTimeout(() => setKopyalananLink((once) => (once === baslik ? null : once)), 3000)
    } catch {
      setHata('Çalışma bağlantısı panoya kopyalanamadı.')
    }
  }

  async function zorlanilanPaketiUret() {
    if (zorlanilanlar.length === 0) return
    const varsayilan = `Tekrar: En Çok Yanıltan Sorular (${new Date().toLocaleDateString('tr-TR')})`
    const ad = await metinSor({
      baslik: `Geçmişte öğrencilerin en çok zorlandığı ${zorlanilanlar.length} sorudan tekrar paketi oluştur`,
      deger: varsayilan,
      onayEtiketi: 'Tekrar paketini oluştur',
    })
    if (!ad?.trim()) return
    setMesgul(true)
    setHata(null)
    try {
      await paketiKopyala(zorlanilanlar, icerikId, ad.trim())
      setMesaj(`🎯 "${ad.trim()}" tekrar paketi ${zorlanilanlar.length} soruyla oluşturuldu. İstersen derste oynatabilir ya da "📲 Çalışma linki" ile öğrencilere gönderebilirsin.`)
      await yukle()
    } catch {
      setHata('Tekrar paketi oluşturulamadı.')
    }
    setMesgul(false)
  }
  const paketAdlari = gruplar.filter((g) => g.ad).map((g) => g.ad)
  // Dosyada #PAKET satırı olan sorular kendi paketlerine girer (paket adı kutusu boşsa)
  const dosyadakiPaketler = useMemo(() => [...new Set((onizleme?.sorular ?? []).map((s) => s.ek.paket).filter(Boolean))], [onizleme])

  async function dosyaSecildi(e: React.ChangeEvent<HTMLInputElement>) {
    const dosya = e.target.files?.[0]
    e.target.value = ''
    if (!dosya) return
    setMetin(await dosya.text())
    if (!paketAdi.trim()) setPaketAdi(dosyadanPaketAdi(dosya.name))
  }

  async function ekle() {
    if (!onizleme?.sorular.length) return
    setMesgul(true)
    setHata(null)
    try {
      await sorulariEkle(icerikId, onizleme.sorular, sure, paketAdi)
      setMesaj(`${onizleme.sorular.length} soru ${paketAdi.trim() ? `"${paketAdi.trim()}" paketine` : 'bankaya'} eklendi.`)
      const eklenenPaket = paketAdi.trim() || dosyadakiPaketler[0] || ''
      const eklenenSayi = onizleme.sorular.length
      setMetin('')
      setPaketAdi('')
      await yukle()
      if (yuklendi && eklenenPaket) await yuklendi(eklenenPaket, eklenenSayi)
    } catch {
      setHata('Sorular kaydedilemedi.')
    }
    setMesgul(false)
  }

  async function sureDegistir(s: Soru, yeni: number) {
    setSorular((l) => l?.map((x) => (x.id === s.id ? { ...x, sure_sn: yeni } : x)) ?? l)
    const { error } = await supabase.from('questions').update({ sure_sn: yeni }).eq('id', s.id)
    if (error) setHata('Süre kaydedilemedi.')
  }

  /** Düzenlenen sorunun metnini, şıklarını, süresini ve paketini kaydeder (diğer ek bilgiler korunur). */
  async function soruKaydet(s: Soru, d: SoruDegisikligi) {
    const { paket: _eski, ...kalan } = s.ek
    const { error } = await supabase
      .from('questions')
      .update({ soru: d.soru, dogru: d.dogru, yanlislar: d.yanlislar, sure_sn: d.sure_sn, ek: d.paket ? { ...kalan, paket: d.paket.slice(0, 80) } : kalan })
      .eq('id', s.id)
    if (error) throw error
    setDuzenlenen(null)
    await yukle()
  }

  /** Paketteki bütün sorulara aynı süreyi (sn) ya da her soruya uzunluğuna göre otomatik süre verir. */
  async function paketSuresi(g: PaketGrubu, sn: number | 'otomatik') {
    setMesgul(true)
    setHata(null)
    try {
      if (sn === 'otomatik') {
        for (const s of g.sorular) {
          const yeni = otomatikSure(s)
          if (yeni !== s.sure_sn) {
            const { error } = await supabase.from('questions').update({ sure_sn: yeni }).eq('id', s.id)
            if (error) throw error
          }
        }
      } else {
        for (let i = 0; i < g.sorular.length; i += 100) {
          const { error } = await supabase.from('questions').update({ sure_sn: sn }).in('id', g.sorular.slice(i, i + 100).map((s) => s.id))
          if (error) throw error
        }
      }
      setMesaj(`${g.ad || 'Paketsiz'} paketindeki ${g.sorular.length} sorunun süresi ayarlandı.`)
    } catch {
      setHata('Süreler kaydedilemedi.')
    }
    setMesgul(false)
    yukle()
  }

  async function paketeTasi(s: Soru, ad: string) {
    try {
      await soruPaketiniDegistir(s, ad)
    } catch {
      setHata('Soru taşınamadı.')
    }
    yukle()
  }

  async function sil(s: Soru) {
    if (!(await onayla({ baslik: 'Soru silinsin mi?', metin: 'Bankadan ve onu kullanan bütün akışlardan silinir.', onayEtiketi: 'Soruyu sil', tehlike: true }))) return
    const { error } = await supabase.from('questions').delete().eq('id', s.id)
    if (error) setHata('Soru silinemedi.')
    yukle()
  }

  async function yenidenAdlandir(g: PaketGrubu) {
    const yeni = await metinSor({ baslik: 'Paketin yeni adı', deger: g.ad, onayEtiketi: 'Adı değiştir' })
    if (yeni === null || yeni.trim() === g.ad) return
    setMesgul(true)
    try {
      const etkinlikler = await paketEtkinlikleri(icerikId, g.ad)
      await paketiYenidenAdlandir(g.sorular, yeni)
      // Etkinlik satırı paketi adıyla tutar: ad değişince satır da izler
      for (const id of etkinlikler) await etkinlikGuncelle(id, { paket: yeni.trim().slice(0, 80) })
    } catch {
      setHata('Paket yeniden adlandırılamadı.')
    }
    setMesgul(false)
    yukle()
  }

  async function kopyala(g: PaketGrubu) {
    const yeni = await metinSor({ baslik: 'Kopyanın adı', deger: `${g.ad} (kopya)`, onayEtiketi: 'Çoğalt' })
    if (!yeni?.trim()) return
    setMesgul(true)
    try {
      await paketiKopyala(g.sorular, icerikId, yeni)
      setMesaj(`"${yeni.trim()}" paketi ${g.sorular.length} soruyla oluşturuldu.`)
    } catch {
      setHata('Paket çoğaltılamadı.')
    }
    setMesgul(false)
    yukle()
  }

  function secimDegistir(s: Soru) {
    setSecili((m) => {
      const y = new Map(m)
      if (y.has(s.id)) y.delete(s.id)
      else y.set(s.id, s)
      return y
    })
  }
  function topluSec(liste: Soru[]) {
    setSecili((m) => {
      const y = new Map(m)
      const hepsiSecili = liste.every((s) => y.has(s.id))
      for (const s of liste) {
        if (hepsiSecili) y.delete(s.id)
        else y.set(s.id, s)
      }
      return y
    })
  }

  /** Seçili soruları (bu içerikten ya da başka içerikten) yeni bir pakete kopyalar; kaynaklar değişmez. */
  async function seciliYeniPaket() {
    const liste = [...secili.values()]
    if (liste.length === 0) return
    const yeni = await metinSor({ baslik: `Seçilen ${liste.length} soru için yeni paketin adı`, deger: '', onayEtiketi: 'Paketi oluştur' })
    if (!yeni?.trim()) return
    setMesgul(true)
    setHata(null)
    try {
      await paketiKopyala(liste, icerikId, yeni)
      setMesaj(`"${yeni.trim()}" paketi ${liste.length} soruyla oluşturuldu. Kaynak sorular yerinde duruyor.`)
      setSecili(new Map())
    } catch {
      setHata('Yeni paket oluşturulamadı.')
    }
    setMesgul(false)
    yukle()
  }

  /** Seçili soruları var olan bir pakete ekler (bu içerikteki sorular taşınır, başka içerikten gelenler kopyalanır). */
  async function seciliPaketeEkle(ad: string) {
    const liste = [...secili.values()]
    if (liste.length === 0 || !ad) return
    setMesgul(true)
    setHata(null)
    try {
      const burada = new Set((sorular ?? []).map((s) => s.id))
      for (const s of liste.filter((x) => burada.has(x.id))) await soruPaketiniDegistir(s, ad)
      const disaridan = liste.filter((x) => !burada.has(x.id))
      if (disaridan.length) await paketiKopyala(disaridan, icerikId, ad)
      setMesaj(`${liste.length} soru "${ad}" paketine eklendi.`)
      setSecili(new Map())
    } catch {
      setHata('Sorular pakete eklenemedi.')
    }
    setMesgul(false)
    yukle()
  }

  async function baskaDerstenAc() {
    setHata(null)
    try {
      setBaska(await digerIcerikPaketleri(icerikId))
    } catch {
      setHata('Öteki ders içerikleri okunamadı.')
    }
  }

  async function baskaDerstenCek(sorulari: Soru[], ad: string) {
    setMesgul(true)
    try {
      await paketiKopyala(sorulari, icerikId, ad)
      setMesaj(`"${ad}" paketi kopyalandı (${sorulari.length} soru). Kaynak ders değişmedi.`)
      setBaska(null)
      if (yuklendi) await yuklendi(ad, sorulari.length)
    } catch {
      setHata('Paket kopyalanamadı.')
    }
    setMesgul(false)
    yukle()
  }

  async function paketiKaldir(g: PaketGrubu) {
    const etkinlikler = await paketEtkinlikleri(icerikId, g.ad).catch(() => [] as string[])
    if (!(await onayla({ baslik: `"${g.ad || 'Paketsiz'}" paketi silinsin mi?`, metin: `İçindeki ${g.sorular.length} soru bankadan ve onları kullanan akışlardan silinir.${etkinlikler.length ? ` Bu paketi kullanan ${etkinlikler.length} etkinlik de listeden kalkar.` : ''}`, onayEtiketi: 'Paketi sil', tehlike: true }))) return
    try {
      await paketiSil(g.sorular)
      await etkinlikSatirlariniSil(etkinlikler)
    } catch {
      setHata('Paket silinemedi.')
    }
    yukle()
  }

  /** Paketle yalnızca sorulardan oluşan yeni bir akış açar: slaytsız, Zapoot tarzı seri yarışma. */
  async function yarismaAkisiOlustur(g: PaketGrubu) {
    setMesgul(true)
    setHata(null)
    try {
      const akis = await akisOlustur(icerikId, `Yarışma: ${g.ad || 'Sorular'}`)
      await adimlarEkle(akis.id, 0, g.sorular.map((s) => ({ tur: 'soru' as const, question_id: s.id })))
      navigate(`/panel/akis/${akis.id}`)
    } catch {
      setHata('Yarışma akışı oluşturulamadı.')
      setMesgul(false)
    }
  }

  const turu = (ad: string) => (bulmacaPaketiMi(ad) ? 'bulmaca' : paketTuru(ad))
  const aranan = arama.toLocaleLowerCase('tr')
  const gorunenGruplar = gruplar
    .map((g) => ({ ...g, sorular: g.sorular.filter((s) => !aranan || s.soru.toLocaleLowerCase('tr').includes(aranan)) }))
    .filter((g) => g.sorular.length > 0)
    .filter((g) => sekme === 'tumu' || (sekme === 'paketsiz' ? !g.ad : !!g.ad && turu(g.ad) === sekme))
  const sekmeSayisi = (s: typeof sekme) => gruplar.filter((g) => (s === 'tumu' ? true : s === 'paketsiz' ? !g.ad : !!g.ad && turu(g.ad) === s)).length

  return (
    <section className="cam-panel rounded-3xl p-5 space-y-5">
      <div>
        <h2 className="text-xl font-extrabold">🎯 Soru paketleri {sorular && <span className="text-slate-400 font-normal text-base">({sorular.length} soru)</span>}</h2>
        <p className="text-sm text-slate-400 mt-1">
          Sorular ders içeriğine aittir, her yıl kullanılır. Her hafta ya da konu için bir <b>paket</b> yükle; paketi bir akışın
          sonuna ya da slaytların arasına tek tıkla ekleyebilir, istersen yalnızca paketten oluşan bir yarışma akışı açabilirsin.
        </p>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3 text-sm">
        {[
          ['1', 'Paketi yükle', 'ZOMR dosyasını seç, paketine "3. hafta" gibi bir ad ver.'],
          ['2', 'Akışa ekle', 'Akış düzenleyicide paketi seç; sona ya da bir slaytın arkasına ekle.'],
          ['3', 'Derste oyna', 'Sorular perdede çıkar, öğrenciler telefondan cevaplar, puan hıza göre verilir.'],
        ].map(([no, baslik, acik]) => (
          <li key={no} className="rounded-2xl bg-white/5 border border-white/10 p-3 flex gap-3">
            <span className="shrink-0 w-7 h-7 rounded-full bg-linear-to-br from-pink-500 to-violet-500 flex items-center justify-center font-extrabold text-sm">
              {no}
            </span>
            <span>
              <b>{baslik}</b>
              <span className="block text-slate-400 text-xs mt-0.5">{acik}</span>
            </span>
          </li>
        ))}
      </ol>

      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">{hata}</p>}
      {mesaj && <p className="text-sm text-emerald-300">{mesaj}</p>}

      {zorlanilanlar.length > 0 && (
        <div className="rounded-2xl border border-amber-300/35 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3" data-denetim="zorlanilan-tekrar-kutusu">
          <div className="space-y-0.5 min-w-56 flex-1">
            <p className="text-sm font-extrabold text-amber-200">🎯 Geçmiş derslerde öğrencilerin zorlandığı {zorlanilanlar.length} soru tespit edildi</p>
            <p className="text-xs text-slate-300">Doğru oranı %60'ın altında kalan bu sorulardan tek tıkla sınav öncesi tekrar paketi üretebilir ya da ders dışı çalışma bağlantısı paylaşabilirsin.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="parlak-buton rounded-full px-4 py-2 text-xs font-bold" disabled={mesgul} onClick={() => void zorlanilanPaketiUret()}>
              🎯 Tekrar paketi üret ({zorlanilanlar.length})
            </button>
            <button type="button" className="ikincil-buton !py-2 text-xs" onClick={() => void calismaLinkiKopyala('Zorlanılan Sorular Tekrarı', zorlanilanlar)}>
              📲 Çalışma linki kopyala
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold">Yeni paket yükle</p>
        <div className="flex flex-wrap gap-2 items-center">
          <label className="ikincil-buton cursor-pointer">
            .txt dosyası seç
            <input type="file" accept=".txt,text/plain" className="hidden" onChange={dosyaSecildi} />
          </label>
          <span className="text-xs text-slate-400">ya da aşağıya yapıştır</span>
          <select className="giris-kutusu !w-auto !py-1.5 text-xs max-w-full min-w-0" value={bicim} onChange={(e) => setBicim(e.target.value as SoruBicimi)} aria-label="Soru metni biçimi">
            {BICIMLER.map((b) => (
              <option key={b.anahtar} value={b.anahtar}>
                Biçim: {b.ad}
              </option>
            ))}
          </select>
          {bicim !== 'otomatik' && (
            <button
              className="text-xs text-violet-300 hover:text-white underline"
              title="Bu talimatı yapay zekaya soruların başına yapıştır; çıktısını buraya yapıştırabilirsin"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(BICIMLER.find((b) => b.anahtar === bicim)?.talimat ?? '')
                  setKopyalandi(true)
                  setTimeout(() => setKopyalandi(false), 2500)
                } catch {
                  setHata('Panoya kopyalanamadı.')
                }
              }}
            >
              {kopyalandi ? '✓ Kopyalandı' : '📋 Yapay zeka talimatını kopyala'}
            </button>
          )}
        </div>
        <textarea
          rows={4}
          className="giris-kutusu font-mono text-xs"
          placeholder={BICIMLER.find((b) => b.anahtar === (bicim === 'otomatik' ? 'zomr' : bicim))?.ornek}
          value={metin}
          onChange={(e) => {
            setMetin(e.target.value)
            setMesaj(null)
          }}
        />
        {onizleme && (
          <div className="rounded-2xl bg-slate-950/60 border border-white/5 p-4 space-y-3">
            <p className="text-sm">
              <b>{onizleme.sorular.length}</b> soru okundu
              {onizleme.hatalar.length > 0 && <span className="text-amber-300">, {onizleme.hatalar.length} soru alınamadı</span>}.
            </p>
            {onizleme.hatalar.length > 0 && (
              <ul className="text-xs text-amber-300 list-disc pl-5">
                {onizleme.hatalar.slice(0, 10).map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
            {onizleme.sorular.length > 0 && (
              <div className="flex flex-wrap gap-3 items-end">
                <label className="text-sm text-slate-300 space-y-1 flex-1 min-w-56">
                  <span className="block">Paket adı</span>
                  <input
                    list="paket-adlari"
                    className="giris-kutusu !py-2"
                    maxLength={80}
                    placeholder={dosyadakiPaketler.length ? `Boş bırakırsan dosyadaki: ${dosyadakiPaketler.join(', ')}` : 'ör. 3. hafta: Kötülük problemi'}
                    value={paketAdi}
                    onChange={(e) => setPaketAdi(e.target.value)}
                  />
                  <datalist id="paket-adlari">
                    {paketAdlari.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </label>
                <label className="text-sm text-slate-300 flex items-center gap-2">
                  Cevap süresi
                  <select className="giris-kutusu !w-auto !py-2 text-sm" value={sure} onChange={(e) => setSure(Number(e.target.value))}>
                    {SURELER.map((s) => (
                      <option key={s} value={s}>
                        {s} saniye
                      </option>
                    ))}
                  </select>
                </label>
                <button disabled={mesgul} className="parlak-buton rounded-full px-5 py-2.5 text-sm disabled:opacity-60" onClick={ekle}>
                  Paketi yükle
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2 items-center" role="tablist" aria-label="Paket türü">
        {([['tumu', 'Tümü'], ['quiz', 'Quiz paketleri'], ['kahoot', 'Zapoot paketleri'], ['bulmaca', 'Bulmaca kelimeleri'], ['paketsiz', 'Paketsiz']] as const).map(([k, ad]) => (
          <button key={k} role="tab" aria-selected={sekme === k} onClick={() => setSekme(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold border ${sekme === k ? 'bg-violet-500/30 border-violet-400 text-white' : 'border-white/15 text-slate-300 hover:bg-white/5'}`}>
            {ad} <span className="text-xs text-slate-400">({sekmeSayisi(k)})</span>
          </button>
        ))}
        <button className="ikincil-buton ml-auto" onClick={baskaDerstenAc}>📥 Başka dersten paket çek</button>
      </div>
      {baska && (
        <div className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 space-y-3" data-denetim="baska-ders-paketleri">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">Başka ders içeriklerindeki paketler (kopyalanır, kaynak değişmez)</p>
            <button className="ikincil-buton" onClick={() => setBaska(null)}>Kapat</button>
          </div>
          {baska.length === 0 && <p className="text-sm text-slate-400">Başka ders içeriğinde paket yok.</p>}
          {baska.map((b) => (
            <div key={b.icerik.id} className="space-y-1">
              <p className="text-xs text-slate-400">{b.icerik.ad}</p>
              {(bulmaca ? kartPaketleri(b.sorular, 'bulmaca') : paketleriGrupla(b.sorular).filter((g) => g.ad)).map((g) => (
                <div key={g.ad} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="flex-1 min-w-40">{g.ad} <span className="text-xs text-slate-400">({g.sorular.length} soru)</span></span>
                  <button className="ikincil-buton" onClick={() => setAcikBaska(acikBaska === `${b.icerik.id}|${g.ad}` ? null : `${b.icerik.id}|${g.ad}`)}>
                    {acikBaska === `${b.icerik.id}|${g.ad}` ? 'Soruları gizle' : 'Soruları gör ve seç'}
                  </button>
                  <button className="ikincil-buton" disabled={mesgul} onClick={() => baskaDerstenCek(g.sorular, paketAdlari.includes(g.ad) ? `${g.ad} (kopya)` : g.ad)}>Hepsini kopyala</button>
                  {acikBaska === `${b.icerik.id}|${g.ad}` && (
                    <ol className="basis-full divide-y divide-white/5 pl-2">
                      <li className="py-1">
                        <button className="ikincil-buton !py-1 !px-2 text-xs" onClick={() => topluSec(g.sorular)}>{g.sorular.every((s) => secili.has(s.id)) ? 'Seçimi kaldır' : 'Hepsini seç'}</button>
                      </li>
                      {g.sorular.map((s) => (
                        <li key={s.id} className="py-1.5 flex gap-2 items-start text-xs">
                          <input type="checkbox" aria-label="Soruyu seç" className="mt-0.5 size-4 accent-violet-500" checked={secili.has(s.id)} onChange={() => secimDegistir(s)} />
                          <span className="min-w-0 flex-1">{s.soru} <span className="text-emerald-300">✓ {s.dogru}</span></span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {secili.size > 0 && (
        <div className="sticky top-2 z-20 rounded-2xl bg-violet-900/90 border border-violet-400/40 backdrop-blur p-3 flex flex-wrap items-center gap-2" data-denetim="secim-cubugu">
          <b className="text-sm">{secili.size} soru seçili</b>
          <button className="parlak-buton rounded-full px-4 py-1.5 text-sm disabled:opacity-60" disabled={mesgul} onClick={seciliYeniPaket}>
            Yeni pakete kopyala
          </button>
          <select aria-label="Var olan pakete ekle" className="giris-kutusu !w-auto !py-1.5 !px-2 text-xs max-w-52" value="" disabled={mesgul} onChange={(e) => void seciliPaketeEkle(e.target.value)}>
            <option value="">Var olan pakete ekle…</option>
            {paketAdlari.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button className="ikincil-buton ml-auto" onClick={() => setSecili(new Map())}>Seçimi temizle</button>
        </div>
      )}

      {sorular && sorular.length > 0 && (
        <div className="space-y-3">
          {sorular.length > 8 && (
            <input className="giris-kutusu" placeholder="Sorularda ara" value={arama} onChange={(e) => setArama(e.target.value)} />
          )}
          {gorunenGruplar.map((g) => (
            <details key={g.ad || '__paketsiz'} open={gruplar.length <= 3 || !!arama} className="rounded-2xl bg-white/5 border border-white/10">
              <summary className="cursor-pointer list-none p-4 flex flex-wrap items-center gap-3">
                <span className="text-lg" aria-hidden>
                  {g.ad ? '📦' : '🗂️'}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="font-display text-lg">{g.ad || 'Paketsiz sorular'}</b>
                  <span className="block text-xs text-slate-400">
                    {g.sorular.length} soru · {toplamSure(g.sorular)} · {g.ad ? ({ quiz: 'Quiz', kahoot: 'Zapoot', bulmaca: 'Kare bulmaca' }[turu(g.ad)]) + ' · ' : ''}son ekleme {new Date(g.sorular.reduce((m, s) => (s.olusturuldu > m ? s.olusturuldu : m), '')).toLocaleDateString('tr-TR')}
                    {(kullanim.get(g.ad)?.length ?? 0) > 0 && <> · kullanıldığı akışlar: {kullanim.get(g.ad)!.slice(0, 3).join(', ')}{kullanim.get(g.ad)!.length > 3 ? ` +${kullanim.get(g.ad)!.length - 3}` : ''}</>}
                  </span>
                </span>
              </summary>
              <div className="px-4 pb-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button className="parlak-buton rounded-full px-4 py-2 text-sm disabled:opacity-60" disabled={mesgul} onClick={() => yarismaAkisiOlustur(g)}>
                    🚀 Yarışma akışı oluştur
                  </button>
                  <button
                    type="button"
                    className="ikincil-buton border-cyan-300/40 text-cyan-100"
                    title="Öğrencilerin ders dışında giriş yapmadan kendi hızında (kartlar, test, eşleştirme ve çengel bulmacayla) çalışabileceği bağlantıyı kopyalar"
                    onClick={() => void calismaLinkiKopyala(g.ad || 'Çalışma Paketi', g.sorular)}
                  >
                    {kopyalananLink === (g.ad || 'Çalışma Paketi') ? '✓ Çalışma linki kopyalandı' : '📲 Çalışma linki kopyala'}
                  </button>
                  <button
                    className="ikincil-buton"
                    title={`Paketi ${bicim === 'otomatik' ? 'ZOMR' : BICIMLER.find((b) => b.anahtar === bicim)?.ad} biçiminde .txt olarak indir (yukarıdaki Biçim seçiciye göre)`}
                    onClick={() => metniIndir(soruMetniYaz(g.sorular, bicim === 'otomatik' ? 'zomr' : bicim), g.ad || 'paketsiz sorular')}
                  >
                    ⬇ Dışa aktar
                  </button>
                  {g.ad && (
                    <button className="ikincil-buton" disabled={mesgul} onClick={() => yenidenAdlandir(g)}>
                      Yeniden adlandır
                    </button>
                  )}
                  {g.ad && (
                    <button className="ikincil-buton" disabled={mesgul} onClick={() => kopyala(g)}>
                      Çoğalt
                    </button>
                  )}
                  <select
                    aria-label="Paketteki bütün soruların süresi"
                    className="giris-kutusu !w-auto !py-1.5 !px-2 text-xs"
                    value=""
                    disabled={mesgul}
                    onChange={(e) => e.target.value && paketSuresi(g, e.target.value === 'otomatik' ? 'otomatik' : Number(e.target.value))}
                  >
                    <option value="">⏱ Süreleri ayarla…</option>
                    <option value="otomatik">Otomatik (soru uzunluğuna göre)</option>
                    {SURELER.map((x) => (
                      <option key={x} value={x}>
                        Hepsi {x} sn
                      </option>
                    ))}
                  </select>
                  <button className="ikincil-buton" onClick={() => topluSec(g.sorular)}>
                    {g.sorular.every((s) => secili.has(s.id)) ? 'Seçimi kaldır' : 'Hepsini seç'}
                  </button>
                  <button className="tehlike-buton" disabled={mesgul} onClick={() => paketiKaldir(g)}>
                    Paketi sil
                  </button>
                </div>
                <ol className="divide-y divide-white/5">
                  {g.sorular.map((s) => (
                    <li key={s.id} className="py-2.5 flex flex-wrap gap-3 items-start text-sm">
                      <input type="checkbox" aria-label="Soruyu seç" className="mt-1 size-4 accent-violet-500" checked={secili.has(s.id)} onChange={() => secimDegistir(s)} />
                      <div className="min-w-0 flex-1 basis-60">
                        <p className="whitespace-pre-line">{s.soru}</p>
                        <p className="text-xs mt-1">
                          <span className="text-emerald-300">✓ {s.dogru}</span>
                          <span className="text-slate-400"> · {s.yanlislar.join(' · ')}</span>
                        </p>
                        {zorluk.get(s.id) && (
                          <p className="text-xs mt-1 flex flex-wrap items-center gap-2 text-slate-400" data-denetim="soru-zorluk">
                            <span>
                              Geçmişte %{zorluk.get(s.id)!.oran} doğru ({zorluk.get(s.id)!.n} cevap)
                            </span>
                            {zorlukEtiketi(zorluk.get(s.id)!) === 'kolay' && <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">çok kolay</span>}
                            {zorlukEtiketi(zorluk.get(s.id)!) === 'zor' && <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-bold text-rose-300">çok zor</span>}
                          </p>
                        )}
                      </div>
                      <select
                        aria-label="Paket"
                        className="giris-kutusu !w-auto !py-1 !px-2 text-xs max-w-40"
                        value={g.ad}
                        onChange={(e) => paketeTasi(s, e.target.value)}
                      >
                        <option value="">Paketsiz</option>
                        {paketAdlari.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Cevap süresi"
                        className="giris-kutusu !w-auto !py-1 !px-2 text-xs"
                        value={s.sure_sn}
                        onChange={(e) => sureDegistir(s, Number(e.target.value))}
                      >
                        {[...new Set([...SURELER, s.sure_sn])].sort((a, b) => a - b).map((x) => (
                          <option key={x} value={x}>
                            {x} sn
                          </option>
                        ))}
                      </select>
                      <button className="ikincil-buton !py-1 !px-2 text-xs" onClick={() => setDuzenlenen(duzenlenen === s.id ? null : s.id)}>
                        Düzenle
                      </button>
                      <button className="tehlike-buton !py-1 !px-2 text-xs" onClick={() => sil(s)}>
                        Sil
                      </button>
                      {duzenlenen === s.id && (
                        <SoruFormu soru={s} paket={g.ad} paketAdlari={paketAdlari} kaydet={(d) => soruKaydet(s, d)} vazgec={() => setDuzenlenen(null)} />
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  )
}
