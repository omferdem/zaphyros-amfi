import TepkiSeridi from '../bilesenler/TepkiSeridi'
import { kartiKaydet, slaytKartiOlustur } from '../lib/slaytKarti'
import Gorsel from '../bilesenler/Gorsel'
import { useVarlikBildir } from '../lib/varlik'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { cihazKimligi, oku, sakla, sil } from '../lib/cihaz'
import EtkinlikKodKarti from '../bilesenler/EtkinlikKodKarti'
import type { DersDurumu } from '../lib/tipler'
import HatirlatmaNotu from '../bilesenler/HatirlatmaNotu'
import IsinmaKarti from '../bilesenler/IsinmaKarti'
import { useOyunDurumu } from '../lib/atisKanali'
import { aralik } from '../lib/yoklamaAraligi'
import { periyodik } from '../lib/yukKalkani'
import { kanalSagligi } from '../lib/kanalSagligi'
import { yenidenSorulsunMu } from '../lib/geride'
import { useOnYukle, useSlaytGorseli } from '../lib/gorsel'
import { slaytGosterimi, sonrakiSlaytYolu } from '../lib/slaytYolu'
import { slaytMetniniTemizle } from '../lib/slaytMetni'
import SinifDugmeleri from '../bilesenler/SinifDugmeleri'
import { BuradayimPenceresi } from '../bilesenler/Buradayim'
import KimlikKarti, { takmaAnahtari } from '../bilesenler/KimlikKarti'
import TelefonKimlik from '../bilesenler/TelefonKimlik'
import { useDersBasi } from '../lib/dersBasi'
import { sikildimGorunsunMu } from '../lib/dersBasiKurali'
import { MOD_METINLERI, useOturumBilgisi } from '../lib/oturumBaglami'
import AvatarSimgesi from '../bilesenler/Avatar'
import UiGorsel from '../bilesenler/UiGorsel'
import { Rozetlerim } from '../bilesenler/Rozetler'
import { useTazele, useTazeleKanali } from '../lib/tazele'
import { cevapAnahtari } from '../lib/cevapKaydi'
import { kartEkle } from '../lib/tekrarKartlari'
import { biletHatasindaDonus, yoklamaVarAnahtari } from '../lib/yenidenBaglan'
import { slaytKaristiGonder } from '../lib/sinifNabzi'

// Öğrenci telefonu ilk açılışta (QR / kod ekranı) oyun ve etkinlik bileşenlerini indirmez; adım gelince yüklenir
const SoruCevabi = lazy(() => import('../bilesenler/SoruCevabi'))
const EtkinlikCevabi = lazy(() => import('../bilesenler/Etkinlik').then((m) => ({ default: m.EtkinlikCevabi })))
const TelefonFinali = lazy(() => import('../bilesenler/TelefonFinali'))
const BeceriAnketi = lazy(() => import('../bilesenler/BeceriAnketi'))
const TekrarKartlari = lazy(() => import('../bilesenler/TekrarKartlari'))

interface Bilet {
  bilet: string
  ders: string
  baslik: string | null
}

type Durum =
  | { tur: 'yukleniyor' }
  | { tur: 'kod' }
  | { tur: 'hata'; metin: string }
  | { tur: 'form'; bilet: Bilet }
  | { tur: 'ders'; ad: string | null; ders: string }

const HATALAR: Record<string, string> = {
  oturum_yok: 'Bu ders oturumu bulunamadı. Perdedeki QR kodu yeniden okut.',
  yoklama_kapali: 'Yoklama şu an kapalı, hocan yeniden açabilir.',
  kod_eski: 'Okuttuğun kodun süresi dolmuş. Perdedeki güncel QR kodu yeniden okut.',
  bilet_gecersiz: 'Süre doldu. Perdedeki QR kodu yeniden okutup numaranı tekrar gir.',
  cihaz_gecersiz: 'Tarayıcın tanınamadı. Sayfayı yenileyip tekrar dene.',
  numara_gecersiz: 'Numarayı yalnızca rakam (ve gerekiyorsa harf) olarak yaz.',
  liste_disi: 'Bu numara bu derste kayıtlı değil, hocana söyle. Başka bir şubedeysen kendi şubenin kodunu kullan.',
  numara_kullanildi: 'Bu numarayla başka bir telefondan girilmiş. Bu sensen hocana söyle; izin verince yeniden dene.',
  cihaz_kullanildi: 'Bu telefondan bu derste başka bir numarayla yoklama verildi. Her öğrenci kendi telefonunu kullanmalı.',
  tekrar_dene: 'Bir çakışma oldu. Lütfen tekrar dene.',
  kod_yanlis: 'Bu kod tutmadı. Perdedeki (ya da hocanın söylediği) güncel kodu yaz.',
}

// Form hatası sayılmayan, akışı bitiren hatalar
const KALICI = new Set(['oturum_yok', 'yoklama_kapali', 'kod_eski', 'bilet_gecersiz', 'cihaz_kullanildi', 'cihaz_gecersiz'])

function SlaytKaristiDugmesi({ oturum, adimId, sayfaNo, baslik }: { oturum: string; adimId: string; sayfaNo: number | null; baslik?: string }) {
  const anahtar = `amfi_karisti_${oturum}_${adimId}`
  const [aktif, setAktif] = useState(() => oku(anahtar) === '1')
  useEffect(() => {
    setAktif(oku(anahtar) === '1')
  }, [anahtar])
  return (
    <button
      type="button"
      data-denetim="slayt-karisti-dugmesi"
      onClick={() => {
        const yeni = !aktif
        setAktif(yeni)
        if (yeni) sakla(anahtar, '1')
        else sil(anahtar)
        const etiket = [sayfaNo ? `Slayt ${sayfaNo}` : 'Slayt', baslik?.trim().slice(0, 42)].filter(Boolean).join(' · ')
        slaytKaristiGonder(oturum, { adimId, etiket, durum: yeni })
      }}
      className={`w-full rounded-xl py-2.5 px-3 text-xs sm:text-sm font-bold border transition active:scale-98 ${
        aktif ? 'bg-amber-400/20 border-amber-300 text-amber-100' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
      }`}
    >
      {aktif ? '😕 Bu slaytta zorlandığını hocana bildirdin (geri al)' : '😕 Bu slaytta anlamadığım yer var'}
    </button>
  )
}

function biletAnahtari(s: string) {
  return `amfi_bilet_${s}`
}
function katildiAnahtari(s: string) {
  return `amfi_katildi_${s}`
}
/** Yoklamaya girmeden (yoklama kapalıyken kodla) derse katılan öğrenci için. */
function dersAnahtari(s: string) {
  return `amfi_ders_${s}`
}

export default function Katil() {
  const [parametreler, setParametreler] = useSearchParams()
  const navigate = useNavigate()
  const oturum = parametreler.get('s')
  const token = parametreler.get('t')
  const [durum, setDurum] = useState<Durum>({ tur: 'yukleniyor' })
  const [numara, setNumara] = useState(() => oku('amfi_ogrenci_no') ?? '')
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [formHata, setFormHata] = useState<string | null>(null)
  /** Yazılan numaranın yoklaması bu derste zaten alınmış: öğrenciye derse dönme düğmesi çıkar */
  const [zatenAlindi, setZatenAlindi] = useState(false)
  const basladi = useRef<string | null | undefined>(undefined)
  const [devam, setDevam] = useState<{ s: string; ders: string; etkinlik: boolean } | null>(null)

  useEffect(() => {
    if (basladi.current === oturum) return
    basladi.current = oturum

    if (!oturum) {
      // Kod kutusu her zaman hemen açılır. Son 12 saatte katılınan ders ya da etkinlik hâlâ açıksa geri dönüş önerilir; kendiliğinden yönlendirilmez
      setDurum({ tur: 'kod' })
      try {
        const kayit = JSON.parse(oku('amfi_son_oturum') ?? 'null') as { s: string; t: number } | null
        if (kayit && Date.now() - kayit.t < 12 * 3600 * 1000 && [katildiAnahtari, dersAnahtari, biletAnahtari].some((a) => oku(a(kayit.s)) !== null)) {
          void supabase.rpc('ders_durumu', { p_session: kayit.s }).then(async ({ data }) => {
            const d = data as { bitti?: boolean; hata?: string; ders?: string } | null
            if (!d || d.hata || d.bitti) return
            const { data: bilgi } = await supabase.rpc('oturum_bilgisi', { p_session: kayit.s })
            setDevam({ s: kayit.s, ders: d.ders ?? '', etkinlik: (bilgi as { tur?: string } | null)?.tur === 'etkinlik' })
          })
        }
      } catch {
        /* kayıt okunamadıysa yalnızca kod ekranı görünür */
      }
      return
    }
    // Adres bir oturuma bağlandı: kod ekranından "Devam et" ile gelindiyse akış baştan değerlendirilir
    sakla('amfi_son_oturum', JSON.stringify({ s: oturum, t: Date.now() }))

    if (!token) {
      // Yoklamaya zaten girildiyse ya da derse kodla katıldıysa ders görünümü, sayfa yenilendiyse
      // daha önce alınan bilet gösterilir. (QR yeniden okutulursa karar her zaman sunucuya bırakılır.)
      const katildi = oku(katildiAnahtari(oturum))
      if (katildi) {
        const { ad, ders } = JSON.parse(katildi) as { ad: string; ders: string }
        setDurum({ tur: 'ders', ad, ders })
        return
      }
      const kayitli = oku(biletAnahtari(oturum))
      if (kayitli) {
        setDurum({ tur: 'form', bilet: JSON.parse(kayitli) as Bilet })
        return
      }
      const dersKaydi = oku(dersAnahtari(oturum))
      if (dersKaydi) {
        setDurum({ tur: 'ders', ad: null, ders: (JSON.parse(dersKaydi) as { ders: string }).ders })
        return
      }
      setDurum({ tur: 'kod' })
      return
    }

    const katildi = oku(katildiAnahtari(oturum))
    const derste = !!oku(dersAnahtari(oturum)) || !!oku(takmaAnahtari(oturum))
    /** Düşen öğrenci: bu telefonda ne kayıtlıysa onunla derse döner */
    const derseDon = () => {
      if (katildi) {
        const k = JSON.parse(katildi) as { ad: string; ders: string }
        setDurum({ tur: 'ders', ad: k.ad, ders: k.ders })
        return
      }
      const d = oku(dersAnahtari(oturum))
      const ders = d ? (JSON.parse(d) as { ders: string }).ders : ''
      if (!d) sakla(dersAnahtari(oturum), JSON.stringify({ ders }))
      setDurum({ tur: 'ders', ad: null, ders })
    }
    supabase
      .rpc('katilim_bileti', { p_session: oturum, p_token: token, p_cihaz: cihazKimligi() })
      .then(async ({ data, error }) => {
        // Kod adres çubuğundan silinir; link başkasına gönderilse de işe yaramaz.
        setParametreler({ s: oturum }, { replace: true })
        const hataAdi = error || !data ? 'baglanti' : (data as { hata?: string }).hata
        if (hataAdi && biletHatasindaDonus(hataAdi, { katildi: !!katildi, derste }) === 'derse') return derseDon()
        if (error || !data) {
          setDurum({ tur: 'hata', metin: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip QR kodu yeniden okut.' })
          return
        }
        const sonuc = data as Partial<Bilet> & { hata?: string }
        if (sonuc.hata) {
          setDurum({ tur: 'hata', metin: HATALAR[sonuc.hata] ?? 'Bir sorun oldu. QR kodu yeniden okut.' })
          return
        }
        const bilet = sonuc as Bilet
        if (katildi) {
          // Yoklaması alınmış telefon: numara yeniden sorulmaz; açık yoklama turuna sessizce yazılır, sonuç ne olursa olsun derse dönülür
          const no = oku('amfi_ogrenci_no')
          if (no) await supabase.rpc('check_in', { p_session: oturum, p_bilet: bilet.bilet, p_cihaz: cihazKimligi(), p_ogrenci_no: no })
          return derseDon()
        }
        sakla(biletAnahtari(oturum), JSON.stringify(bilet))
        setDurum({ tur: 'form', bilet })
      })
  }, [oturum, token, setParametreler])

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    if (durum.tur !== 'form' || !oturum) return
    setGonderiliyor(true)
    setFormHata(null)
    setZatenAlindi(false)
    const { data, error } = await supabase.rpc('check_in', {
      p_session: oturum,
      p_bilet: durum.bilet.bilet,
      p_cihaz: cihazKimligi(),
      p_ogrenci_no: numara,
    })
    setGonderiliyor(false)
    if (error || !data) {
      setFormHata('Sunucuya ulaşılamadı. Tekrar dene.')
      return
    }
    const sonuc = data as { durum?: string; ad?: string; hata?: string }
    // Supabase sorgusu ancak then() ile gönderilir
    if (sonuc.hata === 'liste_disi') void supabase.rpc('giris_denemesi_yaz', { p_session: oturum, p_cihaz: cihazKimligi(), p_numara: numara }).then(() => {})
    if (sonuc.hata) {
      const metin = HATALAR[sonuc.hata] ?? 'Bir sorun oldu. Tekrar dene.'
      if (sonuc.hata === 'yoklama_kapali') {
        // Form açıkken yoklama kapandı: öğrenci derse yine girer, yoklaması yazılmaz
        sil(biletAnahtari(oturum))
        sakla('amfi_ogrenci_no', numara.trim())
        sakla(dersAnahtari(oturum), JSON.stringify({ ders: durum.bilet.ders }))
        setDurum({ tur: 'ders', ad: null, ders: durum.bilet.ders })
        return
      }
      if (sonuc.hata === 'numara_kullanildi') return setZatenAlindi(true)
      if (KALICI.has(sonuc.hata)) {
        sil(biletAnahtari(oturum))
        setDurum({ tur: 'hata', metin })
      } else {
        setFormHata(metin)
      }
      return
    }
    const ad = sonuc.ad ?? ''
    sakla('amfi_ogrenci_no', numara.trim())
    sakla(katildiAnahtari(oturum), JSON.stringify({ ad, ders: durum.bilet.ders }))
    sil(biletAnahtari(oturum))
    setDurum({ tur: 'ders', ad, ders: durum.bilet.ders })
  }

  /** Yoklaması başka bir tarayıcıdan alınmış numara: yoklamaya yeniden yazılmaz, yalnız derse girilir */
  async function derseBaglan() {
    if (durum.tur !== 'form' || !oturum) return
    setGonderiliyor(true)
    const { data, error } = await supabase.rpc('numarayla_katil', { p_session: oturum, p_cihaz: cihazKimligi(), p_numara: numara.trim() })
    setGonderiliyor(false)
    const s = (data ?? {}) as { durum?: string; ad?: string; hata?: string }
    if (error || !s.durum) {
      setZatenAlindi(false)
      return setFormHata(s.hata ? (HATALAR[s.hata] ?? 'Bir sorun oldu. Tekrar dene.') : 'Sunucuya ulaşılamadı. Tekrar dene.')
    }
    sakla('amfi_ogrenci_no', numara.trim())
    sakla(takmaAnahtari(oturum), s.ad ?? numara.trim())
    sakla(yoklamaVarAnahtari(oturum), '1')
    sakla(dersAnahtari(oturum), JSON.stringify({ ders: durum.bilet.ders }))
    sil(biletAnahtari(oturum))
    setDurum({ tur: 'ders', ad: null, ders: durum.bilet.ders })
  }

  // Karekoddan gelen giriş (#/katil?kod=123456): kod otomatik denenir; yoklama bileti içermez
  const karekod = parametreler.get('kod')
  const karekodDenendi = useRef(false)
  useEffect(() => {
    if (!karekod || oturum || karekodDenendi.current) return
    karekodDenendi.current = true
    void kodlaKatil(karekod.replace(/\D/g, '').slice(0, 6)).then((h) => {
      if (h) setFormHata(h)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [karekod, oturum])

  /** Geç gelen öğrenci: perdedeki 6 haneli kodla katılır. */
  async function kodlaKatil(kod: string): Promise<string | null> {
    const { data, error } = await supabase.rpc('kodla_katil', { p_kod: kod, p_cihaz: cihazKimligi() })
    if (error || !data) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'
    const sonuc = data as { hata?: string; oturum?: string; ders?: string; baslik?: string | null; bilet?: string }
    // Ders kodu değilse habersiz quiz kodu olabilir: öğrenci quiz ekranına geçer.
    if (sonuc.hata === 'kod_yanlis') {
      const { data: quiz } = await supabase.rpc('quiz_bul', { p_kod: kod })
      if (quiz && !(quiz as { hata?: string }).hata) {
        navigate(`/quiz?k=${kod}`)
        return null
      }
    }
    if (sonuc.hata || !sonuc.oturum) return HATALAR[sonuc.hata ?? ''] ?? 'Bir sorun oldu. Tekrar dene.'
    const s = sonuc.oturum
    const ders = sonuc.ders ?? ''
    const katildi = oku(katildiAnahtari(s))
    if (katildi) {
      // Bu telefondan bu derste yoklama zaten verilmiş.
      const k = JSON.parse(katildi) as { ad: string; ders: string }
      setDurum({ tur: 'ders', ad: k.ad, ders: k.ders })
    } else if (sonuc.bilet) {
      const bilet: Bilet = { bilet: sonuc.bilet, ders, baslik: sonuc.baslik ?? null }
      sakla(biletAnahtari(s), JSON.stringify(bilet))
      setDurum({ tur: 'form', bilet })
    } else {
      sil(biletAnahtari(s))
      sakla(dersAnahtari(s), JSON.stringify({ ders }))
      sakla(`amfi_kod_${s}`, kod)
      sakla('amfi_son_oturum', JSON.stringify({ s, t: Date.now() }))
      setDurum({ tur: 'ders', ad: null, ders })
    }
    // Adres oturuma bağlanır; sayfa yenilenirse aynı ekran kayıtlı bilgiden geri gelir.
    navigate(`/katil?s=${s}`, { replace: true })
    return null
  }

  if (durum.tur === 'ders' && oturum) return <DersTakibi oturum={oturum} ad={durum.ad} ders={durum.ders} />

  return (
    <main className="min-h-screen flex flex-col justify-center p-4 max-w-md mx-auto">
      {durum.tur === 'yukleniyor' && (
        <div className="glass-panel p-5 space-y-4 animate-pop" aria-busy="true">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl p-1 animate-spin" style={{ background: 'conic-gradient(from 0deg, #ff4d9d, #7c5cff, #22e3d2, #ff4d9d)' }}>
              <div className="w-full h-full bg-ze-bg rounded-lg" />
            </div>
            <div>
              <p className="font-display font-bold text-sm">Kod kontrol ediliyor…</p>
              <p className="font-mono text-[11px] text-slate-400">Senkronizasyon bekleniyor</p>
            </div>
          </div>
          <div className="h-12 rounded-xl bg-white/10 animate-pulse" />
        </div>
      )}

      {durum.tur === 'kod' && (
        <div className="space-y-4">
          {devam && (
            <button
              className="glass-panel w-full p-4 text-left border-ze-cyan/50"
              onClick={() => {
                const katildi = oku(katildiAnahtari(devam.s))
                const bilet = oku(biletAnahtari(devam.s))
                setDurum(
                  katildi
                    ? { tur: 'ders', ...(JSON.parse(katildi) as { ad: string; ders: string }) }
                    : bilet
                      ? { tur: 'form', bilet: JSON.parse(bilet) as Bilet }
                      : { tur: 'ders', ad: null, ders: devam.ders },
                )
                basladi.current = devam.s
                navigate(`/katil?s=${devam.s}`, { replace: true })
              }}
            >
              <b className="block text-ze-cyan">{devam.etkinlik ? `Etkinliğe geri dön: ${devam.ders.replace(/^Etkinlik: /, '')}` : 'Devam et'}</b>
              {!devam.etkinlik && <span className="text-sm text-slate-300">{devam.ders}</span>}
            </button>
          )}
          <KodFormu gonder={kodlaKatil} />
          <Suspense fallback={null}>
            <TekrarKartlari />
          </Suspense>
        </div>
      )}

      {durum.tur === 'hata' && (
        <div className="space-y-5 animate-pop">
          <div role="alert" className="glass-panel p-5 text-center space-y-3 border-ze-danger/40">
            <div className="w-12 h-12 rounded-2xl bg-ze-danger/20 text-ze-danger flex items-center justify-center mx-auto text-2xl" aria-hidden>
              ⚠
            </div>
            <h1 className="font-display font-bold text-lg">Yoklamaya girilemedi</h1>
            <p className="text-xs text-slate-300 leading-relaxed">{durum.metin}</p>
          </div>
          <p className="text-xs text-slate-400 text-center">Perdede 6 haneli bir ders kodu varsa onu da kullanabilirsin:</p>
          <KodFormu gonder={kodlaKatil} kucuk />
        </div>
      )}

      {durum.tur === 'form' && (
        <form onSubmit={gonder} className="my-auto space-y-5 py-4 animate-pop">
          <div className="glass-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="min-w-0">
                <span className="font-mono text-xs text-ze-cyan font-bold">Yoklama</span>
                <h1 className="font-display font-extrabold text-xl truncate">{durum.bilet.ders}</h1>
                {durum.bilet.baslik && <p className="text-xs text-slate-400 truncate">{durum.bilet.baslik}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="ogrenci-no" className="text-xs font-semibold text-slate-200 block">
                Öğrenci numaranı gir
              </label>
              <input
                id="ogrenci-no"
                required
                autoFocus={window.parent === window}
                inputMode="numeric"
                autoComplete="off"
                maxLength={24}
                placeholder="Örn: 20241048"
                value={numara}
                onChange={(e) => {
                  setNumara(e.target.value)
                  setZatenAlindi(false)
                }}
                className="ze-input min-h-[54px] px-4 border-white/20 font-mono font-bold text-lg"
              />
            </div>
            {formHata && (
              <div role="alert" className="p-3 rounded-xl bg-ze-danger/20 border border-ze-danger/40 text-ze-danger text-xs font-bold animate-pop">
                {formHata}
              </div>
            )}
            {zatenAlindi ? (
              <div role="status" className="space-y-3 animate-pop" data-denetim="yoklama-zaten">
                <p className="p-3 rounded-xl bg-lime/15 border border-lime/35 text-sm text-slate-100">
                  <b className="block text-lime">✓ Bu numaranın yoklaması alınmış</b>
                  Yeniden vermen gerekmez, derse kaldığın yerden dönebilirsin. Sen vermediysen numaranı kontrol et ya da hocana söyle.
                </p>
                <button type="button" disabled={gonderiliyor} onClick={() => void derseBaglan()} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold text-base">
                  {gonderiliyor ? 'Bağlanıyor…' : 'Derse dön'}
                </button>
              </div>
            ) : (
              <button disabled={gonderiliyor || !numara.trim()} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2">
                <span>✓</span>
                <span>{gonderiliyor ? 'Gönderiliyor…' : 'Yoklamamı ver'}</span>
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-400 text-center">Yalnızca numaran kaydedilir. Konum, fotoğraf ya da cihaz bilgisi alınmaz.</p>
        </form>
      )}
    </main>
  )
}

// ---------------------------------------------------------------------------

function KodFormu({ gonder, kucuk = false }: { gonder: (kod: string) => Promise<string | null>; kucuk?: boolean }) {
  const [kod, setKod] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const temiz = kod.replace(/\D/g, '')

  async function gonderForm(e: React.FormEvent) {
    e.preventDefault()
    setMesgul(true)
    setHata(null)
    const h = await gonder(temiz)
    setMesgul(false)
    if (h) setHata(h)
  }

  return (
    <form onSubmit={gonderForm} className={`space-y-6 ${kucuk ? '' : 'py-4'} animate-pop`}>
      {!kucuk && (
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-ze-gradient p-[2px] mx-auto shadow-[0_0_32px_rgba(255,77,157,0.45)]">
              <div className="w-full h-full bg-ze-bg rounded-[14px] flex items-center justify-center">
                <span className="font-display font-extrabold text-2xl text-ze-gradient">ZE</span>
              </div>
            </div>
          <h1 className="font-display font-extrabold text-3xl tracking-tight">Katıl</h1>
        </div>
      )}
      <div className="glass-panel p-5 space-y-4">
        <label htmlFor="ders-kodu" className="text-xs font-mono uppercase tracking-wider text-slate-300 block text-center">
          6 haneli kod
        </label>
        <input
          id="ders-kodu"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          maxLength={7}
          placeholder="123 456"
          aria-label="6 haneli sayısal kod"
          value={kod}
          onChange={(e) => {
            setKod(e.target.value)
            setHata(null)
          }}
          className={`ze-input min-h-[64px] text-center font-mono font-extrabold text-3xl tracking-[0.35em] border-2 px-3 ${hata ? 'border-ze-danger text-ze-danger' : 'border-white/20 text-ze-yellow'}`}
        />
        {hata && (
          <div role="alert" className="p-3 rounded-xl bg-ze-danger/20 border border-ze-danger/40 text-ze-danger text-xs font-bold flex items-center justify-center gap-2 animate-pop">
            <span aria-hidden>⚠</span>
            <span>{hata}</span>
          </div>
        )}
        <button disabled={mesgul || temiz.length !== 6} className="btn-primary w-full py-3.5 rounded-2xl font-display font-bold text-base">
          {mesgul ? 'Kontrol ediliyor…' : 'Katıl'}
        </button>
      </div>
      {!kucuk && (
        <>
          <p className="text-center text-sm text-slate-200">Perdedeki kodu yaz ya da QR'ı okut.</p>
          <p className="text-center">
            <Link to="/panel" className="text-xs font-semibold text-slate-200 underline underline-offset-4 hover:text-white">
              Hoca girişi
            </Link>
          </p>
        </>
      )}
    </form>
  )
}

/**
 * Derse katılmış öğrencinin ekranı: perdede ne varsa onu izler. Slayttaysa slaytın metni
 * görünür. Değişiklik veritabanının yayınından gelir; bağlantı koparsa 20 saniyede bir sorulur.
 */
/** Şubede açık quiz varsa derse girmiş öğrenciye tek dokunuşluk bant gösterir (kod ve numara sorulmaz). RPC yoksa sessizce görünmez. */
function QuizBandi({ oturum }: { oturum: string }) {
  const [quiz, setQuiz] = useState<{ baslik: string; sure_dk: number; kimlik: boolean; bitti: boolean } | null>(null)
  const [yeniden, setYeniden] = useState<(() => Promise<void>) | null>(null)
  useTazele('quiz', () => void yeniden?.())
  useEffect(() => {
    let iptal = false
    async function sor() {
      const { data, error } = await supabase.rpc('oturum_quizi', { p_session: oturum, p_cihaz: cihazKimligi() })
      if (iptal || error) return
      setQuiz((data as { quiz?: typeof quiz })?.quiz ?? null)
    }
    sor()
    setYeniden(() => sor)
    const durdur = periyodik(sor, aralik('quiz'))
    return () => {
      iptal = true
      durdur()
    }
  }, [oturum])
  if (!quiz || quiz.bitti || !quiz.kimlik) return null
  return (
    <Link
      to={`/quiz?o=${oturum}`}
      className="p-3 rounded-2xl bg-gradient-to-r from-ze-pink/25 via-ze-purple/25 to-ze-cyan/20 border border-ze-pink/50 flex items-center justify-between gap-2 animate-pop"
    >
      <span className="flex items-center gap-2 min-w-0">
        <span className="w-8 h-8 rounded-xl bg-ze-pink/25 text-ze-pink flex items-center justify-center shrink-0" aria-hidden>
          📝
        </span>
        <span className="min-w-0">
          <span className="font-display font-bold text-xs block truncate">Quiz başladı: {quiz.baslik}</span>
          <span className="font-mono text-[11px] text-ze-yellow">Süre: {quiz.sure_dk} dk</span>
        </span>
      </span>
      <span className="btn-primary px-3.5 py-1.5 rounded-xl font-display font-bold text-xs flex items-center">Başla</span>
    </Link>
  )
}

/** Kaydedilen görsellerin ve indirmelerin adı: DersAdi_Hafta3_Slayt12.png (Türkçe karakterler sadeleşir). */
function dosyaAdi(ders: string, baslik: string | null | undefined, slayt: number | null): string {
  const sade = (m: string) =>
    m
      .replace(/ç/gi, (c) => (c === 'ç' ? 'c' : 'C'))
      .replace(/ğ/gi, (c) => (c === 'ğ' ? 'g' : 'G'))
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'I')
      .replace(/ö/gi, (c) => (c === 'ö' ? 'o' : 'O'))
      .replace(/ş/gi, (c) => (c === 'ş' ? 's' : 'S'))
      .replace(/ü/gi, (c) => (c === 'ü' ? 'u' : 'U'))
      .replace(/[^A-Za-z0-9]+/g, '')
  const hafta = baslik?.match(/(\d+)/)?.[1]
  return `${sade(ders) || 'Ders'}_${hafta ? `Hafta${hafta}_` : ''}Slayt${slayt ?? 0}.png`
}

function DersTakibi({ oturum, ad: ilkAd, ders }: { oturum: string; ad: string | null; ders: string }) {
  const [durum, setDurum] = useState<DersDurumu | null>(null)
  // Yoklama bu sayfadayken (yedek modda) yazılabilir
  const [yazilanAd, setYazilanAd] = useState<string | null>(null)
  const ad = ilkAd ?? yazilanAd
  const [takma, setTakma] = useState(() => oku(takmaAnahtari(oturum)))
  // Yoklaması başka bir tarayıcıdan alınmış öğrenciye yoklama hatırlatması gösterilmez
  const [yoklamaVar, setYoklamaVar] = useState(() => oku(yoklamaVarAnahtari(oturum)) === '1')
  const [bilgi, bilgiYenile] = useOturumBilgisi(oturum, ad === null && !takma)
  const [kanalNo, setKanalNo] = useState(0)
  useTazeleKanali(oturum, kanalNo)
  useTazele('bilgi', bilgiYenile)
  // Hocanın "hâlâ buradayım" isteği: yayın geldiği an (her yeni istek pencereyi yeniden açar)
  const [buradaIstek, setBuradaIstek] = useState(0)
  const [elAcik, setElAcik] = useState(false)
  const gosterilen = useRef<DersDurumu['adim']>(undefined)
  gosterilen.current = durum?.adim

  useEffect(() => {
    let iptal = false
    async function sor() {
      const { data } = await supabase.rpc('ders_durumu', { p_session: oturum })
      if (!iptal && data && !(data as { hata?: string }).hata) setDurum(data as DersDurumu)
    }
    sor()
    // Kanal sağlıklıyken ders durumu seyrek sorulur; görünür olunca hemen sorulur
    const durdur = periyodik(sor, aralik('durum'))
    const kanal = supabase
      .channel(`oturum:${oturum}`)
      .on('broadcast', { event: 'durum' }, ({ payload }) => {
        kanalSagligi.haber()
        if (payload && typeof payload === 'object' && 'ders' in payload) setDurum(payload as DersDurumu)
        else if (payload && typeof payload === 'object' && 'yenile' in payload) {
          // Hoca soruyu yeniden yayınladı: yalnız soruyu almamış telefonlar, yayılarak sorar
          if (yenidenSorulsunMu(payload.yenile, gosterilen.current)) setTimeout(() => !iptal && void sor(), Math.random() * 1500)
        } else sor()
      })
      .on('broadcast', { event: 'burada' }, () => setBuradaIstek(Date.now()))
      .subscribe()
    return () => {
      iptal = true
      durdur()
      supabase.removeChannel(kanal)
    }
  }, [oturum, kanalNo])

  // Uzun süredir haber gelmiyorsa (ya da telefon uykudan döndüyse) kanallar yeniden kurulur; en sık dakikada bir
  useEffect(() => {
    kanalSagligi.sifirla()
  }, [oturum])
  useEffect(() => {
    let son = Date.now()
    const dene = () => {
      if (document.hidden || kanalSagligi.saglikli() || Date.now() - son < 60_000) return
      son = Date.now()
      setKanalNo((n) => n + 1)
    }
    const t = setInterval(dene, 10_000)
    document.addEventListener('visibilitychange', dene)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', dene)
    }
  }, [])

  // Çevrimiçi sayısı için sahneye "buradayım" yayını (veritabanına yazılmaz)
  useVarlikBildir(oturum)
  const [oturumKodu, setOturumKodu] = useState(() => oku(`amfi_kod_${oturum}`))

  // Devam serisi: yoklaması alınmış öğrenciye "🔥 N ders üst üste" rozeti (fonksiyon yoksa ya da hata olursa sessizce görünmez)
  const [seri, setSeri] = useState<{ seri: number; katilan: number; toplam: number } | null>(null)
  const yoklamaAlindi = ad !== null
  useEffect(() => {
    if (!yoklamaAlindi) return
    supabase.rpc('devam_serisi', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data, error }) => {
      if (!error && data) setSeri(data as { seri: number; katilan: number; toplam: number })
    })
  }, [yoklamaAlindi, oturum])

  // Ders bitince, derste yarışma oynandıysa öğrencinin kendi sırası ve puanı gösterilir
  const [karne, setKarne] = useState<{ sira: number; toplam: number; oyuncu: number } | null>(null)
  const dersBitti = !!durum?.bitti
  useEffect(() => {
    if (!dersBitti) return
    supabase.rpc('benim_sonucum', { p_session: oturum, p_cihaz: cihazKimligi() }).then(({ data }) => {
      const d = data as { sira?: number | null; toplam?: number; oyuncu?: number } | null
      if (d && d.sira && d.toplam && d.oyuncu) setKarne({ sira: d.sira, toplam: d.toplam, oyuncu: d.oyuncu })
    })
  }, [dersBitti, oturum])

  const tur = bilgi?.tur ?? null
  const dersMi = tur === 'ders'
  // Etkinlikte kod telefonda yoksa (karekodla ya da başka yoldan girildiyse) bir kez sorulur
  useEffect(() => {
    if (tur !== 'etkinlik' || oturumKodu) return
    void supabase.rpc('etkinlik_kodu', { p_session: oturum }).then(({ data }) => {
      const kod = (data as { kod?: string } | null)?.kod
      if (!kod) return
      sakla(`amfi_kod_${oturum}`, kod)
      setOturumKodu(kod)
    })
  }, [tur, oturum, oturumKodu])
  // Kimliği olmayan öğrenci önce tek giriş kartını görür (derste numara, etkinlikte takma ad)
  const kimliksiz = tur !== null && ad === null && !takma && !durum?.bitti
  function kimlikTamam(yeni: string, yoklamaYazildi: boolean) {
    setTakma(yeni)
    setYoklamaVar(oku(yoklamaVarAnahtari(oturum)) === '1')
    if (yoklamaYazildi) {
      sakla(katildiAnahtari(oturum), JSON.stringify({ ad: yeni, ders: durum?.ders ?? ders }))
      setYazilanAd(yeni)
    }
    bilgiYenile()
  }
  const adim = durum?.adim
  const dersBasi = useDersBasi(oturum, dersMi)
  // Cevabı açıklanan soru öğrencinin tekrar kartlarına girer (yalnız bu telefonda; etkinlikte tutulmaz)
  const aciklanan = dersMi && adim?.tur === 'soru' && adim.soru_durum === 'sonuc' && typeof adim.dogru_index === 'number' ? adim.id : null
  useEffect(() => {
    if (!aciklanan || !adim?.soru || !adim.secenekler) return
    const dogru = adim.secenekler[adim.dogru_index!]
    if (!dogru) return
    const secim = oku(cevapAnahtari(aciklanan))
    const benim = secim === null || secim === '' ? null : (adim.secenekler[Number(secim)] ?? null)
    kartEkle({ soru: adim.soru, dogru, benim, ders: durum?.ders ?? ders, baslik: durum?.baslik ?? '', gun: new Date().toLocaleDateString('sv-SE'), biliyor: benim === dogru })
    // Aynı sorunun sonraki yoklamaları kartı yeniden yazmaz
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aciklanan])
  // Oturumun türü öğrenilene kadar da çizilmez: düğme bir an görünüp kaybolmasın
  const sikildimVar = tur !== null && sikildimGorunsunMu({ yoklamada: dersMi && (!adim || adim.tur === 'yoklama'), oyunda: adim?.tur === 'soru' || adim?.tur === 'oyun', dersBasi })
  const atis = useOyunDurumu(oturum, adim?.id ?? '')
  // Hocanın açtığı ısınma turu: kart 15 saniye görünür, soru açılırsa kaybolur
  const [kapanan, setKapanan] = useState(0)
  const isinmaTuru = atis.isinma > kapanan && !!atis.mod && !durum?.bitti && adim?.soru_durum !== 'acik'
  // Slayt telefonda varsayılan olarak resimle görünür (telefon modu ön koşul değil). Veri tasarrufu açıksa yazı gösterilir;
  // slaytın yazısı yoksa tasarrufta bile resim iner. Resim yüklenemezse yazı açık kalır.
  const [tasarruf, setTasarruf] = useState(() => oku('amfi_veri_tasarrufu') === '1')
  const satirlar = slaytMetniniTemizle(adim?.tur === 'slayt' ? adim.metin ?? '' : '').split('\n').filter(Boolean)
  const gosterim = slaytGosterimi({ gorselVar: adim?.tur === 'slayt' && !!adim.gorsel, yaziVar: satirlar.length > 0, tasarruf })
  const gorselGoster = gosterim.resim
  const gorsel = useSlaytGorseli(adim?.tur === 'slayt' && gorselGoster ? adim.gorsel : null)
  // Yalnız bir ileri slayt önceden iner (tüm sunum değil); mevcut resim geldikten sonra
  useOnYukle(adim?.tur === 'slayt' ? sonrakiSlaytYolu(adim.gorsel, adim.sayfa_no, adim.sayfa_sayisi) : null, gorselGoster && !!gorsel.url)
  const [yaziAcik, setYaziAcik] = useState(() => {
    try {
      return sessionStorage.getItem('amfi_slayt_yazisi') === '1'
    } catch {
      return false
    }
  })
  function yaziDegistir() {
    const yeni = !yaziAcik
    setYaziAcik(yeni)
    try {
      sessionStorage.setItem('amfi_slayt_yazisi', yeni ? '1' : '0')
    } catch {
      /* önemsiz */
    }
  }
  const [kartMesgul, setKartMesgul] = useState(false)

  return (
    <main className="min-h-screen p-4 pb-28 flex flex-col gap-4 max-w-lg mx-auto">
      {/* Kimlik şeridi hep üstte durur: kendi avatarın, enerjin ve takımın */}
      {durum && !durum.bitti && !kimliksiz && <TelefonKimlik oturum={oturum} adYedek={ad || takma || null} />}

      <header className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-mono font-semibold text-slate-300 truncate">{durum?.ders ?? ders}</p>
          {durum?.baslik && <p className="text-xs text-slate-400 truncate">{durum.baslik}</p>}
        </div>
        {ad !== null && (
          <span className="nabiz shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-lime bg-lime/15 border border-lime/35 rounded-lg px-2 py-1 whitespace-nowrap">
            ✓ {ad ? `${ad}, ` : ''}yoklama alındı
          </span>
        )}
        {tur !== 'etkinlik' && seri && seri.seri >= 2 && (
          <span className="shrink-0 text-[11px] font-mono font-bold text-sari bg-sari/15 border border-sari/35 rounded-lg px-2 py-1 whitespace-nowrap" title={`${seri.toplam} dersin ${seri.katilan}'ine katıldın`}>
            <Gorsel ad={`rozet-seri-${seri.seri >= 10 ? 3 : seri.seri >= 5 ? 2 : 1}.webp`} emoji={seri.seri >= 5 ? '⭐' : '🔥'} className="inline-block w-5 h-5 align-text-bottom mr-0.5" emojiClass="" /> {seri.seri} ders üst üste
          </span>
        )}
      </header>

      {/* Telefon modunda kod dakikada bir değişir; saklanan kod eskiyeceği için gösterilmez */}
      {tur === 'etkinlik' && oturumKodu && durum && !durum.bitti && !durum.telefon_modu && <EtkinlikKodKarti kod={oturumKodu} dar={adim?.tur === 'soru'} />}

      <QuizBandi oturum={oturum} />

      {isinmaTuru && !kimliksiz && <IsinmaKarti key={atis.isinma} mod={atis.mod!} sureMs={15_000} kapat={() => setKapanan(atis.isinma)} />}

      {adim?.tur === 'slayt' && adim.gorsel && (
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10" data-denetim="veri-tasarrufu">
          <span className="text-xs text-slate-300">Veri tasarrufu (resim yerine yazı göster)</span>
          <button
            role="switch"
            aria-checked={tasarruf}
            aria-label="Veri tasarrufu"
            onClick={() => {
              sakla('amfi_veri_tasarrufu', tasarruf ? '0' : '1')
              setTasarruf(!tasarruf)
            }}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors ${tasarruf ? 'bg-turkuaz' : 'bg-white/15'}`}
          >
            <span className={`block w-5 h-5 rounded-full bg-zemin transition-transform ${tasarruf ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      )}

      {kimliksiz && tur && <KimlikKarti oturum={oturum} tur={tur} kodYoklama={!!bilgi?.kod_yoklama} tamam={kimlikTamam} />}

      {/* Açık soruda bu satır yer kaplamaz: ad zaten üstteki kimlik şeridinde */}
      {!kimliksiz && ad === null && takma && !durum?.bitti && !(adim?.tur === 'soru' && adim.soru_durum === 'acik') && (
        <p className="text-sm text-slate-300 flex items-center justify-between gap-2" data-denetim="girdin">
          <span className="flex items-center gap-1.5">
            <AvatarSimgesi ad={takma} />
            <span>
              <b className="text-white">{takma}</b> olarak girdin{yoklamaVar && <span className="text-lime"> · ✓ yoklaman alınmış</span>}
            </span>
          </span>
          <button
            className="underline text-slate-400 py-2"
            onClick={() => {
              sakla(takmaAnahtari(oturum), '')
              sil(yoklamaVarAnahtari(oturum))
              setYoklamaVar(false)
              setTakma('')
            }}
          >
            {dersMi ? 'Ben değilim' : 'Adımı değiştir'}
          </button>
        </p>
      )}

      {dersMi && !kimliksiz && ad === null && !yoklamaVar && !durum?.bitti && bilgi?.kod_yoklama && <KimlikKarti oturum={oturum} tur="ders" kodYoklama tamam={kimlikTamam} />}

      {/* Soru ekrandayken yoklama açıklamaları yer kaplamaz */}
      {dersMi && !kimliksiz && ad === null && !yoklamaVar && !durum?.bitti && adim?.tur !== 'soru' && !bilgi?.kod_yoklama && !bilgi?.yoklama_acik && (
        <p className="rounded-2xl bg-white/5 border border-white/10 p-3 text-sm text-slate-300">Yoklama şu an kapalı, derse katılabilirsin. Dersin başında yoklamaya girdiysen kaydın duruyor; giremediysen hocana söyle.</p>
      )}

      {dersMi && !kimliksiz && ad === null && !yoklamaVar && adim?.tur !== 'soru' && durum?.yoklama_acik && !durum.bitti && !bilgi?.kod_yoklama && (
        <div className="rounded-2xl bg-sari/10 border border-sari/35 p-3 flex gap-3 items-start">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-sari/20 text-sari flex items-center justify-center text-lg" aria-hidden>
            📲
          </span>
          <p className="text-sm text-amber-100">
            <b className="block text-sari">Yoklama şu an açık</b>
            Bu derste yoklamaya girdiysen bir şey yapmana gerek yok. Girmediysen perdedeki <b>QR kodu</b> telefonunun kamerasıyla okut. (Ders kodu yoklama yazmaz; projeksiyonsuz derste hocan kodla yoklama alır.)
          </p>
        </div>
      )}

      <section className={`glass-panel p-4 flex-1 flex flex-col ${kimliksiz ? 'hidden' : ''}`}>
        {!durum || (kimliksiz && adim) ? (
          <div className="my-auto space-y-4" aria-busy="true">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl p-1 animate-spin" style={{ background: 'conic-gradient(from 0deg, #ff4d9d, #7c5cff, #22e3d2, #ff4d9d)' }}>
                <div className="w-full h-full bg-zemin rounded-lg" />
              </div>
              <div>
                <p className="text-sm font-bold">Ders adımı yükleniyor…</p>
                <p className="text-[11px] font-mono text-slate-400">Bağlanıyor</p>
              </div>
            </div>
            <div className="h-28 rounded-2xl bg-white/5 animate-pulse" />
            <div className="h-10 rounded-xl bg-white/10 animate-pulse" />
          </div>
        ) : durum.bitti ? (
          <div className="my-auto space-y-5 py-3 text-center relative overflow-hidden animate-pop">
            <svg className="w-full h-16 mx-auto animate-confetti" viewBox="0 0 320 60" fill="none" aria-hidden>
              <circle cx="40" cy="18" r="5" fill="#ff4d9d" />
              <rect x="85" y="10" width="10" height="6" rx="2" transform="rotate(25 85 10)" fill="#22e3d2" />
              <circle cx="145" cy="22" r="4" fill="#ffd23f" />
              <polygon points="195,8 203,20 187,20" fill="#b8ff4a" />
              <rect x="245" y="14" width="12" height="6" rx="2" transform="rotate(-20 245 14)" fill="#7c5cff" />
              <circle cx="285" cy="26" r="5" fill="#ff4d9d" />
            </svg>
            <div className="space-y-2">
              <UiGorsel ad={tur === 'etkinlik' ? 'bitti-etkinlik' : 'bitti-ders'} boyut={160} className="mx-auto !block" />
              <h1 className="font-display font-extrabold text-2xl">{MOD_METINLERI[tur ?? 'ders'].bitti}, teşekkürler</h1>
              <p className="text-xs text-slate-300">{tur === 'etkinlik' ? 'Takma adlar 24 saat sonra silinir.' : durum.ders}</p>
            </div>
            {karne && (
              <div className="glass-panel p-5 space-y-3 text-left border-ze-cyan/40">
                <div className="flex items-center gap-2 text-ze-yellow font-display font-bold text-sm">
                  <span aria-hidden>🏆</span>
                  <span>{tur === 'etkinlik' ? 'Karnen' : 'Bugünkü ders karnen'}</span>
                </div>
                <p className="font-display font-bold text-base leading-snug">
                  Bugünkü yarışmada {karne.oyuncu} kişi arasında <span className="text-ze-cyan">{karne.sira}. oldun</span>, <span className="font-mono text-ze-lime">{karne.toplam} puan</span>
                </p>
              </div>
            )}
            {tur !== 'etkinlik' && seri && seri.seri >= 2 && (
              <div className="glass-panel p-4 flex items-center justify-between bg-ze-yellow/10 border-ze-yellow/35">
                <div className="flex items-center gap-2.5 text-left">
                  <span className="w-10 h-10 rounded-xl bg-ze-yellow/20 text-ze-yellow flex items-center justify-center text-lg" aria-hidden>
                    🔥
                  </span>
                  <div>
                    <p className="font-display font-bold text-sm">{seri.seri} ders üst üste katılım serisi!</p>
                    <p className="text-[11px] text-slate-300">Haftaya da gelerek serini koru</p>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-lg text-ze-yellow">{seri.seri}x</span>
              </div>
            )}
            <Rozetlerim oturum={oturum} bitti />
            <Suspense fallback={null}>
              {dersMi && <TekrarKartlari ders={durum.ders} />}
              {tur === 'etkinlik' && <BeceriAnketi oturum={oturum} />}
            </Suspense>
            <p className="text-xs text-slate-400">Bu sayfayı kapatabilirsin.</p>
          </div>
        ) : adim?.tur === 'slayt' ? (
          <div className="space-y-3">
            <p className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
              Slayt {adim.sayfa_no}
              {adim.sayfa_sayisi ? ` / ${adim.sayfa_sayisi}` : ''}
            </p>
            {gorselGoster &&
              (gorsel.url ? (
                <>
                  <img
                    src={gorsel.url}
                    alt={`Slayt ${adim.sayfa_no}`}
                    className={`w-full rounded-xl bg-white transition-opacity ${gorsel.gecis ? 'opacity-50' : ''}`}
                  />
                  <a
                    href={gorsel.url}
                    download={dosyaAdi(durum?.ders ?? ders, durum?.baslik, adim.sayfa_no)}
                    className="text-[11px] text-slate-400 hover:text-white underline self-end"
                  >
                    Görseli kaydet
                  </a>
                </>
              ) : (
                <div className="aspect-video rounded-xl bg-white/5 flex items-center justify-center text-sm text-slate-400 text-center px-4">
                  {gorsel.hata ? 'Görsel yüklenemedi. Aşağıdaki metne bak.' : 'Slayt yükleniyor…'}
                </div>
              ))}
            {gosterim.yaziNotu && (
              <p className="text-xs text-slate-400" data-denetim="yazi-yok-notu">
                Yazı yok, resim gösteriliyor.
              </p>
            )}
            {satirlar.length ? (
              gorselGoster ? (
                <div className="text-sm text-slate-300" data-denetim="slayt-yazisi">
                  <button type="button" className="ikincil-buton !py-1.5 !px-3 text-xs" aria-expanded={yaziAcik || gorsel.hata} onClick={yaziDegistir}>
                    {yaziAcik || gorsel.hata ? 'Yazıyı gizle' : 'Yazıyı göster'}
                  </button>
                  {(yaziAcik || gorsel.hata) && (
                    <div className="mt-2 space-y-2">
                      <h2 className="text-lg font-extrabold leading-snug">{satirlar[0]}</h2>
                      {satirlar.slice(1).map((s, i) => (
                        <p key={i} className="text-base leading-relaxed">
                          {s}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <h1 className="text-xl font-extrabold leading-snug">{satirlar[0]}</h1>
                  {satirlar.slice(1).map((s, i) => (
                    <p key={i} className="text-base text-slate-200 leading-relaxed">
                      {s}
                    </p>
                  ))}
                </>
              )
            ) : gorselGoster ? null : (
              <p className="text-slate-400">Bu slaytta yazı yok; perdeye bak.</p>
            )}
            <SlaytKaristiDugmesi oturum={oturum} adimId={adim.id} sayfaNo={adim.sayfa_no} baslik={satirlar[0]} />
            {durum?.ekran_goruntusu !== false && (satirlar.length > 0 || gorsel.url) && (
              <button
                className="ikincil-buton w-full !py-2.5 text-sm"
                disabled={kartMesgul}
                onClick={async () => {
                  setKartMesgul(true)
                  try {
                    // Tamamen telefonda üretilir; sunucuya hiçbir istek gitmez
                    const blob = await slaytKartiOlustur({
                      ders: durum?.ders ?? ders,
                      hafta: durum?.baslik ?? null,
                      slayt: adim.sayfa_no ?? null,
                      sayfaSayisi: adim.sayfa_sayisi ?? null,
                      satirlar,
                      gorselUrl: gorselGoster ? gorsel.url : null,
                    })
                    if (blob) await kartiKaydet(blob, dosyaAdi(durum?.ders ?? ders, durum?.baslik, adim.sayfa_no))
                  } finally {
                    setKartMesgul(false)
                  }
                }}
              >
                📸 Ekran görüntüsü
              </button>
            )}
          </div>
        ) : adim?.tur === 'soru' ? (
          <>
            <HatirlatmaNotu oturum={oturum} adim={adim} />
            <Suspense fallback={<p className="text-center text-sm text-slate-400 py-6">Yükleniyor…</p>}>
              <SoruCevabi key={`${adim.id}-${takma}`} oturum={oturum} adim={adim} yoklamali={ad !== null} numarali={dersMi} atis={atis} />
            </Suspense>
          </>
        ) : adim?.tur === 'fikir' || adim?.tur === 'oylama' || adim?.tur === 'video' ? (
          <>
            <HatirlatmaNotu oturum={oturum} adim={adim} />
            <Suspense fallback={<p className="text-center text-sm text-slate-400 py-6">Yükleniyor…</p>}>
              <EtkinlikCevabi key={adim.id} oturum={oturum} adim={adim} telefonModu={!!durum?.telefon_modu} />
            </Suspense>
          </>
        ) : adim?.tur === 'yoklama' ? (
          <div className="m-auto text-center space-y-3 pop">
            <UiGorsel ad="yoklama" boyut={160} className="mx-auto !block" />
            <p className="font-mono text-xs uppercase tracking-wider text-turkuaz font-bold">Canlı yoklama açık</p>
            <h1 className="font-display font-extrabold text-2xl">Perdeye bak, QR'ı okut</h1>
            <p className="text-xs text-slate-300">Kameranı perdedeki QR koda doğrult, numaranı gir.</p>
          </div>
        ) : (
          <div className="my-auto text-center space-y-4 pop">
            {durum && !durum.bitti && !kimliksiz && (
              <div className="text-left">
                <SinifDugmeleri key={takma} oturum={oturum} numarali={dersMi} oyunda={false} sikildimVar={sikildimVar} elDurumu={setElAcik} />
              </div>
            )}
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center" data-maskot={elAcik ? 'el' : 'bekliyor'}>
              <div className="absolute inset-4 rounded-full opacity-30 blur-md nefes" style={{ background: 'linear-gradient(135deg, #ff4d9d, #7c5cff 52%, #22e3d2)' }} />
              <UiGorsel ad={elAcik ? 'maskot-el' : 'maskot-bekliyor'} boyut={112} className="relative z-10" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display font-bold text-lg leading-snug">Perdeyi izle. Bir sonraki adım burada görünecek.</h1>
              <p className="text-xs text-slate-400">Bağlantın canlı. Yeni soru başlayınca ekranın kendiliğinden açılır.</p>
            </div>
            {dersMi && !kimliksiz && <Rozetlerim oturum={oturum} bitti={false} />}
          </div>
        )}
      </section>

      {durum && !durum.bitti && ad !== null && buradaIstek > 0 && <BuradayimPenceresi oturum={oturum} istek={buradaIstek} />}
      {durum && !durum.bitti && !kimliksiz && !!adim && <SinifDugmeleri key={takma} oturum={oturum} numarali={dersMi} oyunda={adim?.tur === 'soru'} slaytta={adim?.tur === 'slayt'} sikildimVar={sikildimVar} elDurumu={setElAcik} />}
      <Suspense fallback={null}>
        <TelefonFinali oturum={oturum} />
      </Suspense>
      {durum && !durum.bitti && !(adim?.tur === 'soru' && adim.soru_durum === 'acik') && <TepkiSeridi oturum={oturum} />}
      {tur !== 'etkinlik' && oturumKodu && !durum?.bitti && !bilgi?.bitti && (
        <span className="fixed right-3 bottom-3 z-20 rounded-lg bg-ze-bg/80 border border-white/10 px-2 py-1 font-mono text-[11px] text-slate-400 backdrop-blur" title="Katılım kodu (sayfa yenilenirse kod sorulmaz)">
          Kod {oturumKodu.slice(0, 3)} {oturumKodu.slice(3)}
        </span>
      )}
    </main>
  )
}
