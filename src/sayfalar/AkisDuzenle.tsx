import { EN_AZ_SECENEK, EN_COK_SECENEK, otomatikSecenekler, secenekleriOku } from '../lib/anket'
import { VARSAYILAN_PIN, barometreSecenekleriKur, dogruSiralamaKur, eslestirmeOku, gelismisKip, pinAlaniTemizle, pinSecenekleriKur, type PinAlani } from '../lib/etkinlikTurleri'
import PinSecici from '../bilesenler/PinSecici'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Adim, AdimAyari, Akis, KartEtkinligi, Soru, Sunum } from '../lib/tipler'
import { videoAdresi } from '../lib/video'
import { sunumYazisiz } from '../lib/slaytYolu'
import { adimlarEkle, adimlariGetir, akislariGetir, akisGetir, akisSirala, sorulariAkisaYerlestir, sorulariEkle, sorulariGetir, sunumYukle, sunumlariGetir } from '../lib/akis'
import { adimSirasi, konumuCoz, paketleriGrupla } from '../lib/paket'
import SoruPaketiEkle from '../bilesenler/SoruPaketiEkle'
import KartDuzenle from '../bilesenler/KartDuzenle'
import { KART_TURLERI, haftaninKartlari, kartAdi, kartAyari, kartKonusu, kartOzeti, ortakPaket } from '../lib/etkinlikKarti'
import DurakEkle from '../bilesenler/DurakEkle'
import DersSonuCizgisi from '../bilesenler/DersSonuCizgisi'
import { cikisAdayi, dersSonlari, soruAdimiMi } from '../lib/dersHizi'
import { icerikHizi } from '../lib/dersBaslatma'
import SunumSurukle from '../bilesenler/SunumSurukle'
import { OYUNLAR, type OyunAnahtari } from '../lib/oyun'
import { SlaytCizimi, usePdfBelgeleri } from '../bilesenler/Slayt'
import SlaytOnizleme from '../bilesenler/SlaytOnizleme'
import { slaytMetniniTemizle } from '../lib/slaytMetni'
import AdimDuzenle, { type SoruDegisikligi } from '../bilesenler/AdimDuzenle'
import { fotoYukle, gorselMi } from '../lib/foto'
import { onayla } from '../lib/pencere'

/** Dosya adından sunum adı: uzantı ve alt çizgiler atılır. */
function dosyadanAd(ad: string): string {
  return ad.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()
}

/** Slayt metninin ilk satırı, adım listesinde başlık olarak gösterilir. */
function ilkSatir(metin: string | undefined): string {
  return slaytMetniniTemizle(metin).split('\n')[0]?.slice(0, 120) ?? ''
}

/** Akış kartının türü: etiket ve vurgu rengi (zapedu2 tasarımı). */
function kartTuru(a: Adim): { ad: string; renk: string } {
  if (a.ayar.etkinlik) return { ad: kartAdi(a.ayar.etkinlik).split(' ').slice(1).join(' ').toLocaleUpperCase('tr'), renk: KART_TURLERI[a.ayar.etkinlik.tur].renk }
  if (a.tur === 'soru') return { ad: 'SORU', renk: '#ff4d9d' }
  if (a.tur === 'fikir') return a.ayar.mod === 'acik' ? { ad: 'AÇIK UÇLU', renk: '#ffd23f' } : a.ayar.mod === 'firtina' ? { ad: 'BEYİN FIRTINASI', renk: '#b8ff4a' } : { ad: 'KELİME BULUTU', renk: '#b8ff4a' }
  if (a.tur === 'oylama') {
    const kip = gelismisKip(a.ayar.secenekler)
    if (kip === 'pin') return { ad: 'GÖRSELDE PİN', renk: '#22e3d2' }
    if (kip === 'barometre') return { ad: 'BAROMETRE', renk: '#ffd23f' }
    if (kip === 'eslestir') return { ad: 'EŞLEŞTİRME', renk: '#b8ff4a' }
    if (kip === 'dogru_sira') return { ad: 'DOĞRU SIRA', renk: '#38bdf8' }
    return { ad: 'OYLAMA', renk: '#7c5cff' }
  }
  if (a.tur === 'oyun') return { ad: 'OYUN', renk: '#7c5cff' }
  if (a.tur === 'video') return !a.ayar.url ? { ad: 'METİN', renk: '#22e3d2' } : gorselMi(a.ayar.url) ? { ad: 'FOTOĞRAF', renk: '#22e3d2' } : { ad: 'VİDEO', renk: '#ffd23f' }
  return { ad: 'YOKLAMA', renk: '#34d399' }
}

/** Bir ders akışını düzenler: sunum yükleme, adım ekleme, sıralama ve silme. */
const VARSAYILAN_SIRALAMA = 'Numaralı resimleri sırala'
const VARSAYILAN_ANKET = 'Hangisini seçersin?'

export default function AkisDuzenle() {
  const { akisId = '' } = useParams()
  const navigate = useNavigate()
  // Sayfa doğrudan bağlantıyla açıldıysa geri gidilecek yer yoktur
  const konumBilgisi = useLocation()
  const [akis, setAkis] = useState<Akis | null | undefined>(undefined)
  const [adimlar, setAdimlar] = useState<Adim[]>([])
  const [sunumlar, setSunumlar] = useState<Sunum[]>([])
  const [sorular, setSorular] = useState<Soru[]>([])
  const [soruSecimi, setSoruSecimi] = useState<Set<string> | null>(null)
  const [ad, setAd] = useState('')
  const [yukleme, setYukleme] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [eklenecekSunum, setEklenecekSunum] = useState('')
  const [suruklenen, setSuruklenen] = useState<number | null>(null)
  const [konum, setKonum] = useState('son')
  const [bilgi, setBilgi] = useState<string | null>(null)
  const soruPaneli = useRef<HTMLDivElement>(null)
  const [etkinlikTuru, setEtkinlikTuru] = useState<'bulut' | 'firtina' | 'acik' | 'oylama' | 'barometre' | 'pin' | 'eslestir' | 'gsecim' | 'gsiralama' | 'video' | 'foto' | 'metin'>('bulut')
  const [secenekMetni, setSecenekMetni] = useState('')
  const [secenekSayisi, setSecenekSayisi] = useState(4)
  const [dogruSiraliMi, setDogruSiraliMi] = useState(false)
  const [eslestirMetni, setEslestirMetni] = useState('')
  const [pinGorselUrl, setPinGorselUrl] = useState('')
  const [pinAlan, setPinAlan] = useState<PinAlani>(VARSAYILAN_PIN)
  const [etkinlikSorusu, setEtkinlikSorusu] = useState('')
  // Cevap süresi (saniye); 0 = süresiz. Açık uçlu soruda varsayılan 90 sn.
  const [etkinlikSuresi, setEtkinlikSuresi] = useState(0)
  const [etiketSol, setEtiketSol] = useState('')
  const [etiketSag, setEtiketSag] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoBaslik, setVideoBaslik] = useState('')
  const [fotoDosya, setFotoDosya] = useState<File | null>(null)
  const [kartMetni, setKartMetni] = useState('')
  // Etkinlik formunun kendi mesajı: düğmenin hemen altında çıkar (sayfanın başındaki uyarı formdan görünmez)
  const [ekHata, setEkHata] = useState<string | null>(null)
  const [ekBilgi, setEkBilgi] = useState<string | null>(null)
  const [ekleniyor, setEkleniyor] = useState(false)
  const [duzenlenen, setDuzenlenen] = useState<string | null>(null)
  const [secim, setSecim] = useState<Set<string>>(new Set())
  // Esc: kart seçimini kaldırır
  useEffect(() => {
    if (secim.size === 0) return
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSecim(new Set())
    }
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [secim])
  const [digerAkislar, setDigerAkislar] = useState<Akis[]>([])
  const [hedefAkis, setHedefAkis] = useState('')
  const [sonSecilen, setSonSecilen] = useState<number | null>(null)

  const yukle = useCallback(async () => {
    try {
      const a = await akisGetir(akisId)
      setAkis(a)
      if (!a) return
      setAd(a.ad)
      const [ad2, s, q, tumAkislar] = await Promise.all([adimlariGetir(a.id), sunumlariGetir(a.subject_id), sorulariGetir(a.subject_id), akislariGetir(a.subject_id)])
      setAdimlar(ad2)
      setDigerAkislar(tumAkislar.filter((x) => x.id !== a.id))
      // Boş akışta ekleme alanı açık gelir; dolu akışta kapalı
      if (ad2.length === 0) setEklemeAcik(true)
      setSunumlar(s)
      setSorular(q)
    } catch {
      setHata('Akış yüklenemedi.')
    }
  }, [akisId])

  useEffect(() => {
    yukle()
  }, [yukle])

  const sunumHaritasi = useMemo(() => new Map(sunumlar.map((s) => [s.id, s])), [sunumlar])
  const soruHaritasi = useMemo(() => new Map(sorular.map((s) => [s.id, s])), [sorular])
  // Tahmini ders sonları: içeriğin şubelerinde işlenmiş derslerin hızına göre
  const [hiz, setHiz] = useState<number | null>(null)
  const icerikId = akis?.subject_id
  useEffect(() => {
    if (!icerikId) return
    let iptal = false
    icerikHizi(icerikId)
      .then((h) => !iptal && setHiz(h))
      .catch(() => {})
    return () => {
      iptal = true
    }
  }, [icerikId])
  const sonlar = useMemo(() => dersSonlari(adimlar.length, hiz), [adimlar.length, hiz])
  const cikis = useMemo(() => cikisAdayi(adimlar), [adimlar])
  const [kopyalanan, setKopyalanan] = useState<string[]>([])
  const [cikisMesgul, setCikisMesgul] = useState(false)
  const kullanilanSunumlar = useMemo(
    () => adimlar.flatMap((a) => (a.presentation_id ? [a.presentation_id] : [])),
    [adimlar],
  )
  const { belgeler } = usePdfBelgeleri(akis?.subject_id, kullanilanSunumlar)
  const [onizleme, setOnizleme] = useState<number | null>(null)
  const [eklemeAcik, setEklemeAcik] = useState(false)

  /** Slayt notunu adımın ayarına yazar (öğrenciye ve perdeye gitmez). */
  async function notKaydet(adimId: string, metin: string) {
    const a = adimlar.find((x) => x.id === adimId)
    if (!a) return
    const ayar = { ...a.ayar }
    if (metin) ayar.not = metin
    else delete ayar.not
    const { error } = await supabase.from('lesson_steps').update({ ayar }).eq('id', adimId)
    if (error) throw error
    setAdimlar((l) => l.map((x) => (x.id === adimId ? { ...x, ayar } : x)))
  }

  async function adiKaydet() {
    if (!akis || !ad.trim() || ad.trim() === akis.ad) return
    const { error } = await supabase.from('lessons').update({ ad: ad.trim().slice(0, 200) }).eq('id', akis.id)
    if (error) setHata('Ad kaydedilemedi.')
    else setAkis({ ...akis, ad: ad.trim() })
  }

  /** Bırakılan ya da seçilen PDF'leri sırayla yükler ve slaytlarını akışın sonuna ekler. */
  async function dosyalarSecildi(liste: File[]) {
    if (!akis) return
    setHata(null)
    setBilgi(null)
    const pdfler = liste.filter((d) => /\.pdf$/i.test(d.name))
    if (pdfler.length < liste.length) {
      setHata("Şimdilik yalnızca PDF yüklenebiliyor. PowerPoint dosyası için PowerPoint'te Dosya > Farklı Kaydet > PDF ile kaydedip onu yükle.")
      if (pdfler.length === 0) return
    }
    let eklenen = 0
    const yazisizlar: string[] = []
    // Adım sırası birbirini ezmesin diye dosyalar ada göre sıralanıp sırayla işlenir
    const sirali = [...pdfler].sort((x, y) => x.name.localeCompare(y.name, 'tr', { numeric: true }))
    for (const [i, dosya] of sirali.entries()) {
      if (dosya.size > 50 * 1024 * 1024) {
        setHata(`"${dosya.name}" 50 MB'tan büyük. PowerPoint'te PDF olarak kaydederken "En küçük boyut" seçeneğini dene.`)
        continue
      }
      try {
        const sunum = await sunumYukle(akis.subject_id, dosya, dosyadanAd(dosya.name), (m) => setYukleme(`(${i + 1}/${sirali.length}) ${m}`))
        setYukleme('Slaytlar akışa ekleniyor…')
        await adimlarEkle(
          akis.id,
          0,
          Array.from({ length: sunum.sayfa_sayisi }, (_, k) => ({ tur: 'slayt' as const, presentation_id: sunum.id, sayfa_no: k + 1 })),
        )
        eklenen++
        if (sunumYazisiz(sunum.metinler)) yazisizlar.push(sunum.ad)
      } catch {
        setHata(`"${dosya.name}" yüklenemedi. Dosyanın bozuk olmadığından ve internet bağlantından emin ol.`)
      }
    }
    if (eklenen > 0) {
      setBilgi(
        `${eklenen} sunum yüklendi ve slaytları akışa eklendi.` +
          (yazisizlar.length ? ` Bu PDF'te seçilebilir yazı yok (${yazisizlar.join(', ')}); öğrenciler telefonda slayt resmini görecek.` : ''),
      )
    }
    setYukleme(null)
    yukle()
  }

  async function kayitliSunumuEkle() {
    const sunum = sunumHaritasi.get(eklenecekSunum)
    if (!sunum || !akis) return
    try {
      await adimlarEkle(
        akis.id,
        adimlar.length,
        Array.from({ length: sunum.sayfa_sayisi }, (_, i) => ({ tur: 'slayt' as const, presentation_id: sunum.id, sayfa_no: i + 1 })),
      )
    } catch {
      setHata('Slaytlar eklenemedi.')
    }
    setEklenecekSunum('')
    yukle()
  }

  async function sorulariAkisaEkle(idler: string[]) {
    if (!akis || idler.length === 0) return
    setHata(null)
    setBilgi(null)
    try {
      await sorulariAkisaYerlestir(akis.id, adimlar, idler, konumuCoz(konum))
      setBilgi(`${idler.length} soru akışa eklendi.`)
    } catch {
      setHata('Sorular eklenemedi.')
    }
    setSoruSecimi(null)
    await yukle()
  }

  /** Zapoot, oyun, quiz ya da bulmacayı seçilen yere tek kart olarak koyar. */
  async function kartEkle(e: KartEtkinligi) {
    if (!akis || e.sorular.length === 0) return
    setHata(null)
    setBilgi(null)
    try {
      const yeni = await adimlarEkle(akis.id, 0, [{ tur: 'video', ayar: kartAyari(e) }])
      if (konum !== 'son') {
        await akisSirala(akis.id, adimSirasi(adimlar.map((a) => a.id), yeni, konumuCoz(konum)))
        // Art arda eklenenler ters sıraya düşmesin: sıradaki, bunun arkasına gelir
        setKonum(`sonra:${yeni[0]}`)
      }
      setBilgi(`${kartAdi(e)} kartı akışa eklendi.`)
    } catch {
      setHata('Kart eklenemedi. Bağlantını kontrol edip tekrar dene.')
    }
    await yukle()
  }

  /** Haftanın bulmaca, Zapoot ve quiz paketlerinden, akışta henüz olmayanlar */
  const hazirKartlar = akis ? haftaninKartlari(akis.ad, sorular, adimlar) : []
  async function haftaKartlariniEkle() {
    if (!akis) return
    setHata(null)
    try {
      await adimlarEkle(akis.id, 0, hazirKartlar.map((k) => ({ tur: 'video' as const, ayar: kartAyari(k) })))
      setBilgi(`${hazirKartlar.length} kart akışın sonuna eklendi.`)
    } catch {
      setHata('Kartlar eklenemedi. Bağlantını kontrol edip tekrar dene.')
    }
    await yukle()
  }

  /** Seçili soru adımlarını ilk sorunun yerinde tek Zapoot kartında toplar; sorular bankada kalır. */
  async function karttaTopla() {
    const secilenler = adimlar.filter((a) => secim.has(a.id) && a.question_id)
    if (!akis || secilenler.length < 2) return
    if (!(await onayla({ baslik: `${secilenler.length} soru tek Zapoot kartında toplansın mı?`, metin: 'Kart ilk sorunun yerine gelir, soruların ayrı kartları kalkar. Sorular soru bankasında durur; oyun türünü kartın içinden değiştirebilirsin.', onayEtiketi: 'Topla' }))) return
    setHata(null)
    setBilgi(null)
    let yeni: string[] = []
    try {
      const sorulari = secilenler.flatMap((a) => soruHaritasi.get(a.question_id!) ?? [])
      yeni = await adimlarEkle(akis.id, 0, [{ tur: 'video', ayar: kartAyari({ tur: 'zapoot', paket: ortakPaket(sorulari), sorular: sorulari.map((s) => s.id) }) }])
      await akisSirala(akis.id, adimSirasi(adimlar.map((a) => a.id), yeni, { tur: 'sonra', adim: secilenler[0].id }))
      const { error } = await supabase.from('lesson_steps').delete().in('id', secilenler.map((a) => a.id))
      if (error) throw error
      setBilgi(`${secilenler.length} soru tek kartta toplandı.`)
      setSecim(new Set())
    } catch {
      // Yarım kalırsa sorular iki kez durmasın: kart geri alınır
      if (yeni.length) await supabase.from('lesson_steps').delete().in('id', yeni)
      setHata('Sorular toplanamadı. Bağlantını kontrol edip tekrar dene.')
    }
    await yukle()
  }

  /** Adım satırındaki "+ Soru" düğmesi: ekleme konumunu o adımın arkasına alıp paneli gösterir. */
  function buraya(adimId: string) {
    setKonum(`sonra:${adimId}`)
    setEklemeAcik(true)
    setBilgi('Ekleme konumu bu adımın arkası olarak seçildi. Aşağıdan Zapoot, oyun, quiz, bulmaca ya da etkinlik (açık uçlu soru, kelime bulutu…) ekleyebilirsin.')
    setTimeout(() => soruPaneli.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
  }

  async function yoklamaEkle() {
    if (!akis) return
    try {
      await adimlarEkle(akis.id, adimlar.length, [{ tur: 'yoklama' }])
    } catch {
      setHata('Adım eklenemedi.')
    }
    yukle()
  }

  /** Konum seçiminde ve listede adımı tanıtan kısa etiket: "5. Kötülük problemi". */
  function adimEtiketi(a: Adim, i: number): string {
    const ad =
      a.tur === 'slayt'
        ? ilkSatir(sunumHaritasi.get(a.presentation_id ?? '')?.metinler[(a.sayfa_no ?? 1) - 1]) || `Slayt ${a.sayfa_no}`
        : a.tur === 'soru'
          ? `Soru: ${soruHaritasi.get(a.question_id ?? '')?.soru ?? ''}`
          : a.tur === 'yoklama'
            ? 'Yoklama'
            : a.tur === 'oyun'
              ? `Oyun: ${OYUNLAR[(a.ayar.oyun ?? 'takim') as OyunAnahtari]?.ad ?? 'Oyun'}`
              : (a.ayar.etkinlik && `${kartAdi(a.ayar.etkinlik)}: ${kartKonusu(a.ayar.etkinlik.paket)}`) || a.ayar.soru || a.ayar.baslik || (a.tur === 'video' ? 'Video' : 'Etkinlik')
    const metin = `${i + 1}. ${ad.replace(/\s+/g, ' ')}`
    return metin.length > 64 ? `${metin.slice(0, 63)}…` : metin
  }

  /** Çıkış sorusunun kopyasını dersin son adımı yapar (`yer`: o adımın 1'den başlayan numarası). Asıl soru yerinde kalır. */
  async function cikisiKopyala(yer: number) {
    if (!akis || !cikis || cikisMesgul) return
    const metin = cikis.tur === 'soru' ? soruHaritasi.get(cikis.question_id ?? '')?.soru : cikis.ayar.soru
    const onay = await onayla({
      baslik: 'Bu soru dersin sonuna eklensin mi?',
      metin: `“${metin ?? 'Soru'}” (${kartTuru(cikis).ad.toLocaleLowerCase('tr')}). ${yer}. adım olarak kopyalanır; ${adimlar.indexOf(cikis) + 1}. adımdaki aslı akışta kalır.`,
      onayEtiketi: 'Buraya ekle',
    })
    if (!onay) return
    setCikisMesgul(true)
    setHata(null)
    let yeni: string[] = []
    try {
      yeni = await adimlarEkle(akis.id, 0, [{ tur: cikis.tur, ...(cikis.question_id ? { question_id: cikis.question_id } : {}), ayar: cikis.tur === 'soru' ? { ...cikis.ayar, durak: true } : cikis.ayar }])
      const sira = adimlar.map((a) => a.id)
      sira.splice(yer - 1, 0, ...yeni)
      await akisSirala(akis.id, sira)
      setKopyalanan((l) => [...l, ...yeni])
    } catch {
      // Yarım kalan kopya akışın sonunda durmasın
      if (yeni.length) await supabase.from('lesson_steps').delete().in('id', yeni)
      setHata('Çıkış sorusu eklenemedi. Bağlantını kontrol edip tekrar dene.')
    }
    await yukle()
    setCikisMesgul(false)
  }

  async function cikisiGeriAl(id: string) {
    setCikisMesgul(true)
    const { error } = await supabase.from('lesson_steps').delete().eq('id', id)
    if (error) setHata('Geri alınamadı. Bağlantını kontrol edip tekrar dene.')
    else setKopyalanan((l) => l.filter((x) => x !== id))
    await yukle()
    setCikisMesgul(false)
  }

  async function etkinlikEkle(e: React.FormEvent) {
    e.preventDefault()
    if (!akis || ekleniyor) return
    setEkHata(null)
    setEkBilgi(null)
    let ayar: AdimAyari
    if (etkinlikTuru === 'metin') {
      const metin = kartMetni.trim().slice(0, 1500)
      if (!metin) {
        setEkHata('Kartın metnini yaz.')
        return
      }
      // Metin kartı: adres olmayan bir "video" adımıdır; metin başlık alanında taşınır ve perdede büyük, telefonda okunur gösterilir
      ayar = { baslik: metin, kart: true }
    } else if (etkinlikTuru === 'foto') {
      if (!fotoDosya) {
        setEkHata('Bir fotoğraf seç.')
        return
      }
      try {
        setYukleme('Fotoğraf yükleniyor…')
        const adres = await fotoYukle(akis.subject_id, fotoDosya)
        ayar = { url: adres, ...(videoBaslik.trim() ? { baslik: videoBaslik.trim().slice(0, 120) } : {}) }
      } catch {
        setYukleme(null)
        setEkHata('Fotoğraf yüklenemedi. Dosya bir görsel olmalı; bağlantını da kontrol et.')
        return
      }
      setYukleme(null)
    } else if (etkinlikTuru === 'video') {
      const url = videoAdresi(videoUrl)
      if (!url) {
        setEkHata('Video adresi https:// ile başlamalı (örneğin YouTube bağlantısı).')
        return
      }
      ayar = { url, ...(videoBaslik.trim() ? { baslik: videoBaslik.trim().slice(0, 120) } : {}) }
    } else {
      const soru =
        etkinlikSorusu.trim().slice(0, 300) ||
        (etkinlikTuru === 'gsiralama'
          ? VARSAYILAN_SIRALAMA
          : etkinlikTuru === 'gsecim'
            ? VARSAYILAN_ANKET
            : etkinlikTuru === 'eslestir'
              ? 'Kavramları doğru karşılıklarıyla eşleştir'
              : '')
      if (!soru) {
        setEkHata(etkinlikTuru === 'oylama' || etkinlikTuru === 'barometre' ? 'Oylanacak önermeyi yaz.' : 'Soruyu yaz.')
        return
      }
      ayar = { soru }
      if (etkinlikTuru === 'pin') {
        const gorsel = pinGorselUrl.trim()
        if (!/^https:\/\/\S+$/i.test(gorsel)) {
          setEkHata('Önce bir görsel yükle ya da https:// ile başlayan görsel adresi gir.')
          return
        }
        ayar.mod = 'gorsel_secim'
        ayar.secenekler = pinSecenekleriKur(gorsel)
        ayar.pin = pinAlaniTemizle(pinAlan)
      } else if (etkinlikTuru === 'barometre') {
        ayar.mod = 'gorsel_secim'
        ayar.secenekler = barometreSecenekleriKur(etiketSol, etiketSag)
      } else if (etkinlikTuru === 'eslestir') {
        const es = eslestirmeOku(eslestirMetni)
        if (es.hata) {
          setEkHata(es.hata)
          return
        }
        ayar.mod = 'gorsel_siralama'
        ayar.secenekler = es.secenekler
        ayar.dogruSira = es.dogruSira
      } else if (etkinlikTuru === 'gsecim' || etkinlikTuru === 'gsiralama') {
        // Ad yazılmadıysa seçenekler otomatik adlanır (A, B, C... ya da 1, 2, 3...); resimler slaytta durur
        const oku = secenekMetni.trim() ? secenekleriOku(secenekMetni) : { secenekler: otomatikSecenekler(etkinlikTuru === 'gsecim' ? 'secim' : 'siralama', secenekSayisi), hata: null }
        if (oku.hata) {
          setEkHata(oku.hata)
          return
        }
        ayar.mod = etkinlikTuru === 'gsecim' ? 'gorsel_secim' : 'gorsel_siralama'
        if (etkinlikTuru === 'gsiralama' && dogruSiraliMi) {
          if (!secenekMetni.trim()) {
            setEkHata('Doğru sıralama puanlaması için maddeleri doğru sırasıyla alt alta yaz.')
            return
          }
          const kur = dogruSiralamaKur(oku.secenekler)
          ayar.secenekler = kur.secenekler
          ayar.dogruSira = kur.dogruSira
        } else {
          ayar.secenekler = oku.secenekler
        }
      }
      if (etkinlikTuru === 'firtina' || etkinlikTuru === 'acik') ayar.mod = etkinlikTuru
      const sure = etkinlikSuresi || (etkinlikTuru === 'acik' ? 90 : 0)
      if (sure > 0) ayar.sure_sn = sure
      if (etkinlikTuru === 'oylama' && (etiketSol.trim() || etiketSag.trim())) {
        ayar.etiketler = [etiketSol.trim().slice(0, 40) || 'Katılıyorum', etiketSag.trim().slice(0, 40) || 'Katılmıyorum']
      }
    }
    setEkleniyor(true)
    try {
      const yeniIdler = await adimlarEkle(
        akis.id,
        adimlar.length,
        [
          {
            tur:
              etkinlikTuru === 'bulut' || etkinlikTuru === 'firtina' || etkinlikTuru === 'acik'
                ? 'fikir'
                : etkinlikTuru === 'foto' || etkinlikTuru === 'metin' || etkinlikTuru === 'video'
                  ? 'video'
                  : 'oylama',
            ayar,
          },
        ],
      )
      // Ekleme konumu seçilmişse ("+ Ekle" ya da konum kutusu) etkinlik oraya yerleşir
      if (konum !== 'son' && yeniIdler.length) await akisSirala(akis.id, adimSirasi(adimlar.map((a) => a.id), yeniIdler, konumuCoz(konum)))
      setEtkinlikSorusu('')
      setSecenekMetni('')
      setEslestirMetni('')
      setPinGorselUrl('')
      setPinAlan(VARSAYILAN_PIN)
      setDogruSiraliMi(false)
      setVideoUrl('')
      setVideoBaslik('')
      setFotoDosya(null)
      setKartMetni('')
      setEkBilgi(konum === 'son' ? `✓ Akışa ${adimlar.length + 1}. adım olarak eklendi.` : '✓ Akışta seçtiğin yere eklendi.')
    } catch {
      setEkHata('Etkinlik eklenemedi. Yazdıkların duruyor; bağlantını kontrol edip tekrar dene.')
    }
    await yukle()
    setEkleniyor(false)
  }

  async function sirala(yeni: Adim[]) {
    if (!akis) return
    setAdimlar(yeni)
    try {
      await akisSirala(
        akis.id,
        yeni.map((a) => a.id),
      )
    } catch {
      setHata('Yeni sıra kaydedilemedi.')
      yukle()
    }
  }

  function tasi(kaynak: number, hedef: number) {
    if (hedef < 0 || hedef >= adimlar.length || kaynak === hedef) return
    const yeni = [...adimlar]
    const [a] = yeni.splice(kaynak, 1)
    yeni.splice(hedef, 0, a)
    sirala(yeni)
  }

  /** Akıştaki bir sorunun cevap süresi: soru bankasındaki kaydı günceller (soruyu kullanan bütün akışlarda geçerli olur). */
  async function soruSuresiniDegistir(soruId: string, sn: number) {
    if (!soruId) return
    setSorular((l) => l.map((q) => (q.id === soruId ? { ...q, sure_sn: sn } : q)))
    const { error } = await supabase.from('questions').update({ sure_sn: sn }).eq('id', soruId)
    if (error) setHata('Süre kaydedilemedi.')
  }

  /** Kartın ayarını (etkinlik metni, etiketler, başlık) kaydeder. */
  async function ayarKaydet(adimId: string, ayar: AdimAyari) {
    const { error } = await supabase.from('lesson_steps').update({ ayar }).eq('id', adimId)
    if (error) throw error
    setAdimlar((l) => l.map((x) => (x.id === adimId ? { ...x, ayar } : x)))
  }

  /** Bilgi yarışması sorusunun metnini, şıklarını ve süresini soru bankasında günceller. */
  async function soruKaydet(soruId: string, d: SoruDegisikligi) {
    const { error } = await supabase.from('questions').update(d).eq('id', soruId)
    if (error) throw error
    setSorular((l) => l.map((q) => (q.id === soruId ? { ...q, ...d } : q)))
  }

  /** Seçili kartları başka bir haftanın akışına kopyalar ya da taşır (hedef akışın sonuna, sırayı koruyarak). */
  async function gonder(tasi: boolean) {
    if (!hedefAkis || secim.size === 0) return
    const hedef = digerAkislar.find((x) => x.id === hedefAkis)
    const secilenler = adimlar.filter((a) => secim.has(a.id))
    setHata(null)
    setBilgi(null)
    try {
      await adimlarEkle(
        hedefAkis,
        0,
        secilenler.map((a) => ({
          tur: a.tur,
          ...(a.presentation_id ? { presentation_id: a.presentation_id } : {}),
          ...(a.sayfa_no ? { sayfa_no: a.sayfa_no } : {}),
          ...(a.question_id ? { question_id: a.question_id } : {}),
          ayar: a.ayar,
        })),
      )
      if (tasi) {
        const { error } = await supabase.from('lesson_steps').delete().in('id', secilenler.map((a) => a.id))
        if (error) throw error
      }
      setBilgi(`${secilenler.length} kart "${hedef?.ad ?? 'akış'}" akışına ${tasi ? 'taşındı' : 'kopyalandı'}.`)
      setSecim(new Set())
      await yukle()
    } catch {
      setHata('Kartlar gönderilemedi. Bağlantını kontrol edip tekrar dene.')
    }
  }

  /** Seçili kartları toptan siler (onayla). Soru adımında soru bankasındaki soru silinmez; yalnızca akıştan çıkar. */
  async function secilileriSil() {
    if (secim.size === 0) return
    if (!(await onayla({ baslik: `${secim.size} kart bu akıştan silinsin mi?`, metin: 'Slayt dosyaları ve soru bankası etkilenmez; kartlar yalnızca akıştan çıkarılır.', onayEtiketi: 'Kartları sil', tehlike: true }))) return
    setHata(null)
    setBilgi(null)
    const idler = [...secim]
    const { error } = await supabase.from('lesson_steps').delete().in('id', idler)
    if (error) {
      setHata('Kartlar silinemedi. Bağlantını kontrol edip tekrar dene.')
      return
    }
    setBilgi(`${idler.length} kart silindi.`)
    setSilinen({ adimlar: adimlar.filter((a) => secim.has(a.id)), sira: adimlar.map((a) => a.id) })
    setSecim(new Set())
    await yukle()
  }

  function secimiDegistir(id: string, secili: boolean) {
    setSecim((s) => {
      const y = new Set(s)
      if (secili) y.add(id)
      else y.delete(id)
      return y
    })
  }

  // Silinen adımlar ve silmeden önceki sıra: yanlış dokunuş geri alınabilsin
  const [silinen, setSilinen] = useState<{ adimlar: Adim[]; sira: string[] } | null>(null)
  async function silineniGeriAl() {
    if (!akis || !silinen) return
    const { error } = await supabase.from('lesson_steps').insert(silinen.adimlar)
    if (error) return setHata('Geri alınamadı. Bağlantını kontrol edip tekrar dene.')
    // Silmeden sonra eklenenler sona kalır
    const onceki = new Set(silinen.sira)
    const duran = new Set([...adimlar, ...silinen.adimlar].map((a) => a.id))
    await akisSirala(akis.id, [...silinen.sira.filter((id) => duran.has(id)), ...adimlar.map((a) => a.id).filter((id) => !onceki.has(id))]).catch(() => setHata('Adımlar geldi ama sırası kaydedilemedi.'))
    setSilinen(null)
    await yukle()
  }

  async function sil(a: Adim) {
    const { error } = await supabase.from('lesson_steps').delete().eq('id', a.id)
    if (error) return setHata('Adım silinemedi.')
    setSilinen({ adimlar: [a], sira: adimlar.map((x) => x.id) })
    setAdimlar((l) => l.filter((x) => x.id !== a.id))
  }

  if (akis === undefined) return <p className="text-sm text-slate-400">{hata ?? 'Yükleniyor…'}</p>
  if (akis === null)
    return (
      <p className="text-sm text-slate-400">
        Akış bulunamadı. <Link to="/panel" className="underline">Derslerime dön</Link>
      </p>
    )

  return (
    <div className="space-y-6">
      <div>
        <button
          onClick={() => (konumBilgisi.key !== 'default' ? navigate(-1) : navigate('/panel'))}
          className="text-xs text-slate-400 hover:text-white"
        >
          ← Geri
        </button>
        <Link to={`/panel/akis/${akisId}/onizle`} className="ml-3 text-xs rounded-lg px-2.5 py-1 bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-100 font-bold" title="Dersi başlatmadan perde ve öğrenci telefonu görünümüyle dene">
          👁 Önizle (hoca ve öğrenci)
        </Link>
        <input
          className="mt-3 w-full bg-transparent text-2xl font-extrabold outline-none border-b border-transparent focus:border-indigo-400"
          value={ad}
          maxLength={200}
          onChange={(e) => setAd(e.target.value)}
          onBlur={adiKaydet}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label="Akışın adı"
        />
        <p className="text-xs text-slate-400 mt-1">
          {adimlar.length} adım. Derste bu sırayla ilerlersin. Bu akış ders içeriğine aittir; içeriğe bağlı bütün
          dönemlerde aynı görünür.
        </p>
      </div>

      {hata && <p className="text-sm text-rose-300 bg-rose-500/10 rounded-xl p-3">{hata}</p>}
      {/* Ekleme alanı açıkken aynı ileti düğmenin yanında çıkar */}
      {bilgi && !eklemeAcik && <p className="text-sm text-emerald-300 bg-emerald-500/10 rounded-xl p-3">{bilgi}</p>}

      {hazirKartlar.length > 0 && (
        <button className="ikincil-buton" data-denetim="haftanin-kartlari" onClick={() => void haftaKartlariniEkle()} title="Bu haftanın hazır paketlerinden, akışın sonuna">
          ✨ Haftanın kartlarını ekle: {hazirKartlar.map((k) => KART_TURLERI[k.tur].ad).join(', ')}
        </button>
      )}

      <DurakEkle akis={akis} adimlar={adimlar} sunumlar={sunumHaritasi} sorular={sorular} yenile={yukle} />

      {/* Adım ekleme alanı uzun olduğu için akış doluyken kapalı durur; akışın kendisi (adım listesi) önce görünsün */}
      <details className="group" open={eklemeAcik} onToggle={(e) => setEklemeAcik(e.currentTarget.open)}>
      <summary className="ikincil-buton cursor-pointer list-none inline-block select-none mb-3">+ Adım ekle (slayt, Zapoot, oyun, quiz, bulmaca, etkinlik)</summary>
      <section className="cam-panel rounded-2xl p-5 space-y-4">
        <h2 className="font-bold">Adım ekle</h2>
        <SunumSurukle dosyalar={dosyalarSecildi} mesgul={!!yukleme} durum={yukleme} />
        <div className="flex flex-wrap gap-2 items-center">
          <button className="ikincil-buton" onClick={yoklamaEkle} disabled={!!yukleme}>
            Yoklama adımı
          </button>
          {sunumlar.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center min-w-0 max-w-full">
              <select
                className="giris-kutusu !w-auto !py-2 text-sm max-w-full min-w-0 truncate"
                value={eklenecekSunum}
                onChange={(e) => setEklenecekSunum(e.target.value)}
              >
                <option value="">Kayıtlı sunumdan ekle…</option>
                {sunumlar.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.ad} ({s.sayfa_sayisi} sayfa)
                  </option>
                ))}
              </select>
              {eklenecekSunum && (
                <button className="ikincil-buton" onClick={kayitliSunumuEkle}>
                  Sayfalarını ekle
                </button>
              )}
            </div>
          )}
        </div>
        <div ref={soruPaneli}>
          <SoruPaketiEkle
            akisAdi={akis.ad}
            icerikId={akis.subject_id}
            sorular={sorular}
            adimEtiketleri={adimlar.map((a, i) => ({ id: a.id, etiket: adimEtiketi(a, i) }))}
            konum={konum}
            setKonum={setKonum}
            ekle={sorulariAkisaEkle}
            kartEkle={kartEkle}
            disabled={!!yukleme}
          />
        </div>
        {bilgi && <p className="text-sm text-emerald-300">{bilgi}</p>}
        {sorular.length > 0 && !soruSecimi && (
          <button className="ikincil-buton" onClick={() => setSoruSecimi(new Set())} disabled={!!yukleme}>
            Soruları tek tek seç ({sorular.length} soru bankada)
          </button>
        )}
        {soruSecimi && (
          <div className="rounded-xl bg-slate-950/60 border border-white/5 p-4 space-y-3">
            <div className="flex flex-wrap gap-2 items-center">
              <p className="text-sm font-semibold flex-1">Eklenecek soruları seç</p>
              <button className="ikincil-buton !py-1 text-xs" onClick={() => setSoruSecimi(new Set(sorular.map((q) => q.id)))}>
                Hepsini seç
              </button>
              <button className="ikincil-buton !py-1 text-xs" onClick={() => setSoruSecimi(null)}>
                Vazgeç
              </button>
            </div>
            <ul className="max-h-72 overflow-auto divide-y divide-white/5">
              {sorular.map((q) => (
                <li key={q.id}>
                  <label className="flex gap-3 py-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-indigo-500 mt-1"
                      checked={soruSecimi.has(q.id)}
                      onChange={(e) => {
                        const yeni = new Set(soruSecimi)
                        if (e.target.checked) yeni.add(q.id)
                        else yeni.delete(q.id)
                        setSoruSecimi(yeni)
                      }}
                    />
                    <span className="flex-1">
                      {q.soru}
                      {adimlar.some((a) => a.question_id === q.id) && <span className="text-xs text-slate-400"> (bu akışta var)</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <button
              disabled={soruSecimi.size === 0}
              className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
              onClick={() => sorulariAkisaEkle(sorular.filter((q) => soruSecimi.has(q.id)).map((q) => q.id))}
            >
              Seçilen {soruSecimi.size} soruyu ekle
            </button>
          </div>
        )}
        <form onSubmit={etkinlikEkle} className="rounded-xl bg-slate-950/60 border border-white/5 p-4 space-y-3">
          <div className="space-y-2">
            <p className="text-sm font-semibold">Etkinlik ekle</p>
            <div className="grid gap-2 grid-cols-2 sm:grid-cols-3" role="radiogroup" aria-label="Etkinlik türü">
              {(
                [
                  ['acik', '✍️', 'Açık uçlu soru', 'Öğrenciler telefondan cevap yazar, bütün cevaplar perdede kartlarla görünür'],
                  ['bulut', '☁️', 'Kelime bulutu', 'Tek kelimelik cevaplar; çok yazılan büyür'],
                  ['firtina', '💡', 'Beyin fırtınası', 'Kısa cümlelik fikirler (en çok 3), perdede kartlar'],
                  ['oylama', '😈', 'Şeytanın avukatı', 'İki taraflı oylama; isteyen gerekçe yazar'],
                  ['barometre', '🌡️', 'Görüş barometresi', '1-5 arası katılım ölçeği; sınıfın ağırlıklı ortalaması, dağılımı ve gerekçeler çıkar'],
                  ['pin', '📍', 'Görselde pin', 'Harita, şema ya da fotoğrafta doğru bölgeyi seçersin; öğrenci pin koyar, doğru/yanlış sayılır'],
                  ['eslestir', '🔗', 'Kavram eşleştirme', 'Kavram = Karşılığı çiftlerini öğrenciler telefonda eşleştirir; başarı oranı çıkar'],
                  ['gsecim', '📊', 'Anket (A, B, C…)', 'Seçenek sayısını sen belirlersin (2-10); kaç kişi hangisini seçti yüzde olarak çıkar'],
                  ['gsiralama', '🔢', 'Sıralama', 'Maddeleri ya da resim numaralarını sıralat; görüş matrisi ya da doğru sıra puanlamasıyla'],
                  ['video', '🎬', 'Video', 'Perdede ve telefonda oynatılır'],
                  ['metin', '📝', 'Metin kartı', 'İstediğini yazarsın (not, tanım, ayet/metin, ödev); perdede büyük, telefonda okunur görünür'],
                  ['foto', '🖼️', 'Fotoğraf', 'Bilgisayardan ya da telefondan yüklenir; perdede büyük gösterilir'],
                ] as const
              ).map(([k, emoji, ad, aciklama]) => (
                <button
                  type="button"
                  key={k}
                  role="radio"
                  aria-checked={etkinlikTuru === k}
                  onClick={() => {
                    setEtkinlikTuru(k)
                    setEkHata(null)
                    setEkBilgi(null)
                    setEtkinlikSuresi(k === 'acik' ? 90 : 0)
                  }}
                  title={aciklama}
                  className={`text-left rounded-xl border p-3 transition ${etkinlikTuru === k ? 'border-indigo-300 bg-indigo-500/20' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                >
                  <span className="text-xl mr-1.5">{emoji}</span>
                  <b className="text-sm">{ad}</b>
                  <span className="block text-xs text-slate-400 mt-0.5">{aciklama}</span>
                </button>
              ))}
            </div>
          </div>
          {etkinlikTuru !== 'video' && etkinlikTuru !== 'foto' && etkinlikTuru !== 'metin' && (
            <label className="flex flex-wrap items-center gap-2 text-xs text-slate-300 min-w-0 max-w-full">
              Cevap süresi
              <select className="giris-kutusu !w-auto !py-1 text-sm max-w-full min-w-0" value={etkinlikSuresi} onChange={(e) => setEtkinlikSuresi(Number(e.target.value))}>
                <option value={0}>Süresiz (hoca bitirir)</option>
                {[30, 45, 60, 90, 120, 180, 300].map((x) => (
                  <option key={x} value={x}>
                    {x >= 60 ? `${x / 60} dk` : `${x} sn`}
                  </option>
                ))}
              </select>
              <span className="text-slate-400">Süre bitince cevap alınmaz; açık uçlu soruda cevapları sen yansıtırsın.</span>
            </label>
          )}
          {etkinlikTuru === 'metin' ? (
            <textarea
              className="giris-kutusu text-sm"
              rows={5}
              maxLength={1500}
              placeholder="Kartın metni (satır sonları korunur)"
              value={kartMetni}
              onChange={(e) => setKartMetni(e.target.value)}
              aria-label="Kartın metni"
            />
          ) : etkinlikTuru === 'foto' ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <input type="file" accept="image/*" className="giris-kutusu text-sm" onChange={(e) => setFotoDosya(e.target.files?.[0] ?? null)} aria-label="Fotoğraf dosyası" />
              <input className="giris-kutusu text-sm" placeholder="Başlık (isteğe bağlı)" value={videoBaslik} maxLength={120} onChange={(e) => setVideoBaslik(e.target.value)} />
            </div>
          ) : etkinlikTuru === 'video' ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="giris-kutusu text-sm"
                placeholder="Video adresi (https://...)"
                value={videoUrl}
                maxLength={255}
                onChange={(e) => setVideoUrl(e.target.value)}
              />
              <input
                className="giris-kutusu text-sm"
                placeholder="Başlık (isteğe bağlı)"
                value={videoBaslik}
                maxLength={120}
                onChange={(e) => setVideoBaslik(e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <input
                className="giris-kutusu text-sm"
                placeholder={
                  etkinlikTuru === 'oylama' || etkinlikTuru === 'barometre'
                    ? 'Önerme: Tanrı kötülüğü engellemeye mecburdur.'
                    : etkinlikTuru === 'pin'
                      ? 'Soru: Haritada Endülüs merkezini ya da resimde ilgili kişiyi işaretle.'
                      : etkinlikTuru === 'eslestir'
                        ? 'Başlık (boş bırakırsan: Kavramları doğru karşılıklarıyla eşleştir)'
                        : etkinlikTuru === 'gsiralama'
                          ? `Soru (boş bırakırsan: ${VARSAYILAN_SIRALAMA})`
                          : etkinlikTuru === 'gsecim'
                            ? `Soru (boş bırakırsan: ${VARSAYILAN_ANKET})`
                            : etkinlikTuru === 'acik'
                              ? 'Soru: Sence Tanrı kötülüğe neden izin veriyor? Gerekçeni yaz.'
                              : 'Soru: Kötülük problemi deyince aklına ne geliyor?'
                }
                value={etkinlikSorusu}
                maxLength={300}
                onChange={(e) => setEtkinlikSorusu(e.target.value)}
              />
              {etkinlikTuru === 'pin' && (
                <div className="space-y-3 rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="text-xs text-slate-300 space-y-1">
                      <span>Bilgisayardan görsel yükle (harita, resim, şema)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="giris-kutusu text-sm"
                        onChange={async (e) => {
                          const dosya = e.target.files?.[0]
                          e.target.value = ''
                          if (!dosya || !akis) return
                          try {
                            setYukleme('Görsel yükleniyor…')
                            const adres = await fotoYukle(akis.subject_id, dosya)
                            setPinGorselUrl(adres)
                          } catch {
                            setEkHata('Görsel yüklenemedi. Dosya türünü ve bağlantını kontrol et.')
                          }
                          setYukleme(null)
                        }}
                      />
                    </label>
                    <label className="text-xs text-slate-300 space-y-1">
                      <span>veya doğrudan görsel adresi (https://…)</span>
                      <input className="giris-kutusu text-sm" placeholder="https://..." value={pinGorselUrl} onChange={(e) => setPinGorselUrl(e.target.value)} />
                    </label>
                  </div>
                  {/^https:\/\/\S+$/i.test(pinGorselUrl.trim()) && <PinSecici gorsel={pinGorselUrl.trim()} alan={pinAlan} degisti={setPinAlan} />}
                </div>
              )}
              {etkinlikTuru === 'eslestir' && (
                <div className="space-y-2">
                  {sorular.length >= 2 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <span>Hazır soru/bulmaca paketinden doldur:</span>
                      <select
                        className="giris-kutusu !w-auto !py-1 text-xs"
                        value=""
                        onChange={(e) => {
                          const pAd = e.target.value
                          const g = paketleriGrupla(sorular).find((x) => x.ad === pAd)
                          if (!g) return
                          const ciftler = g.sorular
                            .slice(0, 8)
                            .map((q) => `${q.dogru.trim().slice(0, 50)} = ${q.soru.replace(/\s+/g, ' ').trim().slice(0, 85)}`)
                          setEslestirMetni(ciftler.join('\n'))
                        }}
                      >
                        <option value="">Paket seç (en çok 8 çift alır)…</option>
                        {paketleriGrupla(sorular)
                          .filter((g) => g.ad && g.sorular.length >= 2)
                          .map((g) => (
                            <option key={g.ad} value={g.ad}>
                              {g.ad} ({g.sorular.length})
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                  <textarea
                    className="giris-kutusu text-sm font-mono"
                    rows={5}
                    placeholder={'Her satıra bir eşleşme yaz (2-10 satır):\nİbn Sina = Kitabü\'ş-Şifa\nGazali = Tehafütü\'l-Felasife\nİbn Rüşd = Faslü\'l-Makal'}
                    value={eslestirMetni}
                    onChange={(e) => setEslestirMetni(e.target.value)}
                  />
                </div>
              )}
              {(etkinlikTuru === 'gsecim' || etkinlikTuru === 'gsiralama') && (
                <div className="space-y-2" data-denetim="anket-secenekleri">
                  {etkinlikTuru === 'gsiralama' && (
                    <label className="flex items-center gap-2 text-xs text-emerald-200 cursor-pointer">
                      <input type="checkbox" className="accent-emerald-400" checked={dogruSiraliMi} onChange={(e) => setDogruSiraliMi(e.target.checked)} />
                      <span>Doğru bir sırası var (kronolojik ya da mantıksal sıra olarak puanla; öğrencilere karışık gider)</span>
                    </label>
                  )}
                  {!dogruSiraliMi && (
                    <label className="text-sm text-slate-300 flex flex-wrap items-center gap-2">
                      Seçenek sayısı
                      <select className="giris-kutusu !w-auto !py-1.5 text-sm" value={secenekSayisi} onChange={(e) => setSecenekSayisi(Number(e.target.value))} disabled={!!secenekMetni.trim()}>
                        {Array.from({ length: EN_COK_SECENEK - EN_AZ_SECENEK + 1 }, (_, i) => EN_AZ_SECENEK + i).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-slate-400">
                        {etkinlikTuru === 'gsiralama' ? 'Seçenekler 1, 2, 3… diye numaralanır. Resimleri önceki bir slayta yan yana koy; perdede o slayt görünür.' : 'Seçenekler A, B, C… diye adlanır.'}
                      </span>
                    </label>
                  )}
                  {etkinlikTuru === 'gsiralama' && !dogruSiraliMi && (
                    <p className="text-xs text-amber-200" data-denetim="siralama-uyarisi">
                      Resimlerinde 1'den başlayarak seçenek sayısı kadar numara olduğundan emin ol; sistem resme numara basmaz, öğrenciler bu numaraları sıralar.
                    </p>
                  )}
                  <textarea
                    className="giris-kutusu text-sm"
                    rows={3}
                    placeholder={
                      dogruSiraliMi
                        ? 'Maddeleri DOĞRU sırasıyla her satıra bir tane yaz (2-10 satır). Öğrencinin telefonuna otomatik karışık sırada gider.'
                        : 'İstersen seçeneklere kendi adını ver (her satıra bir seçenek ya da virgülle ayır, 2-10). Boş bırakırsan yukarıdaki sayı kadar otomatik adlanır.'
                    }
                    value={secenekMetni}
                    onChange={(e) => setSecenekMetni(e.target.value)}
                    data-denetim="anket-secenekleri-metin"
                  />
                </div>
              )}
              {(etkinlikTuru === 'oylama' || etkinlikTuru === 'barometre') && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    className="giris-kutusu text-sm"
                    placeholder={etkinlikTuru === 'barometre' ? '1 ucu (Kesinlikle katılmıyorum)' : 'Sol seçenek (Katılıyorum)'}
                    value={etiketSol}
                    maxLength={40}
                    onChange={(e) => setEtiketSol(e.target.value)}
                  />
                  <input
                    className="giris-kutusu text-sm"
                    placeholder={etkinlikTuru === 'barometre' ? '5 ucu (Kesinlikle katılıyorum)' : 'Sağ seçenek (Katılmıyorum)'}
                    value={etiketSag}
                    maxLength={40}
                    onChange={(e) => setEtiketSag(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button className="ikincil-buton" disabled={!!yukleme || ekleniyor}>
              {ekleniyor ? 'Ekleniyor…' : 'Akışa ekle'}
            </button>
            {ekHata && (
              <p role="alert" className="text-sm font-bold text-rose-300" data-denetim="etkinlik-hata">
                {ekHata}
              </p>
            )}
            {ekBilgi && (
              <p role="status" className="text-sm font-bold text-emerald-300" data-denetim="etkinlik-eklendi">
                {ekBilgi}
              </p>
            )}
          </div>
        </form>
        {yukleme && <p className="text-sm text-indigo-300">{yukleme}</p>}
        <p className="text-xs text-slate-400">
          Sunumun her sayfası ayrı bir adım olur. Sırayı satırları sürükleyerek ya da oklarla değiştirebilirsin.
        </p>
      </section>
      </details>

      {adimlar.length === 0 ? (
        <p className="text-sm text-slate-400">Akış boş. Bir sunum yükleyerek ya da yoklama adımı ekleyerek başla.</p>
      ) : (
        <>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <button
            className="ikincil-buton !py-1 text-xs"
            onClick={() => setSecim(secim.size === adimlar.length ? new Set() : new Set(adimlar.map((a) => a.id)))}
          >
            {secim.size === adimlar.length ? 'Seçimi kaldır' : 'Hepsini seç'}
          </button>
          <span>Kutuyu işaretleyip Shift basılı başka bir kutuya tıklarsan aradaki kartlar da seçilir.</span>
        </div>
        {secim.size > 0 && (
          <div className="sticky top-16 z-20 rounded-2xl p-3 flex flex-wrap items-center gap-2 border border-mor bg-mor/25 backdrop-blur-xl">
            <span className="text-sm font-bold">{secim.size} kart seçili</span>
            <select className="giris-kutusu !w-auto !py-1.5 text-sm max-w-full min-w-0" value={hedefAkis} onChange={(e) => setHedefAkis(e.target.value)} aria-label="Hedef akış">
              <option value="">Hangi haftanın akışına?</option>
              {digerAkislar.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.ad}
                </option>
              ))}
            </select>
            <button className="parlak-buton rounded-xl px-3 py-1.5 text-sm font-bold disabled:opacity-50" disabled={!hedefAkis} onClick={() => gonder(false)}>
              Kopyala
            </button>
            <button className="ikincil-buton !py-1.5 text-sm" disabled={!hedefAkis} onClick={() => gonder(true)} title="Kartları bu akıştan çıkarıp hedef akışın sonuna koyar">
              Taşı
            </button>
            {secim.size > 1 && adimlar.every((a) => !secim.has(a.id) || a.tur === 'soru') && (
              <button className="ikincil-buton !py-1.5 text-sm" onClick={() => void karttaTopla()} title="Seçili soruları akışta tek kart yapar" data-denetim="kartta-topla">
                ⚡ Tek Zapoot kartında topla
              </button>
            )}
            <button className="tehlike-buton !py-1.5 text-sm" onClick={secilileriSil} title="Seçili kartları akıştan siler">
              🗑 Seçilenleri sil
            </button>
            <button className="ikincil-buton !py-1.5 text-sm ml-auto" onClick={() => setSecim(new Set())} title="Seçimi kaldır (Esc)">
              ✕ Vazgeç
            </button>
          </div>
        )}
        <ol className="space-y-2">
          {adimlar.map((a, i) => {
            const sunum = a.presentation_id ? sunumHaritasi.get(a.presentation_id) : undefined
            const dersNo = sonlar.indexOf(i + 1) + 1
            return (
              <Fragment key={a.id}>
              <li
                draggable={duzenlenen !== a.id}
                onDragStart={() => setSuruklenen(i)}
                onDragEnd={() => setSuruklenen(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (suruklenen !== null) tasi(suruklenen, i)
                  setSuruklenen(null)
                }}
                className={`cam-panel rounded-2xl p-3 flex flex-wrap items-center gap-3 cursor-grab ${suruklenen === i ? 'opacity-40' : ''} ${secim.has(a.id) ? 'ring-2 ring-indigo-400/60' : ''}`}
              >
                <input type="checkbox" className="accent-indigo-500 w-4 h-4" checked={secim.has(a.id)} onChange={(e) => secimiDegistir(a.id, e.target.checked)} onClick={(e) => { if (e.shiftKey && sonSecilen !== null) { const [x, y] = [Math.min(sonSecilen, i), Math.max(sonSecilen, i)]; setSecim((s) => new Set([...s, ...adimlar.slice(x, y + 1).map((k) => k.id)])) } setSonSecilen(i) }} aria-label={`${i + 1}. kartı seç`} title="Başka haftaya göndermek için seç" />
                <span className="w-7 text-right font-mono text-xs text-slate-400">{i + 1}</span>
                {a.tur === 'slayt' ? (
                  <button
                    type="button"
                    className="relative shrink-0 rounded focus:outline-2 focus:outline-indigo-300 cursor-zoom-in"
                    onClick={() => setOnizleme(i)}
                    title="Büyük önizleme ve not"
                    aria-label="Slaytı büyüt"
                  >
                    <SlaytCizimi
                      belge={a.presentation_id ? belgeler.get(a.presentation_id) : undefined}
                      sayfaNo={a.sayfa_no ?? 1}
                      className="w-28 h-16 rounded bg-slate-900"
                    />
                    {a.ayar.not && <span className="absolute -top-1 -right-1 text-xs" title="Notu var">📝</span>}
                  </button>
                ) : (
                  (() => {
                    const t = kartTuru(a)
                    return (
                      <div className="w-28 h-16 shrink-0 rounded-lg flex flex-col items-center justify-center text-xs font-bold text-center leading-tight" style={{ background: `${t.renk}1f`, color: t.renk, border: `1px solid ${t.renk}55` }}>
                        {a.ayar.etkinlik && <span className="text-xl">{kartAdi(a.ayar.etkinlik).split(' ')[0]}</span>}
                        {a.tur === 'oyun' && <span className="text-xl">{OYUNLAR[(a.ayar.oyun ?? 'takim') as OyunAnahtari]?.emoji ?? '🎮'}</span>}
                        {t.ad}
                      </div>
                    )
                  })()
                )}
                <div className="min-w-0 flex-1">
                  {a.tur === 'slayt' ? (
                    <>
                      <p className="text-sm font-semibold truncate">{ilkSatir(sunum?.metinler[(a.sayfa_no ?? 1) - 1]) || `Slayt ${a.sayfa_no}`}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {sunum?.ad} · sayfa {a.sayfa_no}
                      </p>
                    </>
                  ) : a.tur === 'soru' ? (
                    <>
                      <p className="text-sm font-semibold truncate">{soruHaritasi.get(a.question_id ?? '')?.soru ?? 'Soru'}</p>
                      <p className="text-xs text-slate-400 flex flex-wrap items-center gap-2 min-w-0" onMouseDown={(e) => e.stopPropagation()}>
                        {a.ayar.durak ? 'Durak: bilgi sorusu' : 'Bilgi yarışması'} ·
                        <select
                          aria-label="Cevap süresi"
                          className="giris-kutusu !w-auto !py-0.5 !px-1.5 text-xs"
                          value={soruHaritasi.get(a.question_id ?? '')?.sure_sn ?? 20}
                          onChange={(e) => soruSuresiniDegistir(a.question_id ?? '', Number(e.target.value))}
                        >
                          {[...new Set([10, 15, 20, 30, 45, 60, 90, 120, soruHaritasi.get(a.question_id ?? '')?.sure_sn ?? 20])].sort((x, y) => x - y).map((x) => (
                            <option key={x} value={x}>
                              {x} sn
                            </option>
                          ))}
                        </select>
                      </p>
                    </>
                  ) : a.tur === 'fikir' || a.tur === 'oylama' ? (
                    <>
                      <p className="text-sm font-semibold truncate">{a.ayar.soru}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {a.ayar.durak && 'Durak · '}
                        {a.tur === 'fikir'
                          ? a.ayar.mod === 'acik'
                            ? `Açık uçlu soru · ${a.ayar.sure_sn ? `${a.ayar.sure_sn} sn · ` : ''}sen yansıtınca perdede kartlar`
                            : a.ayar.mod === 'firtina'
                              ? 'Beyin fırtınası · fikirler perdede kart olarak'
                              : 'Kelime bulutu · perdede bulut'
                          : `Şeytanın avukatı · ${(a.ayar.etiketler ?? ['Katılıyorum', 'Katılmıyorum']).join(' / ')}`}
                      </p>
                    </>
                  ) : a.ayar.etkinlik ? (
                    <button type="button" className="block w-full text-left" aria-expanded={duzenlenen === a.id} title="Soruları ve ayarları aç" onClick={() => setDuzenlenen(duzenlenen === a.id ? null : a.id)}>
                      <span className="block text-sm font-semibold truncate">{kartKonusu(a.ayar.etkinlik.paket)}</span>
                      <span className="block text-xs text-slate-400 truncate">
                        {kartAdi(a.ayar.etkinlik)} · {kartOzeti(a.ayar.etkinlik)}
                      </span>
                    </button>
                  ) : a.tur === 'video' ? (
                    <>
                      <p className="text-sm font-semibold truncate">{a.ayar.baslik?.split('\n')[0] || (a.ayar.url && gorselMi(a.ayar.url) ? 'Fotoğraf' : 'Video')}</p>
                      <p className="text-xs text-slate-400 truncate">{!a.ayar.url ? 'Metin kartı · perdede büyük, telefonda okunur' : gorselMi(a.ayar.url) ? 'Perdede büyük gösterilir' : a.ayar.url}</p>
                    </>
                  ) : a.tur === 'oyun' ? (
                    <>
                      <p className="text-sm font-semibold truncate">{OYUNLAR[(a.ayar.oyun ?? 'takim') as OyunAnahtari]?.ad ?? 'Oyun'}</p>
                      <p className="text-xs text-slate-400 truncate">Oyun · sınıf oyunu bu adımda başlar</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold">Yoklama</p>
                      <p className="text-xs text-slate-400">Perdede QR kod ve katılım sayacı</p>
                    </>
                  )}
                </div>
                <div className="flex gap-1">
                  {(a.tur === 'soru' || a.tur === 'fikir' || a.tur === 'oylama' || a.tur === 'video') && (
                    <button className="ikincil-buton !px-2 !py-1" onClick={() => setDuzenlenen(duzenlenen === a.id ? null : a.id)} title="Soruyu, şıkları ve metni düzenle">
                      ✏️ Düzenle
                    </button>
                  )}
                  <button className="ikincil-buton !px-2 !py-1" onClick={() => buraya(a.id)} title="Bu adımın arkasına soru paketi ya da etkinlik ekle">
                    + Ekle
                  </button>
                  <button className="ikincil-buton !px-2 !py-1" onClick={() => tasi(i, i - 1)} disabled={i === 0} aria-label="Yukarı taşı">
                    ↑
                  </button>
                  <button
                    className="ikincil-buton !px-2 !py-1"
                    onClick={() => tasi(i, i + 1)}
                    disabled={i === adimlar.length - 1}
                    aria-label="Aşağı taşı"
                  >
                    ↓
                  </button>
                  <button className="tehlike-buton !px-2 !py-1" onClick={() => sil(a)} aria-label="Adımı sil">
                    ✕
                  </button>
                </div>
                {duzenlenen === a.id && a.ayar.etkinlik && (
                  <KartDuzenle
                    e={a.ayar.etkinlik}
                    sorular={sorular}
                    kaydet={(e) => ayarKaydet(a.id, kartAyari(e, a.ayar.not))}
                    soruKaydet={soruKaydet}
                    soruEkle={async (paket, d) => {
                      const [id] = await sorulariEkle(akis.subject_id, [{ soru: d.soru, dogru: d.dogru, yanlislar: d.yanlislar, ek: {} }], d.sure_sn, paket)
                      setSorular(await sorulariGetir(akis.subject_id))
                      return id
                    }}
                    kapat={() => setDuzenlenen(null)}
                  />
                )}
                {duzenlenen === a.id && !a.ayar.etkinlik && (
                  <AdimDuzenle
                    adim={a}
                    soru={a.question_id ? soruHaritasi.get(a.question_id) : undefined}
                    ayarKaydet={(ayar) => ayarKaydet(a.id, ayar)}
                    soruKaydet={(d) => soruKaydet(a.question_id ?? '', d)}
                    kapat={() => setDuzenlenen(null)}
                  />
                )}
              </li>
              {dersNo > 0 && <DersSonuCizgisi no={dersNo} mesgul={cikisMesgul} geriAl={kopyalanan.includes(a.id) ? () => void cikisiGeriAl(a.id) : undefined} cikisEkle={cikis && !soruAdimiMi(a.tur) ? () => void cikisiKopyala(i + 1) : undefined} />}
              </Fragment>
            )
          })}
        </ol>
        </>
      )}
      {onizleme !== null && (
        <SlaytOnizleme adimlar={adimlar} baslangic={onizleme} belgeler={belgeler} sunumlar={sunumHaritasi} notKaydet={notKaydet} kapat={() => setOnizleme(null)} />
      )}
      {silinen && (
        <div role="status" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 menu-paneli rounded-2xl px-4 py-3 flex items-center gap-4 text-sm" data-denetim="silineni-geri-al">
          <span>{silinen.adimlar.length === 1 ? 'Adım silindi.' : `${silinen.adimlar.length} adım silindi.`}</span>
          <button className="parlak-buton rounded-xl px-4 py-1.5 font-bold" onClick={() => void silineniGeriAl()}>
            ↶ Geri al
          </button>
          <button className="text-slate-300 hover:text-white px-1" aria-label="Kapat" onClick={() => setSilinen(null)}>
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
