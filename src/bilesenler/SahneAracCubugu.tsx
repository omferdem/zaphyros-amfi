import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { aracCubuguSigdir } from '../lib/aracCubugu'
import { useDisTikKapat } from '../lib/disTikKapat'
import { SERIT_SINIFI } from '../lib/katmanlar'
import { OK_TUTMA_ADI, type OkTutma, useOkTutma } from '../lib/okSonmesi'
import { MOD_METINLERI, kalanYazisi, type YoklamaOzeti } from '../lib/oturumBaglami'
import { OYUNLAR, type OyunAnahtari } from '../lib/oyun'
import type { YarimOyun } from '../lib/oyunDevam'
import { useMuzikAyari, useSesAyari, useSesDuzeyi } from '../lib/ses'
import type { Adim, Ders, Oturum } from '../lib/tipler'
import AkisSeridi, { adimEtiketi } from './AkisSeridi'
import { BuradayimDugmesi } from './Buradayim'
import type { CizimModu } from './Cizim'
import DersSayaci from './DersSayaci'
import EtkinlikMenusu from './EtkinlikMenusu'
import type { TurIstegi } from './OyunSihirbazi'
import SureAyari from './SureAyari'
import YedekYoklama from './YedekYoklama'

/** Aç/kapat ayarı: değeri ve değiştiren işlev */
type Anahtar = readonly [acik: boolean, degistir: (a: boolean) => void]
type Pencere = 'kahoot' | 'oyun' | 'quiz' | 'bulmaca' | 'puan' | 'kumanda' | 'prova' | 'rehber'

export interface SahneAracCubuguOzellikleri {
  oturum: Oturum & { courses: Ders }
  etkinlikMi: boolean
  // Akış
  akislar: { id: string; ad: string }[]
  adimlar: Adim[]
  aktif: Adim | null
  aktifSira: number
  sonAkis: { akisId: string; ad: string; sira: number; toplam: number } | null
  devam: { metin: string; bastan: () => void } | null
  akisSec: (deger: string) => void
  git: (a: Adim) => void
  geri: () => void
  ileri: () => void
  // Oyun
  kahootAkisi: { id: string; ad: string } | null
  oyun: OyunAnahtari | null
  yarim: YarimOyun | null
  oyunaDon: () => void
  finalAc: () => void
  dersedon: () => void
  /** Hızlı durak sorusu açık */
  durakta: boolean
  /** Gizli ara akışta (durak, çıkış sorusu, geçen ders) dönüş düğmesinin yazısı */
  araAdi: { ad: string; don: string }
  hizliDurak: (() => void) | null
  durakladi: boolean
  duraklat: () => void
  nabiz: { cevap: number; cevrimici: number } | null
  hizliBasla: { icerikId: string | undefined; hafta: number | null; basla: (i: TurIstegi) => Promise<void> }
  // Pencereler ve araçlar
  pencere: (hangisi: Pencere | null) => void
  puanAcik: boolean
  kumandaAcik: boolean
  cizim: CizimModu
  cizimSec: (m: CizimModu) => void
  not: Anahtar
  // Yoklama
  yoklamaOzeti: YoklamaOzeti | null
  kodYoklamaAyarla: (dk: number) => Promise<boolean>
  yoklama: Anahtar
  /** Yoklama ekranı dışında, yoklama açıkken karekod gösterilebilir */
  karekod: Anahtar | null
  yoklamaSayisi: number
  /** Ders sayacının biteceği an (kumanda ve telefon görünümü için) */
  bitisBildir: (bitis: number | null) => void
  /** Sınıf listesine öğrenci ekleme penceresini açar */
  ogrenciEkle: () => void
  // Görünüm
  kodGoster: Anahtar
  mevcutGoster: Anahtar | null
  sade: Anahtar
  altSerit: Anahtar
  tamEkran: () => void
  // Oyun ayarları
  otoIleri: Anahtar
  otoGec: Anahtar
  tepki: Anahtar
  ekranGoruntusu: Anahtar
  sureDegisti: (sn: number | null) => void
  dersiBitir: () => void
  /** Değişince açık panel kapanır (adım, oyun, lobi, final) */
  kapatSinyali: string
}

/** Panelin ortak sınıfları; telefonda (dar ekran) panel ekran genişliğine yayılır */
const PANEL = `absolute top-full mt-1 ${SERIT_SINIFI.aracMenusu} max-h-[calc(100dvh-56px)] overflow-y-auto menu-paneli rounded-2xl p-2 text-sm [&_button]:!whitespace-normal [&_button]:!leading-snug max-sm:!fixed max-sm:!inset-x-2 max-sm:!w-auto`

/** Çubuktaki açılır panel: dışarı tıklayınca, Esc ile ve seçim yapınca kapanır (useDisTikKapat) */
function AcilirPanel({ ozet, baslik, ad, sinif, kapatSinyali, vurgulu = false, children }: { ozet: ReactNode; baslik: string; ad?: string; sinif: string; kapatSinyali: string; vurgulu?: boolean; children: (acik: boolean, kapat: () => void) => ReactNode }) {
  const [oge, setOge] = useState<HTMLDetailsElement | null>(null)
  const [acik, setAcik] = useState(false)
  useDisTikKapat(oge, kapatSinyali)
  return (
    <details data-panel className="relative shrink-0" ref={setOge} onToggle={(e) => setAcik(e.currentTarget.open)}>
      <summary className={`${vurgulu ? 'parlak-buton rounded-xl px-4 text-sm font-bold' : 'ikincil-buton'} cursor-pointer list-none select-none whitespace-nowrap`} title={baslik} aria-label={ad}>
        {ozet}
      </summary>
      <div className={`${PANEL} ${sinif}`}>{children(acik, () => oge && (oge.open = false))}</div>
    </details>
  )
}

/** ⋯ menüsünün açılıp kapanan kümesi */
function Kume({ ad, baslik, acik = false, children }: { ad: string; baslik: string; acik?: boolean; children: ReactNode }) {
  // React `open` değerini her çizimde geri yazmasın diye hocanın seçimi burada tutulur
  const [ac, setAc] = useState(acik)
  return (
    <details open={ac} onToggle={(e) => setAc(e.currentTarget.open)} data-kume={ad} className="group/kume rounded-xl border border-white/10">
      <summary className="cursor-pointer list-none select-none !justify-start gap-2 px-2 text-xs font-extrabold tracking-wide text-indigo-200">
        <span aria-hidden className="transition-transform group-open/kume:rotate-90">
          ▸
        </span>
        {baslik}
      </summary>
      <div className="grid gap-1 px-1 pb-1">{children}</div>
    </details>
  )
}

/** Açık aracın çubuktaki vurgulu düğmesi; tek dokunuşla kapatır */
function AcikArac({ ad, simge, kapat }: { ad: string; simge: string; kapat: () => void }) {
  return (
    <button className="rounded-xl border border-fuchsia-300 bg-fuchsia-600/50 px-3 text-sm font-bold" data-acik-arac={ad} aria-pressed onClick={kapat} title={`${ad} açık. Kapatmak için dokun`} aria-label={`${ad} aracını kapat`}>
      {simge}
      <span data-etiket="1" className="hidden @[900px]:inline"> {ad}</span> ✕
    </button>
  )
}

/** Sahnenin üst çubuğu ve ⋯ menüsü. Durum Sahne.tsx'te durur; burada yalnız düğmelerin yeri belirlenir. */
export default function SahneAracCubugu(o: SahneAracCubuguOzellikleri) {
  const { oturum, etkinlikMi, kahootAkisi, aktif, aktifSira, adimlar, yoklamaOzeti, sonAkis } = o
  const [sesAcik, sesAyarla] = useSesAyari()
  const [muzikAcik, muzikAyarla] = useMuzikAyari()
  const [okTutma, okTutmaAyarla] = useOkTutma()
  const [sesDuzeyi, sesDuzeyiAyarla] = useSesDuzeyi()
  const metinler = MOD_METINLERI[etkinlikMi ? 'etkinlik' : 'ders']
  const sesVar = sesAcik || muzikAcik
  const oyunda = !!kahootAkisi || !!oturum.aktif_tur
  const puanVar = adimlar.some((a) => a.tur === 'soru') || !!kahootAkisi
  const cizimDegistir = (m: CizimModu) => o.cizimSec(o.cizim === m ? 'kapali' : m)
  const tumSes = () => {
    sesAyarla(!sesVar)
    muzikAyarla(!sesVar)
  }
  const oneriliAkis = !oturum.lesson_id && sonAkis && o.akislar.some((a) => a.id === sonAkis.akisId) ? sonAkis : null

  /** Menüdeki aç/kapat düğmesi: `metin(açık mı)` düğmede yazan durumdur */
  const anahtarDugmesi = ([acik, degistir]: Anahtar, metin: (a: boolean) => string, ek: { title?: string; 'data-denetim'?: string } = {}) => (
    <button className="ikincil-buton text-left" aria-pressed={acik} onClick={() => degistir(!acik)} {...ek}>
      {metin(acik)}
    </button>
  )

  return (
    <div ref={aracCubuguSigdir} className="flex w-full min-w-0 flex-nowrap items-center gap-1.5 [&_button]:whitespace-nowrap [&_button]:shrink-0 [&_button]:!py-1 [&_button]:!min-h-10 [&_button]:!min-w-10 [&_summary]:!py-1 [&_summary]:!min-h-10 [&_summary]:!min-w-10 [&_summary]:flex [&_summary]:items-center [&_summary]:justify-center">
      {kahootAkisi && (
        <span className="min-w-0 shrink truncate text-sm font-bold hidden @[640px]:block" data-denetim="oyun-basligi" title={`${oturum.baslik ?? ''} · ${o.durakta ? o.araAdi.ad : o.oyun ? OYUNLAR[o.oyun].ad : 'Zapoot'}`}>
          {o.durakta ? o.araAdi.ad : o.oyun ? OYUNLAR[o.oyun].ad : 'Zapoot'}
          {oturum.baslik ? ` · ${oturum.baslik}` : ''}
        </span>
      )}
      <select
        hidden={!!kahootAkisi}
        className={`giris-kutusu !w-auto !py-1 text-sm max-w-72 min-w-0 shrink hidden ${kahootAkisi ? '' : '@[640px]:block'}`}
        value={aktif ? (oturum.lesson_id ?? '') : ''}
        onChange={(e) => (e.target.value === '__bastan' ? o.devam?.bastan() : o.akisSec(e.target.value))}
        aria-label="Akış seç"
        title={o.devam?.metin ?? 'Yoklama ekranına dön ya da bir akışa geç'}
      >
        <option value="">📋 {metinler.anaEkran}</option>
        {o.devam && <option value="__bastan">↺ Akışa baştan başla</option>}
        {o.akislar.map((a) => (
          <option key={a.id} value={a.id}>
            {a.id === oneriliAkis?.akisId ? '↺ ' : ''}
            {a.ad.length > 50 ? `${a.ad.slice(0, 49)}…` : a.ad}
            {a.id === oneriliAkis?.akisId ? ` (kaldığın yer ${oneriliAkis.sira}/${oneriliAkis.toplam})` : ''}
          </option>
        ))}
        {kahootAkisi && <option value={kahootAkisi.id}>{kahootAkisi.ad}</option>}
      </select>
      {adimlar.length > 0 && !o.durakta && (
        <>
          <button className="ikincil-buton" onClick={o.geri} disabled={aktifSira <= 0} aria-label="Önceki adım">
            ◀
          </button>
          {/* Oyunda soru sayacı alt şerittedir; üstte ikinci bir sayaç gösterilmez */}
          {!kahootAkisi && (
            <span className="text-sm font-mono text-slate-300 tabular-nums whitespace-nowrap">
              {aktifSira + 1} / {adimlar.length}
            </span>
          )}
          <button className="ikincil-buton" onClick={o.ileri} disabled={aktifSira >= adimlar.length - 1} aria-label="Sonraki adım">
            ▶
          </button>
        </>
      )}
      {/* Simge hep ⏸ kalır: ▶ olsaydı yanındaki "sonraki adım" ile karışırdı */}
      {!!oturum.soru_durum && !oturum.bitti && (
        <button className={`ikincil-buton ${o.durakladi ? '!border-amber-300 !bg-amber-500/30' : ''}`} onClick={o.duraklat} aria-pressed={o.durakladi} title="Süreyi duraklat ya da devam ettir (P tuşu)" aria-label={o.durakladi ? 'Devam et' : 'Duraklat'}>
          ⏸<span data-etiket="1" className="hidden @[1180px]:inline"> {o.durakladi ? 'Devam' : 'Duraklat'}</span>
        </button>
      )}
      {o.nabiz && oturum.soru_durum === 'acik' && (
        <span data-denetim="sinif-nabzi" className="hidden @[900px]:flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-1 text-xs font-bold whitespace-nowrap" title={`Cevap veren ${o.nabiz.cevap}${o.nabiz.cevrimici > 0 ? ` / çevrimiçi ${o.nabiz.cevrimici}` : ''}`} aria-label={`Sınıf nabzı: ${o.nabiz.cevap} cevap${o.nabiz.cevrimici > 0 ? `, ${o.nabiz.cevrimici} çevrimiçi` : ''}`}>
          <span aria-hidden>✍</span>
          <span className="tabular-nums">{o.nabiz.cevap}{o.nabiz.cevrimici > 0 ? `/${o.nabiz.cevrimici}` : ''}</span>
          {o.nabiz.cevrimici > 0 && (
            <span aria-hidden className="h-1.5 w-12 overflow-hidden rounded-full bg-white/15">
              <span className="block h-full rounded-full bg-emerald-400 transition-[width] duration-500" style={{ width: `${Math.min(100, Math.round((o.nabiz.cevap / o.nabiz.cevrimici) * 100))}%` }} />
            </span>
          )}
        </span>
      )}
      {o.durakta ? (
        <button className="parlak-buton rounded-xl px-4 py-1.5 text-sm font-bold" onClick={o.dersedon} title={`${o.araAdi.ad} ekranından çık`}>
          {o.araAdi.don}
        </button>
      ) : oyunda ? (
        <>
          <button className="ikincil-buton" onClick={o.finalAc} aria-label="Oyunu bitir" title="Oyunu bitir ve final podyumunu göster">
            🏁 <span data-etiket="4" className="@[1000px]:hidden">Bitir</span>
            <span className="hidden @[1000px]:inline">Oyunu bitir</span>
          </button>
          <button className={`parlak-buton rounded-xl px-4 py-1.5 text-sm font-bold ${aktifSira === adimlar.length - 1 ? 'nabiz' : ''}`} onClick={o.dersedon} title="Zapoottan çık, kaldığın slayta dön" aria-label={etkinlikMi ? 'Oyundan çık' : 'Derse dön'}>
            ↩<span data-etiket="4"> {etkinlikMi ? 'Oyundan çık' : 'Derse dön'}</span>
          </button>
        </>
      ) : (
        <AcilirPanel ozet={<>🎮<span data-etiket="4">&nbsp;Etkinlik</span></>} baslik="Etkinlik: Zapoot, oyunlar, bulmaca ve quiz" vurgulu={!!o.yarim} sinif="left-0 w-[22rem]" kapatSinyali={o.kapatSinyali}>
          {(acik, kapat) =>
            acik && (
              <EtkinlikMenusu
                oturumId={oturum.id}
                {...o.hizliBasla}
                soruSure={oturum.sure_ezme ?? null}
                yarim={o.yarim}
                oyunaDon={o.oyunaDon}
                ac={o.pencere}
                hizliDurak={o.hizliDurak}
                basla={async (i) => {
                  o.pencere(null)
                  await o.hizliBasla.basla(i)
                }}
                kapat={kapat}
              />
            )
          }
        </AcilirPanel>
      )}
      <AcilirPanel ozet={<>🧰<span data-etiket="4">&nbsp;Araçlar</span></>} baslik="Araçlar: not, tahta, kalem, lazer, puan tablosu, kumanda" sinif="left-0 w-64 grid gap-1" kapatSinyali={o.kapatSinyali}>
        {() => (
          <>
            <button className="ikincil-buton text-left" aria-pressed={o.not[0]} onClick={() => o.not[1](!o.not[0])} title="Not al: şubenin not defterine kaydedilir">
              📓 Not
            </button>
            <button className="ikincil-buton text-left" aria-pressed={o.cizim === 'tahta'} onClick={() => cizimDegistir('tahta')} title="Boş tahta aç (beyaz ya da kara)">
              🖍️ Tahta
            </button>
            <button className="ikincil-buton text-left" aria-pressed={o.cizim === 'kalem'} onClick={() => cizimDegistir('kalem')} title="Kalem: slaytın üstüne yaz ve çiz">
              ✏️ Kalem
            </button>
            <button className="ikincil-buton text-left" aria-pressed={o.cizim === 'lazer'} onClick={() => cizimDegistir('lazer')} title="Lazer: yalnızca kırmızı nokta, çizmez; videoya ve düğmelere tıklanır (L tuşu)">
              🔴 Lazer (L)
            </button>
            {puanVar && (
              <button className="ikincil-buton text-left" aria-pressed={o.puanAcik} onClick={() => o.pencere(o.puanAcik ? null : 'puan')} title="Puan tablosu" aria-label="Puan tablosu">
                🏆 Puan tablosu
              </button>
            )}
            <button className="ikincil-buton text-left" aria-pressed={o.kumandaAcik} onClick={() => o.pencere(o.kumandaAcik ? null : 'kumanda')} title="Kumanda: telefondan yönetmek için karekod" aria-label="Kumanda">
              📱 Kumanda karekodu
            </button>
          </>
        )}
      </AcilirPanel>
      {o.not[0] && <AcikArac ad="Not" simge="📓" kapat={() => o.not[1](false)} />}
      {o.cizim === 'tahta' && <AcikArac ad="Tahta" simge="🖍️" kapat={() => o.cizimSec('kapali')} />}
      {o.cizim === 'kalem' && <AcikArac ad="Kalem" simge="✏️" kapat={() => o.cizimSec('kapali')} />}
      {o.cizim === 'lazer' && <AcikArac ad="Lazer" simge="🔴" kapat={() => o.cizimSec('kapali')} />}
      {o.puanAcik && <AcikArac ad="Puan" simge="🏆" kapat={() => o.pencere(null)} />}
      {o.kumandaAcik && <AcikArac ad="Kumanda" simge="📱" kapat={() => o.pencere(null)} />}
      <span className="flex-1" />
      {!kahootAkisi && <AkisSeridi adimlar={adimlar} sira={aktifSira} git={o.git} />}
      {oturum.sure_ezme && !o.durakta ? (
        <span data-denetim="sure-rozeti-arac" className="rounded-full bg-fuchsia-600/80 px-2 py-1 text-xs font-bold whitespace-nowrap" title={`Süre: ${oturum.sure_ezme} sn (hoca ayarı); ⋯ menüsündeki "Ses ve oyun ayarları" bölümünden değiştirilir`}>
          ⏱ {oturum.sure_ezme} sn
        </span>
      ) : null}
      {yoklamaOzeti?.kod_acik && (
        <button className="rounded-xl bg-amber-400 text-slate-950 font-bold text-sm px-3" onClick={() => void o.kodYoklamaAyarla(0)} title="Kodla yoklama açık. Kapatmak için dokun">
          ⌨ {yoklamaOzeti.kod_kalan_sn === null ? '' : `${kalanYazisi(yoklamaOzeti.kod_kalan_sn)} · `}
          {yoklamaOzeti.kod_sayi}
          <span data-etiket="1" className="hidden @[1180px]:inline"> kodla · Kapat</span>
        </button>
      )}
      {/* Ses kapalıyken yer kaplamaz (⋯ menüsünden açılır); açıkken tek dokunuşla bütün sesler susar */}
      {sesVar && (
        <button className="ikincil-buton" onClick={tumSes} title="Sessiz: bütün oyun seslerini ve müziği kapat" aria-label="Bütün sesleri kapat">
          🔊
        </button>
      )}
      <span data-etiket="3" className="hidden @[640px]:block">
        <DersSayaci oturum={oturum.id} bitisBildir={o.bitisBildir} />
      </span>
      <AcilirPanel ozet="⋯" baslik="Yoklama, kod, tam ekran ve diğer ayarlar" sinif="right-0 w-80 grid gap-1.5" kapatSinyali={o.kapatSinyali}>
        {() => (
          <>
            <p data-denetim="mod" className={`px-2 text-[11px] font-extrabold tracking-wide ${etkinlikMi ? 'text-fuchsia-200' : 'text-emerald-200'}`}>
              {metinler.rozet}
            </p>

            {/* Dar ekranda çubuktaki akış seçici sığmaz: telefondan ders işleyen hoca hafta ve adım seçimini buradan yapar */}
            {!kahootAkisi && (
              <div className="grid gap-1.5 px-1 sm:hidden" data-denetim="telefon-akis">
                <label className="grid gap-1 text-xs text-slate-300">
                  İşlenen akış
                  <select className="giris-kutusu !py-2 text-sm" value={aktif ? (oturum.lesson_id ?? '') : ''} onChange={(e) => o.akisSec(e.target.value)}>
                    <option value="">{metinler.anaEkran}</option>
                    {o.akislar.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.ad}
                      </option>
                    ))}
                  </select>
                </label>
                {adimlar.length > 0 && (
                  <label className="grid gap-1 text-xs text-slate-300">
                    Adıma git
                    <select className="giris-kutusu !py-2 text-sm" value={aktif?.id ?? ''} onChange={(e) => {
                      const a = adimlar.find((x) => x.id === e.target.value)
                      if (a) o.git(a)
                    }}>
                      {!aktif && <option value="">Seç</option>}
                      {adimlar.map((a, i) => (
                        <option key={a.id} value={a.id}>
                          {i + 1}. {adimEtiketi(a)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}
            {!etkinlikMi && (
              <Kume ad="yoklama" baslik="Yoklama" acik>
                <div className="grid grid-cols-2 gap-1">
                  {anahtarDugmesi(o.yoklama, (a) => (a ? '🔒 Yoklamayı kapat' : '🔓 Yoklamayı aç'))}
                  <Link to={`/panel/oturum/${oturum.id}`} className="ikincil-buton text-left !py-1 !leading-snug flex items-center">
                    📋 Yoklama listesi
                  </Link>
                </div>
                <button className="ikincil-buton text-left" onClick={o.ogrenciEkle} data-denetim="sahne-ogrenci-ekle">
                  ➕ Listeye öğrenci ekle
                </button>
                {o.karekod && anahtarDugmesi(o.karekod, (a) => (a ? '📱 Karekodu gizle' : '📱 Karekodu göster'))}
                <BuradayimDugmesi oturum={oturum.id} yoklamaSayisi={o.yoklamaSayisi} />
                {yoklamaOzeti && <YedekYoklama ozet={yoklamaOzeti} ayarla={o.kodYoklamaAyarla} />}
              </Kume>
            )}
            <Kume ad="gorunum" baslik="Görünüm" acik>
              <div className="grid grid-cols-2 gap-1">
                {anahtarDugmesi(o.kodGoster, (a) => (a ? '🙈 Kodu gizle' : '👁 Kodu göster'), { title: 'Kısayol: K' })}
                {o.mevcutGoster && anahtarDugmesi(o.mevcutGoster, (a) => (a ? '🙈 Mevcudu gizle' : '👁 Mevcudu göster'))}
                {anahtarDugmesi(o.sade, (a) => `🧼 Sade görünüm: ${a ? 'açık' : 'kapalı'} (S)`, { 'data-denetim': 'sade-anahtari', title: 'Kısayol: S. Enerji paneli, alt öğrenci şeridi ve kod şeridi kapanır; yalnız oyun alanı kalır' })}
                {anahtarDugmesi(o.altSerit, (a) => `🧑‍🎓 Alt öğrenci şeridi: ${a ? 'açık' : 'kapalı'}`, { 'data-denetim': 'alt-serit-anahtari', title: 'Sahnenin altındaki öğrenci avatarları. Varsayılan: sahnenin kendi öğrenci satırı varsa kapalı' })}
                <button className="ikincil-buton text-left" onClick={o.tamEkran} title="Kısayol: F">
                  ⛶ Tam ekran
                </button>
              </div>
            </Kume>
            <Kume ad="ayarlar" baslik="Ses ve oyun ayarları">
              {anahtarDugmesi([sesAcik, sesAyarla], (a) => (a ? '🔊 Ses efektleri: açık' : '🔇 Ses efektleri: kapalı'))}
              {anahtarDugmesi([muzikAcik, muzikAyarla], (a) => `🎵 Yarışma müziği: ${a ? 'açık' : 'kapalı'}`)}
              <button className="ikincil-buton text-left" onClick={tumSes}>
                {sesVar ? '🔇 Bütün sesleri kapat' : '🔊 Bütün sesleri aç'}
              </button>
              <label className="flex items-center gap-2 text-sm px-1" title="Efektlerin ve müziğin ses düzeyi (kumandadan da ayarlanır)">
                <span aria-hidden>🔈</span>
                <input type="range" min={0} max={100} step={5} value={sesDuzeyi} onChange={(e) => sesDuzeyiAyarla(Number(e.target.value))} className="flex-1 accent-fuchsia-500" aria-label="Ses düzeyi" />
                <span className="w-9 text-right tabular-nums">{sesDuzeyi}</span>
              </label>
              {anahtarDugmesi(o.otoIleri, (a) => `⏩ Sonraki soruya kendiliğinden geç: ${a ? 'açık' : 'kapalı'}`, { title: 'Zapoot ve oyunlarda sonuç birkaç saniye göründükten sonra sonraki soruya kendiliğinden geçer' })}
              {anahtarDugmesi(o.otoGec, (a) => `⏭ Herkes cevaplayınca geç: ${a ? 'açık' : 'kapalı'}`, { title: 'Soruda çevrimiçi herkes cevap verince süre dolmasını bekleme' })}
              <SureAyari oturumId={oturum.id} deger={oturum.sure_ezme ?? null} degisti={o.sureDegisti} />
              <label className="flex items-center gap-2 text-sm px-1" title="Hedefi Vur tahtasında okların ve dartların ne kadar kaldığı (bu bilgisayarda saklanır)">
                <span aria-hidden>🎯</span>
                <span className="shrink-0">Oklar tahtada</span>
                <select className="giris-kutusu !py-1 !px-2 text-sm flex-1 min-w-0" value={okTutma} onChange={(e) => okTutmaAyarla(e.target.value as OkTutma)} aria-label="Okları tahtada tut">
                  {(Object.keys(OK_TUTMA_ADI) as OkTutma[]).map((k) => (
                    <option key={k} value={k}>
                      {OK_TUTMA_ADI[k]}
                    </option>
                  ))}
                </select>
              </label>
              {anahtarDugmesi(o.tepki, (a) => (a ? '😀 Emoji tepkileri: açık' : '😶 Emoji tepkileri: kapalı'), { title: 'Öğrencilerin emoji tepkileri perdede uçar; quiz sırasında kendiliğinden kapalıdır' })}
              {anahtarDugmesi(o.ekranGoruntusu, (a) => `📸 Ekran görüntüsü: ${a ? 'açık' : 'kapalı'}`, { title: "Öğrenci telefonlarındaki 'Ekran görüntüsü' düğmesini aç ya da kapat" })}
              <p className="px-1 text-xs text-slate-300">Bu ayarlar bu bilgisayarda hatırlanır.</p>
            </Kume>
            <div className="grid grid-cols-3 gap-1">
              <button className="ikincil-buton !px-1 text-xs" onClick={() => o.pencere('prova')} title="Örnek öğrencilerle oyunları izle">
                🧪 Hızlı prova
              </button>
              <button className="ikincil-buton !px-1 text-xs" onClick={() => o.pencere('rehber')} title="Ders günü rehberi (? tuşu)">
                ❓ Rehber
              </button>
              <Link to="/panel" className="ikincil-buton !px-1 !py-1 text-xs flex items-center justify-center" title="Ders açık kalır; sahneye Dersler sayfasından dönebilirsin">
                🏠 Ana sayfa
              </Link>
            </div>
          </>
        )}
      </AcilirPanel>
      <button className="tehlike-buton whitespace-nowrap" onClick={o.dersiBitir} title={etkinlikMi ? 'Etkinliği bitir' : 'Dersi bitir'} aria-label={etkinlikMi ? 'Etkinliği bitir' : 'Dersi bitir'}>
        ⏹ <span data-etiket="4" className="@[1000px]:hidden">Bitir</span>
        <span className="hidden @[1000px]:inline">{etkinlikMi ? 'Etkinliği bitir' : 'Dersi bitir'}</span>
      </button>
    </div>
  )
}
