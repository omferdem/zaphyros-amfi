import { BitisKapisi } from '../lib/bitisKapisi'
import { useHafifGorunum } from '../lib/hafifGorunum'
import { sahneNotuOku, sahneNotuYaz, type DonusNotu } from '../lib/sahneNotu'
import { BULMACA_ISTEGI, bulmacaAkisiMi, haftaninKelimeleri, izgaraKur, type Izgara } from '../lib/bulmaca'
import { cengelModSuresi, cengelModTakimi, cengelModuMu } from '../lib/cengel'
import { KART_ISTEGI, kartOyunu as kartKipi, kartSorulari } from '../lib/etkinlikKarti'
import { bosBulmacayiSil, bulmacaHazirla, cengelHazirla } from '../lib/bulmacaAc'
import BulmacaPenceresi from '../bilesenler/BulmacaPenceresi'
import EtkinlikKartiSahnesi from '../bilesenler/EtkinlikKartiSahnesi'
import HaftaninPaketleri from '../bilesenler/HaftaninPaketleri'
import BulmacaSahnesi from '../bilesenler/BulmacaSahnesi'
import CengelSahnesi from '../bilesenler/CengelSahnesi'
import { CIKIS_ISTEGI, cikisAkisiMi, type GecenDers } from '../lib/cikisSorusu'
import { cikisHazirla, gecenAkisiMi, gecenDersGetir, gecenHazirla, gecenSil } from '../lib/dersSonu'
import { secenekSor } from '../lib/pencere'
import { CikisSahnesi, GecenDersSahnesi } from '../bilesenler/CikisSahnesi'
import { beceriOyunuMu, hedefBicimiMi } from '../lib/hedef'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import GerideUyarisi from '../bilesenler/GerideUyarisi'
import { geridekiVar } from '../lib/geride'
import { supabase } from '../lib/supabase'
import type { Adim, Ders, DersDurumu, Oturum, PuanSatiri, Sunum } from '../lib/tipler'
import { CIKIS_PENCERESI, bitirOnayi, oturumGetir, oturumYokla, oturumuBitir, oturumuYenidenAc } from '../lib/veri'
import { ilkUygulamaMi, tercihOku, tercihYaz, uygulanacakTercih } from '../lib/dersTercihi'
import { useOneriYaniti } from '../lib/oyunKullanimi'
import Konfeti from '../bilesenler/Konfeti'
import Halka from '../bilesenler/Halka'
import SahneAracCubugu from '../bilesenler/SahneAracCubugu'
import { SURE_OLAYI, sureEzmeAyarla } from '../lib/sureEzme'
import { oyunDuraklat, useSayac } from '../lib/duraklatma'
import { roketKuraliYaz } from '../lib/roket'
import { adimlariGetir, adimlarEkle, akisGetir, akislariGetir, sorulariGetir, sunumlariGetirIdIle } from '../lib/akis'
import { paketAdi, paketleriGrupla } from '../lib/paket'
import { quizOlustur } from '../lib/quiz'
import { DURAK_ISTEGI, DURAK_SURESI, durakAkisiMi, durakHazirla } from '../lib/hizliDurak'
import { useDurakSorulari } from '../lib/useDurakSorulari'
import { adaGoreHafta, kahootAkisAdi, kahootAkisiMi } from '../lib/gecis'
import { bastanAnahtari, hedefAdimAnahtari, kalinanAdim, sonAkisBilgisi } from '../lib/veri'
import { QuizPaneli } from '../bilesenler/PaketGecisi'
import { OyunSihirbazi, type TurIstegi } from '../bilesenler/OyunSihirbazi'
import { Final, Lobi, takimliMi } from '../bilesenler/LobiFinal'
import TepkiKatmani from '../bilesenler/TepkiKatmani'
import Cizim, { type CizimModu } from '../bilesenler/Cizim'
import { adediDegistir, dengeliSec, havuzSirasinaDiz, sonSorulanlar, turuKaydet } from '../lib/soruSec'
import PerdeNotu from '../bilesenler/PerdeNotu'
import { oyunuAc, TAKIM_SECILEBILIR } from '../lib/oyunAc'
import { yarimMi, yarimOku, yarimYaz, type YarimOyun } from '../lib/oyunDevam'
import { adimTusu, yazidaMi } from '../lib/tuslar'
import { zorlukBekleyenAl, zorlukBekleyenAyarla, zorlukOku, zorlukYaz, hizBekleyenAl, hizBekleyenAyarla, onerilenHiz, type Hiz } from '../lib/zorluk'
import { BULMACA_BOLUMU, GIZLI_KOD_ONEKI, oturumEtkinlikMi } from '../lib/etkinlik'
import GirisEkrani, { Katilanlar } from '../bilesenler/GirisEkrani'
import YorumBandi, { yorumYayinla } from '../bilesenler/YorumBandi'
import { sinifYorumlari } from '../lib/yorum'
import OyunProvasi from '../bilesenler/OyunProvasi'
import Rehber from '../bilesenler/Rehber'
import BaglantiUyarisi from '../bilesenler/BaglantiUyarisi'
import HocaToast from '../bilesenler/HocaToast'
import { toastGoster } from '../lib/hocaToast'
import { useSoruSesi } from '../lib/ses'
import { useVarlikSayisi } from '../lib/varlik'
import { OYUNLAR, type OyunAnahtari, OYUN_OLAYI } from '../lib/oyun'
import { dersEtiketi, kisaAd, oturumAdi } from '../lib/bicim'
import { SlaytCizimi, usePdfBelgeleri } from '../bilesenler/Slayt'
import { SIKLAR } from '../lib/yarisma'
import { KelimeBulutu, OylamaSonucu, VideoOynatici, useKalanSaniye } from '../bilesenler/Etkinlik'
import { DizilimBasariSahnesi, PinSahneGorunumu } from '../bilesenler/GelismisEtkinlik'
import { VARSAYILAN_PIN, gelismisKip } from '../lib/etkinlikTurleri'
import AkranKarsilastirma from '../bilesenler/AkranKarsilastirma'
import { dagilimHesapla } from '../lib/akranTartismasi'
import { yayinGonder } from '../lib/yayin'
import SinifPaneli, { useSinifDurumu } from '../bilesenler/SinifPaneli'
import TakimPaneli from '../bilesenler/TakimPaneli'
import HocaYarisiPaneli from '../bilesenler/HocaYarisiPaneli'
import MerdivenPaneli from '../bilesenler/MerdivenPaneli'
import ZombiPaneli from '../bilesenler/ZombiPaneli'
import { ArenaPaneli, EjderhaPaneli, HedefPaneli, KalePaneli, KavgaPaneli, KulePaneli, NisanPaneli, OrmanPaneli, RoketPaneli } from '../bilesenler/GrafikOyunlari'
import OyunSahnesi from '../bilesenler/OyunSahnesi'
import OyunOnizleme from '../bilesenler/OyunOnizleme'
import { AltSerit, AracSeridi, ARAC_YUKSEKLIK, KodSerit } from '../bilesenler/PerdeKabugu'
import { KATMAN, KATMAN_SINIFI, SERIT_SINIFI, useSahne, useUstKatman } from '../lib/katmanlar'
import { MOD_METINLERI, useYoklamaOzeti } from '../lib/oturumBaglami'
import { oku, sakla } from '../lib/cihaz'
import EnerjiPaneli from '../bilesenler/EnerjiPaneli'
import { bildir, onayla } from '../lib/pencere'
import UiGorsel from '../bilesenler/UiGorsel'
import { RozetSeridi } from '../bilesenler/Rozetler'
import { kisaAdres, kokAdres } from '../lib/adres'
import SiganMetin from '../bilesenler/SiganMetin'
import SahneKadro from '../bilesenler/SahneKadro'
import { seritGorunsunMu, seritTercihiOku, seritTercihiYaz, type SeritTercihi } from '../lib/kadroKurali'
import { DURUM_OLAYI, PERDE_OLAYI, yanitGecerli } from '../lib/oturumYazimi'
import { tazeleGonder, tazeleKonusu, useTazele, useTazeleKanali } from '../lib/tazele'
import { useNabiz } from '../lib/nabiz'
import { useDokunus } from '../lib/dokunus'
import { kalanDakika, useDakikaSaati } from '../lib/dersBitisi'
import { useDersDuyurusu, useKumandaEsi } from '../lib/kumandaEsi'
import { useKopruBilgisayar, type PerdeDurumu, type PerdeIsi } from '../lib/kopru'
import { dersAc, dersleriOku } from '../lib/kopruIsleri'
import { girisDenemeleri, ogrenciEkle } from '../lib/ogrenciEkle'
import { videoKomutu, youtubeGomme } from '../lib/video'
import OgrenciEkle from '../bilesenler/OgrenciEkle'
import { useEkranUyanik } from '../lib/ekranUyanik'

/** Telefon kumandasının bıraktığı istek (veritabanında sessions.kumanda_istek). */
interface KumandaIstegi {
  tur: 'kahoot' | 'quiz' | 'quiz_bitir' | 'derse_don'
  paket: string
  mod: string
  sure: number
  /** Oynanacak soru sayısı (kumandadan; boşsa 20) */
  adet?: number
  /** Oyun zorluğu (kolay, orta, zor) */
  zorluk?: string
  /** Ejderha nişanı ve roket turbosu hızı (yavas, normal, hizli); boşsa zorluğa göre önerilir */
  hiz?: string
  /** Etkinlik alanından: oyun hemen başlamaz, önce lobi (kod, katılan sayısı, ▶ Başlat) açılır */
  lobi?: boolean
  /** Çengel bulmacada takım sayısı (0 ya da boşsa bireysel) */
  grup?: number
  t: number
}

interface Gelen {
  student_id: string
  zaman: string
  ad: string
}

/** Öğrencinin QR'dan açacağı adres. */
function katilimAdresi(oturumId: string, token: string): string {
  return `${kokAdres()}#/katil?s=${oturumId}&t=${token}`
}

/** Karekodun taşıdığı giriş adresi: kodu önceden doldurur, yoklama bileti içermez. */
function girisAdresi(kod: string): string {
  return `${kokAdres()}#/katil?kod=${kod}`
}

function kodBicimle(kod: string): string {
  return `${kod.slice(0, 3)} ${kod.slice(3)}`
}

/** Ders kodu (geç gelenler için): sabittir; projeksiyonsuz derste dakikada bir değişir. */
function useDersKodu(oturumId: string, etkin: boolean) {
  const [kod, setKod] = useState<string | null>(null)
  useEffect(() => {
    if (!etkin) {
      setKod(null)
      return
    }
    let iptal = false
    let zamanlayici: ReturnType<typeof setTimeout>
    async function yenile() {
      const { data, error } = await supabase.rpc('ders_kodu', { p_session: oturumId })
      if (iptal) return
      if (error || !data) {
        zamanlayici = setTimeout(yenile, 5000)
        return
      }
      const d = data as { kod: string; kalan_ms: number }
      setKod(d.kod)
      zamanlayici = setTimeout(yenile, Math.max(500, d.kalan_ms + 300))
    }
    yenile()
    return () => {
      iptal = true
      clearTimeout(zamanlayici)
    }
  }, [oturumId, etkin])
  return kod
}

export default function Sahne() {
  const { oturumId = '' } = useParams()
  const gezin = useNavigate()
  const [aramaParametreleri, setAramaParametreleri] = useSearchParams()
  const etkinlikKimligi = aramaParametreleri.get('etkinlik')
  // Canlı prova çerçevesi: karekod ve ders kodu gösterilmez, üstte "PROVA" bandı ve Sıfırla durur
  const [provaMi] = useState(() => aramaParametreleri.get('prova') === '1')
  // Ders provası: oturum gizli prova dersindedir, sorular ve paketler akışın kendi içeriğinden okunur
  const [provaIcerigi] = useState(() => (provaMi ? aramaParametreleri.get('icerik') : null))
  const etkinlikBasladi = useRef(false)
  const [quizLobi, setQuizLobi] = useState<KumandaIstegi | null>(null)
  const [etkinlikHazirlaniyor, setEtkinlikHazirlaniyor] = useState(!!aramaParametreleri.get('etkinlik'))
  const [oturum, setOturum] = useState<(Oturum & { courses: Ders }) | null | undefined>(undefined)
  // Ders sürerken ekran uykuya geçmesin (kumandadan yönetilirken bilgisayara dokunulmaz)
  useEkranUyanik(!!oturum && !oturum.bitti)
  const [mevcut, setMevcut] = useState(0)
  const [gelenler, setGelenler] = useState<Gelen[]>([])
  // Kalabalık sınıfta (60+) ya da ekran takılınca ağır efektler kapanır
  useHafifGorunum(gelenler.length, true)
  const [adimlar, setAdimlar] = useState<Adim[]>([])
  const [akislar, setAkislar] = useState<{ id: string; ad: string }[]>([])
  const [sunumlar, setSunumlar] = useState<Map<string, Sunum>>(new Map())
  const [mevcutGoster, setMevcutGoster] = useState(true)
  const [kodGoster, setKodGoster] = useState(true)
  // Sade görünüm (S tuşu ya da ⋯ menüsü): enerji paneli, alt öğrenci şeridi ve kod şeridi kapanır (hata bildirimleri açık kalır); yalnız oyun alanı ve araç çubuğu kalır
  const [sade, setSade] = useState(false)
  // Telefondan ders: slayt tam ekranı adımlar arasında hatırlanır (araya soru girip slayta dönünce yine tam ekran)
  const [slaytTam, setSlaytTam] = useState(false)
  const slaytTamAyarla = useCallback((a: boolean) => {
    setSlaytTam(a)
    if (a) void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {})
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  }, [])
  useEffect(() => {
    // Telefonun geri tuşu tarayıcının tam ekranından çıkarır
    const degisti = () => !document.fullscreenElement && setSlaytTam(false)
    document.addEventListener('fullscreenchange', degisti)
    return () => document.removeEventListener('fullscreenchange', degisti)
  }, [])
  // Sınıf nabzı: açık soruda cevap veren / çevrimiçi sayısı araç çubuğunda küçük bir çubukla görünür (SoruSahnesi bildirir)
  const [nabiz, setNabiz] = useState<{ cevap: number; cevrimici: number } | null>(null)
  const [kumandaAcik, setKumandaAcik] = useState(false)
  const [puanAcik, setPuanAcik] = useState(false)
  const [kahootSecimi, setZapootSecimi] = useState(false)
  const [oyunSecimi, setOyunSecimi] = useState(false)
  const [kartOyunu, setKartOyunu] = useState<OyunAnahtari | null>(null)
  const [lobi, setLobi] = useState<{ ad: string; mod: OyunAnahtari | null; sayi: number; sureDk: number | null; ilk: string | null; secim: { akis: string; tur: string; adimlar: string[]; sorular: { id: string }[]; havuz: { id: string }[] } | null } | null>(null)
  const [finalAcik, setFinalAcik] = useState(false)
  // Üstte açık olan tam ekran sahne (oyun, pencere, lobi, final): alttaki ders ekranı gizlenir ve ilerlemez
  const ustKatman = useUstKatman()
  const [cizimModu, setCizimModu] = useState<CizimModu>('kapali')
  const [notAcik, setNotAcik] = useState(false)
  const [tepkiAcik, setTepkiDurum] = useState(() => {
    try {
      return localStorage.getItem('amfi_tepki') !== '0'
    } catch {
      return true
    }
  })
  function tepkiAyarla(a: boolean) {
    setTepkiDurum(a)
    try {
      localStorage.setItem('amfi_tepki', a ? '1' : '0')
    } catch {
      /* önemsiz */
    }
  }
  const [, setTurModu] = useState<OyunAnahtari | null>(null)
  const [turTakimli, setTurTakimli] = useState(false)
  const [turBitis, setTurBitis] = useState<number | null>(null)
  const [provaAcik, setProvaAcik] = useState(false)
  const [rehberAcik, setRehberAcik] = useState(false)
  const telefonSayisi = useRef<number | null>(null)
  const cevrimici = useVarlikSayisi(oturumId, true, telefonSayisi)
  const [otoGec, setOtoGecDurum] = useState(() => {
    try {
      return localStorage.getItem('amfi_oto_gec') !== '0'
    } catch {
      return true
    }
  })
  function otoGecAyarla(a: boolean) {
    setOtoGecDurum(a)
    try {
      localStorage.setItem('amfi_oto_gec', a ? '1' : '0')
    } catch {
      /* önemsiz */
    }
  }
  // Zapoot ve oyunlarda sonuç birkaç saniye göründükten sonra sonraki soruya kendiliğinden geçilir
  const [otoIleri, setOtoIleriDurum] = useState(() => {
    try {
      return localStorage.getItem('amfi_oto_ileri') !== '0'
    } catch {
      return true
    }
  })
  function otoIleriAyarla(a: boolean) {
    setOtoIleriDurum(a)
    try {
      localStorage.setItem('amfi_oto_ileri', a ? '1' : '0')
    } catch {
      /* önemsiz */
    }
  }
  // Bu bilgisayarda hatırlanan süre ve ekran görüntüsü ayarı, ders perdede ilk açıldığında bir kez uygulanır
  const oturumHazir = !!oturum && oturum.id === oturumId && !oturum.bitti
  useEffect(() => {
    if (!oturumHazir || !oturum || provaMi || !ilkUygulamaMi(oturumId)) return
    const u = uygulanacakTercih(tercihOku(), oturum)
    if (u.ekranGoruntusu === false)
      void supabase
        .from('sessions')
        .update({ ekran_goruntusu: false })
        .eq('id', oturumId)
        .then(({ error }) => !error && setOturum((o) => (o ? { ...o, ekran_goruntusu: false } : o)))
    const sn = u.sure
    if (sn) void sureEzmeAyarla(oturumId, sn, false).then((tamam) => tamam && setOturum((o) => (o ? { ...o, sure_ezme: sn } : o)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oturumHazir, oturumId])
  const [devam, setDevam] = useState<{ akis: string; baslangic: string | null; metin: string } | null>(null)
  // Akış seçilmemişse bu şubede en son kalınan akış önerilir
  const [sonAkis, setSonAkis] = useState<{ akisId: string; ad: string; sira: number; toplam: number } | null>(null)
  const dersKimligi = oturum?.course_id
  const akissizMi = oturum ? !oturum.lesson_id : false
  useEffect(() => {
    if (!dersKimligi || !akissizMi) {
      setSonAkis(null)
      return
    }
    sonAkisBilgisi(dersKimligi)
      .then(setSonAkis)
      .catch(() => setSonAkis(null))
  }, [dersKimligi, akissizMi])
  const [quizAcik, setQuizAcik] = useState(false)
  const [bulmacaAcik, setBulmacaAcik] = useState(false)
  // Bu derste başlatılan etkinlik kartları: "ileri" oynanmış kartta sonraki adıma geçer, oynanmamışta kartı başlatır
  const kartKaydi = `amfi_kart_${oturumId}`
  const [oynanan, setOynanan] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(kartKaydi) ?? '[]') as string[]
    } catch {
      return []
    }
  })
  const [kartMesgul, setKartMesgul] = useState(false)
  const [paketKartiKapali, setPaketKartiKapali] = useState(false)
  // Ders başladıktan sonra karekod kendiliğinden çıkmaz; hoca ⋯ menüsünden ya da şeritten "karekodu göster" der
  const [yoklamaKatmani, setYoklamaKatmani] = useState(false)
  const [quizBitirSinyali, setQuizBitirSinyali] = useState(0)
  // Telefon kumandasından gelen istek (Zapoot, quiz, derse dön) bu işleyiciyle uygulanır; sahne açıkken hoca girişi burada vardır
  const istekIsleyici = useRef<(i: KumandaIstegi) => void>(() => {})
  const sonIstek = useRef(0)
  /** Ekranda aynı anda tek panel açık kalır: biri açılırken öbürleri kapanır. */
  function tekAc(hangisi: 'kahoot' | 'oyun' | 'quiz' | 'bulmaca' | 'puan' | 'kumanda' | 'prova' | 'rehber' | null) {
    setZapootSecimi(hangisi === 'kahoot')
    setOyunSecimi(hangisi === 'oyun')
    setQuizAcik(hangisi === 'quiz')
    setBulmacaAcik(hangisi === 'bulmaca')
    setPuanAcik(hangisi === 'puan')
    setKumandaAcik(hangisi === 'kumanda')
    setProvaAcik(hangisi === 'prova')
    setRehberAcik(hangisi === 'rehber')
  }
  const [kahootAkisi, setZapootAkisi] = useState<{ id: string; ad: string } | null>(null)
  // Zapoot'ta seçilen perde oyunu (zombi, roket...). Seçiliyken sahne o oyunda kilitli kalır; sorular telefonlarda, perdede oyun görünür.
  const GRAFIK_OYUNLAR = ['zombi', 'roket', 'ejderha', 'arena', 'kule', 'kale', 'orman', 'halat', 'merdiven', 'hoca', 'okculuk', 'dart', 'nisan', 'kavga']
  const oyunKaydi = `amfi_zapoot_oyun_${oturumId}`
  const [zapootOyunu, setZapootOyunu] = useState<OyunAnahtari | null>(() => {
    try {
      const k = localStorage.getItem(oyunKaydi)
      return k && GRAFIK_OYUNLAR.includes(k) ? (k as OyunAnahtari) : null
    } catch {
      return null
    }
  })
  // Hızlı durak da gizli bir akışta açılır ama oyun değildir: oyun panelleri, podyum ve yarım oyun kaydı onu ilgilendirmez
  // Çıkış sorusu ve "Geçen ders" aynı yöntemi kullanır: gizli tek adım, sonra kalınan yere dönüş
  const cikista = cikisAkisiMi(kahootAkisi?.ad)
  const gecende = gecenAkisiMi(kahootAkisi?.ad)
  // Kare bulmaca da ara akıştır ama birden çok adımı vardır: kelime başına bir adım
  const bulmacada = bulmacaAkisiMi(kahootAkisi?.ad)
  const durakta = cikista || gecende || durakAkisiMi(kahootAkisi?.ad)
  const oyunAkisi = durakta ? null : kahootAkisi
  const oyunKilitli = !!oyunAkisi && zapootOyunu !== null
  // Alt öğrenci şeridi tercihi (oto: sahnenin kendi öğrenci satırı varsa şerit çıkmaz)
  const [seritTercihi, setSeritTercihi] = useState<SeritTercihi>(seritTercihiOku)
  const seritVar = !sade && seritGorunsunMu(zapootOyunu, seritTercihi)
  // Final açılınca ve kapanınca telefonlara haber verilir (herkese açık Broadcast kanalı, HTTP ile; telefon kendi sonucunu RPC ile çeker)
  const ilkFinal = useRef(true)
  useEffect(() => {
    if (ilkFinal.current) {
      ilkFinal.current = false
      if (!finalAcik) return
    }
    const kanal = supabase.channel(`final:${oturumId}`, { config: { broadcast: { self: false } } })
    void kanal.httpSend(finalAcik ? 'final' : 'kapat', { t: Date.now() }).catch(() => {})
  }, [finalAcik, oturumId])
  // Duraklatma (0084): süreli oyunun sayacı da duraklama kadar ileri alınır
  const durakladi = !!oturum?.duraklatildi
  const duraklamaAni = useRef<number | null>(null)
  useEffect(() => {
    if (durakladi) duraklamaAni.current ??= Date.now()
    else if (duraklamaAni.current !== null) {
      const gecen = Date.now() - duraklamaAni.current
      duraklamaAni.current = null
      setTurBitis((b) => (b === null ? null : b + gecen))
    }
  }, [durakladi])
  const duraklatRef = useRef<() => void>(() => {})
  const durakRef = useRef<() => void>(() => {})
  duraklatRef.current = () => {
    if (!oturum || oturum.bitti || (!oturum.duraklatildi && !oturum.soru_durum)) return
    const dur = !oturum.duraklatildi
    const yaz = (v: string | null) => setOturum((o) => (o ? { ...o, duraklatildi: v } : o))
    const eski = oturum.duraklatildi ?? null
    yaz(dur ? new Date().toISOString() : null)
    void oyunDuraklat(oturumId, dur).then((tamam) => {
      if (tamam) return
      yaz(eski)
      void bildir(dur ? 'Duraklatılamadı. Bağlantını kontrol edip tekrar dene.' : 'Devam edilemedi. Bağlantını kontrol edip tekrar dene.')
    })
  }
  const duraklatDegistir = useCallback(() => duraklatRef.current(), [])
  // Süreli oyun: süre dolunca o anki soru bitince (sonuç açılınca) final açılır
  useEffect(() => {
    if (!turBitis || durakladi) return
    const t = setInterval(() => {
      if (Date.now() >= turBitis && oturum?.soru_durum === 'sonuc') {
        setTurBitis(null)
        setFinalAcik(true)
      }
    }, 1500)
    return () => clearInterval(t)
  }, [turBitis, oturum?.soru_durum, durakladi])
  useEffect(() => {
    document.body.classList.toggle('oyun-kilitli', oyunKilitli)
    return () => document.body.classList.remove('oyun-kilitli')
  }, [oyunKilitli])

  const acik = !!oturum && oturum.yoklama_acik && !oturum.bitti
  const kod = useDersKodu(oturumId, !!oturum && !oturum.bitti)
  const [yoklamaOzeti, kodYoklamaAyarla] = useYoklamaOzeti(oturumId, null, oturum?.tur === 'ders' && !oturum.bitti)
  const sinif = useSinifDurumu(oturumId, null, !!oturum && !oturum.bitti, true, oturum?.aktif_adim ?? null)

  // Oturum, sınıf mevcudu ve akış
  useEffect(() => {
    oturumGetir(oturumId)
      .then(async (o) => {
        setOturum(o)
        if (!o) return
        const { count } = await supabase
          .from('students')
          .select('id', { count: 'exact', head: true })
          .eq('course_id', o.course_id)
        setMevcut(count ?? 0)
      })
      .catch(() => setOturum(null))
  }, [oturumId])

  const akisId = oturum?.lesson_id ?? null
  // Zapoot geçişi sırasında oturum gizli (⚡) bir akışta olur; adı alınır ki araç çubuğu "Derse dön" gösterebilsin.
  useEffect(() => {
    if (!akisId) {
      setZapootAkisi(null)
      return
    }
    akisGetir(akisId)
      .then((a) => setZapootAkisi(a && kahootAkisiMi(a.ad) ? { id: a.id, ad: a.ad } : null))
      .catch(() => setZapootAkisi(null))
  }, [akisId])
  const icerikId = provaIcerigi ?? oturum?.courses.subject_id
  useEffect(() => {
    if (!icerikId) return
    akislariGetir(icerikId)
      .then((a) => setAkislar(a.map((x) => ({ id: x.id, ad: x.ad }))))
      .catch(() => setAkislar([]))
  }, [icerikId])
  const aktifTur = oturum?.aktif_tur ?? null
  // Oyun sonu podyumu açıkken sayfa yenilenirse podyum geri gelir (hoca kapatınca unutulur)
  const finalAnahtari = aktifTur ? `zapedu_final_${aktifTur}` : null
  // Oyun bitişi birkaç yerden haber verilir (son soru, erken bitiş, süre): hepsi tek kapıdan geçer, her oyun için en çok bir kez
  const bitisKapisi = useRef<BitisKapisi | null>(null)
  bitisKapisi.current ??= new BitisKapisi(localStorage, () => setFinalAcik(true))
  useEffect(() => {
    if (finalAnahtari && bitisKapisi.current?.acikMi(finalAnahtari)) setFinalAcik(true)
  }, [finalAnahtari])
  // Final elle (Bitir düğmesi) açılsa da yenilemede geri gelsin: açık olduğu kaydedilir
  useEffect(() => {
    if (!finalAnahtari || !finalAcik) return
    try {
      localStorage.setItem(finalAnahtari, '1')
      localStorage.setItem(`${finalAnahtari}_acildi`, '1')
    } catch {
      /* önemsiz */
    }
  }, [finalAnahtari, finalAcik])
  // Aynı bilgi oturuma da yazılır: sayfa başka cihazda ya da yeni sekmede açılınca podyum ve dönüş noktası geri gelir
  const aktifTurRef = useRef(aktifTur)
  aktifTurRef.current = aktifTur
  const notDonus = useRef<DonusNotu | null>(null)
  const notFinal = useRef<string | null>(null)
  const sonYazilanFinal = useRef<string | null>(null)
  useEffect(() => {
    let iptal = false
    void sahneNotuOku(oturumId).then((n) => {
      if (iptal) return
      notDonus.current = n.donus ?? null
      notFinal.current = n.final ?? null
      // Not okunduğunda oyun zaten açıksa ve bu cihazda podyum kaydı yoksa podyum açılır
      const tur = aktifTurRef.current
      if (tur && n.final === tur && !localStorage.getItem(`zapedu_final_${tur}_acildi`)) setFinalAcik(true)
    })
    return () => {
      iptal = true
    }
  }, [oturumId])
  useEffect(() => {
    if (!aktifTur) return
    // Yerelde kayıt yok ama oturumdaki not "bu oyunun podyumu açık" diyorsa (başka cihaz) podyum açılır
    if (notFinal.current === aktifTur && finalAnahtari && !localStorage.getItem(`${finalAnahtari}_acildi`)) setFinalAcik(true)
  }, [aktifTur, finalAnahtari])
  useEffect(() => {
    const yazilacak = finalAcik ? aktifTur : null
    if (sonYazilanFinal.current === yazilacak) return
    sonYazilanFinal.current = yazilacak
    void sahneNotuYaz(oturumId, { final: yazilacak })
  }, [finalAcik, aktifTur, oturumId])
  const finalAnahtariRef = useRef(finalAnahtari)
  finalAnahtariRef.current = finalAnahtari
  const otoFinal = useCallback(() => bitisKapisi.current?.hemenAc(finalAnahtariRef.current), [])
  useEffect(() => () => bitisKapisi.current?.temizle(), [])
  useEffect(() => {
    if (!akisId) {
      setAdimlar([])
      return
    }
    adimlariGetir(akisId)
      .then(async (a) => {
        setAdimlar(a.filter((x) => (x.tur_id ?? null) === aktifTur))
        const idler = [...new Set(a.flatMap((x) => (x.presentation_id ? [x.presentation_id] : [])))]
        const s = await sunumlariGetirIdIle(idler)
        setSunumlar(new Map(s.map((x) => [x.id, x])))
      })
      .catch(() => setAdimlar([]))
  }, [akisId, aktifTur])

  const { belgeler } = usePdfBelgeleri(icerikId, [...sunumlar.keys()])

  // Gelenler listesi: ilk yüklemede ve her yeni kayıtta yeniden çekilir.
  const etkinlikOturumu = oturum?.tur === 'etkinlik'
  const dersKimligiRef = useRef<string | null>(null)
  dersKimligiRef.current = oturum?.course_id ?? null
  const gelenleriYukle = useCallback(async () => {
    // Etkinlikte yoklama yoktur: katılanlar takma adlarıyla listelenir
    if (etkinlikOturumu) {
      const { data } = await supabase.from('session_players').select('cihaz_id, takma_ad').eq('session_id', oturumId).limit(1000)
      if (data) setGelenler((data as { cihaz_id: string; takma_ad: string }[]).map((r) => ({ student_id: r.cihaz_id, zaman: '', ad: r.takma_ad })))
      return
    }
    const { data } = await supabase
      .from('attendance')
      .select('student_id, zaman, students(ad_soyad)')
      .eq('session_id', oturumId)
      .order('zaman', { ascending: false })
      .limit(1000)
    if (!data) return
    // Sınıf listesi ders açıkken değişebilir; mevcut da yenilenir
    const ders = dersKimligiRef.current
    if (ders)
      void supabase
        .from('students')
        .select('id', { count: 'exact', head: true })
        .eq('course_id', ders)
        .then(({ count }) => count !== null && setMevcut(count))
    setGelenler(
      (data as unknown as { student_id: string; zaman: string; students: { ad_soyad: string } | null }[]).map((r) => ({
        student_id: r.student_id,
        zaman: r.zaman,
        ad: kisaAd(r.students?.ad_soyad ?? ''),
      })),
    )
  }, [oturumId, etkinlikOturumu])

  // Takma adlar yayın kanalına bağlı değildir; etkinlik açıkken 2,5 saniyede bir sorulur
  useEffect(() => {
    if (!etkinlikOturumu || oturum?.bitti) return
    const t = setInterval(() => void gelenleriYukle(), 2500)
    return () => clearInterval(t)
  }, [etkinlikOturumu, oturum?.bitti, gelenleriYukle])

  // Yoklamasız derste de lobide katılanlar takma adlarıyla görünür (numarayla ya da kodla girenler); yoklama sayımına karışmaz
  const [lobiOyunculari, setLobiOyunculari] = useState<string[]>([])
  const lobiAcik = !!lobi || !!quizLobi
  useEffect(() => {
    if (!lobiAcik || etkinlikOturumu || oturum?.bitti) return
    const cek = () =>
      void supabase
        .from('session_players')
        .select('takma_ad')
        .eq('session_id', oturumId)
        .limit(1000)
        .then(({ data }) => {
          const l = ((data ?? []) as { takma_ad: string }[]).map((r) => r.takma_ad)
          setLobiOyunculari((e) => (e.join('|') === l.join('|') ? e : l))
        })
    cek()
    const t = setInterval(cek, 3000)
    return () => clearInterval(t)
  }, [lobiAcik, etkinlikOturumu, oturum?.bitti, oturumId])
  const lobiAdlari = useMemo(() => {
    const adlar = gelenler.map((g) => g.ad).filter(Boolean)
    if (etkinlikOturumu) return adlar
    const goruldu = new Set(adlar.map((a) => a.toLocaleLowerCase('tr')))
    return [...adlar, ...lobiOyunculari.filter((a) => !goruldu.has(a.toLocaleLowerCase('tr')))]
  }, [gelenler, lobiOyunculari, etkinlikOturumu])

  const bekleyen = useRef<ReturnType<typeof setTimeout> | null>(null)
  const yoklamaAcikRef = useRef(false)
  yoklamaAcikRef.current = !!oturum?.yoklama_acik
  useEffect(() => {
    if (oturum?.yoklama_acik) void gelenleriYukle()
  }, [oturum?.yoklama_acik, gelenleriYukle])
  useEffect(() => {
    gelenleriYukle()
    const tetikle = () => {
      if (bekleyen.current) return
      bekleyen.current = setTimeout(() => {
        bekleyen.current = null
        gelenleriYukle()
      }, 400)
    }
    // Veritabanını canlı dinlemek sunucuyu en çok yoran işti (1 Aralık 2026 kilitlenmesi). Perde tek bir sayfadır:
    // oturum satırını 2 saniyede bir, gelenleri 6 saniyede bir sorar; kumanda ayrıca "hemen bak" haberi yollar.
    let iptal = false
    let zamanlayici: ReturnType<typeof setTimeout>
    // İlk yanıttaki istek geçmişte kalmıştır, yeniden uygulanmaz
    let sonIstek: number | null = null
    async function yokla() {
      clearTimeout(zamanlayici)
      const basladi = Date.now()
      const o = await oturumYokla(oturumId).catch(() => null)
      if (iptal) return
      if (o && yanitGecerli(basladi)) {
        const { kumanda_istek: ham, ...alanlar } = o
        const istek = ham as KumandaIstegi | null | undefined
        setOturum((e) => {
          if (!e) return e
          const degisti = (Object.keys(alanlar) as (keyof typeof alanlar)[]).some((k) => alanlar[k] !== e[k as keyof typeof e])
          return degisti ? { ...e, ...(alanlar as Partial<typeof e>) } : e
        })
        const t = istek?.t ?? 0
        if (sonIstek !== null && istek && t !== sonIstek) istekIsleyici.current(istek)
        sonIstek = t
      }
      clearTimeout(zamanlayici)
      zamanlayici = setTimeout(() => void yokla(), 2000)
    }
    void yokla()
    const hemen = () => void yokla()
    window.addEventListener(PERDE_OLAYI, hemen)
    // Yoklama kapalıyken liste pek değişmez: 30 saniyede bir yeter (açılınca aşağıdaki etki hemen sorar)
    let tik = 0
    const gelen = setInterval(() => {
      tik++
      if (!document.hidden && (yoklamaAcikRef.current || tik % 5 === 0)) tetikle()
    }, 6000)
    return () => {
      iptal = true
      clearTimeout(zamanlayici)
      clearInterval(gelen)
      window.removeEventListener(PERDE_OLAYI, hemen)
      if (bekleyen.current) clearTimeout(bekleyen.current)
    }
  }, [oturumId, gelenleriYukle])

  // Kumandadan "hemen bak" haberi gelince oturum satırı beklemeden sorulur
  useTazeleKanali(oturumId)
  useNabiz(oturumId, 'perde', !!oturum && !oturum.bitti, oturum?.basladi ?? null, telefonSayisi)
  // Panelden eşleşmiş telefon varsa kumanda onda kendiliğinden açılır
  const esTelefon = useDersDuyurusu(oturumId, !!oturum && !oturum.bitti && !provaMi)
  useTazele('perde', () => window.dispatchEvent(new Event(PERDE_OLAYI)), 0)
  // Soru ya da adım değişince oyun sahneleri kendi verisini hemen yeniler
  useEffect(() => {
    window.dispatchEvent(new Event(DURUM_OLAYI))
  }, [oturum?.aktif_adim, oturum?.soru_durum])

  const aktifSira = useMemo(() => adimlar.findIndex((a) => a.id === oturum?.aktif_adim), [adimlar, oturum?.aktif_adim])
  const aktif = aktifSira >= 0 ? adimlar[aktifSira] : null
  const slaytGorunumu = aktif?.tur === 'slayt'

  // Ağ koparsa son adım değişikliği bekletilir; bağlantı gelince ya da 8 saniyede bir sunucuya yazılır (telefonlar sonunda yetişir)
  const bekleyenAdim = useRef<string | null>(null)
  useEffect(() => {
    const dene = async () => {
      const id = bekleyenAdim.current
      if (!id) return
      const { error } = await supabase.from('sessions').update({ aktif_adim: id }).eq('id', oturumId)
      if (!error && bekleyenAdim.current === id) bekleyenAdim.current = null
    }
    const t = setInterval(() => void dene(), 8000)
    window.addEventListener('online', dene)
    return () => {
      clearInterval(t)
      window.removeEventListener('online', dene)
    }
  }, [oturumId])
  const git = useCallback(
    async (adim: Adim | undefined) => {
      if (!adim) return
      setOturum((o) => (o ? { ...o, aktif_adim: adim.id } : o))
      bekleyenAdim.current = adim.id
      // Sunucu yoğunsa birkaç kez denenir; sessizce kalırsa perde ileri gider ama telefonlar eski soruda kalırdı
      for (const bekleme of [0, 1500, 3000]) {
        await new Promise((r) => setTimeout(r, bekleme))
        const { error } = await supabase.from('sessions').update({ aktif_adim: adim.id }).eq('id', oturumId)
        if (!error) {
          if (bekleyenAdim.current === adim.id) bekleyenAdim.current = null
          return
        }
      }
      void bildir('Soru telefonlara hemen gönderilemedi. Bağlantı gelince kendiliğinden yeniden denenecek; perde şimdilik bu adımda.')
    },
    [oturumId],
  )
  // Yoklama ekranında "ileri" (ok tuşu, sunum kumandası) ilk adıma değil, derste kalınan yere götürür
  const yoklamadanGec = useRef<(() => void) | null>(null)
  // Hızlı durakta "ileri" ve "geri" slayta döndürür; önceki durağın sorusuna gidilmez
  const kartIleri = useRef<() => boolean>(() => false)
  const durakDonRef = useRef<() => Promise<void>>(async () => {})
  const durakDonus = useCallback(() => void durakDonRef.current(), [])
  // Bulmacanın sonu: derste kalınan yere, tek başına açılan bulmaca etkinliğinde bitişe gider
  const bulmacaSonuRef = useRef<() => void>(() => {})
  const bulmacaSonu = useCallback(() => bulmacaSonuRef.current(), [])
  // Bulmacada "ileri": açık kelime tamamlanır, sonra sıradaki kelime gelir, son kelimeden sonra derse dönülür
  const kelimeyiAc = useCallback(async () => {
    setOturum((o) => (o ? { ...o, soru_durum: 'sonuc' } : o))
    const { error } = await supabase.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', oturumId)
    if (error) toastGoster('Kelime telefonlarda kapatılamadı. Bağlantını kontrol et', 'hata')
  }, [oturumId])
  const soruAcikMi = oturum?.soru_durum === 'acik'
  const bulmacaIleri = useCallback(() => {
    if (soruAcikMi) return void kelimeyiAc()
    const sonraki = adimlar[aktifSira + 1]
    if (!sonraki) return bulmacaSonu()
    setOturum((o) => (o ? { ...o, soru_durum: 'acik' } : o))
    void git(sonraki)
  }, [soruAcikMi, kelimeyiAc, adimlar, aktifSira, bulmacaSonu, git])
  const cengelde = bulmacada && !!aktif?.ayar.cengel
  const ileri = useCallback(() => (cikista ? undefined : bulmacada ? (cengelde ? undefined : bulmacaIleri()) : durakta ? durakDonus() : aktifSira < 0 && yoklamadanGec.current ? yoklamadanGec.current() : kartIleri.current() ? undefined : git(adimlar[aktifSira + 1])), [git, adimlar, aktifSira, cikista, bulmacada, cengelde, bulmacaIleri, durakta, durakDonus])
  const geri = useCallback(() => (bulmacada ? undefined : durakta ? durakDonus() : git(adimlar[aktifSira - 1])), [git, adimlar, aktifSira, bulmacada, durakta, durakDonus])

  // Klavye ve sunum kumandası (clicker): sağ ok, PageDown, boşluk ileri; sol ok, PageUp geri.
  // Oyun lobisinde ve podyumda adım değişmez: "ileri" oyundan atıp ders akışına geçirmesin.
  const tusKapali = !!lobi || finalAcik
  useEffect(() => {
    function tus(e: KeyboardEvent) {
      if (yazidaMi(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      const yon = adimTusu(e)
      if (yon) {
        if (tusKapali) return
        e.preventDefault()
        void (yon === 'ileri' ? ileri() : geri())
      } else if (e.key === 'p' || e.key === 'P') {
        if (!tusKapali) duraklatRef.current()
      } else if (e.key === 'd' || e.key === 'D') {
        if (!tusKapali) durakRef.current()
      } else if (e.key === 'k' || e.key === 'K') {
        setKodGoster((g) => !g)
      } else if (e.key === 'f' || e.key === 'F') {
        tamEkran()
      } else if (e.key === 'l' || e.key === 'L') {
        setCizimModu((m) => (m === 'lazer' ? 'kapali' : 'lazer'))
      } else if (e.key === 's' || e.key === 'S') {
        setSade((s) => !s)
      } else if (e.key === '?') {
        setRehberAcik((a) => !a)
      }
    }
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [ileri, geri, tusKapali])

  // Videoya tıklanınca klavye odağı oynatıcıda kalır ve kumanda çalışmaz; tıklama işlendikten sonra odak sahneye alınır
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const geriAl = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        const a = document.activeElement
        if (a instanceof HTMLIFrameElement && !document.fullscreenElement?.matches('iframe')) {
          a.blur()
          window.focus()
        }
      }, 400)
    }
    window.addEventListener('blur', geriAl)
    document.addEventListener('fullscreenchange', geriAl)
    return () => {
      clearTimeout(t)
      window.removeEventListener('blur', geriAl)
      document.removeEventListener('fullscreenchange', geriAl)
    }
  }, [])

  /** Akış seçici: yoklama ekranı (akışsız) ya da bir akış; akış seçilince ilk adımı açılır. Yoklama akıştan bağımsız kalır. */
  async function akisSec(deger: string, bastan = false) {
    if (!deger) {
      await supabase.from('sessions').update({ aktif_adim: null }).eq('id', oturumId)
      setOturum((o) => (o ? { ...o, aktif_adim: null } : o))
      return
    }
    const { data } = await supabase.from('lesson_steps').select('id').eq('lesson_id', deger).is('tur_id', null).order('sira').order('id').limit(1)
    const baslangic = (data?.[0]?.id as string | undefined) ?? null
    // Bu şubede bu akış daha önce yarım kaldıysa kaldığı adımdan devam edilir (hoca "başa dön" diyebilir)
    const k = oturum && !bastan ? await kalinanAdim(oturum.course_id, deger).catch(() => null) : null
    // Sonuna kadar gidilmiş akış yeniden açılırsa baştan başlar
    const kalinan = k && k.sira < k.toplam ? k : null
    const ilk = kalinan?.adimId ?? baslangic
    setDevam(kalinan ? { akis: deger, baslangic, metin: `${kalinan.sira} / ${kalinan.toplam}. adımdan devam ediliyor` } : null)
    // Başlık eski akışın adıysa yenisine uyar; hocanın elle yazdığı başlığa dokunulmaz
    const ad = akislar.find((a) => a.id === deger)?.ad
    const eskiAd = akislar.find((a) => a.id === oturum?.lesson_id)?.ad
    const baslikEki = ad && ad !== oturum?.baslik && (!oturum?.baslik || oturum.baslik === eskiAd) ? { baslik: ad.slice(0, 200) } : {}
    const { error } = await supabase.from('sessions').update({ lesson_id: deger, aktif_adim: ilk, ...baslikEki }).eq('id', oturumId)
    if (error) return void bildir('Akış açılamadı. Bağlantını kontrol edip tekrar dene.')
    setOturum((o) => (o ? { ...o, lesson_id: deger, aktif_adim: ilk, ...baslikEki } : o))
  }

  const donusAnahtari = `amfi_donus_${oturumId}`
  function donusKaydi(): DonusNotu | null {
    try {
      return JSON.parse(localStorage.getItem(donusAnahtari) ?? 'null') ?? notDonus.current
    } catch {
      return notDonus.current
    }
  }
  // Önerilen paket: şu an (ya da Zapoottan önce) hangi haftanın akışındaysak onun paketi
  const haftaNo = adaGoreHafta(akislar.find((a) => a.id === oturum?.lesson_id)?.ad ?? donusKaydi()?.ad) ?? oturum?.hafta_no ?? null

  // Telefon kumandası oyun önerilerini perdeden ister (telefonun hoca girişi yoktur)
  useOneriYaniti(oturumId, icerikId, haftaNo, !!oturum && !oturum.bitti && !provaMi)

  /** Seçilen soru paketini canlı Zapoot olarak açar: gizli bir akış (⚡ paket adı) paketin sorularıyla kurulur, dönüş noktası saklanır. */
  // Oyun erken bittiyse (ejderha öldü, herkes zirvede) 9 saniye sonra ortak final açılır
  useEffect(() => {
    if (!zapootOyunu) return
    bitisKapisi.current?.yeniOyun()
    const bitti = () => bitisKapisi.current?.bildir(finalAnahtariRef.current)
    window.addEventListener('amfi-oyun-bitti', bitti)
    return () => window.removeEventListener('amfi-oyun-bitti', bitti)
  }, [zapootOyunu])

  const [zombiBeceriKapali, setZombiBeceriKapali] = useState(false)
  async function kahootaGit(paketAdi: string, sorular: { id: string }[], mod: OyunAnahtari | null, grup: number | null = null, lobiyle: TurIstegi | null = null) {
    if (!oturum || !icerikId || sorular.length === 0) throw new Error('bos')
    const ad = kahootAkisAdi(paketAdi)
    let id: string
    const { data: mevcutAkis } = await supabase.from('lessons').select('id').eq('subject_id', icerikId).eq('ad', ad).limit(1)
    if (mevcutAkis?.[0]) id = mevcutAkis[0].id as string
    else {
      const { data, error } = await supabase.from('lessons').insert({ subject_id: icerikId, ad, sira: -1 }).select('id').single()
      if (error || !data) throw error ?? new Error('akis')
      id = data.id as string
    }
    // Her başlatma yeni bir oyun turudur: kendi adım satırlarını taşır, önceki turun cevapları karışmaz.
    // Zorluk ve hız: lobiyle gelen, yoksa bekleyen seçim; hız seçilmediyse zorluğa göre önerilir (kolay yavaş, zor hızlı)
    const secilenZorluk = lobiyle?.zorluk ?? zorlukBekleyenAl() ?? 'orta'
    const secilenHiz: Hiz = lobiyle?.hiz ?? hizBekleyenAl() ?? onerilenHiz(secilenZorluk)
    const { data: tur, error: turHatasi } = await supabase
      .from('oyun_turlari')
      .insert({ session_id: oturumId, lesson_id: id, paket: paketAdi.slice(0, 200), mod, grup, hiz: secilenHiz, ...(lobiyle?.zombiBeceriKapali ? { beceri_kapali: true } : {}) })
      .select('id')
      .single()
    if (turHatasi || !tur) throw turHatasi ?? new Error('tur')
    const turId = tur.id as string
    setZombiBeceriKapali(!!lobiyle?.zombiBeceriKapali)
    zorlukYaz(oturumId, secilenZorluk)
    setFinalAcik(false)
    const idler = await adimlarEkle(id, 0, sorular.map((s) => ({ tur: 'soru' as const, question_id: s.id, ayar: {}, tur_id: turId })))
    if (!kahootAkisi) {
      try {
        localStorage.setItem(
          donusAnahtari,
          JSON.stringify({ lesson_id: oturum.lesson_id ?? null, aktif_adim: oturum.aktif_adim ?? null, ad: akislar.find((a) => a.id === oturum.lesson_id)?.ad ?? null }),
        )
        void sahneNotuYaz(oturumId, { donus: { lesson_id: oturum.lesson_id ?? null, aktif_adim: oturum.aktif_adim ?? null, ad: akislar.find((a) => a.id === oturum.lesson_id)?.ad ?? null } })
      } catch {
        /* saklanamazsa dönüşte yoklama ekranı açılır */
      }
    }
    const { error } = await supabase.from('sessions').update({ lesson_id: id, aktif_adim: lobiyle ? null : (idler[0] ?? null), aktif_tur: turId }).eq('id', oturumId)
    if (error) throw error
    // 0071_nisan_zorluk: sunucuda oyun_zorluk sütunu varsa günceller (eski şemada ana akışı bozmaz)
    void supabase.from('sessions').update({ oyun_zorluk: secilenZorluk }).eq('id', oturumId)
    setOturum((o) => (o ? { ...o, lesson_id: id, aktif_adim: lobiyle ? null : (idler[0] ?? null), aktif_tur: turId } : o))
    // Yeni oyun yarım kalanın yerini alır; bekleyen takım üyelikleri de silinir ki takımlar baştan kurulsun
    if (yarim) {
      if (yarim.takim > 0) await supabase.rpc('takim_ayarla', { p_session: oturumId, p_anahtar: null, p_sayi: 0 })
      yarimAyarla(null)
    }
    await oyunuAc(oturumId, mod, grup)
    tazeleGonder(oturumId, 'oyun', 'sinif')
    const grafik = mod !== null && GRAFIK_OYUNLAR.includes(mod) ? mod : null
    setZapootOyunu(grafik)
    try {
      if (grafik) localStorage.setItem(oyunKaydi, grafik)
      else localStorage.removeItem(oyunKaydi)
    } catch {
      /* önemsiz */
    }
    setZapootSecimi(false)
    setOyunSecimi(false)
    setKartOyunu(null)
    setTurModu(mod)
    setTurTakimli(takimliMi(mod) || (mod !== null && TAKIM_SECILEBILIR.includes(mod) && grup !== null))
    if (lobiyle) setLobi({ ad: paketAdi, mod, sayi: sorular.length, sureDk: lobiyle.sureDk, ilk: idler[0] ?? null, secim: lobiyle.havuz && !lobiyle.sureDk ? { akis: id, tur: turId, adimlar: idler, sorular, havuz: lobiyle.havuz } : null })
    setGeriAl({ tur: turId, ad: mod ? OYUNLAR[mod].ad : 'Zapoot', kural: !lobiyle && mod ? OYUNLAR[mod].kural : null, kalan: 5 })
  }

  // Lobi açıkken kumandadan "Sonraki" ile ilk soruya geçilirse oyun başlamıştır
  useEffect(() => {
    if (!lobi?.ilk || oturum?.aktif_adim !== lobi.ilk) return
    setLobi(null)
    setTurBitis(lobi.sureDk ? Date.now() + lobi.sureDk * 60000 : null)
  }, [lobi, oturum?.aktif_adim])

  // Hedefi Vur lobisi: biçim (okçuluk / dart) ve teselli hakkı; ikisi de oyun turuna yazılır, sunucu oradan okur
  const [teselli, setTeselli] = useState(false)
  useEffect(() => setTeselli(false), [aktifTur])
  async function hedefAyarla(degisiklik: { mod?: 'okculuk' | 'dart'; teselli?: boolean }) {
    if (!aktifTur) return
    // Kutu hemen işaretlenir; kaydedilemezse eski hâline döner
    if (degisiklik.teselli !== undefined) setTeselli(degisiklik.teselli)
    const { error } = await supabase.from('oyun_turlari').update(degisiklik).eq('id', aktifTur)
    if (error) {
      if (degisiklik.teselli !== undefined) setTeselli(!degisiklik.teselli)
      return void bildir('Ayar kaydedilemedi. Bağlantını kontrol edip tekrar dene.')
    }
    tazeleGonder(oturumId, 'oyun')
    const yeni = degisiklik.mod
    if (!yeni) return
    setLobi((l) => (l ? { ...l, mod: yeni } : l))
    setZapootOyunu(yeni)
    setTurModu(yeni)
    try {
      localStorage.setItem(oyunKaydi, yeni)
    } catch {
      /* önemsiz */
    }
    window.dispatchEvent(new CustomEvent(OYUN_OLAYI, { detail: { oyun: yeni } }))
  }

  // Lobide soru sayısı: turun soruları yeniden yazılır. Kimse cevap vermemiştir, oyun ▶ Başlat ile açılır
  const [adetMesgul, setAdetMesgul] = useState(false)
  const duraktaKullanilan = useDurakSorulari(icerikId, oturumId, !!lobi)
  async function lobiAdedi(adet: number) {
    const secim = lobi?.secim
    if (!secim || adetMesgul || adet === secim.sorular.length) return
    setAdetMesgul(true)
    try {
      const sorular = adediDegistir(secim.sorular, secim.havuz, adet, (s) => s.id, sonSorulanlar(oturumId))
      const yeni = await adimlarEkle(secim.akis, 0, sorular.map((s) => ({ tur: 'soru' as const, question_id: s.id, ayar: {}, tur_id: secim.tur })))
      const { error } = await supabase.from('lesson_steps').delete().in('id', secim.adimlar)
      if (error) {
        await supabase.from('lesson_steps').delete().in('id', yeni)
        throw error
      }
      turuKaydet(oturumId, sorular.map((s) => s.id))
      setAdimlar((await adimlariGetir(secim.akis)).filter((x) => x.tur_id === secim.tur))
      setLobi((l) => (l?.secim?.tur === secim.tur ? { ...l, sayi: sorular.length, ilk: yeni[0] ?? null, secim: { ...secim, adimlar: yeni, sorular } } : l))
    } catch {
      void bildir('Soru sayısı değiştirilemedi. Bağlantını kontrol edip tekrar dene.')
    } finally {
      setAdetMesgul(false)
    }
  }

  async function lobidenBasla() {
    if (!lobi) return
    const { ilk, sureDk } = lobi
    setLobi(null)
    if (ilk) {
      await supabase.from('sessions').update({ aktif_adim: ilk }).eq('id', oturumId)
      setOturum((o) => (o ? { ...o, aktif_adim: ilk } : o))
    }
    setTurBitis(sureDk ? Date.now() + sureDk * 60000 : null)
  }

  // Yanlış başlatılan oyun 5 saniye içinde geri alınır (tur ve cevapları silinir); lobisiz başlangıçta kural bandı da görünür
  const [geriAl, setGeriAl] = useState<{ tur: string; ad: string; kural: string | null; kalan: number } | null>(null)
  useEffect(() => {
    if (!geriAl) return
    const t = setTimeout(() => setGeriAl((g) => (g && g.kalan > 1 ? { ...g, kalan: g.kalan - 1 } : null)), 1000)
    return () => clearTimeout(t)
  }, [geriAl])
  async function geriAlUygula() {
    if (!geriAl) return
    const tur = geriAl.tur
    setGeriAl(null)
    setLobi(null)
    setTurBitis(null)
    await dersedon({ sakla: false })
    await supabase.from('oyun_turlari').delete().eq('id', tur)
  }

  const [yarim, setYarim] = useState<YarimOyun | null>(() => yarimOku(oturumId))
  function yarimAyarla(k: YarimOyun | null) {
    setYarim(k)
    yarimYaz(oturumId, k)
  }
  // Finali açılan tur bitmiştir; podyum kapatılsa da "Oyuna dön" önerilmez
  const finaliGorulen = useRef<string | null>(null)
  useEffect(() => {
    if (finalAcik && aktifTur) finaliGorulen.current = aktifTur
  }, [finalAcik, aktifTur])

  /** Çıkılan oyun yarımsa geri dönülebilsin diye hazırlanır; değilse null. */
  async function yarimHazirla(): Promise<YarimOyun | null> {
    const o = oturum
    if (!o?.lesson_id || !oyunAkisi) return null
    const sonucta = o.soru_durum === 'sonuc'
    if (!yarimMi({ tur: aktifTur, adim: o.aktif_adim, sira: aktifSira, toplam: adimlar.length, sonucta, finalGoruldu: finalAcik || finaliGorulen.current === aktifTur })) return null
    const [tur, takim] = await Promise.all([
      supabase.from('oyun_turlari').select('mod').eq('id', aktifTur!).maybeSingle(),
      supabase.from('takim_ayar').select('sayi').eq('session_id', oturumId).maybeSingle(),
    ])
    if (!tur.data) return null
    const mod = (tur.data.mod as OyunAnahtari | null) ?? null
    const sayi = (takim.data?.sayi as number | undefined) ?? 0
    if (sayi > 0) {
      // Üyelikler silinmeden kip kapatılır; bunu yapamayan (eski şemalı) kurulumda takım oyununa dönüş önerilmez
      const { data, error } = await supabase.rpc('takim_beklet', { p_session: oturumId, p_anahtar: null })
      if (error || (data as { hata?: string })?.hata) return null
    }
    return {
      tur: aktifTur!,
      akis: o.lesson_id,
      adim: o.aktif_adim!,
      sonucta,
      mod,
      oyun: zapootOyunu,
      takim: sayi,
      takimli: turTakimli,
      zorluk: zorlukOku(oturumId),
      beceriKapali: zombiBeceriKapali,
      kalanMs: turBitis ? Math.max(0, turBitis - Date.now()) : null,
      ad: mod ? OYUNLAR[mod].ad : 'Zapoot',
      soru: aktifSira + 1,
      toplam: adimlar.length,
    }
  }

  /** Yarım bırakılan oyunu aynı tur, aynı takımlar ve aynı soruyla yeniden açar. */
  async function oyunaDon() {
    const k = yarim
    if (!k || !oturum) return
    tekAc(null)
    const { data: tur } = await supabase.from('oyun_turlari').select('id').eq('id', k.tur).maybeSingle()
    const { data: adim } = await supabase.from('lesson_steps').select('id').eq('id', k.adim).maybeSingle()
    if (!tur || !adim) {
      yarimAyarla(null)
      return void bildir('Bu oyun artık açılamıyor. Yeni bir oyun başlatabilirsin.')
    }
    try {
      localStorage.setItem(donusAnahtari, JSON.stringify({ lesson_id: oturum.lesson_id ?? null, aktif_adim: oturum.aktif_adim ?? null, ad: akislar.find((a) => a.id === oturum.lesson_id)?.ad ?? null }))
      void sahneNotuYaz(oturumId, { donus: { lesson_id: oturum.lesson_id ?? null, aktif_adim: oturum.aktif_adim ?? null, ad: akislar.find((a) => a.id === oturum.lesson_id)?.ad ?? null } })
      if (k.oyun) localStorage.setItem(oyunKaydi, k.oyun)
      else localStorage.removeItem(oyunKaydi)
    } catch {
      /* önemsiz */
    }
    finaliGorulen.current = null
    setFinalAcik(false)
    zorlukYaz(oturumId, k.zorluk)
    const degisiklik = { lesson_id: k.akis, aktif_adim: k.adim, aktif_tur: k.tur }
    const { error } = await supabase.from('sessions').update(degisiklik).eq('id', oturumId)
    if (error) return void bildir('Oyuna dönülemedi. Bağlantını kontrol edip tekrar dene.')
    // Adım değişince sunucu soruyu açar; sonuçta bırakıldıysa ikinci güncellemeyle sonuç geri gelir
    if (k.sonucta) await supabase.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', oturumId)
    void supabase.from('sessions').update({ oyun_zorluk: k.zorluk }).eq('id', oturumId)
    setOturum((o) => (o ? { ...o, ...degisiklik, soru_durum: k.sonucta ? 'sonuc' : 'acik' } : o))
    await oyunuAc(oturumId, k.mod, k.takim > 0 ? k.takim : null)
    tazeleGonder(oturumId, 'oyun', 'sinif')
    setZapootOyunu(k.oyun)
    setTurModu(k.mod)
    setTurTakimli(k.takimli)
    setZombiBeceriKapali(k.beceriKapali)
    setTurBitis(k.kalanMs !== null ? Date.now() + k.kalanMs : null)
    yarimAyarla(null)
  }

  /** Zapoot bitince: kaldığın akışa ve slayta döner. */
  async function dersedon(secenek: { sakla?: boolean } = {}) {
    // Lobideyken üst çubuktan dönülürse lobi dersin üstünde kalmasın
    setLobi(null)
    // Anında dön: bekleyen final zamanlayıcısı iptal olur, aynı oyun için podyum yeniden açılmaz
    bitisKapisi.current?.don()
    bitisKapisi.current?.kapandi(finalAnahtariRef.current)
    setFinalAcik(false)
    const bekleyen = secenek.sakla === false ? null : await yarimHazirla().catch(() => null)
    const kayit = donusKaydi()
    // Akış listesi henüz okunmadıysa varlığı veritabanından sorulur
    let hedefAkis: string | null = null
    if (kayit?.lesson_id) {
      if (akislar.some((a) => a.id === kayit.lesson_id)) hedefAkis = kayit.lesson_id
      else {
        const { data: var1 } = await supabase.from('lessons').select('id').eq('id', kayit.lesson_id).maybeSingle()
        hedefAkis = (var1?.id as string | undefined) ?? null
      }
    }
    let hedefAdim: string | null = null
    if (hedefAkis) {
      if (kayit?.aktif_adim) {
        const { data } = await supabase.from('lesson_steps').select('id').eq('id', kayit.aktif_adim).maybeSingle()
        hedefAdim = (data?.id as string | undefined) ?? null
      }
      if (!hedefAdim) {
        const { data: ilk } = await supabase.from('lesson_steps').select('id').eq('lesson_id', hedefAkis).is('tur_id', null).order('sira').order('id').limit(1)
        hedefAdim = (ilk?.[0]?.id as string | undefined) ?? null
      }
    }
    // Dönülecek akış yoksa (ders yoklama ekranından açılmıştı) Zapoot akışından çıkılır ve yoklama ekranı açılır
    const degisiklik = hedefAkis ? { lesson_id: hedefAkis, aktif_adim: hedefAdim, aktif_tur: null } : { lesson_id: null, aktif_adim: null, aktif_tur: null }
    const { error } = await supabase.from('sessions').update(degisiklik).eq('id', oturumId)
    if (error) return void bildir(`${etkinlikMi ? 'Akışa' : 'Derse'} dönülemedi. Bağlantını kontrol edip tekrar dene.`)
    setOturum((o) => (o ? { ...o, ...degisiklik } : o))
    // Zapoot bitti: oyun panelleri kapanır, perdede yalnızca ders akışı kalır
    await oyunuAc(oturumId, null, null, !!bekleyen?.takim)
    setZapootOyunu(null)
    setTurBitis(null)
    yarimAyarla(bekleyen)
    try {
      localStorage.removeItem(oyunKaydi)
      localStorage.removeItem(donusAnahtari)
    } catch {
      /* önemsiz */
    }
  }

  /** Oturumu gizli tek adımlık akışa geçirir; `yer` dönülecek yerdir. */
  async function araAdimaGec(d: { akis: { id: string; ad: string }; adim: Adim; adimlar?: Adim[] }, yer: Omit<DonusNotu, 'ad'>, sureEzme: number | null, ekNot: { gecen?: true } = {}) {
    const donus: DonusNotu = { ...yer, ad: akislar.find((a) => a.id === yer.lesson_id)?.ad ?? null }
    notDonus.current = donus
    try {
      localStorage.setItem(donusAnahtari, JSON.stringify(donus))
    } catch {
      /* önemsiz: nota da yazılır */
    }
    void sahneNotuYaz(oturumId, { donus, ...ekNot })
    const degisiklik = { lesson_id: d.akis.id, aktif_adim: d.adim.id, sure_ezme: sureEzme }
    const { error } = await supabase.from('sessions').update(degisiklik).eq('id', oturumId)
    if (error) throw error
    tekAc(null)
    durakOncesi.current = yer.lesson_id === oturum?.lesson_id ? adimlar : null
    setZapootAkisi(d.akis)
    setAdimlar(d.adimlar ?? [d.adim])
    setOturum((o) => (o ? { ...o, ...degisiklik, soru_durum: d.adim.tur === 'video' ? null : 'acik' } : o))
  }

  /** "Son 2 dakika": çıkış sorusu telefonlara gider. Oyun ya da durak açıksa önce derse dönülür. */
  const cikisSoruldu = useRef(false)
  async function cikisSorusuAc() {
    if (!oturum || !icerikId || cikista) return
    try {
      if (durakta) await durakDonRef.current()
      else if (oyunAkisi || oturum.aktif_tur) await dersedon({ sakla: false })
      const { data, error } = await supabase.from('sessions').select('lesson_id, aktif_adim, sure_ezme').eq('id', oturumId).single()
      if (error) throw error
      await araAdimaGec(await cikisHazirla(icerikId, oturumId), data as Omit<DonusNotu, 'ad'>, null)
      cikisSoruldu.current = true
    } catch {
      toastGoster('Çıkış sorusu açılamadı. Bağlantını kontrol edip tekrar dene', 'hata')
    }
  }

  /** Kare ya da serbest çengel bulmaca: gizli bir akışta açılır, bitince kalınan yere dönülür. Açılamazsa hata fırlatır. */
  async function bulmacaAc(z: Izgara, sureSn: number, cengel = false, takimSayisi = 0) {
    if (!oturum || !icerikId || durakta) return
    if (oyunAkisi || oturum.aktif_tur) await dersedon({ sakla: false })
    const { data, error } = await supabase.from('sessions').select('lesson_id, aktif_adim, sure_ezme').eq('id', oturumId).single()
    if (error) throw error
    await araAdimaGec(await (cengel ? cengelHazirla(icerikId, oturumId, z, sureSn, takimSayisi) : bulmacaHazirla(icerikId, oturumId, z, sureSn)), data as Omit<DonusNotu, 'ad'>, null)
  }
  /** Quiz ve bulmaca etkinliğinin lobisindeki ▶ Başlat */
  async function quizLobisindenBasla() {
    const i = quizLobi
    if (!i) return
    if (i.mod !== 'bulmaca' && i.mod !== 'cengel') {
      setQuizLobi(null)
      return void istekIsleyici.current({ ...i, t: Date.now() })
    }
    try {
      const z = izgaraKur(haftaninKelimeleri((await sorulariGetir(icerikId!)).filter((s) => paketAdi(s) === i.paket), null), i.adet ?? 8)
      if (!z) return toastGoster('Bu paketin kelimeleri birbirine bağlanamadı. Pakete kelime ekle.', 'hata')
      await bulmacaAc(z, i.sure, i.mod === 'cengel', i.grup ?? 0)
      setQuizLobi(null)
    } catch {
      toastGoster('Bulmaca açılamadı. Bağlantını kontrol edip tekrar dene', 'hata')
    }
  }
  /** Kumandadan istenince: bu haftanın kelimeleriyle, varsayılan ayarla */
  async function hizliBulmaca() {
    if (!icerikId || durakta) return
    try {
      const sorular = await sorulariGetir(icerikId)
      const z = izgaraKur(haftaninKelimeleri(sorular, haftaNo), 8) ?? izgaraKur(haftaninKelimeleri(sorular, null), 8)
      if (!z) return toastGoster('Bu içerikte bulmacaya uygun tek kelimelik cevap yok', 'hata')
      await bulmacaAc(z, 45)
    } catch {
      toastGoster('Bulmaca açılamadı. Bağlantını kontrol edip tekrar dene', 'hata')
    }
  }

  // "Geçen ders": yoklama ekranındayken hazırlanır, ders akışının ilk adımı açılınca araya girer
  const [gecenVeri, setGecenVeri] = useState<GecenDers | null>(null)
  const yoklamadaMi = !!oturum && oturum.tur === 'ders' && !oturum.bitti && !provaMi && !oturum.aktif_adim
  const adimsizRef = useRef(false)
  adimsizRef.current = yoklamadaMi
  const subeKimligi = oturum?.course_id
  const dersBasladi = oturum?.basladi
  useEffect(() => {
    if (!yoklamadaMi || !subeKimligi || !dersBasladi) return
    let iptal = false
    Promise.all([gecenDersGetir({ id: oturumId, course_id: subeKimligi, basladi: dersBasladi }), sahneNotuOku(oturumId)])
      .then(([g, not]) => !iptal && adimsizRef.current && setGecenVeri(not.gecen ? null : g))
      .catch(() => {})
    return () => {
      iptal = true
    }
  }, [yoklamadaMi, subeKimligi, dersBasladi, oturumId])
  const gecenAcRef = useRef<() => void>(() => {})
  gecenAcRef.current = () => {
    if (!gecenVeri || !oturum || !icerikId) return
    const yer = { lesson_id: oturum.lesson_id ?? null, aktif_adim: oturum.aktif_adim ?? null, sure_ezme: oturum.sure_ezme ?? null }
    setGecenVeri(null)
    // Açılamazsa ders olduğu gibi sürer
    void gecenHazirla(icerikId, oturumId, gecenVeri)
      .then((d) => araAdimaGec(d, yer, oturum.sure_ezme ?? null, { gecen: true }))
      .catch(() => {})
  }
  const dersAdiminda = !!oturum?.aktif_adim && !oturum.bitti && !oturum.aktif_tur && akislar.some((a) => a.id === oturum.lesson_id)
  useEffect(() => {
    if (gecenVeri && dersAdiminda) gecenAcRef.current()
  }, [gecenVeri, dersAdiminda])

  // Çıkış sorusu ya da durak açıkken kumandadan ders bitirilirse oturum kalınan adıma geri alınır (sonraki ders oradan sürer)
  const araKaldi = durakta && !!oturum?.bitti
  useEffect(() => {
    if (araKaldi) void durakDonRef.current()
  }, [araKaldi])

  // Hızlı durak: haftanın paketinden slayta en yakın tek soru, ${DURAK_SURESI} saniye; sonuçtan sonra aynı slayta dönülür
  const durakMesgul = useRef(false)
  const durakOncesi = useRef<Adim[] | null>(null)
  async function hizliDurak() {
    if (!oturum || !icerikId || durakMesgul.current || durakta || lobi || finalAcik || quizAcik || quizLobi) return
    if (!slaytGorunumu || !aktif) return toastGoster('Hızlı durak slayt açıkken çalışır', 'hata')
    durakMesgul.current = true
    try {
      const slayt = sunumlar.get(aktif.presentation_id ?? '')?.metinler[(aktif.sayfa_no ?? 1) - 1] ?? ''
      const d = await durakHazirla({ oturumId, icerikId, hafta: haftaNo, slayt, akistakiler: adimlar.flatMap((a) => (a.question_id ? [a.question_id] : [])) })
      if (!d) return toastGoster(haftaNo ? `${haftaNo}. haftanın paketinde sorulmamış soru yok` : 'Bu akışın haftası belli değil, soru seçilemedi', 'hata')
      await araAdimaGec(d, { lesson_id: oturum.lesson_id ?? null, aktif_adim: aktif.id, sure_ezme: oturum.sure_ezme ?? null }, d.sureSn === DURAK_SURESI ? null : DURAK_SURESI)
    } catch {
      toastGoster('Durak açılamadı. Bağlantını kontrol edip tekrar dene', 'hata')
    } finally {
      durakMesgul.current = false
    }
  }
  durakRef.current = () => void hizliDurak()

  durakDonRef.current = async () => {
    if (!oturum || durakMesgul.current) return
    durakMesgul.current = true
    try {
      const kayit = donusKaydi()
      const degisiklik = { lesson_id: kayit?.lesson_id ?? null, aktif_adim: kayit?.aktif_adim ?? null, sure_ezme: kayit?.sure_ezme ?? null }
      const { error } = kayit?.lesson_id ? await supabase.from('sessions').update(degisiklik).eq('id', oturumId) : { error: true }
      // Kayıt yoksa ya da slayt bu arada silindiyse genel dönüş yolu en yakın adımı bulur
      if (error) {
        await supabase.from('sessions').update({ sure_ezme: degisiklik.sure_ezme }).eq('id', oturumId)
        return await dersedon({ sakla: false })
      }
      // Bitmiş ders bir soruda kalmışsa geri alınca telefonlarda soru yeniden açılmasın
      if (oturum.bitti) await supabase.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', oturumId).eq('soru_durum', 'acik')
      if (gecende && kahootAkisi) void gecenSil(kahootAkisi.id).catch(() => {})
      if (bulmacada && kahootAkisi) void bosBulmacayiSil(kahootAkisi.id, adimlar).catch(() => {})
      setZapootAkisi(null)
      if (durakOncesi.current) setAdimlar(durakOncesi.current)
      setOturum((o) => (o ? { ...o, ...degisiklik, soru_durum: null } : o))
      durakOncesi.current = null
      localStorage.removeItem(donusAnahtari)
    } finally {
      durakMesgul.current = false
    }
  }

  istekIsleyici.current = async (i) => {
    if (!oturum || i.t === sonIstek.current) return
    sonIstek.current = i.t
    await supabase.from('sessions').update({ kumanda_istek: null }).eq('id', oturumId)
    try {
      if (i.tur === 'derse_don') {
        setLobi(null)
        if (durakta) await durakDonRef.current()
        else if (kahootAkisi || oturum.aktif_tur) await dersedon()
        return
      }
      if (i.tur === 'kahoot' && i.paket === DURAK_ISTEGI) return void (await hizliDurak())
      if (i.tur === 'kahoot' && i.paket === CIKIS_ISTEGI) return void (await cikisSorusuAc())
      if (i.tur === 'kahoot' && i.paket === KART_ISTEGI) return void (await kartiBaslat())
      if (i.tur === 'kahoot' && i.paket === BULMACA_ISTEGI) return void (await hizliBulmaca())
      // Durak sürerken kumandadan oyun açılırsa 20 saniyelik süre oyuna taşınmaz; dönüş noktası slayt olarak kalır
      if (durakta) {
        const sure = donusKaydi()?.sure_ezme ?? null
        await supabase.from('sessions').update({ sure_ezme: sure }).eq('id', oturumId)
        setOturum((o) => (o ? { ...o, sure_ezme: sure } : o))
      }
      if (i.tur === 'quiz_bitir') {
        setQuizBitirSinyali((n) => n + 1)
        tekAc('quiz')
        return
      }
      if (!icerikId) return
      const grup = paketleriGrupla(await sorulariGetir(icerikId)).find((g) => g.ad === i.paket)
      if (!grup) return
      if (i.tur === 'kahoot') {
        const oneri = grup.sorular[0]?.ek?.mod
        const mod = i.mod === 'oneri' ? (oneri && oneri in OYUNLAR ? (oneri as OyunAnahtari) : null) : i.mod === '' ? null : (i.mod as OyunAnahtari)
        tekAc(null)
        // Kumanda isteğinde grup sayısı `sure` alanında taşınır (2-6; başka değer varsayılan grup sayısı demektir)
        const secilen = havuzSirasinaDiz(dengeliSec([{ ad: grup.ad, sorular: grup.sorular }], Math.min(i.adet ?? 20, grup.sorular.length), (s) => s.id, sonSorulanlar(oturumId)), grup.sorular)
        turuKaydet(oturumId, secilen.map((s) => s.id))
        zorlukBekleyenAyarla(i.zorluk === 'kolay' || i.zorluk === 'zor' ? i.zorluk : 'orta')
        hizBekleyenAyarla(i.hiz === 'yavas' || i.hiz === 'normal' || i.hiz === 'hizli' ? i.hiz : null)
        const grupSayisi = i.sure >= 2 && i.sure <= 10 ? i.sure : null
        await kahootaGit(grup.ad, secilen, mod, grupSayisi, i.lobi !== false ? { ad: grup.ad, sorular: secilen, havuz: grup.sorular, mod, grup: grupSayisi, sureDk: null, zorluk: i.zorluk === 'kolay' || i.zorluk === 'zor' ? i.zorluk : 'orta', hiz: i.hiz === 'yavas' || i.hiz === 'normal' || i.hiz === 'hizli' ? i.hiz : undefined } : null)
      } else {
        const secilenQ = havuzSirasinaDiz(dengeliSec([{ ad: grup.ad, sorular: grup.sorular }], Math.min(i.adet ?? 20, grup.sorular.length), (s) => s.id, sonSorulanlar(oturum.course_id)), grup.sorular)
        turuKaydet(oturum.course_id, secilenQ.map((s) => s.id))
        await quizOlustur(oturum.course_id, grup.ad.slice(0, 200), i.sure, secilenQ.map((s) => s.id), false)
        tazeleGonder(oturum.id, 'quiz')
        tekAc('quiz')
      }
    } catch {
      /* istek uygulanamadıysa perdede bir şey değişmez; hoca kumandadan yeniden dener */
    }
  }

  // Etkinlik alanından gelindiyse (?etkinlik=): satırdaki paket, mod, soru sayısı ve zorlukla etkinlik kendiliğinden başlar.
  useEffect(() => {
    if (!etkinlikKimligi || !oturum || !icerikId || etkinlikBasladi.current) return
    const zamanlayici = setTimeout(async () => {
      if (etkinlikBasladi.current) return
      etkinlikBasladi.current = true
      const { data } = await supabase.from('etkinlikler').select('paket, mod, adet, zorluk, hiz, courses(kod)').eq('id', etkinlikKimligi).maybeSingle()
      if (BULMACA_BOLUMU === (data as unknown as { courses: { kod: string | null } | null } | null)?.courses?.kod) {
        const b = data as unknown as { paket: string; mod: string; adet: number }
        const cengel = cengelModuMu(b.mod)
        const takim = cengel ? cengelModTakimi(b.mod) : 0
        // Süre ve takım sayısı etkinliğin mod alanındadır; önce lobi açılır, ▶ Başlat bulmacayı kurar
        setQuizLobi({ tur: 'kahoot', paket: b.paket, mod: cengel ? 'cengel' : 'bulmaca', adet: b.adet, sure: cengel ? cengelModSuresi(b.mod) : Number(b.mod) || 45, grup: takim || undefined, lobi: true, t: Date.now() })
        setAramaParametreleri({}, { replace: true })
        return setEtkinlikHazirlaniyor(false)
      }
      const e = data as unknown as { paket: string; mod: string; adet: number; zorluk: string; hiz: string | null; courses: { kod: string | null } | null } | null
      if (e) {
        const quizMi = e.courses?.kod === `${GIZLI_KOD_ONEKI}quiz`
        const istek: KumandaIstegi = {
          tur: quizMi ? 'quiz' : 'kahoot',
          paket: e.paket,
          mod: e.mod === 'bireysel' ? '' : e.mod,
          adet: e.adet,
          sure: quizMi ? Math.max(5, e.adet) : 0,
          zorluk: e.zorluk,
          hiz: e.hiz ?? undefined,
          lobi: !quizMi,
          t: Date.now(),
        }
        // Etkinlikte quiz de önce lobiyle (karekod, katılan, ▶ Başlat) açılır
        if (quizMi) setQuizLobi(istek)
        else istekIsleyici.current(istek)
      }
      setAramaParametreleri({}, { replace: true })
      setEtkinlikHazirlaniyor(false)
    }, 700)
    return () => clearTimeout(zamanlayici)
  }, [etkinlikKimligi, oturum, icerikId, setAramaParametreleri])

  async function yoklamaDurumu(ac: boolean) {
    const { data } = await supabase
      .from('sessions')
      .update(ac ? { yoklama_acik: true, bitti: null } : { yoklama_acik: false })
      .eq('id', oturumId)
      .select('id, course_id, baslik, yoklama_acik, basladi, bitti, lesson_id, aktif_adim, soru_durum, telefon_modu')
      .single()
    if (data) setOturum((o) => (o ? { ...o, ...(data as Oturum) } : o))
  }

  // Oyun bitmeden "bitir" denirse önce son skora göre sonuçlar ve podyum gösterilir; podyum kapanınca oturum biter
  const bitirSonra = useRef(false)

  async function dersiBitir() {
    const oyunYarim = !!aktifTur && !lobi && !finalAcik && finaliGorulen.current !== aktifTur
    if (oyunYarim) {
      const tamam = await onayla({
        baslik: 'Oyun daha bitmedi. Son skora göre sonuçlar ve podyum gösterilsin mi?',
        metin: `Oyun o ana kadarki puanlarla sonuçlanır. ${etkinlikMi ? 'Podyumu kapattığında etkinlik biter.' : 'Podyumu kapatınca dersi bitirme penceresi açılır.'}`,
        onayEtiketi: 'Podyumu göster',
      })
      if (!tamam) return
      bitirSonra.current = true
      setFinalAcik(true)
      return
    }
    if (quizAcik) {
      setQuizBitirSinyali((n) => n + 1)
      void bildir('Quiz sonuçları gösteriliyor. Sonuçları kapattıktan sonra tekrar bitir.')
      return
    }
    await sorupKapat()
  }

  /** Bitirmeden önce tek ekran: derste "çıkış sorusu sorulsun mu?", etkinlikte ve soru zaten sorulduysa bitirme onayı */
  async function sorupKapat() {
    if (!etkinlikMi && !cikisSoruldu.current && !cikista) {
      const s = await secenekSor(CIKIS_PENCERESI)
      if (s === 'sor') return await cikisSorusuAc()
      if (s === null) return
    } else if (!(await onayla(bitirOnayi(etkinlikMi)))) return
    await oturumuKapat()
  }

  async function oturumuKapat() {
    try {
      // Çıkış sorusunda ya da durakta bitirilen ders, sonraki derste kaldığı adımdan sürsün
      if (durakta) await durakDonRef.current()
      const o = await oturumuBitir(oturumId)
      setOturum((e) => (e ? { ...e, ...o } : e))
    } catch {
      void bildir(`${etkinlikMi ? 'Etkinlik' : 'Ders'} bitirilemedi. İnternet bağlantını kontrol edip tekrar dene.`)
    }
  }

  async function dersiYenidenAc() {
    try {
      const o = await oturumuYenidenAc(oturumId)
      setOturum((e) => (e ? { ...e, ...o } : e))
    } catch {
      void bildir(`${etkinlikMi ? 'Etkinlik' : 'Ders'} yeniden açılamadı. Tekrar dene.`)
    }
  }

  const dersegecHedefi = (() => {
    // Etkinlikten açılan slaytlı akış: oturuma bağlı akış hedeftir
    const bagli = oturum?.lesson_id ? akislar.find((a) => a.id === oturum.lesson_id) : undefined
    if (bagli) return { id: bagli.id, ad: bagli.ad }
    if (sonAkis && akislar.some((a) => a.id === sonAkis.akisId)) return { id: sonAkis.akisId, ad: sonAkis.ad }
    const haftali = akislar.find((a) => oturum && adaGoreHafta(a.ad) === oturum.hafta_no)
    const a = haftali ?? akislar[0]
    return a ? { id: a.id, ad: a.ad } : null
  })()

  // Kumandadaki "derse geç" ile aynı iş; yoklama kendiliğinden kapanmaz, ders kendiliğinden ilerlemez
  const derseGec = async (yoklamayiBitir: boolean) => {
    if (!dersegecHedefi) return
    if (yoklamayiBitir) await yoklamaDurumu(false)
    // Hoca başlatırken "Baştan" dediyse eski derste kalınan adıma gidilmez
    await akisSec(dersegecHedefi.id, dersegecHedefi.id === oturum?.lesson_id && oku(bastanAnahtari(oturumId)) === '1')
  }
  yoklamadanGec.current = oturum?.tur === 'ders' && oturum.lesson_id && dersegecHedefi ? () => void derseGec(false) : null

  // Kumanda köprüsü: telefondan ders değiştirme, listeye öğrenci ekleme ve perdedeki pencereleri yönetme
  const [kopruEsi] = useKumandaEsi(!provaMi)
  const [kopruAnahtari, setKopruAnahtari] = useState<string | null>(null)
  useEffect(() => {
    if (provaMi) return
    void supabase.rpc('kumanda_anahtari', { p_session: oturumId }).then(({ data }) => typeof data === 'string' && setKopruAnahtari(data))
  }, [oturumId, provaMi])
  const [dersBitis, setDersBitis] = useState<number | null>(null)
  const [ogrenciEkleAcik, setOgrenciEkleAcik] = useState(false)
  const perdeDurumu: PerdeDurumu | null = oturum
    ? {
        lobi: lobi ? lobi.ad : quizLobi ? (quizLobi.paket ?? 'Quiz') : null,
        oyun: oyunAkisi ? (zapootOyunu ? OYUNLAR[zapootOyunu].ad : 'Zapoot') : null,
        final: finalAcik,
        quiz: quizAcik,
        yarim: yarim ? `${yarim.ad} (soru ${yarim.soru}/${yarim.toplam})` : null,
        puan: puanAcik,
        puanVar: !!kahootAkisi || adimlar.some((a) => a.tur === 'soru'),
        kod: kodGoster,
        sade,
        karekod: acik && !!aktif && aktif.tur !== 'yoklama' ? yoklamaKatmani : null,
        video: aktif?.tur === 'video' && !!aktif.ayar.url && !!youtubeGomme(aktif.ayar.url),
        slayt: slaytGorunumu,
        tahta: cizimModu === 'tahta',
        akislar: kahootAkisi ? [] : akislar,
        akis: aktif ? (oturum.lesson_id ?? null) : null,
        bitis: dersBitis,
      }
    : null
  async function perdeIsi(is: PerdeIsi, deger?: string) {
    if (!oturum || oturum.bitti) return false
    if (is === 'basla') {
      if (lobi) await lobidenBasla()
      else if (quizLobi) await quizLobisindenBasla()
      else return false
    } else if (is === 'vazgec') {
      if (lobi) await dersedon()
      else setQuizLobi(null)
    } else if (is === 'final_ac') {
      if (!oyunAkisi || lobi) return false
      setFinalAcik(true)
    } else if (is === 'final_kapat') finaliKapat()
    else if (is === 'quiz_ac') tekAc('quiz')
    else if (is === 'quiz_bitir') {
      setQuizBitirSinyali((n) => n + 1)
      tekAc('quiz')
    } else if (is === 'quiz_kapat') setQuizAcik(false)
    else if (is === 'oyuna_don') await oyunaDon()
    else if (is === 'puan') tekAc(puanAcik ? null : 'puan')
    else if (is === 'kod') setKodGoster((g) => !g)
    else if (is === 'sade') setSade((x) => !x)
    else if (is === 'karekod') setYoklamaKatmani((a) => !a)
    else if (is === 'akis') await akisSec(deger ?? '')
    else if (is === 'video') return videoKomutu(deger ?? 'oynat')
    else if (is === 'tahta') setCizimModu((m) => (m === 'tahta' ? 'kapali' : 'tahta'))
    else {
      // "Perdeyi temizle": açık kalmış pencere ve araçlar kapanır, ders ekranı kalır (oyun ve lobi etkilenmez)
      tekAc(null)
      setKartOyunu(null)
      setNotAcik(false)
      setCizimModu('kapali')
      setYoklamaKatmani(false)
      setPaketKartiKapali(true)
      setOgrenciEkleAcik(false)
    }
    return true
  }
  useKopruBilgisayar({
    anahtar: kopruAnahtari,
    es: kopruEsi,
    yer: 'sahne',
    oturum: oturumId,
    perde: perdeDurumu,
    isler: {
      dersler: dersleriOku,
      ac: async (i) => {
        const s = await dersAc(i)
        if ('yol' in s) gezin(s.yol)
        return s
      },
      denemeler: ({ oturum: o }) => girisDenemeleri(o),
      ekle: async (i) => {
        const s = await ogrenciEkle(i)
        // Kumandadan yapılan ekleme perdede de duyulur: hoca kendi yapmadıysa fark eder
        if (s.durum === 'eklendi') toastGoster('Kumandadan sınıf listesine öğrenci eklendi', 'tamam', 4000)
        void gelenleriYukle()
        return s
      },
      perde: async ({ is, deger }) => ({ tamam: await perdeIsi(is, deger) }),
    },
  })
  function finaliKapat() {
    bitisKapisi.current?.kapandi(finalAnahtari)
    setFinalAcik(false)
    if (bitirSonra.current) {
      bitirSonra.current = false
      void sorupKapat()
    }
  }

  if (oturum === undefined)
    return <main className="min-h-screen flex items-center justify-center text-slate-400">Yükleniyor…</main>
  if (oturum === null)
    return (
      <main className="min-h-screen flex items-center justify-center text-slate-400">
        <p>
          Oturum bulunamadı. <Link to="/panel" className="underline">Panele dön</Link>
        </p>
      </main>
    )
  if (oturum.bitti) return <DersBitti oturum={oturum} katilan={gelenler.length} yenidenAc={dersiYenidenAc} />

  const yoklamaSahnesiMi = !(aktif?.tur === 'soru' || aktif?.tur === 'fikir' || aktif?.tur === 'oylama' || aktif?.tur === 'video' || aktif?.tur === 'oyun' || (slaytGorunumu && aktif))
  // Prova dersinin oturumu sunucuda etkinliktir; ders provasında perde gerçek dersteki gibi davranır
  const etkinlikMi = oturumEtkinlikMi(oturum) && !provaIcerigi
  bulmacaSonuRef.current = () => (etkinlikMi ? void oturumuKapat() : durakDonus())

  const ekranGoruntusuAyarla = async (acik: boolean) => {
    tercihYaz({ ekranGoruntusu: acik })
    await supabase.from('sessions').update({ ekran_goruntusu: acik }).eq('id', oturumId)
    setOturum((o) => (o ? { ...o, ekran_goruntusu: acik } : o))
  }

  /** Sihirbazdan ya da Etkinlik panelindeki öneriden gelen turu lobiyle açar */
  const turuBaslat = async (i: TurIstegi) => {
    // Seçilen soru süresi değiştiyse oyun açılmadan önce uygulanır (açık soru yoktur)
    if ((i.soruSure ?? null) !== (oturum.sure_ezme ?? null) && (await sureEzmeAyarla(oturum.id, i.soruSure ?? null, false))) setOturum((o) => (o ? { ...o, sure_ezme: i.soruSure ?? null } : o))
    roketKuraliYaz(oturum.id, i.roketKurali ?? 'ilk3')
    await kahootaGit(i.ad, i.sorular, i.mod, i.grup, i)
  }

  /** Akıştaki etkinlik kartını (Zapoot, oyun, quiz, bulmaca) kartta yazan sorular ve ayarlarla açar */
  const etkinlikKarti = !kahootAkisi && !oturum.bitti ? aktif?.ayar.etkinlik : undefined
  async function kartiBaslat() {
    const e = etkinlikKarti
    if (!e || !aktif || !oturum || !icerikId || kartMesgul || lobi || quizAcik) return
    setKartMesgul(true)
    try {
      const sorular = kartSorulari(e, await sorulariGetir(icerikId))
      if (sorular.length === 0) return toastGoster('Bu kartın soruları soru bankasından silinmiş. Kartı akış düzenlemeden yenile.', 'hata')
      if (e.tur === 'bulmaca') {
        const z = izgaraKur(haftaninKelimeleri(sorular, null), e.adet ?? 8)
        if (!z) return toastGoster('Bu kartın kelimeleri birbirine bağlanamadı. Karta kelime ekle.', 'hata')
        await bulmacaAc(z, e.soruSure ?? (e.cengel ? 300 : 45), !!e.cengel, e.cengel ? (e.grup ?? 0) : 0)
      } else if (e.tur === 'quiz') {
        await quizOlustur(oturum.course_id, e.paket.slice(0, 200), e.sureDk ?? 15, sorular.map((s) => s.id), false)
        tazeleGonder(oturum.id, 'quiz')
        tekAc('quiz')
      } else {
        turuKaydet(oturumId, sorular.map((s) => s.id))
        await turuBaslat({ ad: e.paket, sorular, mod: kartKipi(e), grup: e.grup ?? null, sureDk: null, zorluk: e.zorluk ?? 'orta', soruSure: e.soruSure ?? oturum.sure_ezme ?? null })
      }
      const yeni = [...oynanan.filter((x) => x !== aktif.id), aktif.id]
      setOynanan(yeni)
      try {
        localStorage.setItem(kartKaydi, JSON.stringify(yeni))
      } catch {
        /* saklanamazsa yenilenen perdede kart oynanmamış görünür */
      }
    } catch {
      toastGoster('Etkinlik açılamadı. Bağlantını kontrol edip tekrar dene', 'hata')
    } finally {
      setKartMesgul(false)
    }
  }
  kartIleri.current = () => {
    if (!etkinlikKarti || !aktif) return false
    if (kartMesgul) return true
    if (oynanan.includes(aktif.id)) return false
    void kartiBaslat()
    return true
  }

  const araclar = (
    <SahneAracCubugu
      oturum={oturum}
      etkinlikMi={etkinlikMi}
      akislar={akislar}
      adimlar={adimlar}
      aktif={aktif}
      aktifSira={aktifSira}
      sonAkis={sonAkis}
      devam={
        devam && devam.akis === oturum.lesson_id
          ? {
              metin: devam.metin,
              bastan: () => {
                if (devam.baslangic) void git({ id: devam.baslangic } as Adim)
                setDevam(null)
              },
            }
          : null
      }
      akisSec={(d) => void akisSec(d)}
      git={(a) => void git(a)}
      geri={() => void geri()}
      ileri={() => void ileri()}
      kahootAkisi={kahootAkisi}
      durakta={durakta}
      araAdi={cikista ? { ad: 'Çıkış sorusu', don: '↩ Derse dön' } : gecende ? { ad: 'Geçen ders', don: 'Derse geç ▶' } : bulmacada ? { ad: cengelde ? 'Çengel bulmaca' : 'Kare bulmaca', don: etkinlikMi ? '↩ Bulmacadan çık' : '↩ Derse dön' } : { ad: 'Hızlı durak', don: '↩ Slayta dön' }}
      hizliDurak={slaytGorunumu ? durakRef.current : null}
      oyun={zapootOyunu}
      yarim={yarim}
      oyunaDon={() => void oyunaDon()}
      finalAc={() => setFinalAcik(true)}
      dersedon={durakta ? durakDonus : () => void dersedon()}
      durakladi={durakladi}
      duraklat={duraklatDegistir}
      nabiz={nabiz}
      hizliBasla={{ icerikId, hafta: haftaNo, basla: turuBaslat }}
      pencere={tekAc}
      puanAcik={puanAcik}
      kumandaAcik={kumandaAcik}
      cizim={cizimModu}
      cizimSec={setCizimModu}
      not={[notAcik, setNotAcik]}
      yoklamaOzeti={yoklamaOzeti}
      kodYoklamaAyarla={kodYoklamaAyarla}
      yoklama={[acik, (a) => void yoklamaDurumu(a)]}
      karekod={acik && !yoklamaSahnesiMi ? [yoklamaKatmani, setYoklamaKatmani] : null}
      yoklamaSayisi={gelenler.length}
      bitisBildir={setDersBitis}
      ogrenciEkle={() => setOgrenciEkleAcik(true)}
      kodGoster={[kodGoster, setKodGoster]}
      mevcutGoster={!aktif || aktif.tur === 'yoklama' ? [mevcutGoster, setMevcutGoster] : null}
      sade={[sade, setSade]}
      altSerit={[
        seritVar,
        (a) => {
          const yeni: SeritTercihi = a ? 'ac' : 'kapat'
          setSeritTercihi(yeni)
          seritTercihiYaz(yeni)
        },
      ]}
      tamEkran={tamEkran}
      otoIleri={[otoIleri, otoIleriAyarla]}
      otoGec={[otoGec, otoGecAyarla]}
      tepki={[tepkiAcik, tepkiAyarla]}
      ekranGoruntusu={[oturum.ekran_goruntusu !== false, (a) => void ekranGoruntusuAyarla(a)]}
      sureDegisti={(v) => {
        tercihYaz({ sure: v })
        setOturum((o) => (o ? { ...o, sure_ezme: v } : o))
      }}
      dersiBitir={() => void dersiBitir()}
      kapatSinyali={`${aktifSira}|${zapootOyunu ?? ''}|${lobi ? 1 : 0}|${finalAcik ? 1 : 0}`}
    />
  )

  const kodSeridiGoster = !sade && kodGoster && !!kod && !yoklamaSahnesiMi

  return (
    <>
      {provaMi && <ProvaBandi oturum={oturum.id} yer={`${oturum.lesson_id ?? ''}|${oturum.aktif_adim ?? ''}`} git={(id) => void git(adimlar.find((a) => a.id === id))} ileri={() => void ileri()} geri={() => void geri()} />}
      <AracSeridi>{araclar}</AracSeridi>
      {kodSeridiGoster && !kumandaAcik && <KodSeridiKabugu oturumId={oturum.id} kod={kod} katilan={gelenler.length} acik={acik} qrGizli={!yoklamaKatmani || !!lobi} qrAc={setYoklamaKatmani} etkinlik={etkinlikMi && !lobi && !quizLobi} />}
      <div
        data-taban
        // Pencere, lobi ve finalde taban bütünüyle gizli ve dokunulmazdır; oyun sahnesi açıkken yalnız alt kontrol şeridi kalır
        data-ortulu={ustKatman >= KATMAN.menu ? '' : ustKatman >= KATMAN.oyun && !oyunKilitli ? 'icerik' : undefined}
        inert={ustKatman >= KATMAN.menu}
        className="h-dvh box-border overflow-y-auto overflow-x-hidden" style={{ paddingTop: ARAC_YUKSEKLIK, paddingRight: 'calc(var(--perde-sag, 0px) + var(--enerji-sag, 0px))', paddingBottom: 'calc(var(--perde-alt, 0px) + var(--kadro-alt, 0px))' }}>
      {aktif?.tur === 'soru' ? (
        <SoruSahnesi
          // Her soruda baştan kurulur; önceki sorunun bitmiş sayacı yeni soruya taşınmasın.
          key={aktif.id}
          oturumId={oturum.id}
          adimId={aktif.id}
          soruDurum={oturum.soru_durum}
          durakladi={durakladi}
          duraklat={duraklatDegistir}
          // Provada sanal öğrenciler "buradayım" yollamaz: herkes cevapladı sayılması için katılanların hepsi beklenir
          cevrimici={provaMi ? Math.max(cevrimici, gelenler.length) : cevrimici}
          nabizBildir={setNabiz}
          otoGec={otoGec}
          ileri={durakta || aktifSira < adimlar.length - 1 ? ileri : undefined}
          durak={durakta ? { don: durakDonus, geriSay: ustKatman < KATMAN.menu } : undefined}
          otoIleri={otoIleri && !!oyunAkisi && !lobi && !finalAcik && ustKatman < KATMAN.menu && (cevrimici > 0 || gelenler.length > 0) && aktifSira < adimlar.length - 1 ? ileri : undefined}
          oyunKilitli={oyunKilitli && zapootOyunu ? { ad: OYUNLAR[zapootOyunu].ad, emoji: OYUNLAR[zapootOyunu].emoji, oyun: zapootOyunu, adlar: gelenler.map((g) => g.ad).filter(Boolean), zombiBeceri: !zombiBeceriKapali, ileri: aktifSira < adimlar.length - 1 ? ileri : undefined, geri: aktifSira > 0 ? geri : undefined, final: otoFinal } : undefined}
        />
      ) : aktif && cikista ? (
        <CikisSahnesi oturumId={oturum.id} adimId={aktif.id} durakladi={durakladi} bitir={() => void dersiBitir()} />
      ) : aktif && gecende && (aktif.ayar as { gecen?: GecenDers }).gecen ? (
        <GecenDersSahnesi g={(aktif.ayar as { gecen: GecenDers }).gecen} ileri={durakDonus} />
      ) : aktif && bulmacada && aktif.ayar.cengel ? (
        <CengelSahnesi oturumId={oturum.id} adimId={aktif.id} izgara={aktif.ayar.cengel} sureSn={aktif.ayar.sure_sn ?? 300} takimSayisi={aktif.ayar.cengel.takim ?? 0} durakladi={durakladi} don={bulmacaSonu} donYazisi={etkinlikMi ? 'Etkinliği bitir' : 'Derse dön ▶'} />
      ) : aktif && bulmacada ? (
        <BulmacaSahnesi oturumId={oturum.id} adimlar={adimlar} sira={aktifSira} acik={soruAcikMi} durakladi={durakladi} cevrimici={provaMi ? Math.max(cevrimici, gelenler.length) : cevrimici} kelimeyiAc={kelimeyiAc} ileri={bulmacaIleri} don={bulmacaSonu} donYazisi={etkinlikMi ? 'Etkinliği bitir' : 'Derse dön ▶'} />
      ) : aktif && aktif.ayar.etkinlik ? (
        <EtkinlikKartiSahnesi
          key={aktif.id}
          e={aktif.ayar.etkinlik}
          oynandi={oynanan.includes(aktif.id)}
          mesgul={kartMesgul}
          baslat={() => void kartiBaslat()}
          ileri={aktifSira < adimlar.length - 1 ? () => void git(adimlar[aktifSira + 1]) : undefined}
        />
      ) : aktif && (aktif.tur === 'fikir' || aktif.tur === 'oylama' || aktif.tur === 'video') ? (
        <EtkinlikSahnesi
          key={aktif.id}
          oturumId={oturum.id}
          adim={aktif}
          soruDurum={oturum.soru_durum}
          durakladi={durakladi}
          kod={null}
          slayt={(() => {
            // Anket ve sıralamada ekrandaki resimler önceki slayttadır: o slayt etkinliğin üstünde görünür (pin, barometre ve eşleştirmede kendi ekranı vardır)
            if (aktif.tur !== 'oylama' || (aktif.ayar.mod !== 'gorsel_secim' && aktif.ayar.mod !== 'gorsel_siralama') || gelismisKip(aktif.ayar.secenekler)) return undefined
            for (let i = aktifSira - 1; i >= 0; i--) {
              const a = adimlar[i]
              if (a?.tur === 'slayt' && a.presentation_id) return { belge: belgeler.get(a.presentation_id), sayfaNo: a.sayfa_no ?? 1 }
            }
            return undefined
          })()}
        />
      ) : aktif?.tur === 'oyun' ? (
        <OyunSahnesi key={aktif.id} adim={aktif} ac={setKartOyunu} adlar={gelenler.map((g) => g.ad).filter(Boolean)} />
      ) : slaytGorunumu && aktif ? (
        <SlaytSahnesi
          belge={aktif.presentation_id ? belgeler.get(aktif.presentation_id) : undefined}
          sayfaNo={aktif.sayfa_no ?? 1}
          ileri={aktifSira < adimlar.length - 1 ? ileri : undefined}
          geri={aktifSira > 0 ? geri : undefined}
          sira={`${aktifSira + 1} / ${adimlar.length}`}
          tam={slaytTam}
          tamAyarla={slaytTamAyarla}
          not={aktif.ayar.not}
          bitis={dersBitis}
        />
      ) : etkinlikMi && (lobi || quizLobi || etkinlikHazirlaniyor) ? null : (
        // Etkinlikte lobi açıkken altta yoklama bileşeni hiç kurulmaz
        <YoklamaSahnesi akisYok={akislar.length === 0}
          dersegec={dersegecHedefi ? { ad: dersegecHedefi.ad, git: () => void derseGec(false), bitir: () => void derseGec(true) } : null}
          oturum={oturum}
          acik={acik}
          gelenler={gelenler}
          mevcut={mevcut}
          mevcutGoster={mevcutGoster}
          // Lobi açıkken alttaki giriş ekranı karekod göstermez: ekranda tek karekod olur
          lobiAcik={!!lobi || !!quizLobi || etkinlikHazirlaniyor}
          kod={kodGoster ? kod : null}
        />
      )}
      </div>
      {kumandaAcik && <KumandaQr oturumId={oturum.id} yoklamada={acik} telefon={esTelefon.telefon} sor={esTelefon.sor} kapat={() => setKumandaAcik(false)} />}
      {ogrenciEkleAcik && <OgrenciEklePenceresi oturum={oturum.id} eklendi={() => void gelenleriYukle()} kapat={() => setOgrenciEkleAcik(false)} />}
      <BaglantiUyarisi />
      <HocaToast />
      {provaAcik && <OyunProvasi kapat={() => setProvaAcik(false)} />}
      {rehberAcik && <Rehber kapat={() => setRehberAcik(false)} />}
      {(kahootSecimi || oyunSecimi || kartOyunu) && icerikId && (
        <OyunSihirbazi
          baslangicOyun={kartOyunu ?? undefined}
          tur={oyunSecimi || kartOyunu ? 'oyun' : 'zapoot'}
          oturumId={oturum.id}
          icerikId={icerikId}
          hafta={haftaNo}
          mevcutSure={oturum.sure_ezme ?? null}
          basla={turuBaslat}
          kapat={() => {
            setZapootSecimi(false)
            setOyunSecimi(false)
            setKartOyunu(null)
          }}
        />
      )}
      {/* Sahnesi olmayan takım yarışmasında takım toplamları ve üyeler sağdaki panelde görünür */}
      {!sade && oyunAkisi && zapootOyunu === null && turTakimli && !lobi && !finalAcik && <EnerjiPaneli oturum={oturum.id} soruAcik={oturum.soru_durum === 'acik'} />}
      {/* Her yarışmada (sahneli ya da sahnesiz, takımlı ya da bireysel) öğrencilerin tamamı alttaki kadro şeridindedir */}
      {oyunAkisi && zapootOyunu === null && seritVar && !lobi && !finalAcik && <SahneKadro oturum={oturum.id} />}
      <Cizim oturum={oturum.id} anahtar={oturum.aktif_adim ?? 'yok'} mod={cizimModu} kapat={() => setCizimModu('kapali')} bitti={!!oturum.bitti} ac={() => setCizimModu('lazer')} modDegistir={setCizimModu} kodDegistir={() => setKodGoster((g) => !g)} />
      {notAcik && <PerdeNotu key={oturum.id} dersId={oturum.course_id} baglam={`${new Date().toLocaleString('tr-TR')} · ${oturum.courses.ad}${oturum.baslik ? ` · ${oturum.baslik}` : ''}`} kapat={() => setNotAcik(false)} />}
      <TepkiKatmani oturum={oturum.id} etkin={tepkiAcik && !quizAcik && !lobi && !finalAcik} beklet={aktif?.tur === 'soru' && oturum.soru_durum === 'acik'} ayar={tepkiAyarla} />
      {quizLobi && !lobi && (
        <Lobi
          oturumId={oturum.id}
          mod={null}
          quizMi
          bulmacaMi={quizLobi.mod === 'bulmaca' || quizLobi.mod === 'cengel'}
          cengelMi={quizLobi.mod === 'cengel'}
          takimliAyar={false}
          paketAdi={quizLobi.paket ?? 'Quiz'}
          soruSayisi={quizLobi.adet ?? 0}
          sureDk={quizLobi.mod === 'bulmaca' || quizLobi.mod === 'cengel' ? null : quizLobi.sure || null}
          cevrimici={cevrimici}
          adlar={lobiAdlari}
          kod={kod ? kodBicimle(kod) : null}
          adres={kisaAdres()}
          girisAdresi={kod ? girisAdresi(kod) : undefined}
          basla={quizLobisindenBasla}
          iptal={() => setQuizLobi(null)}
        />
      )}
      {etkinlikHazirlaniyor && !lobi && !quizLobi && <Hazirlaniyor />}
      {lobi && (
        <Lobi
          oturumId={oturum.id}
          mod={lobi.mod}
          takimliAyar={turTakimli}
          paketAdi={lobi.ad}
          soruSayisi={lobi.sayi}
          sureDk={lobi.sureDk}
          cevrimici={cevrimici}
          adlar={lobiAdlari}
          kod={kod ? kodBicimle(kod) : null}
          adres={kisaAdres()}
          girisAdresi={kod ? girisAdresi(kod) : undefined}
          etkinlikMi={etkinlikMi}
          duraktaSorulan={lobi.secim ? lobi.secim.sorular.filter((s) => duraktaKullanilan.has(s.id)).length : 0}
          soruAdedi={lobi.secim ? { havuz: lobi.secim.havuz.length, mesgul: adetMesgul, sec: (n) => void lobiAdedi(n) } : undefined}
          basla={lobidenBasla}
          iptal={() => void dersedon().then(() => setLobi(null))}
          ayarlar={
            beceriOyunuMu(lobi.mod) ? (
              <div className="flex flex-wrap items-center justify-center gap-3" role="group" aria-label="Atış ayarları">
                {hedefBicimiMi(lobi.mod) && (['okculuk', 'dart'] as const).map((b) => (
                  <button key={b} aria-pressed={lobi.mod === b} className={lobi.mod === b ? 'rounded-full border border-emerald-300 bg-emerald-500/25 font-bold px-4 py-2' : 'rounded-full border border-white/15 bg-white/5 px-4 py-2'} onClick={() => void hedefAyarla({ mod: b })}>
                    {b === 'okculuk' ? '🏹 Okçuluk (rüzgârlı)' : '🎯 Dart (hızlı, merkeze cömert)'}
                  </button>
                ))}
                <label className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 cursor-pointer">
                  <input type="checkbox" checked={teselli} onChange={(e) => void hedefAyarla({ teselli: e.target.checked })} className="accent-emerald-400 w-4 h-4" />
                  {lobi.mod === 'kavga' ? 'Teselli hamlesi (yanlış cevaba çeyrek güç)' : 'Teselli atışı (yanlış cevaba çeyrek puan)'}
                </label>
              </div>
            ) : undefined
          }
        />
      )}
      {durakladi && !lobi && !finalAcik && !oturum.bitti && (
        <div className={`fixed left-1/2 -translate-x-1/2 top-16 ${KATMAN_SINIFI.yardim} flex items-center gap-3 rounded-full border-2 border-amber-300 bg-slate-950/95 py-2 pl-5 pr-2 shadow-2xl`} role="status" data-denetim="duraklatildi">
          <b className="font-display font-extrabold text-2xl text-amber-200 whitespace-nowrap">⏸ Duraklatıldı</b>
          <button className="parlak-buton rounded-full px-5 py-2 font-bold whitespace-nowrap" onClick={duraklatDegistir}>
            ▶ Devam
          </button>
        </div>
      )}
      {geriAl && (
        // Lobide başlığa ve ▶ Başlat'a binmesin diye sol üstte durur
        <div className={`fixed top-14 ${lobi ? 'left-3' : 'left-1/2 -translate-x-1/2'} ${KATMAN_SINIFI.yardim} flex flex-col items-center gap-2 max-w-[92vw]`} role="status" data-denetim="geri-al">
          <button className="rounded-full bg-slate-950/95 border border-amber-300/60 text-amber-100 font-bold text-sm px-4 py-2 shadow-xl whitespace-nowrap" onClick={() => void geriAlUygula()}>
            ↶ Geri al: {geriAl.ad} ({geriAl.kalan})
          </button>
          {geriAl.kural && <p className="rounded-2xl bg-slate-950/90 border border-white/15 px-4 py-2 text-center font-bold text-lg" data-denetim="kural">{geriAl.kural}</p>}
        </div>
      )}
      {finalAcik && <Final oturumId={oturum.id} takimli={turTakimli} beceri={zapootOyunu === 'nisan' ? 'nisan' : hedefBicimiMi(zapootOyunu) ? 'hedef' : null} kavga={zapootOyunu === 'kavga'} paylasim={etkinlikMi ? (oturum.baslik ?? 'Etkinlik') : undefined} kapat={finaliKapat} />}
      {!paketKartiKapali && !sade && !kahootAkisi && !oturum.bitti && !lobi && !finalAcik && icerikId && haftaNo !== null && adimlar.length > 1 && aktifSira === adimlar.length - 1 && !aktif?.ayar.etkinlik && ustKatman < KATMAN.menu && (
        <HaftaninPaketleri oturumId={oturumId} icerikId={icerikId} hafta={haftaNo} soruSure={oturum.sure_ezme ?? null} basla={turuBaslat} ac={tekAc} kapat={() => setPaketKartiKapali(true)} />
      )}
      {bulmacaAcik && icerikId && (
        <BulmacaPenceresi
          icerikId={icerikId}
          hafta={haftaNo}
          kapat={() => setBulmacaAcik(false)}
          baslat={async (z, sn, cengel, takim) => {
            await bulmacaAc(z, sn, cengel, takim)
            setBulmacaAcik(false)
          }}
        />
      )}
      {quizAcik && icerikId && <QuizPaneli etkinlik={etkinlikMi} dersId={oturum.course_id} icerikId={icerikId} hafta={haftaNo} katilan={gelenler.length} bitirSinyali={quizBitirSinyali} kapat={() => setQuizAcik(false)} />}
      {puanAcik && <PuanTablosu oturumId={oturum.id} kapat={() => setPuanAcik(false)} />}
      <SinifPaneli d={sinif.d} komut={sinif.komut} hata={sinif.hata} girisYanitla={sinif.girisYanitla} mod="perde" nabiz={sinif.nabiz} aktifAdimId={aktif?.id ?? null} />
      <TakimPaneli oturum={oturum.id} anahtar={null} mod="perde" dugme={false} oyun={zapootOyunu} kaydir={!!oyunAkisi && zapootOyunu === null} />
      <HocaYarisiPaneli oturum={oturum.id} anahtar={null} mod="perde" dugme={false} />
      <MerdivenPaneli oturum={oturum.id} anahtar={null} mod="perde" dugme={false} />
      <ZombiPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <RoketPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <EjderhaPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <ArenaPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <OrmanPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <KulePaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <KalePaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <HedefPaneli bicim="okculuk" oturum={oturum.id} anahtar={null} mod="perde" />
      <HedefPaneli bicim="dart" oturum={oturum.id} anahtar={null} mod="perde" />
      <NisanPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      <KavgaPaneli oturum={oturum.id} anahtar={null} mod="perde" />
      {!sade && oyunKilitli && zapootOyunu && !lobi && !finalAcik && <EnerjiPaneli oturum={oturum.id} soruAcik={oturum.soru_durum === 'acik'} />}
      {/* Sahnenin kendi öğrenci satırı varsa (KENDI_KADROSU) altta ikinci bir kadro şeridi açılmaz; hoca menüden değiştirebilir */}
      {oyunKilitli && zapootOyunu && seritVar && !lobi && !finalAcik && <SahneKadro oturum={oturum.id} />}
    </>
  )
}

/** Prova sayfasına perdenin hazır olduğunu bildirir ve provayı sıfırlama düğmesini taşır */
function ProvaBandi({ oturum, yer, git, ileri, geri }: { oturum: string; yer: string; git: (adimId: string) => void; ileri: () => void; geri: () => void }) {
  // Önizleme sayfasındaki adım listesi: perdenin yeri bildirilir, listeden ve oklardan gelen istek perdede uygulanır
  useEffect(() => {
    const [akis, adim] = yer.split('|')
    window.parent.postMessage({ tur: 'prova-yer', oturum, akis, adim }, window.location.origin)
  }, [oturum, yer])
  const isler = useRef({ git, ileri, geri })
  isler.current = { git, ileri, geri }
  useEffect(() => {
    function dinle(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.source !== window.parent) return
      const v = e.data as { tur?: string; adim?: string } | null
      if (v?.tur === 'prova-git' && v.adim) isler.current.git(v.adim)
      if (v?.tur === 'prova-ileri') isler.current.ileri()
      if (v?.tur === 'prova-geri') isler.current.geri()
    }
    window.addEventListener('message', dinle)
    return () => window.removeEventListener('message', dinle)
  }, [])
  useEffect(() => {
    // Oturum yüklendikten kısa süre sonra: gerçek zamanlı abonelik de kurulmuş olur
    const t = setTimeout(() => window.parent.postMessage({ tur: 'prova-hazir', oturum }, window.location.origin), 2500)
    return () => clearTimeout(t)
  }, [oturum])
  return (
    <div className="fixed left-2 bottom-2 z-[95] flex items-center gap-2 rounded-full bg-amber-400 text-slate-950 pl-3 pr-1 py-1 text-xs font-extrabold shadow-lg" data-denetim="prova-bandi">
      PROVA
      <button className="rounded-full bg-slate-950 text-amber-200 px-2 py-0.5" onClick={() => window.parent.postMessage({ tur: 'prova-sifirla' }, window.location.origin)}>
        Sıfırla
      </button>
    </div>
  )
}

function Hazirlaniyor() {
  const katman = useSahne('hazirlik')
  return (
    <div {...katman} className={`perde-alan ${KATMAN_SINIFI.hazirlik} bg-slate-950 flex items-center justify-center text-slate-300 text-xl`}>
      Etkinlik hazırlanıyor…
    </div>
  )
}

/** Ders bitince perdede görünen kapanış ekranı. */
function DersBitti({ oturum, katilan, yenidenAc }: { oturum: Oturum & { courses: Ders }; katilan: number; yenidenAc: () => void }) {
  // Derste bilgi yarışması oynandıysa bugünün yıldızları (ilk üç) kapanışta gösterilir
  const yildizlar = usePuanlar(oturum.id, true, 3)
  const etkinlik = oturumEtkinlikMi(oturum)
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <Konfeti />
      <section className="cam-panel rounded-[2rem] p-8 sm:p-12 text-center space-y-6 max-w-xl w-full girdi">
        <p className="suzul flex justify-center" data-denetim="bitis-gorseli">
          <UiGorsel ad={etkinlik ? 'bitti-etkinlik' : 'bitti-ders'} boyut="min(28vh, 14rem)" />
        </p>
        <div className="space-y-1">
          <h1 className="text-4xl sm:text-5xl font-extrabold renkli-yazi pb-1">{MOD_METINLERI[etkinlik ? 'etkinlik' : 'ders'].bitti}</h1>
          <p className="text-sm font-mono text-indigo-300">{dersEtiketi(oturum.courses)}</p>
          <p className="text-slate-300">{oturumAdi(oturum)}</p>
        </div>
        <p>
          <b className="text-6xl font-display font-extrabold tabular-nums">{katilan}</b>
          <span className="block text-slate-400 mt-1">{etkinlik ? 'katılımcı · takma adlar 24 saat sonra silinir' : 'öğrenci yoklamaya katıldı'}</span>
        </p>
        <RozetSeridi oturum={oturum.id} />
        {yildizlar && yildizlar.length >= 3 && (
          <div className="space-y-1">
            <p className="text-sm font-bold text-amber-200">⭐ {etkinlik ? 'Skor tablosu' : 'Bugünün yıldızları'}</p>
            <Podyum puanlar={yildizlar} />
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to="/panel" className="parlak-buton rounded-full px-6 py-3">
            🏠 Ana sayfaya dön
          </Link>
          {!etkinlik && (
            <Link to={`/panel/oturum/${oturum.id}`} className="ikincil-buton !py-3">
              Ders sonu kartı ve yoklama
            </Link>
          )}
          <button className="ikincil-buton !py-3" onClick={yenidenAc}>
            {etkinlik ? 'Etkinliği yeniden aç' : 'Dersi yeniden aç'}
          </button>
        </div>
      </section>
    </main>
  )
}

function tamEkran() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}

// ---------------------------------------------------------------------------

/** Öğrencinin tarayıcıya yazacağı site adresi (ders kodunun altında ve yoklama ekranının altında görünür). */
function AdresSeridi({ buyuk = false }: { buyuk?: boolean }) {
  return (
    <p className={`text-center ${buyuk ? 'text-lg lg:text-2xl' : 'text-sm'}`}>
      <span className="text-slate-400">🌐 Adres: </span>
      <b className="font-mono text-cyan-200 select-all">{kisaAdres()}</b>
    </p>
  )
}

function KodSeridi({ kod, buyuk = false, etiket = 'Ders kodu' }: { kod: string; buyuk?: boolean; etiket?: string }) {
  if (buyuk) {
    return (
      <div className="w-full space-y-2">
        <div className="w-full rounded-2xl bg-sari/15 border-2 border-sari px-4 py-2.5 text-center">
          <span className="text-sm lg:text-base font-bold text-slate-200 mr-3">{etiket}</span>
          <b className="font-mono font-extrabold text-3xl lg:text-4xl tracking-wider text-sari">{kodBicimle(kod)}</b>
        </div>
        <AdresSeridi buyuk />
      </div>
    )
  }
  return (
    <div className="text-center text-slate-300 space-y-0.5 text-sm">
      <p>
        Derse katıl kodu: <b className="font-mono text-sari tracking-widest text-xl">{kodBicimle(kod)}</b>
      </p>
      <AdresSeridi />
    </div>
  )
}

function SlaytSahnesi({
  belge,
  sayfaNo,
  ileri,
  geri,
  sira,
  tam,
  tamAyarla,
  not,
  bitis,
}: {
  belge: Parameters<typeof SlaytCizimi>[0]['belge']
  sayfaNo: number
  ileri?: () => void
  geri?: () => void
  sira: string
  /** Telefonda slayt tam ekran: çift dokunma açar ve kapatır */
  tam: boolean
  tamAyarla: (a: boolean) => void
  /** Adımın hoca notu: yalnız telefon genişliğinde ve hoca dokununca görünür, projeksiyona çıkmaz */
  not?: string
  /** Ders sayacının biteceği an: telefonda çubukta yer olmadığı için burada yazar */
  bitis: number | null
}) {
  const [dar] = useState(() => window.innerWidth < 640 || (window.innerHeight < 500 && 'ontouchstart' in window))
  const [notAcik, setNotAcik] = useState(false)
  const simdi = useDakikaSaati(dar && !!bitis)
  useEffect(() => setNotAcik(false), [not])
  // Sola kaydır = sonraki, sağa kaydır = önceki. Tek dokunuşla geçiş yalnız tam ekrandadır: dersi izlerken yanlışlıkla ilerlemesin
  const dokunus = useDokunus((h) => {
    if (h === 'cift') tamAyarla(!tam)
    else (h === 'ileri' ? ileri : geri)?.()
  })
  const kaydirma = useDokunus((h) => (h === 'cift' ? tamAyarla(true) : (h === 'ileri' ? ileri : geri)?.()), false, false)
  const dokunmatik = tam ? dokunus : kaydirma
  return (
    <main
      data-denetim="icerik" data-tam={tam ? '' : undefined} className={`bg-black flex flex-col select-none ${tam ? 'fixed inset-0 z-[66] touch-none' : 'relative group touch-pan-y'}`} style={tam ? undefined : { height: `calc(100dvh - ${ARAC_YUKSEKLIK}px - var(--perde-alt, 0px))` }}
      {...(tam || dar ? dokunmatik : {})}
    >
      <SlaytCizimi belge={belge} sayfaNo={sayfaNo} className="flex-1 min-h-0" />
      {notAcik && not && <p className="max-h-[35dvh] flex-none overflow-y-auto whitespace-pre-line border-t border-amber-300/40 bg-amber-950 p-3 text-sm text-amber-50">{not}</p>}
      {/* Adım okları slaydın altında ayrı bir şerittedir; slaydın üstüne binmez (telefonda da okunur) */}
      <div className={`flex-none h-12 flex items-center justify-center gap-4 bg-slate-950/90 border-t border-white/10 ${dar ? 'px-2 !gap-2' : 'pl-24'}`}>
        {dar && not && (
          <button className="h-10 rounded-xl bg-amber-500/25 px-3 text-xs font-bold text-amber-100" aria-pressed={notAcik} onClick={() => setNotAcik((a) => !a)}>
            📝 Not
          </button>
        )}
        <button onClick={geri} disabled={!geri} aria-label="Önceki adım" className="h-10 w-16 rounded-xl bg-white/10 text-white text-2xl disabled:opacity-25 active:scale-95">
          ‹
        </button>
        <span className="text-xs text-slate-300 tabular-nums w-14 text-center">
          {sira}
          {dar && bitis && <span className="block text-[11px] font-bold text-emerald-300">{kalanDakika(bitis, simdi)}</span>}
        </span>
        <button onClick={ileri} disabled={!ileri} aria-label="Sonraki adım" className="h-10 w-16 rounded-xl bg-white/10 text-white text-2xl disabled:opacity-25 active:scale-95">
          ›
        </button>
        {(dar || tam) && (
          <button className="h-10 rounded-xl bg-white/10 px-3 text-xs font-bold text-white" data-denetim="slayt-tam" onClick={() => tamAyarla(!tam)}>
            {tam ? '✕ Küçült' : '⛶ Tam'}
          </button>
        )}
      </div>
    </main>
  )
}

/** Sunucudan dönen yoklama QR'ını (6 sn'de bir yenilenir) ve geri sayım oranını verir; yoklama kapalıysa QR yoktur. */
function useDonenQr(oturumId: string, acik: boolean) {
  const [qr, setQr] = useState<string | null>(null)
  const [qrHata, setQrHata] = useState(false)
  const [kalan, setKalan] = useState({ ms: 6000, toplam: 6000, an: Date.now() })
  const [simdi, setSimdi] = useState(Date.now())

  // Dönen QR: sunucudan güncel kodu al, pencere bitince yenisini iste.
  useEffect(() => {
    if (!acik) {
      setQr(null)
      return
    }
    let iptal = false
    let zamanlayici: ReturnType<typeof setTimeout>
    async function yenile() {
      const { data, error } = await supabase.rpc('qr_token', { p_session: oturumId })
      if (iptal) return
      if (error || !data) {
        setQrHata(true)
        zamanlayici = setTimeout(yenile, 3000)
        return
      }
      setQrHata(false)
      const { token, kalan_ms } = data as { token: string; kalan_ms: number }
      const resim = await QRCode.toDataURL(katilimAdresi(oturumId, token), {
        // L: daha az ve daha iri kare; amfinin arka sıralarından okumak kolaylaşır.
        errorCorrectionLevel: 'L',
        margin: 1,
        width: 720,
        color: { dark: '#040711', light: '#ffffff' },
      })
      if (iptal) return
      setQr(resim)
      setKalan({ ms: kalan_ms, toplam: 6000, an: Date.now() })
      zamanlayici = setTimeout(yenile, Math.max(500, kalan_ms + 150))
    }
    yenile()
    // Arka plandaki sekmede zamanlayıcılar yavaşlar: öne gelince bayat karekod beklemeden değiştirilir
    function gorunur() {
      if (document.visibilityState !== 'visible') return
      clearTimeout(zamanlayici)
      void yenile()
    }
    document.addEventListener('visibilitychange', gorunur)
    return () => {
      iptal = true
      clearTimeout(zamanlayici)
      document.removeEventListener('visibilitychange', gorunur)
    }
  }, [acik, oturumId])

  // Geri sayım çubuğu
  useEffect(() => {
    const t = setInterval(() => setSimdi(Date.now()), 200)
    return () => clearInterval(t)
  }, [])
  const kalanOran = Math.max(0, Math.min(1, (kalan.ms - (simdi - kalan.an)) / kalan.toplam))
  return { qr, qrHata, kalanOran }
}

/** Slayt, soru ve etkinlik ekranlarında sağ kenardaki kod şeridi (kod, adres ve yoklama açıksa küçük karekod). */
function KodSeridiKabugu({ oturumId, kod, katilan, acik, qrGizli, qrAc, etkinlik }: { oturumId: string; kod: string; katilan: number; acik: boolean; qrGizli: boolean; qrAc: (ac: boolean) => void; /** Etkinlik sürüyor (lobi dışında): küçük giriş karekodu ve büyütme */ etkinlik: boolean }) {
  const { qr, qrHata, kalanOran } = useDonenQr(oturumId, acik && !qrGizli)
  const [girisQr, setGirisQr] = useState<string | null>(null)
  const [buyuk, setBuyuk] = useState(false)
  useEffect(() => {
    if (!etkinlik) return
    let iptal = false
    void QRCode.toDataURL(girisAdresi(kod), { margin: 1, width: 640, errorCorrectionLevel: 'M' }).then((r) => !iptal && setGirisQr(r))
    return () => {
      iptal = true
    }
  }, [etkinlik, kod])
  useEffect(() => {
    if (!buyuk) return
    const bas = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setBuyuk(false)
    }
    window.addEventListener('keydown', bas, true)
    return () => window.removeEventListener('keydown', bas, true)
  }, [buyuk])
  return (
    <>
      <KodSerit kod={kodBicimle(kod)} adres={kisaAdres()} qr={acik ? qr : null} qrHata={qrHata} kalanOran={kalanOran} katilan={katilan} acik={acik} qrGizli={qrGizli} qrAc={qrAc} donuyor={acik} girisQr={etkinlik ? girisQr : null} buyut={() => setBuyuk(true)} />
      {buyuk && etkinlik && girisQr && (
        <button type="button" data-denetim="buyuk-kod" onClick={() => setBuyuk(false)} className="fixed inset-0 z-[95] bg-slate-950/97 flex flex-col items-center justify-center gap-[2vh] p-[3vh]" aria-label="Büyük kodu kapat">
          <img src={girisQr} alt="Giriş karekodu" className="h-[60vh] w-[60vh] max-w-[90vw] object-contain rounded-2xl bg-white" />
          <span className="font-mono font-extrabold text-sari tracking-widest text-[min(14vh,14vw)] leading-none">{kodBicimle(kod)}</span>
          <span className="text-2xl text-slate-200">{kisaAdres()}</span>
          <span className="text-sm text-slate-400">Kapatmak için dokun ya da Esc</span>
        </button>
      )}
    </>
  )
}

function YoklamaSahnesi({
  dersegec,
  oturum,
  acik,
  gelenler,
  mevcut,
  mevcutGoster,
  kod,
  lobiAcik = false,
  akisYok = false,
}: {
  akisYok?: boolean
  dersegec: { ad: string; git: () => void; bitir: () => void } | null
  oturum: Oturum & { courses: Ders }
  acik: boolean
  gelenler: Gelen[]
  mevcut: number
  mevcutGoster: boolean
  kod: string | null
  lobiAcik?: boolean
}) {
  const oturumId = oturum.id
  const etkinlik = oturumEtkinlikMi(oturum)
  const { qr, qrHata, kalanOran } = useDonenQr(oturumId, acik)
  // Yoklama kapalıyken kodu taşıyan giriş karekodu (yoklama yazmaz)
  const [girisQr, setGirisQr] = useState<string | null>(null)
  useEffect(() => {
    if (acik || !kod) return
    let iptal = false
    QRCode.toDataURL(girisAdresi(kod.replace(/\D/g, '')), { margin: 1, width: 640, errorCorrectionLevel: 'M' }).then((r) => !iptal && setGirisQr(r))
    return () => {
      iptal = true
    }
  }, [acik, kod])
  const oran = mevcut ? gelenler.length / mevcut : 0
  const metin = MOD_METINLERI[etkinlik ? 'etkinlik' : 'ders']


  // "Derse geç" düğmeleri varken kısa perdede karekod küçülür; ders kodu ve adres ekranda kalır
  const qrEni = dersegec ? 'max-w-[min(42vh,600px,max(240px,100vh_-_480px))]' : 'max-w-[min(42vh,600px)]'
  return (
    <main className="min-h-full flex flex-col p-5 lg:p-8 gap-5">
      <header className="flex items-center gap-4">
        <div className="min-w-0">
          <p className="text-sm font-mono text-indigo-300">{dersEtiketi(oturum.courses)}</p>
          <h1 className="text-2xl lg:text-3xl font-extrabold truncate">{oturumAdi(oturum)}</h1>
        </div>
      </header>

      {!dersegec && !etkinlik && akisYok && (
        <div className="flex items-center justify-center gap-3 text-slate-300" data-denetim="akis-yok">
          <UiGorsel ad="bos-akis" boyut={64} />
          <p className="text-sm lg:text-base max-w-xl">
            Bu derste slayt akışı yok. Yoklamayı burada alabilirsin; slayt göstermek için <b>Dersler</b> sayfasında ders içeriğine sunum yükleyip bir akış oluştur.
          </p>
        </div>
      )}
      {dersegec && !etkinlik && acik && (
        <div className="flex flex-wrap items-center justify-center gap-3" data-denetim="derse-gec">
          <button className="parlak-buton rounded-2xl px-6 py-3 text-lg font-extrabold" onClick={dersegec.bitir} title={`${dersegec.ad}: yoklama kapanır ve ders açılır`}>
            ▶ Yoklamayı bitir ve derse geç
          </button>
          <button className="ikincil-buton" onClick={dersegec.git} title="Ders açılır; geç gelenler karekodu okutabilir, yoklamayı ⋯ menüsünden kapatırsın">
            Yoklama açık kalsın, derse geç
          </button>
        </div>
      )}
      {dersegec && (etkinlik || !acik) && (
        <button className="parlak-buton rounded-2xl px-6 py-3 text-lg font-extrabold self-center" onClick={dersegec.git}>
          ▶ {etkinlik ? 'Etkinliğe geç' : 'Derse geç'}: {dersegec.ad.length > 40 ? `${dersegec.ad.slice(0, 39)}…` : dersegec.ad}
        </button>
      )}

      <GirisEkrani
        sol={
          acik ? (
            <>
              <p className="text-xl lg:text-2xl font-display font-extrabold text-center">📲 Kamerayı aç, QR'ı okut, numaranı gir</p>
              <div className={`bg-white rounded-[2rem] p-3 w-full ${qrEni} aspect-square flex shrink-0 items-center justify-center shadow-[0_0_90px_rgba(124,92,255,0.6)] ring-8 ring-white/10`}>
                {qr ? (
                  <img src={qr} alt="Yoklama QR kodu" className="w-full h-full [image-rendering:pixelated]" />
                ) : (
                  <span className="text-slate-400 text-sm">{qrHata ? 'Sunucuya ulaşılamıyor, deneniyor…' : 'Hazırlanıyor…'}</span>
                )}
              </div>
              <div className={`w-full ${qrEni} h-1.5 shrink-0 rounded-full bg-white/10 overflow-hidden`}>
                <div className="h-full bg-linear-to-r from-pink-500 to-violet-500 transition-[width] duration-200 ease-linear" style={{ width: `${kalanOran * 100}%` }} />
              </div>
              {kod ? (
                <KodSeridi kod={kod} buyuk />
              ) : (
                <p className="text-xs text-slate-400">Karekod birkaç saniyede bir değişir; fotoğrafı başkasına gönderilen karekod işe yaramaz.</p>
              )}
            </>
          ) : (
            <div className="text-center space-y-3">
              <p className="text-sm font-mono uppercase tracking-widest text-slate-400">
                {etkinlik ? 'Karekodu okut ya da kodu yaz, takma adını gir' : gelenler.length ? 'Yoklama kapandı' : 'Yoklama kapalı'}
              </p>
              {!etkinlik && gelenler.length > 0 && (
                <>
                  <p className="text-6xl font-extrabold">{gelenler.length}</p>
                  <p className="text-slate-300">öğrenci derse katıldı</p>
                </>
              )}
              {etkinlik && girisQr && !acik && !lobiAcik && <img src={girisQr} alt="Giriş karekodu" className="rounded-2xl bg-white p-2 [image-rendering:pixelated]" style={{ width: 'min(34vh, 380px)', height: 'min(34vh, 380px)' }} />}
              {kod && <KodSeridi kod={kod} buyuk etiket={metin.kod} />}
            </div>
          )
        }
        sag={
          <>
            <Katilanlar simgeli={etkinlik} baslik={metin.katilan} sayi={gelenler.length} adlar={gelenler.map((g) => g.ad)} ek={mevcutGoster && !etkinlik ? <span className="text-3xl lg:text-4xl text-slate-400 font-bold"> / {mevcut}</span> : undefined} />
            {mevcutGoster && !etkinlik && mevcut > 0 && (
              <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-linear-to-r from-emerald-400 to-cyan-400 transition-[width] duration-500" style={{ width: `${oran * 100}%` }} />
              </div>
            )}
          </>
        }
      />
      {/* Adres kodla birlikte zaten yazılıdır; yalnız kod gizliyken altta gösterilir */}
      {!kod && (
        <footer className="cam-panel rounded-2xl px-5 py-3 text-center">
          <AdresSeridi buyuk />
        </footer>
      )}
    </main>
  )
}

/** Hocanın telefonuyla okutacağı kumanda QR'ı. Öğrencilere gösterilmemeli. */
function OgrenciEklePenceresi({ oturum, eklendi, kapat }: { oturum: string; eklendi: () => void; kapat: () => void }) {
  const katman = useSahne('menu')
  return (
    <div {...katman} className={`fixed inset-0 bg-black/80 flex items-center justify-center p-4 ${KATMAN_SINIFI.menu}`} onClick={kapat}>
      <div role="dialog" aria-modal="true" aria-label="Sınıf listesine öğrenci ekle" className="cam-panel max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <h2 className="flex-1 text-lg font-bold">Sınıf listesine öğrenci ekle</h2>
          <button className="ikincil-buton !py-1" onClick={kapat}>
            Kapat
          </button>
        </div>
        <OgrenciEkle oturum={oturum} eklendi={eklendi} />
      </div>
    </div>
  )
}

function KumandaQr({ oturumId, yoklamada, telefon, sor, kapat }: { oturumId: string; yoklamada: boolean; telefon: boolean; sor: () => void; kapat: () => void }) {
  const katman = useSahne('menu')
  const [qr, setQr] = useState<string | null>(null)
  const [hata, setHata] = useState(false)
  // Öğrenciler yoklama karekodunu okuturken perdede ikinci bir karekod kendiliğinden belirmez
  const [istendi, setIstendi] = useState(false)
  const gizli = !istendi && (telefon || yoklamada)
  useEffect(sor, [sor])

  useEffect(() => {
    supabase.rpc('kumanda_anahtari', { p_session: oturumId }).then(async ({ data, error }) => {
      if (error || !data) {
        setHata(true)
        return
      }
      const hedef = oku(hedefAdimAnahtari(oturumId))
      setQr(await QRCode.toDataURL(`${kokAdres()}#/kumanda?s=${oturumId}&k=${data as string}${hedef ? `&h=${hedef}` : ''}`, { margin: 1, width: 480 }))
    })
  }, [oturumId])

  return (
    <div {...katman} className={`fixed inset-0 bg-black/80 flex items-center justify-center p-4 ${KATMAN_SINIFI.menu}`} onClick={kapat}>
      <div className="cam-panel rounded-3xl p-6 max-w-sm w-full text-center space-y-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold">Telefonunu kumanda yap</h2>
        {gizli ? (
          <div className="space-y-3" data-denetim="kumanda-gizli">
            <p className="text-sm text-slate-300">
              {telefon ? '✓ Telefonun bağlı, kumanda onda açık.' : 'Yoklama açık: öğrenciler perdedeki kodları okutuyor. Kumanda kodunu okutan öğrenci dersi yönetebilir.'}
            </p>
            {!telefon && <p className="text-xs text-slate-400">Telefonunu dersten önce, Bugün sayfasındaki "Kumandayı bağla" ile bağlarsan burada kod göstermen gerekmez.</p>}
            <button className="ikincil-buton w-full" onClick={() => setIstendi(true)}>
              Karekodu yine de göster
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-300">Bu kodu kendi telefonunla okut. Okutan kişi dersi yönetebilir, bu yüzden perdede uzun süre açık bırakma.</p>
            <div className="bg-white rounded-2xl p-3 aspect-square flex items-center justify-center">
              {qr ? <img src={qr} alt="Kumanda QR kodu" className="w-full" /> : <span className="text-slate-400 text-sm">{hata ? 'Kod alınamadı.' : 'Hazırlanıyor…'}</span>}
            </div>
          </>
        )}
        <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold w-full" onClick={kapat}>
          Kapat
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Bilgi yarışması

function usePuanlar(oturumId: string, etkin: boolean, limit: number) {
  const [puanlar, setPuanlar] = useState<PuanSatiri[] | null>(null)
  useEffect(() => {
    if (!etkin) return
    supabase
      .rpc('puan_tablosu', { p_session: oturumId, p_limit: limit })
      .then(({ data }) => setPuanlar((data as PuanSatiri[] | null) ?? []))
  }, [oturumId, etkin, limit])
  return puanlar
}

function PuanListesi({ puanlar, buyuk = false }: { puanlar: PuanSatiri[]; buyuk?: boolean }) {
  if (puanlar.length === 0) return <p className="text-slate-400 text-center">Henüz cevap yok.</p>
  return (
    <ol className="space-y-2">
      {puanlar.map((p, i) => (
        <li
          key={`${p.ad}-${i}`}
          className={`flex items-center gap-4 rounded-2xl px-5 ${buyuk ? 'py-3 text-2xl' : 'py-2 text-lg'} ${
            i === 0 ? 'bg-amber-400/20 text-amber-100' : 'bg-white/5'
          }`}
        >
          <span className="w-10 font-mono text-slate-400 text-center">{p.sira <= 3 ? ['🥇', '🥈', '🥉'][p.sira - 1] : p.sira}</span>
          <span className="flex-1 font-bold truncate">{p.ad}</span>
          <span className="font-mono tabular-nums">{p.puan}</span>
        </li>
      ))}
    </ol>
  )
}

/** Perdede bir soru: süre işlerken soru ve şıklar; süre bitince doğru şık, dağılım ve ilk 5. */
function SoruSahnesi({
  oturumId,
  adimId,
  soruDurum,
  oyunKilitli,
  cevrimici = 0,
  nabizBildir,
  otoGec = false,
  otoIleri,
  durak,
  ileri,
  durakladi,
  duraklat,
}: {
  durakladi: boolean
  duraklat: () => void
  /** Perde oyunu yokken sonuçtan sonra görünen "Sonraki" düğmesi */
  ileri?: () => void
  oturumId: string
  adimId: string
  soruDurum: 'acik' | 'sonuc' | null
  /** Derse bağlı telefon sayısı (presence); herkes cevap verdiyse soru kendiliğinden kapanır */
  cevrimici?: number
  /** Açık soruda cevap ve çevrimiçi sayısını üst çubuğa bildirir; soru kapanınca null */
  nabizBildir?: (n: { cevap: number; cevrimici: number } | null) => void
  otoGec?: boolean
  /** Verilirse (Zapoot ve oyunlar) sonuç birkaç saniye göründükten sonra bu çağrılır ve sonraki soruya geçilir */
  otoIleri?: () => void
  /** Hızlı durak: sonuçtan sonra slayta dönülür; `geriSay` kapalıyken (pencere açık) sayaç durur */
  durak?: { don: () => void; geriSay: boolean }
  /** Zapoot'ta perde oyunu seçiliyse: soru ekranı yerine yalnızca kontrol çubuğu çizilir (sorular telefonlardadır) */
  oyunKilitli?: { ad: string; emoji: string; oyun: OyunAnahtari; adlar: string[]; ileri?: () => void; geri?: () => void; final?: () => void; zombiBeceri?: boolean }
}) {
  // Sınıf soruyu perdede de görsün diye oyunlarda soru ve şıklar varsayılan olarak açıktır; hocanın seçimi saklanır
  const [soruGoster, setSoruGosterDurum] = useState(() => {
    const secim = oku('amfi_perde_soru')
    // Dar hoca ekranında (telefon) soru kartı araçların üstüne binerdi; orada kapalı başlar
    return secim === null ? window.innerWidth >= 900 && window.innerHeight >= 560 : secim === '1'
  })
  const setSoruGoster = (f: (g: boolean) => boolean) =>
    setSoruGosterDurum((g) => {
      const yeni = f(g)
      sakla('amfi_perde_soru', yeni ? '1' : '0')
      return yeni
    })
  const [durum, setDurum] = useState<DersDurumu['adim']>(null)
  const [kalan, kalanKur] = useSayac(durakladi)
  const [cevap, setCevap] = useState(0)
  const [ilkTur, setIlkTur] = useState<number[] | null>(null)
  const [akranMesgul, setAkranMesgul] = useState(false)
  const kapatildi = useRef<string | null>(null)
  const sonuc = soruDurum === 'sonuc'

  useEffect(() => {
    setIlkTur(null)
    void sahneNotuOku(oturumId).then((not) => {
      if (not.tur1?.a === adimId) setIlkTur(not.tur1.d)
    })
  }, [oturumId, adimId])
  // İlk 5 her soruda değil, her 3 soruda bir (son soruda finalin podyumu vardır)
  const araTablo = !durak && !!durum && durum.sira % 3 === 0 && durum.sira < durum.toplam
  const puanlar = usePuanlar(oturumId, sonuc && araTablo, 5)
  const [otoDurdu, setOtoDurdu] = useState(false)
  // Beceri aşaması olan oyunlarda nişan (8 sn) ve otomatik atış bitmeden sonraki soruya geçilmez
  const otoSure = beceriOyunuMu(oyunKilitli?.oyun) || (oyunKilitli?.oyun === 'zombi' && oyunKilitli.zombiBeceri) ? 16 : oyunKilitli ? 10 : durak ? 12 : araTablo ? 10 : 6
  const otoGecis = durak ? (durak.geriSay ? durak.don : undefined) : otoIleri
  const [otoKalan, setOtoKalan] = useState<number | null>(null)

  // Soru bilgisi (şıkların karışık sırası sunucudan gelir) ve sonuç. Adım değişikliği veritabanına
  // henüz yazılmadıysa sunucu eski adımı döndürür; doğru adım gelene kadar kısa aralıkla yeniden sorulur.
  useEffect(() => {
    let iptal = false
    let zamanlayici: ReturnType<typeof setTimeout>
    async function sor(deneme: number) {
      const { data } = await supabase.rpc('ders_durumu', { p_session: oturumId })
      if (iptal) return
      const d = data as DersDurumu | null
      if (!d?.adim || d.adim.id !== adimId) {
        if (deneme < 20) zamanlayici = setTimeout(() => sor(deneme + 1), 400)
        return
      }
      setDurum(d.adim)
      setCevap(d.adim.cevap_sayisi ?? 0)
      if (d.adim.soru_durum === 'acik') kalanKur(d.adim.kalan_ms)
    }
    sor(0)
    return () => {
      iptal = true
      clearTimeout(zamanlayici)
    }
  }, [oturumId, adimId, soruDurum, kalanKur])

  // Hoca süreyi değiştirince (menüden) yeni süre ve kalan hemen alınır
  useEffect(() => {
    const dinle = (e: Event) => {
      const d = (e as CustomEvent<{ kalan_ms: number | null }>).detail
      if (typeof d?.kalan_ms === 'number') kalanKur(d.kalan_ms)
      supabase.rpc('ders_durumu', { p_session: oturumId }).then(({ data }) => {
        const v = data as DersDurumu | null
        if (v?.adim?.id === adimId) setDurum(v.adim)
      })
    }
    window.addEventListener(SURE_OLAYI, dinle)
    return () => window.removeEventListener(SURE_OLAYI, dinle)
  }, [oturumId, adimId, kalanKur])

  useEffect(() => {
    if (!nabizBildir) return
    nabizBildir(soruDurum === 'acik' ? { cevap, cevrimici } : null)
    return () => nabizBildir(null)
  }, [nabizBildir, soruDurum, cevap, cevrimici])
  // Gelen cevaplar soru açıkken 2 saniyede bir sayılır (kimin ne seçtiği sonuçta açıklanır).
  useEffect(() => {
    if (soruDurum !== 'acik') return
    let iptal = false
    const say = async () => {
      const { count } = await supabase.from('responses').select('cihaz_id', { count: 'exact', head: true }).eq('session_id', oturumId).eq('step_id', adimId)
      if (!iptal && typeof count === 'number') setCevap((c) => Math.max(c, count))
    }
    const t = setInterval(() => void say(), 2000)
    return () => {
      iptal = true
      clearInterval(t)
    }
  }, [oturumId, adimId, soruDurum])

  // Yarışma müziği, son 5 saniyede geri sayım tıkı, süre bitince zil, sonuçta çan
  const dagilimToplam = durum?.dagilim?.reduce((a, b) => a + b, 0) ?? 0
  const cogunlukDogru = dagilimToplam > 0 && typeof durum?.dogru_index === 'number' ? (durum.dagilim?.[durum.dogru_index] ?? 0) / dagilimToplam >= 0.5 : undefined
  useSoruSesi(durakladi ? null : soruDurum, kalan === null ? null : Math.ceil(kalan / 1000), cogunlukDogru)

  const sonucuGoster = useCallback(() => {
    kapatildi.current = adimId
    supabase.from('sessions').update({ soru_durum: 'sonuc' }).eq('id', oturumId).eq('soru_durum', 'acik').then(() => {})
  }, [oturumId, adimId])

  /**
   * Soru açıkken süreyi uzatır. Tek sunucu çağrısıdır (okuma yok, yarış yok); sunucu telefonlara yeni kalan süreyi yayınlar,
   * perdedeki sayaç dönen kalan süreyle hemen düzelir. Hata sessiz geçmez.
   */
  const sureUzat = useCallback(
    async (sn: number) => {
      const { data, error } = await supabase.rpc('soru_suresi_uzat', { p_session: oturumId, p_sn: sn })
      const v = data as { durum?: string; hata?: string; kalan_ms?: number } | null
      if (error || !v || v.durum !== 'tamam') {
        toastGoster(v?.hata === 'soru_acik_degil' ? 'Soru artık açık değil, süre uzatılamadı' : 'Süre uzatılamadı, tekrar dene', 'hata')
        return
      }
      if (typeof v.kalan_ms === 'number') kalanKur(v.kalan_ms)
      toastGoster(`+${sn} sn`)
    },
    [oturumId, kalanKur],
  )

  const akranTurunuBaslat = useCallback(async () => {
    if (akranMesgul || ilkTur || !durum?.secenekler?.length) return
    setAkranMesgul(true)
    try {
      const { data } = await supabase.from('responses').select('secim').eq('session_id', oturumId).eq('step_id', adimId)
      const kayit = dagilimHesapla(
        ((data ?? []) as { secim: number }[]).map((r) => r.secim),
        durum.secenekler.length,
      )
      await supabase.from('responses').delete().eq('session_id', oturumId).eq('step_id', adimId)
      await supabase.from('sessions').update({ soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', oturumId)
      // Tartışma için ek 60 saniye kazandır
      const { data: uzat } = await supabase.rpc('soru_suresi_uzat', { p_session: oturumId, p_sn: 60 })
      const yeniKalan = (uzat as { kalan_ms?: number } | null)?.kalan_ms
      if (typeof yeniKalan === 'number') kalanKur(yeniKalan)
      kapatildi.current = null
      setCevap(0)
      setIlkTur(kayit)
      void sahneNotuYaz(oturumId, { tur1: { a: adimId, d: kayit } })
      void yayinGonder(tazeleKonusu(oturumId), 'akran_tur2', { adimId })
      tazeleGonder(oturumId, 'perde', 'bilgi')
      toastGoster('🗣️ 2. Tur başladı: Yanınızdakiyle tartışıp yeniden oylayın')
    } finally {
      setAkranMesgul(false)
    }
  }, [akranMesgul, ilkTur, durum?.secenekler, oturumId, adimId, kalanKur])

  // Süre bitince doğru cevap kendiliğinden açıklanır (bir kez).
  useEffect(() => {
    if (soruDurum === 'acik' && !durakladi && kalan === 0 && kapatildi.current !== adimId) sonucuGoster()
  }, [soruDurum, durakladi, kalan, adimId, sonucuGoster])

  // Çevrimiçi herkes cevap verdiyse süre dolmasını bekleme: 1,5 saniye sonra sonuç açılır
  useEffect(() => {
    if (!otoGec || durakladi || soruDurum !== 'acik' || cevrimici < 1 || cevap < cevrimici) return
    const t = setTimeout(() => {
      if (kapatildi.current !== adimId) sonucuGoster()
    }, 1500)
    return () => clearTimeout(t)
  }, [otoGec, durakladi, soruDurum, cevrimici, cevap, adimId, sonucuGoster])

  // Sonuç birkaç saniye göründükten sonra sonraki soruya kendiliğinden geç (hoca "Dur" diyebilir)
  useEffect(() => {
    if (!otoGecis || !sonuc || otoDurdu || durakladi || !durum) {
      setOtoKalan(null)
      return
    }
    const hedefAni = Date.now() + otoSure * 1000
    setOtoKalan(otoSure)
    const t = setInterval(() => {
      const k = Math.ceil((hedefAni - Date.now()) / 1000)
      if (k <= 0) {
        clearInterval(t)
        setOtoKalan(null)
        otoGecis()
      } else setOtoKalan(k)
    }, 250)
    return () => clearInterval(t)
  }, [otoGecis, sonuc, otoDurdu, durakladi, otoSure, !!durum])

  // Yorumcu bandı: oyunlarda sonuç açılınca sınıfın doğru oranına göre tek satırlık yorum
  const sinifOranlari = useRef<number[]>([])
  useEffect(() => {
    if (!oyunKilitli || !sonuc || !durum?.dagilim || durum.dogru_index === undefined || durum.dogru_index === null) return
    const toplam = durum.dagilim.reduce((a, b) => a + b, 0)
    if (toplam === 0) return
    const oran = (100 * (durum.dagilim[durum.dogru_index] ?? 0)) / toplam
    sinifOranlari.current = [...sinifOranlari.current, oran]
    yorumYayinla(sinifYorumlari(oran, durum.sira, durum.toplam, sinifOranlari.current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sonuc, durum?.dagilim])

  // Oyunun son sorusunun sonucu birkaç saniye göründükten sonra ortak final (podyum + "Tümünü göster") kendiliğinden açılır
  const finalAcildi = useRef(false)
  useEffect(() => {
    if (!oyunKilitli?.final || !sonuc || durakladi || !durum || durum.sira < durum.toplam || finalAcildi.current) return
    const t = setTimeout(() => {
      finalAcildi.current = true
      oyunKilitli.final?.()
    }, 9000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sonuc, durakladi, durum?.sira, durum?.toplam])

  // Yoklamasız oturumda başlangıç sahnesi için kodla katılanların takma adları
  const [takmaAdlar, setTakmaAdlar] = useState<string[]>([])
  const baslangicta = !!oyunKilitli && (durum?.sira ?? 1) === 1
  useEffect(() => {
    if (!baslangicta) return
    const cek = () =>
      supabase
        .from('session_players')
        .select('takma_ad')
        .eq('session_id', oturumId)
        .then(({ data }) => {
          const l = ((data ?? []) as { takma_ad: string }[]).map((r) => r.takma_ad)
          setTakmaAdlar((e) => (e.join('|') === l.join('|') ? e : l))
        })
    void cek()
    const t = setInterval(() => void cek(), 4000)
    return () => clearInterval(t)
  }, [baslangicta, oturumId])

  const secenekler = durum?.secenekler ?? []
  const toplamCevap = sonuc && durum?.dagilim ? durum.dagilim.reduce((a, b) => a + b, 0) : cevap
  const geride = !sonuc && geridekiVar(cevap, cevrimici, kalan, durum?.sure_sn ?? 20)

  const herkesYanlis = !!durum?.dagilim && (durum.dagilim[durum.dogru_index ?? -1] ?? 0) === 0

  // Perde oyunu seçiliyse: oyun sahnesi tam ekrandır (ayrı bileşen). Burada yalnızca oyunun altındaki zemin, araç çubuğu ve
  // soru kontrolü vardır; süre, sonuç ve müzik mantığı yukarıda aynen çalışmaya devam eder.
  if (oyunKilitli) {
    return (
      <>
        {/* Başlangıç sahnesi ilk sorunun sonucu açılana kadar durur ve kendi kendine oynamaz. Sonrasında gerçek verili oyun
            sahnesi vardır; o, oyun boyunca birikir ve soru değişince başa dönmez. Sonuç açıldığında hiç cevap yoksa oyunun
            gösterecek verisi olmaz: perde boş kalmasın diye başlangıç sahnesi (oyun sahnesinin altında) durur. */}
        {(sonuc ? toplamCevap === 0 : (durum?.sira ?? 1) === 1) && <OyunOnizleme oyun={oyunKilitli.oyun} adlar={oyunKilitli.adlar.length > 0 ? oyunKilitli.adlar : takmaAdlar} demo={false} toplam={durum?.toplam} />}
        <YorumBandi />
        {durum?.final_turu && !sonuc && !beceriOyunuMu(oyunKilitli.oyun) && <FinalTuruDuyurusu />}
        {durum && !sonuc && (() => {
          const say = ['roket', 'ejderha', 'zombi', 'nisan'].includes(oyunKilitli.oyun)
          const final = durum.toplam > 1 && durum.sira === durum.toplam
          return (say || final) && <SoruBasi key={adimId} say={say} final={final} />
        })()}
        {!sonuc && kalan !== null && kalan > 0 && kalan <= 5000 && <div className={`pointer-events-none fixed inset-0 ${SERIT_SINIFI.gerilim} gerilim-nabiz`} aria-hidden />}
        <AltSerit>
        {soruGoster && (
          <div data-denetim="siklar" className="cam-panel rounded-2xl px-3 py-2 w-full max-w-[min(70rem,100%)] space-y-1 max-h-[24vh] overflow-hidden">
            <p className="text-[clamp(13px,2.2vh,20px)] font-bold leading-tight line-clamp-3">{durum?.soru}</p>
            <ul className="grid gap-1 grid-cols-2 lg:grid-cols-4 text-[clamp(11px,1.8vh,16px)] leading-tight">
              {secenekler.map((x, i) => (
                <li data-denetim="sik" key={i} className={`rounded-xl px-3 py-1 ${SIKLAR[i % SIKLAR.length].renk} ${sonuc && durum?.dogru_index !== i ? 'opacity-40' : ''}`}>
                  <span className="line-clamp-2">
                    <b>{SIKLAR[i % SIKLAR.length].harf}</b> {x}
                    {sonuc && durum?.dogru_index === i && ' ✓'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="cam-panel rounded-2xl px-4 py-2 flex flex-wrap items-center justify-center gap-3 max-w-full">
          {geride && <GerideUyarisi key={adimId} oturum={oturumId} adim={adimId} />}
          {beceriOyunuMu(oyunKilitli.oyun) && (
            <p className="w-full text-center text-sm font-bold text-amber-200 leading-tight" data-denetim="kural-satiri">
              {OYUNLAR[oyunKilitli.oyun].kural}
            </p>
          )}
          <span className="text-sm font-mono text-fuchsia-300">
            Soru {durum ? `${durum.sira} / ${durum.toplam}` : ''}
          </span>
          {!sonuc && kalan !== null && <b className="text-2xl tabular-nums w-10 text-center">{Math.ceil(kalan / 1000)}</b>}
          <span className="text-sm text-slate-300">
            <b className="text-white tabular-nums">{toplamCevap}</b> cevap
          </span>
          {oyunKilitli.geri && (
            <button className="ikincil-buton !py-1.5" onClick={oyunKilitli.geri} aria-label="Önceki soru">
              ◀
            </button>
          )}
          {!sonuc && (
            <button className="parlak-buton rounded-xl px-4 py-1.5 font-bold" onClick={sonucuGoster}>
              Cevabı göster
            </button>
          )}
          <button className={durakladi ? 'parlak-buton rounded-xl px-4 py-1.5 font-bold' : 'ikincil-buton !py-1.5'} onClick={duraklat} title="Duraklat ya da devam et (P tuşu)">
            {durakladi ? '▶ Devam' : '⏸ Duraklat'}
          </button>
          {!sonuc && (
            <button className="ikincil-buton !py-1.5" onClick={() => sureUzat(10)} title="Süreyi 10 saniye uzat">
              ⏱ +10
            </button>
          )}
          {otoKalan !== null && (
            <button className="ikincil-buton !py-1.5" onClick={() => setOtoDurdu(true)} title="Kendiliğinden geçişi bu soruda durdur">
              ⏸ {otoKalan} sn
            </button>
          )}
          {oyunKilitli.ileri && (
            <button className={sonuc ? 'parlak-buton rounded-xl px-4 py-1.5 font-bold nabiz' : 'ikincil-buton !py-1.5'} onClick={oyunKilitli.ileri}>
              Sonraki soru ▶
            </button>
          )}
          <button className="ikincil-buton !py-1.5" onClick={() => setSoruGoster((g) => !g)} title="Soruyu ve şıkları perdede göster/gizle">
            👁 Soru
          </button>
        </div>
        </AltSerit>
      </>
    )
  }

  return (
    <main className="h-full min-h-0 overflow-hidden flex flex-col p-3 lg:p-5 gap-[clamp(6px,1.6vh,16px)]">
      {sonuc && durum?.dagilim && !herkesYanlis && <Konfeti adet={40} />}
      {durum?.final_turu && !sonuc && <FinalTuruDuyurusu />}
      <header className="flex flex-wrap items-center gap-4">
        <p className="text-sm font-mono uppercase tracking-widest text-fuchsia-300">
          {durak ? '⏱ Hızlı durak' : `🎯 Soru ${durum ? `${durum.sira} / ${durum.toplam}` : ''}`}
        </p>
        {ilkTur && !sonuc && (
          <span className="rounded-full bg-cyan-500/20 border border-cyan-300/50 px-3.5 py-1 text-xs lg:text-sm font-extrabold text-cyan-100 nabiz">
            🗣️ 2. Tur (Akran tartışması): Yanındaki arkadaşınla tartışıp yeniden oy ver (1. turda {ilkTur.reduce((a, b) => a + b, 0)} oy kaydedildi)
          </span>
        )}
      </header>

      <section data-denetim="icerik" className="cam-panel rounded-3xl p-[clamp(10px,2.2vh,32px)] flex items-center gap-3 sm:gap-6 flex-none max-h-[42%] max-sm:max-h-[32%] min-h-0">
        <SiganMetin etiket="h1" className="flex-1 min-w-0 min-h-0 max-h-full self-stretch overflow-y-auto text-[clamp(16px,min(4.6vh,6vw),48px)] font-extrabold leading-tight whitespace-pre-line">
          {durum?.soru ?? 'Yükleniyor…'}
        </SiganMetin>
        {!sonuc && kalan !== null && (
          <div className={`flex flex-col items-center gap-1 ${Math.ceil(kalan / 1000) <= 5 ? 'acil-halka' : ''}`}>
            {!durak && durum?.sure_ezme && (
              <span data-denetim="sure-rozeti" className="rounded-full bg-fuchsia-600/80 px-2 py-0.5 text-xs font-bold whitespace-nowrap">
                Süre: {durum.sure_ezme} sn (hoca ayarı)
              </span>
            )}
            <Halka oran={kalan / ((durum?.sure_sn ?? 20) * 1000)} etiket={Math.ceil(kalan / 1000)} boyut={Math.max(52, Math.min(150, Math.round(Math.min(window.innerHeight * 0.16, window.innerWidth * 0.18))))} />
          </div>
        )}
      </section>

      <div data-denetim="siklar" className="grid gap-[clamp(6px,1.4vh,16px)] grid-cols-1 sm:grid-cols-2 flex-1 min-h-0 auto-rows-fr">
        {secenekler.map((x, i) => {
          const sik = SIKLAR[i % SIKLAR.length]
          const dogru = sonuc && durum?.dogru_index === i
          const sayi = durum?.dagilim?.[i] ?? 0
          return (
            <div
              data-denetim="sik"
              key={i}
              className={`pop relative overflow-hidden rounded-3xl min-h-0 px-4 py-1 lg:px-6 flex items-center gap-4 text-[clamp(14px,min(3.6vh,5vw),36px)] font-bold leading-tight transition-all duration-500 ${sik.renk} ${
                sonuc && !dogru ? 'opacity-30 scale-[0.98]' : ''
              } ${dogru ? 'ring-8 ring-white scale-[1.02]' : ''}`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              {sonuc && toplamCevap > 0 && (
                <div className="absolute inset-y-0 left-0 bg-black/25" style={{ width: `${(sayi / toplamCevap) * 100}%` }} />
              )}
              <span className="relative w-[clamp(32px,6vh,56px)] h-[clamp(32px,6vh,56px)] rounded-xl bg-black/25 flex items-center justify-center shrink-0">
                <span className="flex flex-col items-center leading-none"><span className="text-xs lg:text-sm opacity-80">{sik.sekil}</span>{sik.harf}</span>
              </span>
              <SiganMetin className="relative block flex-1 min-w-0 max-h-full overflow-hidden">{x}</SiganMetin>
              {sonuc && (
                <span className="relative font-mono text-xl lg:text-3xl text-right leading-tight">
                  %{toplamCevap > 0 ? Math.round((sayi / toplamCevap) * 100) : 0}
                  <span className="block text-xs lg:text-sm opacity-80">{sayi} kişi</span>
                </span>
              )}
              {dogru && <span className="relative text-3xl lg:text-5xl">✓</span>}
            </div>
          )
        })}
      </div>

      <footer className="flex flex-none flex-wrap items-center gap-4 sm:pl-24">
        {geride && <GerideUyarisi key={adimId} oturum={oturumId} adim={adimId} />}
        <p className="text-lg text-slate-300">
          <b className="text-white text-2xl tabular-nums">{toplamCevap}</b> cevap
        </p>
        {!sonuc && (
          <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold" onClick={sonucuGoster}>
            Cevabı göster
          </button>
        )}
        {!sonuc && !ilkTur && cevap > 0 && (
          <button
            className="ikincil-buton border-cyan-300/40 text-cyan-100"
            disabled={akranMesgul}
            onClick={() => void akranTurunuBaslat()}
            title="Sonucu göstermeden 1. tur oylarını kaydeder, öğrencileri yanındakilerle tartıştırıp 2. tur oylaması açar"
          >
            🔄 Tartıştır, yeniden oylat
          </button>
        )}
        {!sonuc && (
          <button className="ikincil-buton" onClick={() => sureUzat(10)} title="Bu sorunun süresini 10 saniye uzat">
            ⏱ +10 sn
          </button>
        )}
        {otoKalan !== null && (
          <button className="ikincil-buton" onClick={() => setOtoDurdu(true)} title="Kendiliğinden geçişi bu soruda durdur">
            {durak ? '↩ Slayta dönüş' : '⏩ Sonraki soru'} {otoKalan} sn · ⏸ Durdur
          </button>
        )}
        {sonuc && ileri && (
          <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold" onClick={ileri}>
            {durak ? '↩ Slayta dön' : durum && durum.sira < durum.toplam ? 'Sonraki soru ▶' : 'Sonraki adım ▶'}
          </button>
        )}
      </footer>

      {sonuc && ilkTur && durum?.dagilim && (
        <AkranKarsilastirma
          etiketler={secenekler.map((x, i) => `${SIKLAR[i % SIKLAR.length].harf}) ${x}`)}
          ilkDagilim={ilkTur}
          sonDagilim={durum.dagilim}
          dogruIndex={durum.dogru_index}
        />
      )}

      {sonuc && araTablo && puanlar && puanlar.length > 0 && (
        <section className="cam-panel rounded-3xl p-5 lg:p-6">
          <p className="text-sm font-mono uppercase tracking-widest text-amber-300 mb-3">İlk 5 · {durum?.sira}. sorudan sonra</p>
          <PuanListesi puanlar={puanlar} />
        </section>
      )}
    </main>
  )
}

// ---------------------------------------------------------------------------
// Tartışma araçları: beyin fırtınası, şeytanın avukatı, video

/** LIKE desenindeki özel karakterleri kaçırır (fikri metne göre gizlerken). */
function likeKacir(metin: string): string {
  return metin.replace(/[\\%_]/g, (c) => '\\' + c)
}

function EtkinlikSahnesi({
  oturumId,
  adim,
  soruDurum,
  durakladi,
  kod,
  slayt,
}: {
  oturumId: string
  adim: Adim
  durakladi: boolean
  soruDurum: 'acik' | 'sonuc' | null
  kod: string | null
  slayt?: { belge: Parameters<typeof SlaytCizimi>[0]['belge']; sayfaNo: number }
}) {
  const [durum, setDurum] = useState<DersDurumu['adim']>(null)
  const [ilkTurOy, setIlkTurOy] = useState<number[] | null>(null)
  const [akranOyMesgul, setAkranOyMesgul] = useState(false)
  const acik = soruDurum === 'acik'
  const tartisma = adim.tur === 'fikir' || adim.tur === 'oylama'

  useEffect(() => {
    setIlkTurOy(null)
    void sahneNotuOku(oturumId).then((not) => {
      if (not.tur1?.a === adim.id) setIlkTurOy(not.tur1.d)
    })
  }, [oturumId, adim.id])

  async function oylamaAkranBaslat() {
    if (akranOyMesgul || ilkTurOy || adim.tur !== 'oylama') return
    setAkranOyMesgul(true)
    try {
      const n = adim.ayar.secenekler?.length ?? 2
      const { data } = await supabase.from('contributions').select('taraf').eq('session_id', oturumId).eq('step_id', adim.id)
      const kayit = dagilimHesapla(
        ((data ?? []) as { taraf: number | null }[]).map((r) => r.taraf),
        n,
      )
      await supabase.from('sessions').update({ soru_durum: 'acik', soru_basladi: new Date().toISOString() }).eq('id', oturumId)
      setIlkTurOy(kayit)
      void sahneNotuYaz(oturumId, { tur1: { a: adim.id, d: kayit } })
      void yayinGonder(tazeleKonusu(oturumId), 'akran_tur2', { adimId: adim.id })
      toastGoster('🗣️ 2. Tur başladı: Yanınızdakiyle tartışıp gerekiyorsa oyunuzu güncelleyin')
    } finally {
      setAkranOyMesgul(false)
    }
  }

  const yenile = useCallback(async () => {
    const { data } = await supabase.rpc('ders_durumu', { p_session: oturumId })
    const d = data as DersDurumu | null
    if (d?.adim?.id === adim.id) setDurum(d.adim)
  }, [oturumId, adim.id])

  // Hoca süreyi menüden değiştirince yeni süre hemen alınır
  useEffect(() => {
    window.addEventListener(SURE_OLAYI, yenile)
    return () => window.removeEventListener(SURE_OLAYI, yenile)
  }, [yenile])

  // Adım değişikliği ya da sonuç açıklaması; gelen katkılar kısa bir bekleyişle toplu yenilenir.
  useEffect(() => {
    yenile()
    if (!tartisma) return
    // Gelen fikirler 3 saniyede bir sorulur
    const t = setInterval(yenile, 3000)
    return () => clearInterval(t)
  }, [oturumId, adim.id, soruDurum, tartisma, yenile])

  async function durumDegistir(yeni: 'acik' | 'sonuc') {
    await supabase.from('sessions').update({ soru_durum: yeni }).eq('id', oturumId)
  }

  async function fikriGizle(metin: string) {
    await supabase
      .from('contributions')
      .update({ gizli: true })
      .eq('session_id', oturumId)
      .eq('step_id', adim.id)
      .ilike('metin', likeKacir(metin))
    yenile()
  }

  const acikUclu = (durum?.mod ?? adim.ayar.mod) === 'acik'
  const oylamaKipi = adim.tur === 'oylama' ? gelismisKip(adim.ayar.secenekler) : null
  const kalanSn = useKalanSaniye(durum?.kalan_ms, adim.id, durakladi)
  const baslikEtiketi =
    adim.tur === 'fikir'
      ? '🧠 Beyin fırtınası'
      : oylamaKipi === 'pin'
        ? '📍 Görselde işaretle'
        : oylamaKipi === 'barometre'
          ? '🌡️ Görüş barometresi'
          : oylamaKipi === 'eslestir'
            ? '🔗 Kavram eşleştirme'
            : oylamaKipi === 'dogru_sira'
              ? '🔢 Doğru sıralama'
              : adim.tur === 'oylama'
                ? '⚖️ Şeytanın avukatı'
                : adim.ayar.url
                  ? '🎬 Video'
                  : '📝 Not'

  return (
    <main className="min-h-full flex flex-col p-5 lg:p-8 gap-5">
      <header className="flex flex-wrap items-center gap-4">
        <p className="text-sm font-mono uppercase tracking-widest text-amber-300">{baslikEtiketi}</p>
        {ilkTurOy && acik && (
          <span className="rounded-full bg-cyan-500/20 border border-cyan-300/50 px-3.5 py-1 text-xs lg:text-sm font-extrabold text-cyan-100 nabiz">
            🗣️ 2. Tur (Akran tartışması): Yanındakiyle tartış; fikrin değiştiyse telefonundan oyunu güncelle (1. tur: {ilkTurOy.reduce((a, b) => a + b, 0)} oy)
          </span>
        )}
      </header>

      {adim.tur === 'video' ? (
        <section className="flex-1 flex flex-col items-center justify-center gap-4">
          {adim.ayar.baslik && (
            <h1 className={`${adim.ayar.url ? 'text-2xl lg:text-4xl' : 'text-4xl lg:text-6xl leading-snug max-w-[90vw]'} font-extrabold text-center whitespace-pre-line`}>{adim.ayar.baslik}</h1>
          )}
          {adim.ayar.url && <VideoOynatici adres={adim.ayar.url} baslik={adim.ayar.baslik} className="max-w-[min(90vw,calc(75vh*16/9))]" />}
        </section>
      ) : (
        <>
          <section data-denetim="icerik" className="cam-panel rounded-3xl p-6 lg:p-10 flex items-center gap-6">
            <h1 className="flex-1 text-3xl lg:text-5xl font-extrabold leading-tight whitespace-pre-line">{adim.ayar.soru}</h1>
            {acik && adim.ayar.sure_sn && kalanSn !== null && (
              <div className="shrink-0">
                <Halka oran={kalanSn / (durum?.sure_sn ?? adim.ayar.sure_sn)} etiket={kalanSn} boyut={110} />
              </div>
            )}
            <div className="shrink-0 text-center">
              <p className="text-5xl lg:text-6xl font-extrabold tabular-nums">{durum?.cevap_sayisi ?? 0}</p>
              <p className="text-sm text-slate-400">{adim.tur === 'fikir' ? 'kişi yazdı' : 'oy'}</p>
            </div>
          </section>

          <section className="cam-panel rounded-3xl p-6 lg:p-8 flex-1 flex flex-col justify-center gap-4">
            {slayt && <SlaytCizimi belge={slayt.belge} sayfaNo={slayt.sayfaNo} className="flex-1 min-h-[28vh] rounded-2xl bg-black" />}
            {adim.tur === 'fikir' && acikUclu && acik ? (
              <div className="text-center space-y-3">
                <p className="text-5xl" aria-hidden>
                  ✍️
                </p>
                <p className="text-2xl lg:text-3xl font-extrabold">Öğrenciler yazıyor…</p>
                <p className="text-slate-300 text-lg">Cevaplar sen “Cevapları yansıt” diyene kadar perdede görünmez.</p>
              </div>
            ) : adim.tur === 'fikir' ? (
              <KelimeBulutu fikirler={durum?.fikirler ?? []} buyuk gizle={fikriGizle} mod={(() => { const m = durum?.mod ?? adim.ayar.mod; return m === 'firtina' || m === 'acik' || m === 'bulut' ? m : undefined })()} />
            ) : oylamaKipi === 'pin' ? (
              <PinSahneGorunumu
                oturumId={oturumId}
                adimId={adim.id}
                gorsel={adim.ayar.secenekler?.[0]?.gorsel ?? ''}
                hedef={adim.ayar.pin ?? VARSAYILAN_PIN}
                acik={acik}
              />
            ) : (oylamaKipi === 'eslestir' || oylamaKipi === 'dogru_sira') && adim.ayar.dogruSira ? (
              <DizilimBasariSahnesi
                oturumId={oturumId}
                adimId={adim.id}
                adim={durum}
                dogruSira={adim.ayar.dogruSira}
                kip={oylamaKipi}
                acik={acik}
              />
            ) : acik && oylamaKipi === 'barometre' ? (
              <div className="space-y-5 text-center" data-denetim="barometre-acik-perde">
                <div className="grid grid-cols-5 gap-3 max-w-3xl mx-auto">
                  {[1, 2, 3, 4, 5].map((p) => (
                    <div key={p} className="rounded-2xl bg-white/5 border border-white/10 py-5 text-3xl lg:text-5xl font-display font-extrabold">
                      {p}
                    </div>
                  ))}
                </div>
                <div className="flex justify-between max-w-3xl mx-auto text-lg lg:text-2xl font-bold px-2">
                  <span className="text-rose-300">{adim.ayar.secenekler?.[0]?.ad ?? '1 · Kesinlikle katılmıyorum'}</span>
                  <span className="text-emerald-300">{adim.ayar.secenekler?.[4]?.ad ?? '5 · Kesinlikle katılıyorum'}</span>
                </div>
                <p className="text-slate-300 text-lg">Telefonundan 1 ile 5 arasında puan ver. Sınıfın ortalaması sonuç açılınca görünür.</p>
              </div>
            ) : acik && (adim.ayar.mod === 'gorsel_secim' || adim.ayar.mod === 'gorsel_siralama') ? (
              <div className="space-y-4" data-denetim="anket-secenekleri-perde">
                <ul className="grid gap-4 grid-cols-2 lg:grid-cols-3">
                  {(adim.ayar.secenekler ?? []).map((s, i) => (
                    <li key={i} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden text-center">
                      {s.gorsel && <img src={s.gorsel} alt="" className="w-full h-40 lg:h-56 object-cover" />}
                      <p className="p-3 text-2xl font-extrabold">{s.ad}</p>
                    </li>
                  ))}
                </ul>
                <p className="text-slate-300 text-lg text-center">{adim.ayar.mod === 'gorsel_siralama' ? 'Telefonundan seçenekleri sırala.' : 'Telefonundan birini seç.'} Sonuç sen açana kadar gizli.</p>
              </div>
            ) : acik ? (
              <div className="text-center space-y-3">
                <div className="flex items-center justify-center gap-6 text-3xl lg:text-5xl font-extrabold max-sm:flex-col max-sm:gap-1 max-sm:text-2xl">
                  <span className="text-sky-300">{(durum?.etiketler ?? adim.ayar.etiketler ?? ['Katılıyorum', 'Katılmıyorum'])[0]}</span>
                  <span className="text-slate-400 text-2xl">ya da</span>
                  <span className="text-rose-300">{(durum?.etiketler ?? adim.ayar.etiketler ?? ['Katılıyorum', 'Katılmıyorum'])[1]}</span>
                </div>
                <p className="text-slate-300 text-lg">Telefonundan oyunu ver. Sayılar sen açana kadar gizli.</p>
              </div>
            ) : durum ? (
              <div className="space-y-4">
                <OylamaSonucu adim={durum} buyuk />
                {ilkTurOy && durum.sayilar && (
                  <AkranKarsilastirma
                    etiketler={
                      adim.ayar.secenekler?.length
                        ? adim.ayar.secenekler.map((s) => s.ad)
                        : (durum.etiketler ?? adim.ayar.etiketler ?? ['Katılıyorum', 'Katılmıyorum'])
                    }
                    ilkDagilim={ilkTurOy}
                    sonDagilim={durum.sayilar}
                  />
                )}
              </div>
            ) : null}
          </section>

          <footer className="flex flex-wrap items-center gap-4">
            {acik ? (
              <>
                <button className="parlak-buton rounded-xl px-5 py-2.5 font-bold" onClick={() => durumDegistir('sonuc')}>
                  {adim.tur === 'fikir' ? (acikUclu ? '📣 Cevapları yansıt' : 'Toplamayı bitir') : 'Sonucu göster'}
                </button>
                {adim.tur === 'oylama' && !ilkTurOy && (durum?.cevap_sayisi ?? 0) > 0 && oylamaKipi !== 'pin' && oylamaKipi !== 'eslestir' && oylamaKipi !== 'dogru_sira' && (
                  <button
                    className="ikincil-buton border-cyan-300/40 text-cyan-100"
                    disabled={akranOyMesgul}
                    onClick={() => void oylamaAkranBaslat()}
                    title="Sonucu göstermeden 1. tur oylarını kaydeder ve öğrencilerin yanındakilerle tartışıp oylarını güncellemesini sağlar"
                  >
                    🔄 Tartıştır, yeniden oylat
                  </button>
                )}
              </>
            ) : (
              <button className="ikincil-buton" onClick={() => durumDegistir('acik')}>
                Yeniden aç
              </button>
            )}
            <p className="text-sm text-slate-400">{acik ? 'Öğrenciler yazıyor.' : adim.tur === 'fikir' ? 'Fikir toplama kapandı.' : 'Oylama kapandı.'}</p>
            {kod && (
              <div className="ml-auto">
                <KodSeridi kod={kod} />
              </div>
            )}
          </footer>
        </>
      )}
    </main>
  )
}

/** İlk üç: ortada birinci, solda ikinci, sağda üçüncü. */
function Podyum({ puanlar }: { puanlar: PuanSatiri[] }) {
  const duzen = [
    { p: puanlar[1], madalya: 'madalya-gumus' as const, yukseklik: 'h-24', renk: 'from-slate-300 to-slate-500' },
    { p: puanlar[0], madalya: 'madalya-altin' as const, yukseklik: 'h-36', renk: 'from-amber-300 to-orange-500' },
    { p: puanlar[2], madalya: 'madalya-bronz' as const, yukseklik: 'h-16', renk: 'from-orange-400 to-amber-700' },
  ]
  return (
    <div className="grid grid-cols-3 items-end gap-3 pt-4">
      {duzen.map((d, i) => (
        <div key={i} className="text-center pop" style={{ animationDelay: `${(i === 1 ? 0 : i === 0 ? 1 : 2) * 150}ms` }}>
          <p className="flex justify-center">
            <UiGorsel ad={d.madalya} boyut={d.madalya === 'madalya-altin' ? 80 : 56} />
          </p>
          <p className="font-display font-extrabold text-xl truncate px-1">{d.p.ad}</p>
          <p className="font-mono text-slate-300 mb-2">{d.p.puan}</p>
          <div className={`${d.yukseklik} rounded-t-2xl bg-linear-to-b ${d.renk} shadow-lg`} />
        </div>
      ))}
    </div>
  )
}

/** Bütün sınıfın puan tablosu (ilk 10). */
function PuanTablosu({ oturumId, kapat }: { oturumId: string; kapat: () => void }) {
  const katman = useSahne('menu')
  const puanlar = usePuanlar(oturumId, true, 10)
  return (
    <div {...katman} className={`fixed inset-0 bg-black/85 flex items-center justify-center p-4 ${KATMAN_SINIFI.menu}`} onClick={kapat}>
      <div className="cam-panel rounded-3xl p-6 lg:p-8 max-w-2xl w-full space-y-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-3xl font-extrabold text-center">🏆 Puan tablosu</h2>
        {puanlar ? (
          <>
            {puanlar.length >= 3 && <Podyum puanlar={puanlar.slice(0, 3)} />}
            <PuanListesi puanlar={puanlar.length >= 3 ? puanlar.slice(3) : puanlar} buyuk />
          </>
        ) : (
          <p className="text-center text-slate-400">Yükleniyor…</p>
        )}
        <button className="ikincil-buton w-full" onClick={kapat}>
          Kapat
        </button>
      </div>
    </div>
  )
}

/** Soru açılırken kısa 3-2-1 vurgusu; son soruda "FİNAL". Süreyi durdurmaz, tıklamayı engellemez, yalnız transform ve opacity oynar. */
function SoruBasi({ final, say }: { final: boolean; say: boolean }) {
  return (
    <div className={`soru-basi pointer-events-none fixed left-1/2 top-44 ${SERIT_SINIFI.rozet}`} aria-hidden data-soru-basi>
      {say && ['3', '2', '1'].map((n, i) => (
        <b key={n} style={{ animationDelay: `${i * 0.6}s` }}>
          {n}
        </b>
      ))}
      {final && (
        <b className="soru-basi-final" style={{ animationDelay: say ? '1.8s' : '0s' }}>
          FİNAL
        </b>
      )}
    </div>
  )
}

/** Final turunda (oyunun son 3 sorusu) soru açılırken perdede büyük duyuru: doğru cevap puanı iki katıdır. */
function FinalTuruDuyurusu() {
  return (
    <div className={`pointer-events-none fixed left-1/2 top-28 -translate-x-1/2 ${SERIT_SINIFI.rozet} pop`}>
      <p className="rounded-full bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 px-7 py-2 font-display font-extrabold text-2xl sm:text-3xl shadow-2xl animate-pulse">🔥 FİNAL TURU: puanlar ×2 🔥</p>
    </div>
  )
}
