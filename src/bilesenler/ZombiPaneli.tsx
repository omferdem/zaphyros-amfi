import { beceriToplami, zombiPuani } from '../lib/beceriPuani'
import { isimYaz } from '../lib/isimKurali'
import { kaliteSeviyesi } from '../lib/kalite'
import { useEffect, useMemo, useRef } from 'react'
import { KURTULMA_ORANI, zombiHesapla, type ZombiDurumu, type ZombiOyuncuDurumu } from '../lib/zombi'
import Konfeti from './Konfeti'
import { HavaiFisek, Helikopter } from './FinalEfekti'
import { sesCal, useOyunSesi } from '../lib/ses'
import Gorsel, { adIndeksi, arkaPlan } from './Gorsel'
import { useRaund } from './Hareket'
import { Sinema, merkez, rastgele } from './Sinema'
import { zorlukOku } from '../lib/zorluk'
import { useSahne } from '../lib/katmanlar'
import { OyunKapagi } from './UiGorsel'
import { OYUNLAR } from '../lib/oyun'
import { yuzdeIyelik } from '../lib/turkce'
import KimlikRozeti from './KimlikRozeti'
import { OyunKabugu } from './GrafikOyunlari'

const KARAKTERLER = ['🧑‍🎓', '👩‍🎓', '🧙', '🦸', '🥷', '🧑‍🚀', '👨‍🔬', '👩‍🎨', '🧝', '🕵️', '👩‍🚀', '🧑‍🍳', '🦹', '🤠', '👩‍🏫', '🧑‍🎤']

function karakter(ad: string): string {
  let h = 0
  for (let i = 0; i < ad.length; i++) h = (h * 31 + ad.charCodeAt(i)) >>> 0
  return KARAKTERLER[h % KARAKTERLER.length]
}

/**
 * Zombi Kaçışı: sınıf piramidin zirvesine çıkmaya çalışır. Doğru cevap bir kat yükseltir; zombiler her soruda biraz
 * yaklaşır ve altında kalanı yakalar. Oyun sonunda sınıfın %60'ı yakalanmadan kalırsa sınıf kurtulur. Her öğrenci ilk adıyla
 * ayrı bir karakter olarak perdede görünür. Soru çözülürken kimsenin cevabı belli olmaz; sonuç açılınca karakterler yürür.
 */
export default function ZombiPaneli({ oturum, anahtar, mod }: { oturum: string; anahtar: string | null; mod: 'perde' | 'kumanda' }) {
  return (
    <OyunKabugu<ZombiDurumu>
      oyun="zombi"
      baslik={`${OYUNLAR.zombi.emoji} ${OYUNLAR.zombi.ad}`}
      oturum={oturum}
      anahtar={anahtar}
      mod={mod}
      beceri
      hesapla={(v) => zombiHesapla(v.sorular, v.oyuncular, zorlukOku(oturum))}
      // Zombide sıra piramitteki kattır; yakalananlar yarışta sayılmaz
      liderlik={(d) => d.oyuncular.map((o) => ({ ad: o.ad, deger: o.durum === 'yakalandi' ? 0 : o.seviye }))}
      // Barikat/kurtarma kapalıysa (hiç atış yoksa) yalnız soru sıralaması kalır
      skor={(d, v) => ({ baslik: 'Kat', kisiler: v.oyuncular.some((o) => o.atis?.some(Boolean)) ? d.oyuncular.map((o, i) => ({ k: v.oyuncular[i]?.k, ad: o.ad, deger: beceriToplami(v.sorular, v.oyuncular[i], zombiPuani) })) : undefined })}
      konum="bottom-28"
      buyutMetni="⛶ Piramidi büyüt"
      ozet={(d) => (
        <div className="space-y-1.5 text-sm">
          <p>
            Biten soru {d.oynanan} / {d.toplamSoru} · zirvede <b className="text-emerald-300">{d.zirvede}</b> · yakalanan <b className="text-rose-300">{d.yakalanan}</b> · kurtulan %{Math.round(d.kurtulanOrani * 100)} (hedef %{Math.round(KURTULMA_ORANI * 100)})
          </p>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-linear-to-r from-emerald-400 to-teal-300 transition-[width] duration-700" style={{ width: `${Math.round(d.kurtulanOrani * 100)}%` }} />
          </div>
          {d.bitti && <p className={d.kazandi ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>{d.kazandi ? '🏆 Sınıf kurtuldu!' : '☠ Zombiler kazandı'}</p>}
        </div>
      )}
      sahne={(d, kucult) => <ZombiSahnesi d={d} kapat={kucult} />}
    />
  )
}

/** Tam ekran sahne: piramit, karakterler ve zombi sürüsü. */
export function ZombiSahnesi({ d, kapat }: { d: ZombiDurumu; kapat: () => void }) {
  const katman = useSahne('oyun')
  useOyunSesi(d.oynanan, d.bitti, d.kazandi, 'zombi')
  const oncekiYakalanan = useRef(d.yakalanan)
  useEffect(() => {
    if (d.yakalanan > oncekiYakalanan.current) sesCal('dusus')
    oncekiYakalanan.current = d.yakalanan
  }, [d.yakalanan])
  const { aktif, raund } = useRaund(d.oynanan, 5000)
  const sisRef = useRef<HTMLDivElement>(null)
  const karakterRef = useRef<Map<number, HTMLDivElement>>(new Map())
  // Yeni soruda: sürüden zombiler koşup yakalanan oyuncuların üstüne atlar; piramidi çıkanlar yıldızla kutlanır
  useEffect(() => {
    if (raund === 0) return
    const s = new Sinema()
    void (async () => {
      await s.bekle(1100) // karakterler yeni katlarına yürüsün
      if (s.durdu) return
      const sis = merkez(sisRef.current)
      const yakalananlar = d.oyuncular.map((o, i) => ({ o, i })).filter((x) => x.o.durum === 'yakalandi' && x.o.bittigiSoru === d.oynanan).slice(0, 12)
      yakalananlar.forEach(({ i }, k) => {
        const p = merkez(karakterRef.current.get(i))
        if (!p) return
        const gecik = k * 160
        void s.ucur({ from: { x: (sis?.x ?? p.x) + rastgele(-180, 180), y: sis?.y ?? p.y + 60 }, to: p, resim: `zombi-${(k % 3) + 1}.webp`, emoji: '🧟', boyut: 64, sure: 700, gecik, yay: 50, olcek: 1.2 }).then(() => {
          if (s.durdu) return
          void s.patlama(p, { resim: 'efekt-yakalandi.webp', emoji: '💥', boyut: 90 })
          s.sars(karakterRef.current.get(i), { siddet: 10, sure: 600 })
          if (k === 0) sesCal('yanlis')
        })
      })
      d.oyuncular
        .map((o, i) => ({ o, i }))
        .filter((x) => x.o.durum === 'zirve' && x.o.bittigiSoru === d.oynanan)
        .slice(0, 10)
        .forEach(({ i }, k) => {
          const p = merkez(karakterRef.current.get(i))
          if (p) void s.patlama({ x: p.x, y: p.y - 30 }, { resim: 'efekt-kurtuldu.webp', emoji: '✨', boyut: 96, gecik: k * 120 })
        })
      d.oyuncular
        .map((o, i) => ({ o, i }))
        .filter((x) => x.o.panzehir)
        .slice(0, 8)
        .forEach(({ i }, k) => {
          const p = merkez(karakterRef.current.get(i))
          if (!p) return
          void s.patlama({ x: p.x, y: p.y - 20 }, { resim: 'efekt-kurtuldu.webp', emoji: '💉', boyut: 92, gecik: k * 140 })
          void s.yazi({ x: p.x, y: p.y - 38 }, '💉 PANZEHİR!', { renk: '#6ee7b7', boyut: 26, gecik: k * 140 })
          if (k === 0) sesCal('dogru')
        })
      // Beceri aşaması: kurtarılanlar oyuna döner, tutan barikat sürüyü geri iter (küçük ve kısa)
      d.oyuncular
        .map((o, i) => ({ o, i }))
        .filter((x) => x.o.kurtarildi)
        .slice(0, 6)
        .forEach(({ i }, k) => {
          const p = merkez(karakterRef.current.get(i))
          if (!p) return
          void s.patlama({ x: p.x, y: p.y - 20 }, { resim: 'efekt-kurtuldu.webp', emoji: '🤝', boyut: 72, gecik: k * 140 })
          void s.yazi({ x: p.x, y: p.y - 38 }, '🤝 KURTARILDI!', { renk: '#7dd3fc', boyut: 22, gecik: k * 140 })
          if (k === 0) sesCal('dogru')
        })
      if (d.barikatTuttu && sis) void s.yazi({ x: sis.x, y: sis.y }, '🪵 BARİKAT TUTTU', { renk: '#fbbf24', boyut: 26 })
      d.oyuncular
        .map((o, i) => ({ o, i }))
        .filter((x) => x.o.adrenalin && x.o.durum === 'canli')
        .slice(0, 8)
        .forEach(({ i }, k) => {
          const p = merkez(karakterRef.current.get(i))
          if (p) void s.yazi({ x: p.x, y: p.y - 32 }, '⚡ +2 ADIM!', { renk: '#fde047', boyut: 22, gecik: k * 90 })
        })
    })()
    return () => s.durdur()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raund])
  const kat = d.zirve
  const birim = 100 / (kat + 2) // yüzde cinsinden bir katın yüksekliği (zemin ve bayrak payı dahil)
  // Katlardaki oyuncuları yan yana diz: aynı seviyedekiler eşit aralıkla dağılır
  const gruplar = useMemo(() => {
    const m = new Map<string, ZombiOyuncuDurumu[]>()
    for (const o of d.oyuncular) {
      const anahtar = o.durum === 'yakalandi' ? `z${o.yakalandigiSeviye ?? 0}` : `c${o.seviye}`
      m.set(anahtar, [...(m.get(anahtar) ?? []), o])
    }
    return m
  }, [d.oyuncular])
  const kalabalik = d.oyuncular.length
  const boy = kalabalik > 90 ? 'text-lg' : kalabalik > 50 ? 'text-2xl' : kalabalik > 24 ? 'text-3xl' : 'text-4xl'
  // Her karakterin altında adı HER ZAMAN yazar (isimKurali: 40'a kadar tam ad, sonrası ilk ad; en küçük 11 px)
  const adYaz = true
  const kalite = kaliteSeviyesi(kalabalik)
  const ad = kalabalik <= 40 ? 'text-xs' : 'text-[11px]'
  const gBoy = kalabalik > 90 ? 'w-6 h-6' : kalabalik > 50 ? 'w-9 h-9' : kalabalik > 24 ? 'w-12 h-12' : 'w-16 h-16'

  return (
    <div {...katman} data-denetim="sahne" data-kalite={kalite} className={`perde-alan z-40 bg-slate-950/95 ${kalite === 'tam' ? 'backdrop-blur-sm' : ''} flex flex-col p-3 sm:p-5 gap-3`}>
      {d.bitti && d.kazandi && (
        <>
          <Konfeti />
          <HavaiFisek />
          <Helikopter />
        </>
      )}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-display font-extrabold zombi-baslik">
          <OyunKapagi oyun="zombi" boyut={40} className="mr-2" />
          {OYUNLAR.zombi.ad}
        </h2>
        <span className="text-slate-300 text-sm">
          Biten soru {d.oynanan} / {d.toplamSoru}
        </span>
        <span className="text-sm">
          Zirvede <b className="text-emerald-300 text-lg tabular-nums">{d.zirvede}</b>
        </span>
        <span className="text-sm">
          Yakalanan <b className="text-rose-300 text-lg tabular-nums">{d.yakalanan}</b>
        </span>
        <span className="text-xs text-slate-400">Kurtulmak için oyun sonunda sınıfın {yuzdeIyelik(KURTULMA_ORANI * 100)} yakalanmadan kalmalı ({d.kurtulan} kişi kurtuldu)</span>
        {!d.bitti && d.oyuncular.some((o) => o.tehlike) && (
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-200 animate-pulse">
            ⚠️ ZOMBİLER YAKLAŞTI!
          </span>
        )}
        <button className="ikincil-buton ml-auto !py-1.5 kucult-dugmesi" onClick={kapat}>
          Küçült
        </button>
      </div>
      <div className="relative flex-1 min-h-0 rounded-3xl overflow-hidden zombi-gokyuzu border border-white/10" style={arkaPlan('arka-zombi.webp')}>
        {/* Zemin */}
        <div className="absolute inset-x-0 bottom-0 zombi-zemin" style={{ height: `${birim}%` }} />
        {/* Piramit katları: yukarı çıktıkça daralır */}
        {Array.from({ length: kat }, (_, i) => {
          const t = i + 1
          const genislik = 94 - ((t - 1) / kat) * 70
          return (
            <div
              key={t}
              className={`absolute left-1/2 -translate-x-1/2 zombi-kat ${t === kat ? 'zombi-kat-zirve' : ''}`}
              style={{ bottom: `${t * birim}%`, height: `${birim}%`, width: `${genislik}%` }}
              aria-label={`${t}. kat`}
            />
          )
        })}
        {/* Zirve bayrağı */}
        <div className="absolute left-1/2 -translate-x-1/2 text-5xl zombi-bayrak" style={{ bottom: `${(kat + 1) * birim}%` }} aria-hidden>
          🏁
        </div>
        {/* Zombi sürüsü: seviyeye kadar yeşil sis, kenarında zombiler */}
        <div
          ref={sisRef}
          className="absolute inset-x-0 bottom-0 zombi-sis transition-[height] duration-[1400ms] ease-out"
          style={{ height: `${Math.min(kat, d.zombiSeviyesi + 1) * birim}%` }}
        >
          <div className="absolute inset-x-0 top-0 flex justify-around text-4xl -translate-y-1/2 zombi-yuru" aria-hidden>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ animationDelay: `${i * 180}ms` }}>
                <Gorsel ad={`zombi-${(i % 3) + 1}.webp`} emoji="🧟" className="w-14 h-14 sm:w-20 sm:h-20" emojiClass="text-4xl" />
              </span>
            ))}
          </div>
        </div>
        {/* Karakterler */}
        {[...gruplar.entries()].map(([anahtar, liste]) => {
          const zombi = anahtar.startsWith('z')
          const seviye = Number(anahtar.slice(1))
          return liste.map((o, i) => {
            const sol = ((i + 0.5) / liste.length) * (90 - Math.min(60, (seviye / kat) * 60)) + 5 + (Math.min(60, (seviye / kat) * 60) / 2)
            const altta = (seviye + (zombi ? 0.1 : 0.55)) * birim
            return (
              <div
                key={`${o.ad}-${i}`}
                data-oyuncu
                ref={(el) => {
                  const gi = d.oyuncular.indexOf(o)
                  if (el) karakterRef.current.set(gi, el)
                  else karakterRef.current.delete(gi)
                }}
                className={`absolute -translate-x-1/2 text-center leading-none transition-all duration-[1400ms] ease-out ${zombi ? 'zombi-yakalanan' : o.durum === 'zirve' ? 'zombi-zirvede' : 'zombi-yuruyen'} ${aktif && !zombi && o.son === 1 ? 'zombi-zipla' : ''}`}
                style={{ left: `${Math.max(4, Math.min(96, sol))}%`, bottom: `${altta}%` }}
                title={o.ad}
              >
                {aktif && zombi && o.bittigiSoru === d.oynanan && <Gorsel ad="efekt-yakalandi.webp" emoji="💥" className="ej-patla absolute inset-0 m-auto w-24 h-24 pointer-events-none z-10" emojiClass="ej-patla absolute inset-0 text-4xl" />}
                {aktif && !zombi && o.durum === 'zirve' && o.bittigiSoru === d.oynanan && <Gorsel ad="efekt-kurtuldu.webp" emoji="✨" className="ej-patla absolute inset-0 m-auto w-24 h-24 pointer-events-none z-10" emojiClass="ej-patla absolute inset-0 text-4xl" />}
                <div className={`relative ${boy} ${o.tehlike ? 'ring-2 ring-rose-500/80 rounded-full animate-pulse' : ''}`}>
                  <KimlikRozeti ad={o.ad} />
                  {o.panzehir && <span className="absolute -top-2 -right-2 text-sm bg-emerald-950/90 border border-emerald-400/60 rounded-full px-1 shadow z-10" title="Panzehirle kurtuldu">💉</span>}
                  {!o.panzehir && o.adrenalin && <span className="absolute -top-2 -right-2 text-sm bg-amber-950/90 border border-amber-400/60 rounded-full px-1 shadow z-10" title="Hızlı doğru: çift adım">⚡</span>}
                  {zombi ? <Gorsel ad={`zombi-${adIndeksi(o.ad, 3)}.webp`} emoji="🧟" className={gBoy} emojiClass={boy} /> : <Gorsel ad={`ogrenci-${adIndeksi(o.ad, 8)}.webp`} poz="kos" emoji={karakter(o.ad)} className={gBoy} emojiClass={boy} />}
                </div>
                {adYaz && <div data-oyuncu-ad style={kalabalik > 40 ? { marginTop: (i % 4) * 11 } : undefined} className={`${ad} font-bold px-1 rounded bg-slate-950/70 whitespace-nowrap max-w-24 overflow-hidden ${zombi ? 'text-rose-300' : o.durum === 'zirve' ? 'text-amber-200' : 'text-white'}`}>{isimYaz(o.ad, kalabalik)}</div>}
              </div>
            )
          })
        })}
        {d.bitti && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px]">
            <div className="cam-panel rounded-[2rem] p-8 text-center space-y-2 girdi">
              <p className="text-7xl">{d.kazandi ? '🏆' : '☠️'}</p>
              <p className="text-4xl font-display font-extrabold">{d.kazandi ? 'Sınıf kurtuldu!' : 'Zombiler kazandı'}</p>
              <p className="text-slate-300">
                {d.zirvede} / {d.oyuncular.length} öğrenci zirveye çıktı (%{Math.round(d.oran * 100)})
              </p>
            </div>
          </div>
        )}
      </div>
      <p className="sahne-aciklama text-xs text-slate-400 text-center">Doğru cevap yükseltir · Hızlı doğru ⚡ çift adım · Yakalanan 2 doğruyla 💉 panzehir bulur.{d.sonBeceri && (
          <>
            {' '}
            · {d.sonBeceri === 'barikat' ? `🪵 Barikat: ${d.sonBasari} kişi tutturdu${d.barikatTuttu ? ', sürü yarım adım geri çekildi' : ', sürüyü itmeye yetmedi'}` : `🤝 Kurtarma: ${d.sonBasari} kişi tutturdu, ${d.kurtarilanSon} arkadaş oyuna döndü`}
          </>
        )}</p>
    </div>
  )
}
