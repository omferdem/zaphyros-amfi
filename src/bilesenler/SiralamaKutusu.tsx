// Oyun anındaki skor tablosu (sağda). Üç şey gösterir: öğrencinin cevapları (son cevabı ve toplam doğrusu), soru puanı ve
// süren oyunun kendi puanı. Takımlı oyunda üstte takım puanları durur. Sınıfın ilk 10'u ve son 5'i görünür; tamamı oyun sonu
// podyumunda ("Tümünü göster").
import { takimBilgisi } from '../lib/takim'
import { ILK_SAYISI, SON_SAYISI, siralamaBolumleri, tumKadro } from '../lib/siralama'
import { oyunaGoreSirala, skorBulucu, type KisiSkoru, type OyunSkoru } from '../lib/oyunSkoru'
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

const SUTUN = { cevap: 'w-8 shrink-0 text-right', soru: 'w-10 shrink-0 text-right', oyun: 'w-9 shrink-0 text-right' }

function Satir({ o, oyun, baslik }: { o: KadroOyuncusu; oyun: KisiSkoru | undefined; baslik: string | null }) {
  const c = o.son ? CEVAP[o.son] : null
  return (
    <li
      className="flex items-center gap-1.5 min-w-0 h-[17px] px-1 text-[12px] leading-none tabular-nums"
      data-siralama-satir
      data-sira={o.sira ?? ''}
      data-puan={o.puan}
      data-dogru={o.dogru}
      data-oyun-puani={oyun?.deger}
      title={`${o.ad}: ${o.dogru} doğru${c ? `, ${c.ad}` : ''}, soru puanı ${o.puan}${baslik && oyun ? `, ${baslik.toLocaleLowerCase('tr')} ${oyun.yazi}` : ''}`}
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
      {baslik && <span className={`${SUTUN.oyun} font-bold text-cyan-200`}>{oyun?.yazi ?? ''}</span>}
    </li>
  )
}

export default function SiralamaKutusu({ oyuncular, takimlar, takimsiz, puanlar, skor }: { oyuncular: EnerjiliOyuncu[]; takimlar: TakimEnerjisi[]; takimsiz: EnerjiliOyuncu[]; puanlar: KadroPuani[]; skor: OyunSkoru | null }) {
  const takimli = takimlar.length > 0
  const bul = skorBulucu(skor)
  const baslik = skor?.kisiler ? skor.baslik : null
  // Sıra oyun puanınadır (final de öyle sıralar); kişi puanı olmayan oyunda soru puanına
  const sirali: KadroOyuncusu[] = oyunaGoreSirala(tumKadro({ oyuncular, takimlar, takimsiz }, puanlar), skor, (o) => o.puan)
  const { ilk, son, gizli } = siralamaBolumleri(sirali)
  const puani = new Map(sirali.map((o) => [o.k ?? o.ad, o.puan]))
  const ortalama = (t: TakimEnerjisi) => (t.uyeler.length ? Math.round(t.uyeler.reduce((a, u) => a + (puani.get(u.k ?? u.ad) ?? 0), 0) / t.uyeler.length) : 0)
  const takimOyunu = skor?.takimlar && skor.takimlar.length > 0 ? new Map(skor.takimlar.map((t) => [t.takim, t])) : null
  const takimSirali = takimOyunu ? [...takimlar].sort((a, b) => (takimOyunu.get(b.takim)?.deger ?? 0) - (takimOyunu.get(a.takim)?.deger ?? 0)) : takimlar
  return (
    <>
      {takimli && (
        <section className="space-y-0.5 pb-1" aria-label="Takım puanları">
          <p className="flex gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
            <span className="flex-1">Takımlar</span>
            <span title="Üye başına ortalama soru puanı">Soru ort.</span>
            {takimOyunu && <span className="w-12 text-right">{skor!.baslik}</span>}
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
        <span className={SUTUN.soru} title="Sorulardan alınan puan">
          Soru
        </span>
        {baslik && (
          <span className={`${SUTUN.oyun} text-cyan-200`} title="Oyundaki puan: sorular ve beceri birlikte">
            {baslik}
          </span>
        )}
      </p>
      <ol data-siralama="ilk">
        {ilk.map((o) => (
          <Satir key={o.k ?? o.ad} o={o} oyun={bul(o)} baslik={baslik} />
        ))}
      </ol>
      {son.length > 0 && (
        <>
          <p className="text-center text-[10px] leading-tight text-slate-500" data-siralama-gizli={gizli} title="Tam sıralama oyun sonunda podyumda">
            … {gizli} kişi daha · son {SON_SAYISI}
          </p>
          <ol data-siralama="son">
            {son.map((o) => (
              <Satir key={o.k ?? o.ad} o={o} oyun={bul(o)} baslik={baslik} />
            ))}
          </ol>
        </>
      )}
    </>
  )
}
