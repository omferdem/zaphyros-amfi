// Oyun anındaki canlı sıralama kutusu (sağda): takım toplam ve ortalamaları, sınıfın ilk 10'u ve son 5'i. Tam sıralama oyun
// sonu podyumunda ("Tümünü göster"). Her öğrencinin enerjisi alttaki avatar şeridinde.
import { takimBilgisi } from '../lib/takim'
import { ILK_SAYISI, SON_SAYISI, siralamaBolumleri, tumKadro } from '../lib/siralama'
import type { KadroPuani } from '../lib/kadroPuanlari'
import type { KadroOyuncusu } from '../lib/kadro'
import type { EnerjiliOyuncu, TakimEnerjisi } from '../lib/takimEnerjisi'
import AvatarSimgesi from './Avatar'
import UiGorsel, { TakimAmblemi } from './UiGorsel'

const renk = (e: number) => (e >= 60 ? 'bg-emerald-400' : e >= 30 ? 'bg-amber-400' : 'bg-rose-500')

function Satir({ o }: { o: KadroOyuncusu }) {
  const puanli = o.sira !== null
  return (
    <li className="relative flex items-center gap-1.5 min-w-0 h-[17px] px-1" data-siralama-satir data-sira={o.sira ?? ''} data-puan={o.puan} data-enerji={o.enerji} title={`${o.ad}: ${o.puan} puan, enerji ${o.enerji}`}>
      <span className="w-[22px] shrink-0 text-right text-[11px] tabular-nums text-slate-400">{puanli ? `${o.sira}.` : ''}</span>
      <AvatarSimgesi ad={o.ad} className="w-[14px] h-[14px] text-[8px]" />
      <span className="min-w-0 flex-1 truncate text-[12px] leading-none font-semibold text-white" data-siralama-ad>
        {o.ad}
      </span>
      <span className="shrink-0 text-[12px] leading-none tabular-nums text-amber-200">{o.puan}</span>
      <span className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-white/10 overflow-hidden" aria-hidden>
        <span className={`block h-full ${renk(o.enerji)}`} style={{ width: `${o.enerji}%` }} />
      </span>
    </li>
  )
}

export default function SiralamaKutusu({ oyuncular, takimlar, takimsiz, puanlar }: { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[]; puanlar: KadroPuani[] }) {
  const takimli = takimlar.length > 0
  const sirali = tumKadro({ oyuncular, takimlar, takimsiz }, puanlar)
  const { ilk, son, gizli } = siralamaBolumleri(sirali)
  const toplamEnerji = oyuncular.reduce((a, o) => a + o.enerji, 0)
  const ortalama = oyuncular.length ? Math.round(toplamEnerji / oyuncular.length) : 0
  return (
    <>
      <p className="text-[11px] font-bold text-slate-200 tabular-nums leading-tight" data-enerji-ozet title="Enerji toplamı ve ortalaması">
        <UiGorsel ad="enerji-pil" boyut={14} /> {takimli ? 'Herkes' : 'Sınıf'}: {oyuncular.length} kişi · enerji {toplamEnerji}, ort. {ortalama}
      </p>
      {takimsiz.length > 0 && (
        <p data-takimsiz={takimsiz.length} className="rounded-full bg-white/10 px-2 text-center text-[11px] font-semibold text-slate-200">
          {takimsiz.length} kişi takımsız
        </p>
      )}
      {takimli && (
        <div className="flex flex-wrap gap-1">
          {takimlar.map((t) => {
            const b = takimBilgisi(t.takim)
            return (
              <section key={t.takim} className="rounded-md bg-white/[0.05] px-1.5 py-0.5 leading-none" data-takim={t.takim} data-enerji={t.toplam} data-takim-enerji={t.toplam} style={{ borderLeft: `3px solid ${b.hex}` }} title={`${b.ad}: ${t.uyeler.length} kişi, enerji toplam ${t.toplam}, ortalama ${t.ortalama}`} data-takim-ort={t.ortalama}>
                <span className={`font-display font-extrabold text-[12px] ${b.yazi}`}>
                  <TakimAmblemi no={t.takim} boyut={12} /> {b.ad}
                </span>{' '}
                <span className="font-display font-extrabold text-[13px] tabular-nums">{t.toplam}</span>
              </section>
            )
          })}
        </div>
      )}
      <p className="pt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">{son.length ? `İlk ${ILK_SAYISI}` : 'Sıralama'}</p>
      <ol data-siralama="ilk">
        {ilk.map((o) => (
          <Satir key={o.k ?? o.ad} o={o} />
        ))}
      </ol>
      {son.length > 0 && (
        <>
          <p className="text-center text-[10px] leading-tight text-slate-500" data-siralama-gizli={gizli} title="Tam sıralama oyun sonunda podyumda">
            … {gizli} kişi daha · son {SON_SAYISI}
          </p>
          <ol data-siralama="son">
            {son.map((o) => (
              <Satir key={o.k ?? o.ad} o={o} />
            ))}
          </ol>
        </>
      )}
    </>
  )
}
