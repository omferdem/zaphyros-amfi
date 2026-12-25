import { kartAdi, kartKonusu, kartOyunu, kartOzeti, KART_TURLERI } from '../lib/etkinlikKarti'
import { OYUNLAR } from '../lib/oyun'
import type { KartEtkinligi } from '../lib/tipler'

/** Perdede etkinlik kartı: sıradaki Zapoot, oyun, quiz ya da bulmaca. "İleri" başlatır; oynandıysa sonraki adıma geçer. */
export default function EtkinlikKartiSahnesi({ e, oynandi, mesgul, baslat, ileri }: { e: KartEtkinligi; oynandi: boolean; mesgul: boolean; baslat: () => void; ileri?: () => void }) {
  const [emoji, ...ad] = kartAdi(e).split(' ')
  const oyun = kartOyunu(e)
  return (
    <main className="min-h-full grid place-items-center p-3 sm:p-6" data-denetim="etkinlik-karti">
      <section className="cam-panel rounded-3xl px-5 py-[min(2.5rem,4dvh)] lg:px-14 text-center space-y-[min(1.25rem,2.2dvh)] max-w-5xl w-full girdi">
        <p className="text-[min(6rem,16dvh)] leading-none" aria-hidden>
          {emoji}
        </p>
        <p className="font-display font-extrabold text-2xl lg:text-3xl text-amber-300">{ad.join(' ')}</p>
        <h1 className="font-display font-extrabold text-[clamp(1.5rem,min(8vw,9dvh),3.75rem)] leading-tight break-words">{kartKonusu(e.paket)}</h1>
        <p className="text-lg lg:text-xl text-slate-200">{kartOzeti(e)}</p>
        <p className="text-base text-slate-300 max-w-3xl mx-auto [@media(max-height:480px)]:hidden">{e.tur === 'oyun' && oyun ? OYUNLAR[oyun].nasil : KART_TURLERI[e.tur].nasil}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button className={`${oynandi ? 'ikincil-buton' : 'parlak-buton'} rounded-2xl px-8 py-3 text-xl font-bold`} disabled={mesgul} onClick={baslat}>
            {mesgul ? 'Hazırlanıyor…' : oynandi ? '↻ Yeniden oyna' : '▶ Başlat'}
          </button>
          {ileri && (
            <button className={`${oynandi ? 'parlak-buton' : 'ikincil-buton'} rounded-2xl px-6 py-3 text-lg font-bold`} disabled={mesgul} onClick={ileri}>
              {oynandi ? 'Derse devam ▶' : 'Atla'}
            </button>
          )}
        </div>
      </section>
    </main>
  )
}
