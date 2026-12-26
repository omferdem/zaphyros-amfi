import LazerYuzeyi from '../bilesenler/LazerYuzeyi'
import KumandaSes from '../bilesenler/KumandaSes'
import KumandaNotu from '../bilesenler/KumandaNotu'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CIKIS_PENCERESI, bitirOnayi } from '../lib/veri'
import UiGorsel from '../bilesenler/UiGorsel'
import { supabase } from '../lib/supabase'
import type { AdimTuru, DersDurumu, PuanSatiri } from '../lib/tipler'
import { KelimeBulutu, OylamaSonucu, VideoOynatici } from '../bilesenler/Etkinlik'
import { SIKLAR } from '../lib/yarisma'
import { oyunDuraklat, useSayac } from '../lib/duraklatma'
import { oku, sakla } from '../lib/cihaz'
import { useSlaytGorseli } from '../lib/gorsel'
import SinifPaneli, { useSinifDurumu } from '../bilesenler/SinifPaneli'
import TakimPaneli from '../bilesenler/TakimPaneli'
import HocaYarisiPaneli from '../bilesenler/HocaYarisiPaneli'
import MerdivenPaneli from '../bilesenler/MerdivenPaneli'
import KumandaDurak from '../bilesenler/KumandaDurak'
import CevapDurumu from '../bilesenler/CevapDurumu'
import { KART_ISTEGI, kartOku } from '../lib/etkinlikKarti'
import { BULMACA_ISTEGI, bulmacaOku } from '../lib/bulmaca'
import { cengelMi } from '../lib/cengel'
import { CIKIS_ISTEGI, cikisSorusuMu, gecenDersMi } from '../lib/cikisSorusu'
import { useTelefonSayisi } from '../lib/varlik'
import KumandaBaslat from '../bilesenler/KumandaBaslat'
import { slaytMetniniTemizle } from '../lib/slaytMetni'
import ZombiPaneli from '../bilesenler/ZombiPaneli'
import BaglantiUyarisi from '../bilesenler/BaglantiUyarisi'
import { tepkiAyarGonder } from '../lib/tepki'
import { ArenaPaneli, EjderhaPaneli, HedefPaneli, KavgaPaneli, KulePaneli, NisanPaneli, OrmanPaneli, RoketPaneli, KalePaneli } from '../bilesenler/GrafikOyunlari'
import { MOD_METINLERI, useYoklamaOzeti } from '../lib/oturumBaglami'
import YedekYoklama from '../bilesenler/YedekYoklama'
import { EnerjiOzeti } from '../bilesenler/EnerjiPaneli'
import AtisDugmeleri from '../bilesenler/AtisDugmeleri'
import { onayla, bildir, secenekSor } from '../lib/pencere'
import { tazeleGonder, useTazeleKanali } from '../lib/tazele'
import { DURUM_OLAYI } from '../lib/oturumYazimi'
import { useNabiz } from '../lib/nabiz'
import { hedefAdimAnahtari } from '../lib/veri'
import { useKopruTelefon } from '../lib/kopru'
import { useDokunus } from '../lib/dokunus'
import { kalanDakika, useDakikaSaati, useDersBitisi } from '../lib/dersBitisi'
import { useEkranUyanik } from '../lib/ekranUyanik'
import { girisDenemeleri, type OgrenciEkleIstegi } from '../lib/ogrenciEkle'
import KumandaDersler, { useTelefondaHoca } from '../bilesenler/KumandaDersler'
import KumandaPerde from '../bilesenler/KumandaPerde'
import OgrenciEkle from '../bilesenler/OgrenciEkle'
import SlaytTamEkran from '../bilesenler/SlaytTamEkran'
import { esGecerliMi, esKarari, useDersDuyurusu, useEsTelefon, type EsDersi } from '../lib/kumandaEsi'

interface KumandaDurumu extends DersDurumu {
  /** Şubenin açık quizi (0084) */
  quiz?: { duraklatildi: boolean } | null
  katilan: number
  mevcut: number
  kod: { kod: string; kalan_ms: number } | null
  puanlar: PuanSatiri[]
  /** Yoklama ekranından derse geçilecek adım (0068) */
  hedef_adim?: string | null
  /** Slayttayken sınıftan son ses geleli geçen saniye (0097) */
  sessiz_sn?: number | null
  adimlar: { id: string; tur: AdimTuru; sunum: string | null; sayfa_no: number | null; ozet: string | null; not?: string | null }[]
}

function anahtarYeri(oturum: string) {
  return `amfi_kumanda_${oturum}`
}

/** Bu telefonun eşleştiği hoca ekranı */
const ES_YERI = 'amfi_kumanda_es'

function ilkSatir(metin: string | null | undefined): string {
  return slaytMetniniTemizle(metin).split('\n')[0] ?? ''
}

/** Adımın listede ve "Sırada" satırında görünen kısa adı */
function adimAdi(a: KumandaDurumu['adimlar'][number]): string {
  const ilk = ilkSatir(a.ozet)
  if (a.tur === 'yoklama') return 'Yoklama'
  if (a.tur === 'soru') return `Soru: ${ilk}`
  if (a.tur === 'fikir') return `Beyin fırtınası: ${ilk}`
  if (a.tur === 'oylama') return `Oylama: ${ilk}`
  if (a.tur === 'video') return ilk.startsWith('Sırada: ') ? ilk.slice(8) : `Video: ${ilk}`
  if (a.tur === 'oyun') return '🎮 Oyun'
  return ilk || `${a.sunum ?? 'Slayt'} s. ${a.sayfa_no}`
}

/**
 * Kumandanın dış kabuğu: telefon Panel'deki karekodla dersten önce eşleşmişse (?e=) ders açılana kadar bekler, sahnenin
 * duyurduğu derse kendiliğinden geçer. Süren bir ders varken başka ders açılırsa geçmeden önce sorar.
 */
export default function Kumanda() {
  const [parametreler, setParametreler] = useSearchParams()
  const oturum = parametreler.get('s') ?? ''
  const gelenEs = parametreler.get('e')
  const [es, setEs] = useState<string | null>(() => {
    const v = gelenEs ?? oku(ES_YERI)
    return esGecerliMi(v) ? v : null
  })
  const [suruyor, setSuruyor] = useState(!!oturum)
  const [baska, setBaska] = useState<EsDersi | null>(null)
  useEffect(() => {
    if (!esGecerliMi(gelenEs)) return
    sakla(ES_YERI, gelenEs)
    setEs(gelenEs)
    // Karekod okutuldu: önceki dersten kalan ekran değil bekleme ekranı açılır; kod adres çubuğunda kalmaz
    setParametreler({}, { replace: true })
  }, [gelenEs, setParametreler])
  const gec = (d: EsDersi) => {
    sakla(anahtarYeri(d.s), d.k)
    if (d.h) sakla(hedefAdimAnahtari(d.s), d.h)
    setBaska(null)
    setSuruyor(true)
    setParametreler({ s: d.s }, { replace: true })
  }
  useEsTelefon(es, !oturum || !suruyor, (d) => {
    const k = esKarari(oturum, suruyor, d.s)
    if (k === 'gec') gec(d)
    else setBaska(k === 'sor' ? d : null)
  })
  return (
    <>
      {baska && (
        <div role="status" className="sticky top-0 z-40 mx-auto flex max-w-md items-center gap-2 bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white">
          <span className="flex-1">Bilgisayarda başka bir ders açıldı.</span>
          <button className="rounded-lg bg-white px-3 py-1.5 text-indigo-700" onClick={() => gec(baska)}>
            O derse geç
          </button>
        </div>
      )}
      {!oturum && es ? <Bekleme es={es} gec={gec} /> : <DersKumandasi key={oturum} es={es} gec={gec} suruyorBildir={setSuruyor} />}
    </>
  )
}

function Bekleme({ es, gec }: { es: string; gec: (d: EsDersi) => void }) {
  const kopru = useKopruTelefon({ oturum: '', anahtar: null, es })
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 p-4">
      <header className="space-y-1 pt-2 text-center">
        <h1 className="text-xl font-extrabold text-white" data-denetim="kumanda-bekliyor">
          📱 Telefonun bağlı
        </h1>
        <p className="text-sm text-slate-300">Dersi buradan başlat; perde bilgisayarda kendiliğinden açılır. Bilgisayardan başlatırsan kumanda burada açılır.</p>
      </header>
      <KumandaDersler kopru={kopru} oturum="" suruyor={false} gec={gec} />
    </main>
  )
}

/**
 * Hocanın telefonundaki kumanda. Sahnedeki kumanda QR'ı okutularak açılır (giriş gerekmez);
 * telefonda hoca girişi yapılmışsa anahtar sunucudan da alınabilir.
 */
function DersKumandasi({ es, gec, suruyorBildir }: { es: string | null; gec: (d: EsDersi) => void; suruyorBildir: (s: boolean) => void }) {
  const esli = !!es
  const [parametreler, setParametreler] = useSearchParams()
  const oturum = parametreler.get('s') ?? ''
  const [anahtar, setAnahtar] = useState<string | null | undefined>(undefined)
  const [sekme, setSekme] = useState<'ders' | 'oyun' | 'dersler' | 'ayar'>('ders')
  const [tamEkran, setTamEkran] = useState(false)
  const [ekleAcik, setEkleAcik] = useState(false)
  const [denemeSayisi, setDenemeSayisi] = useState(0)
  const [kopyalandi, setKopyalandi] = useState(false)
  const [durum, setDurum] = useState<KumandaDurumu | null>(null)
  // Perde açık değilse (telefondan ders) nabzı kumanda yollar; perdeyi duyuyorsa susar
  useTazeleKanali(oturum)
  useNabiz(oturum, 'kumanda', !!durum && !durum.bitti)
  const suruyor = !!durum && !durum.bitti
  const telefon = useTelefonSayisi(oturum, suruyor)
  // Ders sürerken telefon kilitlenmesin: kumanda hep elin altında dursun
  useEkranUyanik(suruyor)
  const kopru = useKopruTelefon({ oturum, anahtar: anahtar ?? null, es })
  const telefondaHoca = useTelefondaHoca()
  const { iste: kopruIste } = kopru
  const ogrenciIste = useCallback((i: OgrenciEkleIstegi) => kopruIste('ekle', i), [kopruIste])
  const denemeIste = useCallback((o: string) => kopruIste('denemeler', { oturum: o }), [kopruIste])
  const perdeVar = !!kopru.perde
  // Perde açıksa oradaki sayaç, değilse (telefonda hoca girişi varsa) ders saatinden hesap
  const kendiBitisi = useDersBitisi(oturum, telefondaHoca && suruyor && !perdeVar)
  const dersBitis = kopru.perde ? kopru.perde.bitis : (kendiBitisi ?? null)
  const simdi = useDakikaSaati(!!dersBitis)
  const yoklamaAcik = suruyor && !!durum?.yoklama_acik
  // Listede olmadığı için giremeyen varsa yoklama kartında sayısı görünür
  useEffect(() => {
    if (!yoklamaAcik || (!telefondaHoca && !perdeVar)) return setDenemeSayisi(0)
    const bak = () => void (telefondaHoca ? girisDenemeleri(oturum) : denemeIste(oturum)).then((l) => setDenemeSayisi(l.length)).catch(() => {})
    bak()
    const t = setInterval(() => !document.hidden && bak(), 15_000)
    return () => clearInterval(t)
  }, [yoklamaAcik, telefondaHoca, perdeVar, oturum, denemeIste])
  const slayttaCift = useDokunus((h) => h === 'cift' && setTamEkran(true), true)
  const bildirildi = useRef(false)
  useEffect(() => {
    // İlk cevap gelene kadar "sürmüyor" denmez: yeni geçilen ders açılırken ikinci bir duyuru onu değiştirmesin
    if (durum || bildirildi.current) suruyorBildir(suruyor)
    if (durum) bildirildi.current = true
  }, [durum, suruyor, suruyorBildir])
  // Projeksiyonsuz ders bilgisayardan başlatıldıysa eşleşmiş telefon buradan haber alır
  useDersDuyurusu(oturum, suruyor && !esli)
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [gonderildi, setGonderildi] = useState('')
  const [emoji, setEmoji] = useState<boolean | null>(null)
  useEffect(() => {
    if (!gonderildi) return
    const t = setTimeout(() => setGonderildi(''), 2500)
    return () => clearTimeout(t)
  }, [gonderildi])
  const [listeAcik, setListeAcik] = useState(false)
  const [perdeMesaji, setPerdeMesaji] = useState<string | null>(null)
  const cikisSoruldu = useRef(false)
  const gorsel = useSlaytGorseli(durum?.adim?.tur === 'slayt' ? durum.adim.gorsel : null)
  const [ozet, kodAyarla] = useYoklamaOzeti(oturum, anahtar ?? null, !!oturum && !!anahtar)
  const etkinlik = ozet?.tur === 'etkinlik'
  const metin = MOD_METINLERI[etkinlik ? 'etkinlik' : 'ders']

  // Anahtar: adresten gelir ve saklanır (adres çubuğundan silinir); yoksa saklanandan ya da hoca girişinden.
  useEffect(() => {
    if (!oturum) {
      setAnahtar(null)
      return
    }
    const adrestenGelen = parametreler.get('k')
    if (adrestenGelen) {
      sakla(anahtarYeri(oturum), adrestenGelen)
      const h = parametreler.get('h')
      if (h) sakla(hedefAdimAnahtari(oturum), h)
      setParametreler({ s: oturum }, { replace: true })
      setAnahtar(adrestenGelen)
      return
    }
    const kayitli = oku(anahtarYeri(oturum))
    if (kayitli) {
      setAnahtar(kayitli)
      return
    }
    supabase.rpc('kumanda_anahtari', { p_session: oturum }).then(({ data, error }) => {
      if (!error && typeof data === 'string') {
        sakla(anahtarYeri(oturum), data)
        setAnahtar(data)
      } else setAnahtar(null)
    })
  }, [oturum, parametreler, setParametreler])

  const sinif = useSinifDurumu(oturum, anahtar ?? null, !!oturum && !!anahtar, false, durum?.adim?.id ?? null)

  const yenile = useCallback(async () => {
    if (!anahtar) return
    const { data, error } = await supabase.rpc('kumanda_durumu', { p_session: oturum, p_anahtar: anahtar })
    if (error || !data) {
      setHata('Sunucuya ulaşılamadı.')
      return
    }
    const d = data as KumandaDurumu & { hata?: string }
    if (d.hata) {
      setHata('Bu kumanda kodu geçersiz. Sahnedeki Kumanda düğmesine basıp QR kodu yeniden okut.')
      setDurum(null)
      suruyorBildir(false)
      return
    }
    setHata(null)
    setDurum(d)
  }, [oturum, anahtar, suruyorBildir])

  // Durum: adım değişince veritabanının yayınından, ayrıca 5 saniyede bir (katılım sayısı ve kod için).
  useEffect(() => {
    if (!anahtar) return
    yenile()
    const kanal = supabase
      .channel(`oturum:${oturum}`)
      .on('broadcast', { event: 'durum' }, () => yenile())
      .subscribe()
    const t = setInterval(yenile, 5000)
    return () => {
      clearInterval(t)
      supabase.removeChannel(kanal)
    }
  }, [anahtar, oturum, yenile])

  async function fikriGizle(metin: string) {
    if (!anahtar) return
    await supabase.rpc('kumanda_gizle', { p_session: oturum, p_anahtar: anahtar, p_metin: metin, p_gizli: true })
    await yenile()
  }

  async function komut(
    k: 'git' | 'yoklama_ac' | 'yoklama_kapat' | 'sonuc_goster' | 'yeniden_ac' | 'telefon_ac' | 'telefon_kapat' | 'ders_bitir' | 'ders_ac',
    adim?: string,
  ) {
    if (!anahtar || mesgul) return
    setMesgul(true)
    const { data, error } = await supabase.rpc('kumanda_komut', {
      p_session: oturum,
      p_anahtar: anahtar,
      p_komut: k,
      p_adim: adim ?? null,
    })
    setMesgul(false)
    tazeleGonder(oturum, 'perde')
    // Yoklama özeti (düğmenin "aç / kapat" yazısı) beklemeden yenilenir; yoksa düğme 30 saniyeye kadar eski kalır ve işlevsiz sanılır
    window.dispatchEvent(new Event(DURUM_OLAYI))
    if (error || (data as { hata?: string })?.hata) setHata('Komut gönderilemedi. Tekrar dene.')
    else {
      setHata(null)
      if (k === 'git') {
        const n = adimlar.findIndex((a) => a.id === adim) + 1
        setGonderildi(n > 0 ? `✓ Perdeye gönderildi: adım ${n} / ${adimlar.length}` : '✓ Perdeye gönderildi')
      }
    }
    await yenile()
  }

  if (anahtar === undefined) return <Kabuk>Yükleniyor…</Kabuk>
  if (!oturum || anahtar === null)
    return (
      <Kabuk>
        <h1 className="text-xl font-extrabold">Kumanda</h1>
        <p className="text-sm text-slate-300">
          Bilgisayarda <b>Bugün</b> sayfasındaki <b>Kumandayı bağla</b> düğmesine bas ve çıkan kodu bu telefonla okut. Ders açıksa sahnedeki <b>Kumanda</b> düğmesi de olur.
        </p>
      </Kabuk>
    )
  if (!durum) return <Kabuk>{hata ?? 'Bağlanıyor…'}</Kabuk>

  if (durum.bitti)
    return (
      <Kabuk>
        <UiGorsel ad={etkinlik ? 'bitti-etkinlik' : 'bitti-ders'} boyut={160} />
        <h1 className="text-2xl font-extrabold renkli-yazi pb-1">{metin.bitti}</h1>
        <p className="text-sm text-slate-400">{durum.ders}</p>
        {hata && <p className="text-sm text-rose-200 bg-rose-500/10 rounded-xl p-3">{hata}</p>}
        <div className="flex flex-col gap-2 pt-2">
          <Link to="/panel" className="parlak-buton rounded-full px-5 py-3">
            🏠 Ana sayfa
          </Link>
          {!etkinlik && (
            <Link to={`/panel/oturum/${oturum}`} className="ikincil-buton !py-3">
              Ders sonu kartı
            </Link>
          )}
          <button className="ikincil-buton !py-3" disabled={mesgul} onClick={() => komut('ders_ac')}>
            {etkinlik ? 'Etkinliği yeniden aç' : 'Dersi yeniden aç'}
          </button>
        </div>
        <div className="space-y-2 pt-3 text-left">
          <h2 className="font-bold text-white">Sıradaki dersi buradan başlat</h2>
          <KumandaDersler kopru={kopru} oturum={oturum} suruyor={false} gec={gec} />
        </div>
      </Kabuk>
    )

  const adimlar = durum.adimlar
  const sira = durum.adim ? durum.adim.sira - 1 : -1
  const onceki = adimlar[sira - 1]
  // Yoklama ekranından derse geçişte hedef: bu cihazda saklanan "kaldığın adım"; başka cihazda sunucunun bildirdiği, yoksa ilk adım
  const hedef = [oku(hedefAdimAnahtari(oturum)), durum.hedef_adim].map((id) => adimlar.find((a) => a.id === id)).find(Boolean) ?? adimlar[0]
  const sonraki = sira < 0 ? hedef : adimlar[sira + 1]
  const cikista = cikisSorusuMu(durum.adim)
  const gecende = gecenDersMi(durum.adim)
  const bulmaca = bulmacaOku(durum.adim)
  const kart = kartOku(durum.adim)
  /** Gizli ara ekranları perdedeki sahne açar ve kapatır */
  const perdeyeIste = async (istek: Record<string, unknown>) => {
    const { data, error } = await supabase.rpc('kumanda_istek', { p_session: oturum, p_anahtar: anahtar, p_istek: istek })
    if (error || (data as { hata?: string } | null)?.hata) return void bildir('Gönderilemedi. Bağlantını kontrol edip tekrar dene.')
    tazeleGonder(oturum, 'perde')
    setPerdeMesaji(kopru.perde ? '✓ Perdeye gönderildi' : 'Gönderildi. Bilgisayardaki sahne ekranı açık olmalı.')
    setTimeout(() => setPerdeMesaji(null), 6000)
  }
  const derseGec = async (yoklamayiBitir: boolean) => {
    if (!hedef) return
    if (yoklamayiBitir) await komut('yoklama_kapat')
    await komut('git', hedef.id)
  }

  const yoklamaKarti = (
    <>
      {ozet && !etkinlik && (
        <section className="cam-panel rounded-2xl p-4 space-y-3" data-denetim="kumanda-yoklama">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-2xl font-extrabold tabular-nums">
                {ozet.sayi}
                <span className="text-base text-slate-400 font-semibold"> / {ozet.mevcut}</span>
              </p>
              <p className="text-xs text-slate-400">
                {ozet.acik ? `Yoklama açık · ${ozet.tur_no}. tur` : ozet.tur_no > 0 ? `Yoklama kapalı · ${ozet.tur_no} tur yapıldı` : 'Yoklama kapalı'}
              </p>
            </div>
            <button className={ozet.acik ? 'ikincil-buton' : 'parlak-buton rounded-xl px-4 py-3 font-bold'} disabled={mesgul} onClick={() => komut(ozet.acik ? 'yoklama_kapat' : 'yoklama_ac')}>
              {ozet.acik ? 'Yoklamayı kapat' : ozet.tur_no > 0 ? 'Yoklamayı yeniden aç' : 'Yoklamayı aç'}
            </button>
          </div>
          <details>
            <summary className="cursor-pointer text-sm text-slate-300 py-1">Karekod gösteremiyorum{ozet.kod_acik ? ' (kodla yoklama açık)' : ''}</summary>
            <div className="pt-2">
              <YedekYoklama ozet={ozet} ayarla={kodAyarla} />
            </div>
          </details>
          <details onToggle={(e) => setEkleAcik(e.currentTarget.open)} data-denetim="kumanda-ogrenci-ekle">
            <summary className="cursor-pointer py-1 text-sm text-slate-300">
              ➕ Listeye öğrenci ekle
              {!!denemeSayisi && <b className="ml-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs text-slate-950">{denemeSayisi} kişi listede yok</b>}
            </summary>
            {ekleAcik && (
              <div className="pt-2">
                <OgrenciEkle oturum={oturum} ekle={telefondaHoca ? undefined : ogrenciIste} denemeler={telefondaHoca ? undefined : denemeIste} eklendi={() => window.dispatchEvent(new Event(DURUM_OLAYI))} />
              </div>
            )}
          </details>
        </section>
      )}
    </>
  )
  const adimIcerigi = (
    <>
        {durum.adim ? (
          <>
            <p className="text-xs font-mono uppercase tracking-widest text-slate-400">
              Adım {durum.adim.sira} / {durum.adim.toplam}
              {durum.adim.tur === 'slayt' && ` · ${durum.adim.sunum ?? ''} s. ${durum.adim.sayfa_no}`}
            </p>
            {durum.adim.tur === 'slayt' ? (
              <div className="space-y-2">
                {durum.adim.gorsel &&
                  (gorsel.url ? (
                    <div {...slayttaCift} className="relative touch-manipulation select-none" data-denetim="kumanda-slayt">
                    <img
                      src={gorsel.url}
                      alt={`Slayt ${durum.adim.sayfa_no}`}
                      draggable={false}
                      className={`w-full rounded-xl bg-white transition-opacity ${gorsel.gecis ? 'opacity-50' : ''}`}
                    />
                    <button className="absolute bottom-2 right-2 rounded-lg bg-slate-950/80 px-3 py-2 text-xs font-bold" onClick={() => setTamEkran(true)}>
                      ⛶ Tam ekran
                    </button>
                    </div>
                  ) : (
                    <div className="aspect-video rounded-xl bg-white/5 flex items-center justify-center text-sm text-slate-400">
                      {gorsel.hata ? 'Görsel yüklenemedi.' : 'Slayt yükleniyor…'}
                    </div>
                  ))}
                <p className="text-sm whitespace-pre-line text-slate-200 max-h-48 overflow-auto">
                  {slaytMetniniTemizle(durum.adim.metin).trim() || 'Bu slaytta metin yok.'}
                </p>
              </div>
            ) : durum.adim.tur === 'soru' ? (
              <div className="space-y-2">
                <p className="font-bold whitespace-pre-line">{durum.adim.soru}</p>
                <ul className="space-y-1 text-sm">
                  {(durum.adim.secenekler ?? []).map((x, i) => (
                    <li
                      key={i}
                      className={`flex gap-2 ${durum.adim?.dogru_index === i ? 'text-emerald-300 font-bold' : 'text-slate-300'}`}
                    >
                      <span className={`w-6 h-6 rounded ${SIKLAR[i % SIKLAR.length].renk} text-white text-xs flex items-center justify-center shrink-0`}>
                        {SIKLAR[i % SIKLAR.length].harf}
                      </span>
                      <span className="flex-1">{x}</span>
                      {durum.adim?.dagilim && <span className="font-mono">{durum.adim.dagilim[i]}</span>}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-400" data-denetim="kumanda-soru">
                  {durum.adim.cevap_sayisi ?? 0} cevap
                  {durum.adim.soru_durum === 'acik' && durum.adim.kalan_ms != null && <KalanSure ms={durum.adim.kalan_ms} durakladi={!!durum.adim.duraklatildi} />}
                  {durum.adim.soru_durum === 'sonuc' && ' · sonuç perdede'}
                </p>
                <CevapDurumu key={durum.adim.id} oturum={oturum} adim={durum.adim} telefon={telefon} />
                {durum.adim.soru_durum === 'acik' && (
                  <button className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold w-full" disabled={mesgul} onClick={() => komut('sonuc_goster')}>
                    Cevabı göster
                  </button>
                )}
              </div>
            ) : durum.adim.tur === 'fikir' || durum.adim.tur === 'oylama' ? (
              <div className="space-y-3">
                <p className="font-bold whitespace-pre-line">{bulmaca ? `🧩 ${bulmaca.no} ${bulmaca.yatay ? 'soldan sağa' : 'yukarıdan aşağı'}, ${bulmaca.desen.length} harf\n${bulmaca.ipucu}` : durum.adim.soru}</p>
                <p className="text-xs text-slate-400">
                  {durum.adim.cevap_sayisi ?? 0} {durum.adim.tur === 'fikir' ? 'kişi yazdı' : 'oy'} ·{' '}
                  {durum.adim.soru_durum === 'acik' ? 'açık' : 'kapalı'}
                </p>
                  <CevapDurumu key={durum.adim.id} oturum={oturum} adim={durum.adim} telefon={telefon} />
                {cengelMi(durum.adim) ? (
                  <>
                    <p className="text-sm text-slate-300">Öğrenciler telefonlarından numaralı kelimeleri seçip çözüyor; tahta ve sıralama perdede.</p>
                    <button className="ikincil-buton w-full" disabled={mesgul} onClick={() => void perdeyeIste({ tur: 'derse_don' })}>
                      ↩ Bulmacadan çık
                    </button>
                  </>
                ) : cikista ? (
                  <>
                    <p className="text-sm text-slate-300">Cevaplar perdeye gelmez, ders bitince ders sonu kartında görünür.</p>
                    <button className="ikincil-buton w-full" disabled={mesgul} onClick={() => void perdeyeIste({ tur: 'derse_don' })}>
                      ↩ Derse dön
                    </button>
                  </>
                ) : durum.adim.tur === 'fikir' ? (
                  <KelimeBulutu fikirler={durum.adim.fikirler ?? []} gizle={fikriGizle} mod={durum.adim.mod} />
                ) : (
                  <OylamaSonucu adim={durum.adim} />
                )}
                {!cikista && !cengelMi(durum.adim) && <button
                  className="parlak-buton rounded-xl px-4 py-2 text-sm font-bold w-full"
                  disabled={mesgul}
                  onClick={() => komut(durum.adim?.soru_durum === 'acik' ? 'sonuc_goster' : 'yeniden_ac')}
                >
                  {durum.adim.soru_durum === 'acik'
                    ? durum.adim.tur === 'fikir'
                      ? bulmaca
                        ? 'Kelimeyi aç'
                        : 'Toplamayı bitir'
                      : 'Sonucu göster'
                    : 'Yeniden aç'}
                </button>}
                {bulmaca && (
                  <button className="ikincil-buton w-full" disabled={mesgul} onClick={() => void perdeyeIste({ tur: 'derse_don' })}>
                    ↩ Bulmacadan çık
                  </button>
                )}
              </div>
            ) : kart ? (
              <div className="space-y-3 text-center" data-denetim="kumanda-kart">
                <p className="text-xl font-extrabold">{kart.ad}</p>
                <p className="font-bold">{kart.konu}</p>
                <p className="text-sm text-slate-300">{kart.sayi}</p>
                <button className="parlak-buton rounded-xl px-4 py-3 font-bold w-full" disabled={mesgul} onClick={() => void perdeyeIste({ tur: 'kahoot', paket: KART_ISTEGI, mod: '' })}>
                  ▶ Perdede başlat
                </button>
              </div>
            ) : durum.adim.tur === 'video' ? (
              <div className="space-y-2">
                <p className="font-bold whitespace-pre-line">{durum.adim.soru || 'Video'}</p>
                {durum.adim.video && kopru.perde?.video ? (
                  <div className="grid grid-cols-3 gap-2" data-denetim="kumanda-video">
                    {(
                      [
                        ['oynat', '▶ Oynat'],
                        ['durdur', '⏸ Durdur'],
                        ['bastan', '⏮ Baştan'],
                      ] as const
                    ).map(([k, ad]) => (
                      <button key={k} className={k === 'oynat' ? 'parlak-buton rounded-xl py-3 font-bold' : 'ikincil-buton !py-3 text-sm'} onClick={() => void kopru.iste('perde', { is: 'video', deger: k }).catch(() => void bildir('Perdeden cevap gelmedi. Tekrar dene.'))}>
                        {ad}
                      </button>
                    ))}
                    <p className="col-span-3 text-xs text-slate-400">Video perdede oynar. İlk oynatmada tarayıcı izin vermezse bilgisayarda videoya bir kez tıkla.</p>
                  </div>
                ) : (
                  durum.adim.video && <VideoOynatici adres={durum.adim.video} baslik={durum.adim.soru} />
                )}
              </div>
            ) : (
              <p className="text-2xl font-extrabold">Yoklama</p>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-300">{adimlar.length ? 'Henüz bir adım seçilmedi.' : 'Bu oturumda akış yok.'}</p>
        )}
    </>
  )
  const adimListesi = (
    <>
      {adimlar.length > 0 && (
        <section className="cam-panel rounded-2xl p-4 space-y-2">
          <button className="text-sm font-semibold w-full text-left" onClick={() => setListeAcik(!listeAcik)}>
            {listeAcik ? '▾' : '▸'} 📑 Slayta git: bütün adımlar ({adimlar.length})
          </button>
          {listeAcik && (
            <ol className="divide-y divide-white/5">
              {adimlar.map((a, i) => (
                <li key={a.id}>
                  <button
                    onClick={() => void komut('git', a.id).then(() => window.scrollTo({ top: 0, behavior: 'smooth' }))}
                    className={`w-full text-left py-2 flex gap-3 text-sm ${i === sira ? 'text-indigo-300 font-bold' : 'text-slate-300'}`}
                  >
                    <span className="w-6 text-right font-mono text-xs text-slate-400">{i + 1}</span>
                    <span className="truncate">
                      {adimAdi(a)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </>
  )
  const lobide = !!kopru.perde?.lobi
  const yoklamaUstte = !lobide && (sira < 0 || !!ozet?.acik)
  const ileriGit = () => {
    if (gecende) void perdeyeIste({ tur: 'derse_don' })
    else if (sonraki) void komut('git', sonraki.id)
  }
  const geriGit = () => onceki && void komut('git', onceki.id)
  const sirada = sonraki ? adimAdi(sonraki) : null

  return (
    <main className="min-h-screen p-4 flex flex-col gap-4 max-w-md mx-auto">
      {tamEkran && (
        <SlaytTamEkran
          gorsel={durum.adim?.tur === 'slayt' ? gorsel.url : null}
          gecis={gorsel.gecis}
          sira={durum.adim ? `${durum.adim.sira} / ${durum.adim.toplam}` : ''}
          sirada={sirada}
          durum={mesgul ? 'Gönderiliyor…' : (hata ?? '')}
          not={adimlar[sira]?.not ?? null}
          ileri={ileriGit}
          geri={() => void geriGit()}
          kapat={() => setTamEkran(false)}
        >
          {durum.adim?.tur === 'slayt' && durum.adim.gorsel ? undefined : adimIcerigi}
        </SlaytTamEkran>
      )}
      <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="min-w-0">
          <p className="text-[11px] font-mono font-bold text-turkuaz truncate">{durum.ders}</p>
          {ozet && (
            <p data-denetim="mod" className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${etkinlik ? 'border-fuchsia-300/60 text-fuchsia-200' : 'border-emerald-300/60 text-emerald-200'}`}>
              {metin.rozet}
            </p>
          )}
          <h1 className="text-base font-extrabold truncate">{durum.baslik ?? 'Ders'}</h1>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
        {dersBitis && (
          <span data-denetim="kumanda-kalan" className={`rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${dersBitis - simdi < 5 * 60_000 ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-emerald-200'}`} title="Dersin bitişine kalan süre">
            ⏳ {kalanDakika(dersBitis, simdi)}
          </span>
        )}
        {durum.kod && (
          <button
            className="shrink-0 rounded-xl bg-sari/15 border border-sari/40 px-2.5 py-1 font-mono text-xs font-extrabold text-sari"
            title={`${metin.kod}: kopyala`}
            onClick={() => {
              void navigator.clipboard?.writeText(durum.kod!.kod).then(() => {
                setKopyalandi(true)
                setTimeout(() => setKopyalandi(false), 1500)
              })
            }}
          >
            {kopyalandi ? 'Kopyalandı' : `Kod: ${durum.kod.kod.slice(0, 3)} ${durum.kod.kod.slice(3)}`}
          </button>
        )}
        </div>
      </header>

      <nav className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="Kumanda bölümleri">
        {(
          [
            ['ders', '🎬 Ders'],
            ['oyun', '🎮 Etkinlik'],
            ['dersler', '🔀 Dersler'],
            ['ayar', '⚙️ Ayarlar'],
          ] as const
        ).map(([k, etiket]) => (
          <button
            key={k}
            role="tab"
            aria-selected={sekme === k}
            onClick={() => setSekme(k)}
            className={`rounded-xl px-1 py-2.5 text-xs font-bold whitespace-nowrap transition-colors ${sekme === k ? 'bg-pembe text-white shadow-[0_6px_20px_rgba(255,77,157,0.35)]' : 'bg-white/[0.06] border border-white/10 text-slate-300'}`}
          >
            {etiket}
          </button>
        ))}
      </nav>

      {hata && <p className="text-sm text-rose-200 bg-rose-500/10 rounded-xl p-3">{hata}</p>}

      <BaglantiUyarisi />
      {sekme === 'ders' && anahtar && <KumandaPerde kopru={kopru} derseDon={() => void perdeyeIste({ tur: 'derse_don' })} araclar={false} telefonSahnesi={telefondaHoca ? `/sahne/${oturum}` : null} />}
      {/* Yoklama sürerken en üstte, ders işlenirken slaytın altında durur */}
      {sekme === 'ders' && yoklamaUstte && yoklamaKarti}
      {sekme === 'ders' && !etkinlik && sira < 0 && hedef && ozet?.acik && (
        <section className="cam-panel rounded-2xl p-3 space-y-2" data-denetim="derse-gec">
          <button className="parlak-buton w-full rounded-xl py-3 font-bold" disabled={mesgul} onClick={() => void derseGec(true)}>
            ▶ Yoklamayı bitir ve derse geç
          </button>
          <button className="ikincil-buton w-full" disabled={mesgul} onClick={() => void derseGec(false)}>
            Yoklama açık kalsın, derse geç
          </button>
        </section>
      )}
      {/* Atış oyunlarında ısınma ve durdurma tuşları ders sekmesinin üstündedir: soru sürerken hoca bu sekmededir */}
      {(durum.adim?.soru_durum || durum.quiz) && (
        <button
          className={durum.adim?.duraklatildi || durum.quiz?.duraklatildi ? 'parlak-buton w-full rounded-xl py-4 text-lg font-bold' : 'ikincil-buton w-full !py-3 font-bold'}
          data-denetim="kumanda-duraklat"
          onClick={() => {
            if (!anahtar) return
            void oyunDuraklat(oturum, !(durum.adim?.duraklatildi || durum.quiz?.duraklatildi), anahtar).then(() => yenile())
          }}
        >
          {durum.adim?.duraklatildi || durum.quiz?.duraklatildi ? '▶ Devam et' : `⏸ Duraklat${durum.quiz ? ' (quiz dahil)' : ''}`}
        </button>
      )}
      {sekme === 'ders' && anahtar && <AtisDugmeleri oturum={oturum} anahtar={anahtar} soruDurumu={durum.adim?.soru_durum ?? null} />}
      {sekme === 'ders' && !(lobide && !durum.adim) && (
        <section className="cam-panel rounded-3xl p-5 space-y-2 min-h-40">{adimIcerigi}</section>
      )}
      {sekme === 'ders' && adimlar[sira]?.not && (
        <section className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-3 text-sm space-y-1">
          <p className="text-xs font-bold text-amber-200">📝 Bu adımın notu (yalnızca sen görürsün)</p>
          <p className="whitespace-pre-line">{adimlar[sira]?.not}</p>
        </section>
      )}
      {sekme === 'ders' && anahtar && <KumandaDurak oturum={oturum} anahtar={anahtar} adimTuru={durum.adim?.tur} sessizSn={durum.sessiz_sn} engel={durum.yoklama_acik || !!durum.quiz || !!sinif.d?.mola || !!durum.adim?.duraklatildi} />}
      {sekme === 'ders' && perdeMesaji && <p className="text-xs text-slate-300" role="status">{perdeMesaji}</p>}
      {sekme === 'ders' && <LazerYuzeyi oturum={oturum} />}
      {sekme === 'ders' && anahtar && <KumandaNotu oturum={oturum} anahtar={anahtar} />}
      {sekme === 'ders' && <SinifPaneli d={sinif.d} komut={sinif.komut} hata={sinif.hata} girisYanitla={sinif.girisYanitla} mod="kumanda" nabiz={sinif.nabiz} aktifAdimId={durum.adim?.id ?? null} />}
      {sekme === 'ders' && adimListesi}
      {sekme === 'ders' && !yoklamaUstte && yoklamaKarti}
      {sekme === 'dersler' && (
        <>
          {kopru.perde && !kopru.perde.oyun && !kopru.perde.lobi && kopru.perde.akislar.length > 0 && (
            <label className="cam-panel block space-y-1.5 rounded-2xl p-3 text-sm" data-denetim="kumanda-hafta">
              <span className="block font-bold">Bu derste başka haftaya geç</span>
              <select
                className="giris-kutusu !py-2 text-sm"
                value={kopru.perde.akis ?? ''}
                onChange={(e) => {
                  const deger = e.target.value
                  void kopru
                    .iste('perde', { is: 'akis', deger })
                    .then(() => yenile())
                    .then(() => setSekme('ders'))
                    .catch(() => void bildir('Perdeden cevap gelmedi. Tekrar dene.'))
                }}
              >
                <option value="">{metin.anaEkran}</option>
                {kopru.perde.akislar.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.ad}
                  </option>
                ))}
              </select>
              <span className="block text-xs text-slate-400">Aynı sınıf ve aynı yoklama sürer, yalnız işlenen konu değişir.</span>
            </label>
          )}
          <KumandaDersler kopru={kopru} oturum={oturum} suruyor gec={gec} />
        </>
      )}
      {sekme === 'oyun' && (
        <>
          {anahtar && <KumandaPerde kopru={kopru} derseDon={() => void perdeyeIste({ tur: 'derse_don' })} araclar telefonSahnesi={telefondaHoca ? `/sahne/${oturum}` : null} />}
          {anahtar && <TakimPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" dugme={false} />}
          {anahtar && <HocaYarisiPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" dugme={false} />}
          {anahtar && <MerdivenPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" dugme={false} />}
          {anahtar && <KumandaBaslat oturum={oturum} anahtar={anahtar} />}
          {anahtar && !bulmaca && !cengelMi(durum?.adim) && !cikista && (
            <button className="ikincil-buton w-full !py-3 text-left" data-denetim="kumanda-bulmaca" disabled={mesgul} onClick={() => void perdeyeIste({ tur: 'kahoot', paket: BULMACA_ISTEGI, mod: '' }).then(() => setSekme('ders'))}>
              <b className="block">🧩 Kare bulmaca</b>
              <span className="block text-xs text-slate-300">Bu haftanın 8 kelimesi, kelime başına 45 sn</span>
            </button>
          )}
          {anahtar && <EnerjiOzeti oturum={oturum} anahtar={anahtar} />}
          {anahtar && <ZombiPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <RoketPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <EjderhaPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <ArenaPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <OrmanPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <KulePaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <KalePaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <HedefPaneli bicim="okculuk" oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <HedefPaneli bicim="dart" oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <NisanPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
          {anahtar && <KavgaPaneli oturum={oturum} anahtar={anahtar} mod="kumanda" />}
        </>
      )}

      {adimlar.length > 0 && sekme !== 'dersler' && (
        // Alta sabit: üstteki içerik uzayıp kısalsa da düğmeler yerinden oynamaz
        <div className="sticky bottom-0 z-10 -mx-1 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-slate-950/90 backdrop-blur space-y-1" data-denetim="kumanda-gecis">
        <p className={`h-4 truncate text-center text-xs font-bold ${mesgul || gonderildi ? 'text-emerald-300' : 'text-slate-400'}`} role="status">
          {mesgul ? 'Gönderiliyor…' : gonderildi || (sirada && `Sırada: ${sirada}`)}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            disabled={!onceki || mesgul}
            onClick={geriGit}
            className="ikincil-buton !py-6 !text-lg disabled:opacity-40"
          >
            ◀ Önceki
          </button>
          <button
            disabled={(!sonraki && !gecende) || mesgul}
            onClick={ileriGit}
            className="parlak-buton rounded-xl py-6 text-lg font-bold disabled:opacity-40"
          >
            Sonraki ▶
          </button>
        </div>
        </div>
      )}

      {sekme === 'ders' && durum.adim?.tur === 'soru' && durum.adim.soru_durum === 'sonuc' && durum.puanlar.length > 0 && (
        <section className="cam-panel rounded-2xl p-4 space-y-1">
          <p className="text-xs font-mono uppercase tracking-widest text-amber-300">İlk 5</p>
          <ol className="text-sm">
            {durum.puanlar.map((p, i) => (
              <li key={`${p.ad}-${i}`} className="flex gap-2 py-0.5">
                <span className="w-5 text-slate-400">{p.sira}</span>
                <span className="flex-1 truncate">{p.ad}</span>
                <span className="font-mono">{p.puan}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {sekme === 'ayar' && (
        <>
      <KumandaSes oturum={oturum} />
      <section className="cam-panel rounded-2xl p-4 space-y-2">
        <h3 className="text-xs font-bold text-slate-300">😀 Emoji tepkileri (perde)</h3>
        <div className="grid grid-cols-2 gap-2">
          {[false, true].map((ac) => (
            <button
              key={String(ac)}
              aria-pressed={emoji === ac}
              className={emoji === ac ? 'parlak-buton rounded-xl !py-2 text-sm font-bold' : 'ikincil-buton !py-2 text-sm'}
              onClick={() => {
                tepkiAyarGonder(oturum, ac)
                setEmoji(ac)
              }}
            >
              {ac ? 'Açık' : 'Kapalı'}
            </button>
          ))}
        </div>
      </section>
      <section className="cam-panel rounded-2xl p-4 space-y-2">
        <h3 className="text-xs font-bold text-slate-300">📋 Öğrenci soruları görünümü</h3>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['zarf', '✉️ Kapalı zarf'],
              ['pano', '📋 Açık pano (+1)'],
            ] as const
          ).map(([k, etiket]) => (
            <button
              key={k}
              aria-pressed={sinif.nabiz.soruKipi === k}
              className={sinif.nabiz.soruKipi === k ? 'parlak-buton rounded-xl !py-2 text-sm font-bold' : 'ikincil-buton !py-2 text-sm'}
              onClick={() => sinif.nabiz.kipDegistir(k)}
            >
              {etiket}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">Açık panoda öğrenciler birbirinin sorusuna +1 beğeni verir, çok oy alan soru en üste çıkar.</p>
      </section>
      {etkinlik && (
        <section className="cam-panel rounded-2xl p-4">
          <p className="text-sm text-slate-300">Katılanlar perdede takma adlarıyla görünür.</p>
        </section>
      )}

      <section className="cam-panel rounded-2xl p-4 flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm font-semibold">Telefon modu</p>
          <p className="text-xs text-slate-400">
            {durum.telefon_modu
              ? 'Açık: projeksiyon yok sayılır; öğrenciler kumandadaki kodla girer, soru sonuçları telefonlarında da görünür.'
              : 'Kapalı: projeksiyon var; öğrenciler karekodla girer. Slayt her iki durumda da telefonda resimle görünür.'}
          </p>
        </div>
        <button className="ikincil-buton" disabled={mesgul} onClick={() => komut(durum.telefon_modu ? 'telefon_kapat' : 'telefon_ac')}>
          {durum.telefon_modu ? 'Kapat' : 'Aç'}
        </button>
      </section>

      {/* Bitirme düğmesi gezinmeden ayrı durur: yanlışlıkla basılmasın */}
      <section className="cam-panel rounded-2xl p-4 flex flex-col gap-6">
        <Link to="/panel" className="ikincil-buton text-center">
          🏠 Ana sayfa
        </Link>
        <button
          className="tehlike-buton"
          disabled={mesgul}
          onClick={async () => {
            if (etkinlik || cikista || cikisSoruldu.current) {
              if (await onayla(bitirOnayi(etkinlik))) komut('ders_bitir')
              return
            }
            const s = await secenekSor(CIKIS_PENCERESI)
            if (s === 'bitir') komut('ders_bitir')
            else if (s === 'sor') {
              cikisSoruldu.current = true
              await perdeyeIste({ tur: 'kahoot', paket: CIKIS_ISTEGI, mod: '' })
            }
          }}
        >
          ⏹ {etkinlik ? 'Etkinliği bitir' : 'Dersi bitir'}
        </button>
        {perdeMesaji && <p className="text-xs text-slate-400 -mt-4">{perdeMesaji}</p>}
      </section>

      {durum.kod && (
        <section className="cam-panel rounded-2xl p-4 text-center">
          <p className="text-xs text-slate-400">{etkinlik ? 'Giriş kodu' : ozet?.kod_acik ? 'Ders kodu (şu an yoklama yazıyor)' : 'Geç gelenler için ders kodu (derse katılım; yoklama yazmaz)'}</p>
          <p className="text-3xl font-mono font-extrabold tracking-widest">
            {durum.kod.kod.slice(0, 3)} {durum.kod.kod.slice(3)}
          </p>
        </section>
      )}

        </>
      )}
    </main>
  )
}

function Kabuk({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <section className="cam-panel rounded-3xl p-6 w-full max-w-sm space-y-3 text-center text-slate-300">{children}</section>
    </main>
  )
}

/** Sunucudan gelen kalan süreyi saniye saniye geri sayar. */
function KalanSure({ ms, durakladi }: { ms: number; durakladi: boolean }) {
  const [kalan, kur] = useSayac(durakladi, ms)
  useEffect(() => kur(ms), [ms, kur])
  return <b className="ml-1 text-white tabular-nums">· {Math.ceil((kalan ?? 0) / 1000)} sn kaldı{durakladi ? ' (duraklatıldı)' : ''}</b>
}
