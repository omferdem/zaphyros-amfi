import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { VURUS_SURESI_MS } from '../lib/ejderhaVurus'
import { BARIKAT_TURU, BARIKAT_YARI, KURTARMA_TEMPOSU, KURTARMA_YARI, barikatTuttu, kurtarmaTuttu } from '../lib/zombiBeceri'
import { useBeceriAtisi, useVurusSayaci } from '../lib/useBeceriAtisi'
import FazSeridi from './FazSeridi'

const BILGI = '🧟 Bu soruda becerin yok. Sonraki soruyu bilirsen zombilere karşı beceri kazanırsın.'

/**
 * Telefondaki Zombi becerisi: soru sonucu açılınca doğru bilen öğrenci 12 saniye içinde tek dokunuş yapar. Sunucu soruya göre
 * dönüşümlü olarak barikat (tek sorular) ya da kurtarma (çift sorular) verir; başarıyı da sunucu hesaplar.
 * Barikat: açılıp kapanan tahta çıtası aralığı açıkken dokun, sınıf yeterince barikat kurarsa sürü yarım adım geri çekilir.
 * Kurtarma: tempoya uygun dokun, yakalanmış bir arkadaşın oyuna döner (oyunda bir kez).
 */
export default function ZombiBecerisi({ oturum, durduruldu = false }: { oturum: string; durduruldu?: boolean }) {
  const { d, hata, at } = useBeceriAtisi(oturum, BILGI)
  const msRef = useRef(0)
  const [ms, setMs] = useState(0)
  const hazir = d.asama === 'hazir' && !durduruldu
  const gecen = useVurusSayaci(
    hazir ? d.sifir : null,
    (t) => {
      msRef.current = t
      setMs(t)
    },
    () => {
      if (d.asama === 'hazir') void at(d.adim, VURUS_SURESI_MS, true)
    },
  )

  function dokun() {
    if (d.asama !== 'hazir') return
    void at(d.adim, msRef.current, false)
  }

  if (d.asama === 'yok') return null
  if (d.asama === 'bilgi') {
    return (
      <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-yok">
        {d.metin}
      </p>
    )
  }
  if (d.asama === 'hazir' && durduruldu) {
    return (
      <p className="glass-panel p-3.5 text-sm text-center text-slate-300" data-denetim="atis-durdu">
        ✋ Hocan beceriyi durdurdu.
      </p>
    )
  }
  if (d.asama === 'atildi') {
    const barikat = d.bolge === 'barikat'
    const tuttu = d.guc >= 100 && !d.otomatik
    return (
      <div className="glass-panel p-4 space-y-1.5 text-center animate-pop" data-denetim="zombi-sonuc">
        <p className={`font-display font-extrabold text-2xl ${tuttu ? 'text-emerald-300' : 'text-slate-200'}`}>
          {tuttu ? (barikat ? '🪵 Barikat tuttu!' : '🤝 Kurtarma tuttu!') : barikat ? '🪵 Barikat tutmadı' : '🤝 Kurtarma tutmadı'}
        </p>
        <p className="text-xs text-slate-300">
          {d.otomatik
            ? 'Süre doldu: otomatik atış sayılmaz.'
            : tuttu
              ? barikat
                ? 'Sınıfta yeterince kişi tutturursa sürü yarım adım geri çekilir.'
                : 'Yakalanmış bir arkadaşın varsa oyuna döner.'
              : 'Bir sonraki soruda tekrar dene.'}
        </p>
      </div>
    )
  }

  const barikat = d.beceri !== 'kurtarma'
  const kalan = Math.max(0, VURUS_SURESI_MS - gecen)
  const acik = barikat ? barikatTuttu(ms) : kurtarmaTuttu(ms)
  // Çıtanın açıklığı: merkezden uzaklaştıkça kapanır (0 kapalı, 1 tam açık)
  const aciklik = barikat ? Math.max(0, 1 - Math.abs((ms % BARIKAT_TURU) - BARIKAT_TURU / 2) / (BARIKAT_YARI * 3)) : 0
  const tempo = (ms % KURTARMA_TEMPOSU) / KURTARMA_TEMPOSU
  const vurusYakin = Math.min(ms % KURTARMA_TEMPOSU, KURTARMA_TEMPOSU - (ms % KURTARMA_TEMPOSU)) <= KURTARMA_YARI
  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-slate-950 text-white flex flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] gap-2.5 select-none overflow-y-auto"
      data-denetim="zombi-beceri"
      data-beceri={barikat ? 'barikat' : 'kurtarma'}
      role="dialog"
      aria-label={barikat ? 'Zombi barikatı' : 'Zombi kurtarma'}
    >
      <FazSeridi mod="zombi" asama="atis" />
      <div className="flex items-center justify-between gap-2">
        <p className="font-display font-extrabold text-base sm:text-lg">{barikat ? '🪵 Çıta açıkken dokun: barikatı kur!' : '🤝 Tempoya uyup dokun: arkadaşını kurtar!'}</p>
        <p className="font-mono font-extrabold text-xl tabular-nums shrink-0">{Math.ceil(kalan / 1000)}s</p>
      </div>
      <div className="h-2 shrink-0 rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <div className={`h-full ${kalan < 3000 ? 'bg-ze-danger' : 'bg-ze-cyan'}`} style={{ width: `${(kalan / VURUS_SURESI_MS) * 100}%` }} />
      </div>
      <button
        type="button"
        onPointerDown={dokun}
        className="flex-1 min-h-[260px] rounded-3xl border-2 border-rose-400/40 bg-gradient-to-b from-rose-950 via-slate-900 to-slate-950 p-4 grid place-items-center active:scale-[0.99] transition-transform"
        aria-label={barikat ? 'Barikat: çıta açıkken dokun' : 'Kurtarma: tempoya dokun'}
      >
        {barikat ? (
          <div className="relative w-full max-w-xs h-56 overflow-hidden rounded-2xl border border-white/20 bg-slate-900" aria-hidden>
            <span className="absolute inset-0 grid place-items-center text-6xl opacity-80">🧟</span>
            {/* İki tahta: aralık açıkken yeşil ışık verir */}
            <div className="absolute inset-y-0 left-0 bg-amber-800 border-r-4 border-amber-950" style={{ width: `${50 - aciklik * 38}%` }} />
            <div className="absolute inset-y-0 right-0 bg-amber-800 border-l-4 border-amber-950" style={{ width: `${50 - aciklik * 38}%` }} />
            <div className={`absolute inset-x-0 bottom-0 text-center font-display font-extrabold text-lg py-1 ${acik ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>{acik ? 'ŞİMDİ!' : 'bekle'}</div>
          </div>
        ) : (
          <div className="relative grid place-items-center w-56 h-56" aria-hidden>
            <div className="absolute w-24 h-24 rounded-full border-4 border-emerald-300/80" />
            <div className="absolute rounded-full border-4 border-white/50" style={{ width: `${96 + (1 - tempo) * 110}px`, height: `${96 + (1 - tempo) * 110}px`, opacity: 0.25 + tempo * 0.75 }} />
            <span className={`text-6xl ${vurusYakin ? 'scale-125' : ''} transition-transform`}>🤝</span>
          </div>
        )}
      </button>
      <button type="button" className="parlak-buton rounded-2xl py-4 font-display font-extrabold text-2xl" onPointerDown={dokun}>
        {barikat ? '🪵 BARİKAT!' : '🤝 KURTAR!'}
      </button>
      {hata && <p className="text-sm text-ze-danger text-center">Gönderilemedi, tekrar bas.</p>}
    </div>,
    document.body,
  )
}
