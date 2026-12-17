import AvatarSimgesi from './Avatar'
/**
 * Giriş ekranının tek düzeni (ders yoklaması, etkinlik lobisi, oyun lobisi): solda tek karekod ve kod, sağda katılanlar ve sayaç.
 * Karekod yalnızca solda ve yalnızca bir tanedir; sağ kod şeridi bu ekran açıkken karekod göstermez.
 */
export default function GirisEkrani({ sol, sag, className = '' }: { sol: React.ReactNode; sag: React.ReactNode; className?: string }) {
  return (
    <div data-denetim="giris-ekrani" className={`w-full flex-1 min-h-0 grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-stretch ${className}`}>
      <section className="cam-panel rounded-3xl p-4 lg:p-6 flex flex-col items-center justify-center gap-4 min-h-0">{sol}</section>
      <section className="cam-panel rounded-3xl p-5 lg:p-8 flex flex-col gap-4 min-h-0 overflow-y-auto">{sag}</section>
    </div>
  )
}

/** Sağ sütunda ortak sayaç ve ad balonları. */
export function Katilanlar({ sayi, adlar, ek, baslik = 'Katılan', simgeli = false }: { sayi: number; adlar: string[]; ek?: React.ReactNode; baslik?: string; /** Etkinlik: her takma adın yanında simgesi */ simgeli?: boolean }) {
  return (
    <>
      <div>
        <p className="text-sm font-mono uppercase tracking-widest text-emerald-300">{baslik}</p>
        <p className="text-7xl lg:text-8xl font-display font-extrabold leading-none mt-2 tabular-nums renkli-yazi pb-2" data-denetim="katilan-sayisi">
          {sayi}
          {ek}
        </p>
      </div>
      <ul className="flex-1 min-h-0 overflow-hidden flex flex-wrap content-start gap-2">
        {adlar.slice(0, 60).map((ad, i) => (
          <li key={`${ad}-${i}`} className="pop rounded-full px-3.5 py-1 text-sm lg:text-base font-semibold bg-white/10 text-slate-200 flex items-center gap-1.5">
            {simgeli && <AvatarSimgesi ad={ad} />}
            {ad}
          </li>
        ))}
      </ul>
    </>
  )
}
