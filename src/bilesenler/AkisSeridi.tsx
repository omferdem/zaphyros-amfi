import type { Adim } from '../lib/tipler'

const TUR: Record<string, { ad: string; renk: string }> = {
  yoklama: { ad: 'Yoklama', renk: 'bg-emerald-400' },
  slayt: { ad: 'Slayt', renk: 'bg-slate-300' },
  soru: { ad: 'Soru', renk: 'bg-sky-400' },
  video: { ad: 'Video', renk: 'bg-violet-400' },
  fikir: { ad: 'Beyin fırtınası', renk: 'bg-amber-400' },
  oylama: { ad: 'Oylama', renk: 'bg-orange-400' },
  oyun: { ad: 'Oyun', renk: 'bg-fuchsia-400' },
}

/** Araç şeridinin alt kenarında akışın tamamı: her adım türüne göre renkli bir parça; bulunulan adım parlak ve yüksek. */
/** Adımın kısa adı (listelerde): türü ve varsa kendi metninin ilk satırı */
export function adimEtiketi(a: Adim): string {
  const ad = TUR[a.tur]?.ad ?? a.tur
  const metin = (a.ayar.soru ?? a.ayar.baslik ?? '').split('\n')[0].replace(/^Sırada: /, '').slice(0, 60)
  return a.tur === 'slayt' ? `${ad} ${a.sayfa_no ?? ''}`.trim() : metin ? `${ad}: ${metin}` : ad
}

export default function AkisSeridi({ adimlar, sira, git }: { adimlar: Adim[]; sira: number; git: (a: Adim) => void }) {
  if (adimlar.length < 2) return null
  const sonraki = adimlar[sira + 1]
  return (
    <div className="absolute inset-x-0 bottom-0 flex items-end gap-px h-[5px] px-1" data-denetim="akis-seridi" role="navigation" aria-label={`Ders akışı: ${sira + 1} / ${adimlar.length}${sonraki ? `, sırada ${TUR[sonraki.tur]?.ad ?? sonraki.tur}` : ''}`}>
      {adimlar.map((a, i) => (
        <span
          key={a.id}
          onClick={() => git(a)}
          title={`${i + 1}. ${TUR[a.tur]?.ad ?? a.tur}${i === sira ? ' (buradasın)' : i === sira + 1 ? ' (sırada)' : ''}`}
          className={`flex-1 min-w-0 cursor-pointer rounded-t-sm ${TUR[a.tur]?.renk ?? 'bg-slate-400'} ${i === sira ? 'h-[5px] opacity-100' : i === sira + 1 ? 'h-[4px] opacity-80' : i < sira ? 'h-[2px] opacity-60' : 'h-[2px] opacity-30'}`}
        />
      ))}
    </div>
  )
}
