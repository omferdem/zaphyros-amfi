import { useState } from 'react'
import type { Adim, AdimAyari, Soru } from '../lib/tipler'
import { videoAdresi } from '../lib/video'
import { gorselMi } from '../lib/foto'
import { secenekleriOku, secenekleriYaz } from '../lib/anket'
import { VARSAYILAN_PIN, barometreSecenekleriKur, dogruSiralamaKur, dogruSiralamaYaz, eslestirmeOku, eslestirmeYaz, gelismisKip, pinAlaniTemizle, pinSecenekleriKur } from '../lib/etkinlikTurleri'
import PinSecici from './PinSecici'

export interface SoruDegisikligi {
  soru: string
  dogru: string
  yanlislar: string[]
  sure_sn: number
}

interface Props {
  adim: Adim
  soru?: Soru
  /** Akıştaki adımın ayarını kaydeder (fikir, oylama, video, fotoğraf). */
  ayarKaydet: (ayar: AdimAyari) => Promise<void>
  /** Soru bankasındaki kaydı günceller (bilgi yarışması sorusu). */
  soruKaydet: (degisiklik: SoruDegisikligi) => Promise<void>
  kapat: () => void
}

const SURELER = [0, 30, 45, 60, 90, 120, 180, 300]

/** Akıştaki bir kartın içeriğini yerinde düzenler: soru ve şıklar, kelime bulutu sorusu, oylama etiketleri, video/fotoğraf başlığı. */
export default function AdimDuzenle({ adim, soru, ayarKaydet, soruKaydet, kapat }: Props) {
  const a = adim.ayar
  const [metin, setMetin] = useState(adim.tur === 'soru' ? (soru?.soru ?? '') : (a.soru ?? ''))
  const [dogru, setDogru] = useState(soru?.dogru ?? '')
  const [yanlislar, setYanlislar] = useState<string[]>(soru?.yanlislar ?? [])
  const [sure, setSure] = useState(adim.tur === 'soru' ? (soru?.sure_sn ?? 20) : (a.sure_sn ?? 0))
  const [mod, setMod] = useState<'bulut' | 'firtina' | 'acik'>(a.mod === 'firtina' || a.mod === 'acik' ? a.mod : 'bulut')
  const kip = gelismisKip(a.secenekler)
  const anketMi = adim.tur === 'oylama' && (a.mod === 'gorsel_secim' || a.mod === 'gorsel_siralama') && !kip
  const [secenekMetni, setSecenekMetni] = useState(() =>
    kip === 'eslestir'
      ? eslestirmeYaz(a.secenekler, a.dogruSira)
      : kip === 'dogru_sira'
        ? dogruSiralamaYaz(a.secenekler, a.dogruSira)
        : secenekleriYaz(a.secenekler),
  )
  const [pinAlan, setPinAlan] = useState(a.pin ?? VARSAYILAN_PIN)
  const [pinUrl, setPinUrl] = useState(a.secenekler?.[0]?.gorsel ?? '')
  const [sol, setSol] = useState(kip === 'barometre' ? (a.secenekler?.[0]?.ad.replace(/^1\s*·\s*/, '') ?? '') : (a.etiketler?.[0] ?? ''))
  const [sag, setSag] = useState(kip === 'barometre' ? (a.secenekler?.[4]?.ad.replace(/^5\s*·\s*/, '') ?? '') : (a.etiketler?.[1] ?? ''))
  const [baslik, setBaslik] = useState(a.baslik ?? '')
  const [url, setUrl] = useState(a.url ?? '')
  const [hata, setHata] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)

  const foto = adim.tur === 'video' && !!a.url && gorselMi(a.url)
  const metinKarti = adim.tur === 'video' && !a.url

  async function kaydet() {
    setHata(null)
    try {
      setMesgul(true)
      if (adim.tur === 'soru') {
        const d = dogru.trim()
        const y = yanlislar.map((x) => x.trim()).filter(Boolean)
        if (!metin.trim()) return setHata('Soru metni boş olamaz.')
        if (!d) return setHata('Doğru şık boş olamaz.')
        if (y.length < 1 || y.length > 5) return setHata('1 ile 5 arasında yanlış şık olmalı.')
        if (new Set([d, ...y]).size !== y.length + 1) return setHata('Şıklar birbirinden farklı olmalı.')
        await soruKaydet({ soru: metin.trim().slice(0, 1000), dogru: d.slice(0, 300), yanlislar: y.map((x) => x.slice(0, 300)), sure_sn: sure })
      } else {
        const yeni: AdimAyari = { ...a }
        if (adim.tur === 'fikir' || adim.tur === 'oylama') {
          if (!metin.trim()) return setHata(adim.tur === 'oylama' ? 'Önerme boş olamaz.' : 'Soru boş olamaz.')
          yeni.soru = metin.trim().slice(0, 300)
          if (sure > 0) yeni.sure_sn = sure
          else delete yeni.sure_sn
        }
        if (adim.tur === 'fikir') yeni.mod = mod
        if (kip === 'pin') {
          if (!/^https:\/\/\S+$/i.test(pinUrl.trim())) return setHata('Görsel adresi https:// ile başlamalı.')
          yeni.secenekler = pinSecenekleriKur(pinUrl.trim())
          yeni.pin = pinAlaniTemizle(pinAlan)
        } else if (kip === 'barometre') {
          yeni.secenekler = barometreSecenekleriKur(sol, sag)
        } else if (kip === 'eslestir') {
          const es = eslestirmeOku(secenekMetni)
          if (es.hata) return setHata(es.hata)
          yeni.secenekler = es.secenekler
          yeni.dogruSira = es.dogruSira
        } else if (kip === 'dogru_sira') {
          const oku = secenekleriOku(secenekMetni)
          if (oku.hata) return setHata(oku.hata)
          const kur = dogruSiralamaKur(oku.secenekler)
          yeni.secenekler = kur.secenekler
          yeni.dogruSira = kur.dogruSira
        } else if (anketMi) {
          const oku = secenekleriOku(secenekMetni)
          if (oku.hata) return setHata(oku.hata)
          yeni.secenekler = oku.secenekler
        } else if (adim.tur === 'oylama') {
          if (sol.trim() || sag.trim()) yeni.etiketler = [sol.trim().slice(0, 40) || 'Katılıyorum', sag.trim().slice(0, 40) || 'Katılmıyorum']
          else delete yeni.etiketler
        }
        if (adim.tur === 'video') {
          if (!foto && !metinKarti) {
            const u = videoAdresi(url)
            if (!u) return setHata('Video adresi https:// ile başlamalı.')
            yeni.url = u
          }
          if (metinKarti && !baslik.trim()) return setHata('Kartın metni boş olamaz.')
          if (baslik.trim()) yeni.baslik = baslik.trim().slice(0, metinKarti ? 1500 : 120)
          else delete yeni.baslik
        }
        await ayarKaydet(yeni)
      }
      kapat()
    } catch {
      setHata('Kaydedilemedi. Bağlantını kontrol edip tekrar dene.')
    } finally {
      setMesgul(false)
    }
  }

  const desteklenir = adim.tur === 'soru' || adim.tur === 'fikir' || adim.tur === 'oylama' || adim.tur === 'video'
  if (!desteklenir) return null

  return (
    <div className="basis-full rounded-xl bg-slate-950/60 border border-indigo-400/30 p-4 space-y-3 cursor-auto">
      {(adim.tur === 'soru' || adim.tur === 'fikir' || adim.tur === 'oylama') && (
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">{adim.tur === 'oylama' ? 'Önerme' : 'Soru'}</span>
          <textarea className="giris-kutusu text-sm" rows={adim.tur === 'soru' ? 3 : 2} value={metin} maxLength={adim.tur === 'soru' ? 1000 : 300} onChange={(e) => setMetin(e.target.value)} />
        </label>
      )}

      {adim.tur === 'soru' && (
        <>
          <label className="block space-y-1">
            <span className="text-xs text-emerald-300">Doğru şık</span>
            <input className="giris-kutusu text-sm" value={dogru} maxLength={300} onChange={(e) => setDogru(e.target.value)} />
          </label>
          <div className="space-y-1.5">
            <span className="text-xs text-rose-300">Yanlış şıklar</span>
            {yanlislar.map((y, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className="giris-kutusu text-sm"
                  value={y}
                  maxLength={300}
                  onChange={(e) => setYanlislar((l) => l.map((x, j) => (j === i ? e.target.value : x)))}
                  aria-label={`Yanlış şık ${i + 1}`}
                />
                <button type="button" className="ikincil-buton !px-2 !py-1" disabled={yanlislar.length <= 1} onClick={() => setYanlislar((l) => l.filter((_, j) => j !== i))} aria-label="Şıkkı sil">
                  ✕
                </button>
              </div>
            ))}
            {yanlislar.length < 5 && (
              <button type="button" className="ikincil-buton !py-1 text-xs" onClick={() => setYanlislar((l) => [...l, ''])}>
                + Yanlış şık ekle
              </button>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            Cevap süresi
            <select className="giris-kutusu !w-auto !py-1 text-sm" value={sure} onChange={(e) => setSure(Number(e.target.value))}>
              {[...new Set([10, 15, 20, 30, 45, 60, 90, 120, 180, 300, sure])].sort((x, y) => x - y).map((x) => (
                <option key={x} value={x}>
                  {x} sn
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-amber-300/80">Bu soru soru bankasındadır; aynı soruyu kullanan başka akışlarda ve soru paketinde de değişir.</p>
        </>
      )}

      {adim.tur === 'fikir' && (
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            Tür
            <select className="giris-kutusu !w-auto !py-1 text-sm" value={mod} onChange={(e) => setMod(e.target.value as 'bulut' | 'firtina' | 'acik')}>
              <option value="bulut">Kelime bulutu</option>
              <option value="firtina">Beyin fırtınası</option>
              <option value="acik">Açık uçlu soru</option>
            </select>
          </label>
        </div>
      )}

      {(adim.tur === 'fikir' || adim.tur === 'oylama') && (
        <label className="flex items-center gap-2 text-xs text-slate-300">
          Cevap süresi
          <select className="giris-kutusu !w-auto !py-1 text-sm" value={sure} onChange={(e) => setSure(Number(e.target.value))}>
            {[...new Set([...SURELER, sure])].sort((x, y) => x - y).map((x) => (
              <option key={x} value={x}>
                {x === 0 ? 'Süresiz' : x >= 60 ? `${x / 60} dk` : `${x} sn`}
              </option>
            ))}
          </select>
        </label>
      )}

      {kip === 'pin' && (
        <div className="space-y-2">
          <input className="giris-kutusu text-sm" placeholder="Görsel adresi (https://...)" value={pinUrl} onChange={(e) => setPinUrl(e.target.value)} />
          {/^https:\/\/\S+$/i.test(pinUrl.trim()) && <PinSecici gorsel={pinUrl.trim()} alan={pinAlan} degisti={setPinAlan} />}
        </div>
      )}
      {(anketMi || kip === 'eslestir' || kip === 'dogru_sira') && (
        <textarea
          className="giris-kutusu text-sm font-mono"
          rows={4}
          value={secenekMetni}
          onChange={(e) => setSecenekMetni(e.target.value)}
          aria-label={kip === 'eslestir' ? 'Kavram = Karşılığı satırları' : 'Seçenekler'}
        />
      )}
      {adim.tur === 'oylama' && (!anketMi && (!kip || kip === 'barometre')) && (
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="giris-kutusu text-sm" placeholder={kip === 'barometre' ? '1 ucu (Kesinlikle katılmıyorum)' : 'Sol seçenek (Katılıyorum)'} value={sol} maxLength={40} onChange={(e) => setSol(e.target.value)} />
          <input className="giris-kutusu text-sm" placeholder={kip === 'barometre' ? '5 ucu (Kesinlikle katılıyorum)' : 'Sağ seçenek (Katılmıyorum)'} value={sag} maxLength={40} onChange={(e) => setSag(e.target.value)} />
        </div>
      )}

      {metinKarti && (
        <label className="block space-y-1">
          <span className="text-xs text-slate-300">Kartın metni</span>
          <textarea className="giris-kutusu text-sm" rows={6} value={baslik} maxLength={1500} onChange={(e) => setBaslik(e.target.value)} />
        </label>
      )}

      {adim.tur === 'video' && !metinKarti && (
        <div className="grid gap-2 sm:grid-cols-2">
          {foto ? (
            <img src={a.url} alt="" className="max-h-32 rounded-lg" />
          ) : (
            <input className="giris-kutusu text-sm" placeholder="Video adresi (https://...)" value={url} maxLength={255} onChange={(e) => setUrl(e.target.value)} />
          )}
          <input className="giris-kutusu text-sm" placeholder="Başlık (isteğe bağlı)" value={baslik} maxLength={120} onChange={(e) => setBaslik(e.target.value)} />
        </div>
      )}

      {hata && <p className="text-sm text-rose-300">{hata}</p>}
      <div className="flex gap-2">
        <button type="button" className="parlak-buton rounded-xl px-4 py-1.5 text-sm font-bold disabled:opacity-60" disabled={mesgul} onClick={kaydet}>
          {mesgul ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
        <button type="button" className="ikincil-buton !py-1.5 text-sm" onClick={kapat}>
          Vazgeç
        </button>
      </div>
    </div>
  )
}
