// Oyun anındaki skor tablosu (sağda). Üç şey gösterir: öğrencinin cevapları (son cevabı ve toplam doğrusu), soru puanı ve
// yetenek + soru toplamı. Başlıktaki "Soru" ya da "Toplam"a basılınca sıralama ona göre yapılır. Takımlı oyunda üstte takım
// puanları durur. Sınıfın ilk 10'u ve son 5'i görünür; tamamı oyun sonu finalinde ("Tümünü göster").
import { useState } from 'react'
import { takimBilgisi } from '../lib/takim'
import { ILK_SAYISI, SON_SAYISI, siralamaBolumleri, tumKadro } from '../lib/siralama'
import { toplamaGoreSirala, type OyunSkoru } from '../lib/oyunSkoru'
import type { KadroPuani } from '../lib/kadroPuanlari'
import type { KadroOyuncusu } from '../lib/kadro'
import type { EnerjiliOyuncu, TakimEnerjisi } from '../lib/takimEnerjisi'
import AvatarSimgesi from './Avatar'
import { TakimAmblemi } from './UiGorsel'

const CEVAP = {
  arti: { im: '✓', renk: 'text-emerald-300', ad: 'son cevabı doğru' },
  eksi: { im: '✗', renk: 'text-rose-300', ad: 'son cevabı yanlış' },
  bos: { im: '–', renk: 'text-slate-500', ad: 'son soruyu cevaplamadı' },
}

const SUTUN = { cevap: 'w-8 shrink-0 text-right', soru: 'w-10 shrink-0 text-right', toplam: 'w-11 shrink-0 text-right' }

function Satir({ o, toplam }: { o: KadroOyuncusu; toplam: number | null }) {
  const c = o.son ? CEVAP[o.son] : null
  return (
    <li
      className="flex items-center gap-1.5 min-w-0 h-[17px] px-1 text-[12px] leading-none tabular-nums"
      data-siralama-satir
      data-sira={o.sira ?? ''}
      data-puan={o.puan}
      data-dogru={o.dogru}
      data-toplam={toplam ?? undefined}
      title={`${o.ad}: ${o.dogru} doğru${c ? `, ${c.ad}` : ''}, soru puanı ${o.puan}${toplam === null ? '' : `, yetenek + soru ${toplam}`}`}
    >
      <span className="w-[22px] shrink-0 text-right text-[11px] text-slate-400">{o.sira !== null ? `${o.sira}.` : ''}</span>
      <AvatarSimgesi ad={o.ad} className="w-[14px] h-[14px] text-[8px]" />
      <span className="min-w-0 flex-1 truncate font-semibold text-white" data-siralama-ad>
        {o.ad}
      </span>
      <span className={`${SUTUN.cevap} ${c?.renk ?? 'text-slate-500'}`}>
        {c?.im} {o.dogru}
      </span>
      <span className={`${SUTUN.soru} text-amber-200`}>{o.puan}</span>
      {toplam !== null && <span className={`${SUTUN.toplam} font-bold text-cyan-200`}>{toplam}</span>}
    </li>
  )
}

export default function SiralamaKutusu({ oyuncular, takimlar, takimsiz, puanlar, skor }: { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[]; puanlar: KadroPuani[]; skor: OyunSkoru | null }) {
  const takimli = takimlar.length > 0
  // Beceri aşaması olan oyunda iki sıralama vardır; ötekilerde yalnız soru puanı
  const yetenekli = !!skor?.kisiler
  const [olcu, setOlcu] = useState<'toplam' | 'soru'>('toplam')
  const kadro = tumKadro({ oyuncular, takimlar, takimsiz }, puanlar)
  const toplamli = toplamaGoreSirala(kadro, skor, (o) => o.puan)
  const toplami = new Map(toplamli.map((o) => [o.k ?? o.ad, o.toplam]))
  // Hiç cevap vermeyene sıra yazılmaz
  const sirali: KadroOyuncusu[] = yetenekli && olcu === 'toplam' ? toplamli.map((o) => ({ ...o, sira: kadro.find((x) => (x.k ?? x.ad) === (o.k ?? o.ad))?.sira === null ? null : o.sira })) : kadro
  const { ilk, son, gizli } = siralamaBolumleri(sirali)
  const puani = new Map(kadro.map((o) => [o.k ?? o.ad, o.puan]))
  const ortalama = (t: TakimEnerjisi, harita = puani) => (t.uyeler.length ? Math.round(t.uyeler.reduce((a, u) => a + (harita.get(u.k ?? u.ad) ?? 0), 0) / t.uyeler.length) : 0)
  const takimOyunu = skor?.takimlar && skor.takimlar.length > 0 ? new Map(skor.takimlar.map((t) => [t.takim, t])) : null
  const takimSirali = takimOyunu
    ? [...takimlar].sort((a, b) => (takimOyunu.get(b.takim)?.deger ?? 0) - (takimOyunu.get(a.takim)?.deger ?? 0))
    : yetenekli && olcu === 'toplam'
      ? [...takimlar].sort((a, b) => ortalama(b, toplami) - ortalama(a, toplami))
      : takimlar
  const sutunDugmesi = (o: 'toplam' | 'soru', yazi: string, aciklama: string) => (
    <button type="button" className={`${SUTUN[o]} uppercase ${olcu === o ? 'text-cyan-200 underline underline-offset-2' : ''}`} title={`${aciklama}; sıralamak için bas`} aria-pressed={olcu === o} onClick={() => setOlcu(o)} data-sirala={o}>
      {yazi}
    </button>
  )
  return (
    <>
      {takimli && (
        <section className="space-y-0.5 pb-1" aria-label="Takım puanları">
          <p className="flex gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
            <span className="flex-1">Takımlar</span>
            <span title="Üye başına ortalama soru puanı">Soru ort.</span>
            {takimOyunu && <span className="w-12 text-right">{skor!.baslik}</span>}
            {!takimOyunu && yetenekli && <span className="w-12 text-right" title="Üye başına ortalama yetenek + soru puanı">Toplam</span>}
          </p>
          {takimSirali.map((t) => {
            const b = takimBilgisi(t.takim)
            return (
              <p key={t.takim} className="flex items-center gap-1.5 rounded-md bg-white/[0.05] px-1 py-0.5 leading-none tabular-nums" data-takim={t.takim} data-takim-puan={ortalama(t)} style={{ borderLeft: `3px solid ${b.hex}` }} title={`${b.ad}: ${t.uyeler.length} kişi`}>
                <span className={`flex-1 truncate font-display font-extrabold text-[13px] ${b.yazi}`}>
                  <TakimAmblemi no={t.takim} boyut={12} /> {b.ad}
                </span>
                <span className="font-display font-extrabold text-[13px] text-amber-200">{ortalama(t)}</span>
                {takimOyunu && <span className="w-12 text-right font-display font-extrabold text-[13px] text-cyan-200">{takimOyunu.get(t.takim)?.yazi ?? 0}</span>}
                {!takimOyunu && yetenekli && <span className="w-12 text-right font-display font-extrabold text-[13px] text-cyan-200">{ortalama(t, toplami)}</span>}
              </p>
            )
          })}
        </section>
      )}
      {takimsiz.length > 0 && (
        <p data-takimsiz={takimsiz.length} className="rounded-full bg-white/10 px-2 text-center text-[11px] font-semibold text-slate-200">
          {takimsiz.length} kişi takımsız
        </p>
      )}
      <p className="flex gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400" data-skor-basligi>
        <span className="flex-1 truncate">{son.length ? `İlk ${ILK_SAYISI}` : `${oyuncular.length} kişi`}</span>
        <span className={SUTUN.cevap} title="Son cevap ve toplam doğru sayısı">
          Doğru
        </span>
        {yetenekli ? (
          <>
            {sutunDugmesi('soru', 'Soru', 'Sorulardan alınan puan')}
            {sutunDugmesi('toplam', 'Toplam', 'Yetenek + soru puanı')}
          </>
        ) : (
          <span className={SUTUN.soru} title="Sorulardan alınan puan">
            Soru
          </span>
        )}
      </p>
      <ol data-siralama="ilk">
        {ilk.map((o) => (
          <Satir key={o.k ?? o.ad} o={o} toplam={yetenekli ? (toplami.get(o.k ?? o.ad) ?? o.puan) : null} />
        ))}
      </ol>
      {son.length > 0 && (
        <>
          <p className="text-center text-[10px] leading-tight text-slate-500" data-siralama-gizli={gizli} title="Tam sıralama oyun sonunda podyumda">
            … {gizli} kişi daha · son {SON_SAYISI}
          </p>
          <ol data-siralama="son">
            {son.map((o) => (
              <Satir key={o.k ?? o.ad} o={o} toplam={yetenekli ? (toplami.get(o.k ?? o.ad) ?? o.puan) : null} />
            ))}
          </ol>
        </>
      )}
    </>
  )
}
