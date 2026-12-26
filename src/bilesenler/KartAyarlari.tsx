import { EN_AZ_KELIME, EN_COK_KELIME, KELIME_SURELERI } from '../lib/bulmaca'
import { CENGEL_SURELERI, CENGEL_TAKIMLARI } from '../lib/cengel'
import { KART_TURLERI, takimDurumu, type KartTuru } from '../lib/etkinlikKarti'
import { OYUNLAR, OYUN_BASLIKLARI, type OyunAnahtari } from '../lib/oyun'
import { grupSayilari } from '../lib/oyunAc'
import type { KartEtkinligi } from '../lib/tipler'
import { ZORLUK_OYUNLARI, ZORLUKLAR } from '../lib/zorluk'

const SURELER = [10, 15, 20, 30, 45, 60, 90]
const QUIZ_SURELERI = [5, 10, 15, 20, 30, 45]

/** Etkinlik kartının türü (Zapoot, oyun, quiz, bulmaca) ve türüne göre ayarları. Eklerken ve düzenlerken aynı form kullanılır. */
export default function KartAyarlari({ deger, degistir, turler = Object.keys(KART_TURLERI) as KartTuru[] }: { deger: KartEtkinligi; degistir: (d: Partial<KartEtkinligi>) => void; turler?: KartTuru[] }) {
  const oyun = (deger.oyun ?? 'zombi') as OyunAnahtari
  const takim = deger.tur === 'zapoot' ? 'secmeli' : deger.tur === 'oyun' ? takimDurumu(oyun) : 'yok'
  const gruplar = grupSayilari(deger.tur === 'oyun' ? oyun : 'takim')
  const oyunSec = (o: OyunAnahtari) => degistir({ oyun: o, grup: takimDurumu(o) === 'hep' ? Math.min(deger.grup ?? 3, grupSayilari(o).at(-1)!) : null })
  const bulmacaVar = turler.includes('bulmaca')
  const secenekler: { anahtar: string; tur: KartTuru; cengel?: boolean; emoji: string; ad: string; nasil: string }[] = []
  for (const t of turler) {
    if (t === 'bulmaca') {
      secenekler.push(
        { anahtar: 'bulmaca-kare', tur: 'bulmaca', cengel: false, emoji: '🧩', ad: 'Kare bulmaca', nasil: KART_TURLERI.bulmaca.nasil },
        { anahtar: 'bulmaca-cengel', tur: 'bulmaca', cengel: true, emoji: '🗂️', ad: 'Çengel bulmaca', nasil: 'Bütün tahta baştan açılır; öğrenciler istedikleri numaralı kelimeyi seçip çözer (bireysel ya da takımlı).' },
      )
    } else {
      secenekler.push({ anahtar: t, tur: t, emoji: KART_TURLERI[t].emoji, ad: KART_TURLERI[t].ad, nasil: KART_TURLERI[t].nasil })
    }
  }
  const aktifAnahtar = deger.tur === 'bulmaca' ? (deger.cengel ? 'bulmaca-cengel' : 'bulmaca-kare') : deger.tur
  const aktifAciklama = deger.tur === 'oyun' ? OYUNLAR[oyun].nasil : (secenekler.find((s) => s.anahtar === aktifAnahtar)?.nasil ?? KART_TURLERI[deger.tur].nasil)
  return (
    <div className="space-y-3" data-denetim="kart-ayarlari">
      <div className={`grid gap-2 grid-cols-2 ${bulmacaVar && turler.length >= 4 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`} role="radiogroup" aria-label="Nasıl oynansın?">
        {secenekler.map((s) => (
          <button
            type="button"
            key={s.anahtar}
            role="radio"
            aria-checked={aktifAnahtar === s.anahtar}
            title={s.nasil}
            onClick={() =>
              degistir({
                tur: s.tur,
                cengel: s.tur === 'bulmaca' ? !!s.cengel : undefined,
                soruSure: s.tur === 'bulmaca' ? (s.cengel ? 300 : 45) : null,
                grup: s.tur === 'oyun' && takimDurumu(oyun) === 'hep' ? 3 : null,
                ...(s.tur === 'oyun' ? { oyun } : {}),
              })
            }
            className={`rounded-xl border p-3 text-sm font-bold ${aktifAnahtar === s.anahtar ? 'border-indigo-300 bg-indigo-500/25' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
          >
            <span className="text-xl mr-1.5">{s.emoji}</span>
            {s.ad}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-300">{aktifAciklama}</p>
      <div className="flex flex-wrap gap-3 items-end text-sm">
        {deger.tur === 'oyun' && (
          <Alan ad="Hangi oyun?">
            <select className={KUTU} value={oyun} onChange={(e) => oyunSec(e.target.value as OyunAnahtari)}>
              {OYUN_BASLIKLARI.map((b) => (
                <optgroup key={b.grup} label={b.ad}>
                  {b.oyunlar.map((k) => (
                    <option key={k} value={k}>
                      {OYUNLAR[k].emoji} {OYUNLAR[k].ad}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Alan>
        )}
        {takim !== 'yok' && (
          <Alan ad="Takım">
            <select className={KUTU} value={deger.grup ?? 0} onChange={(e) => degistir({ grup: Number(e.target.value) || null })}>
              {takim === 'secmeli' && <option value={0}>Bireysel</option>}
              {gruplar.map((n) => (
                <option key={n} value={n}>
                  {n} takım
                </option>
              ))}
            </select>
          </Alan>
        )}
        {(deger.tur === 'zapoot' || deger.tur === 'oyun') && (
          <Alan ad="Soru süresi">
            <select className={KUTU} value={deger.soruSure ?? 0} onChange={(e) => degistir({ soruSure: Number(e.target.value) || null })}>
              <option value={0}>Soruların kendi süresi</option>
              {SURELER.map((n) => (
                <option key={n} value={n}>
                  {n} sn
                </option>
              ))}
            </select>
          </Alan>
        )}
        {deger.tur === 'oyun' && ZORLUK_OYUNLARI.includes(oyun) && (
          <Alan ad="Zorluk">
            <select className={KUTU} value={deger.zorluk ?? 'orta'} onChange={(e) => degistir({ zorluk: e.target.value as KartEtkinligi['zorluk'] })}>
              {ZORLUKLAR.map((z) => (
                <option key={z.anahtar} value={z.anahtar}>
                  {z.ad}
                </option>
              ))}
            </select>
          </Alan>
        )}
        {deger.tur === 'quiz' && (
          <Alan ad="Toplam süre">
            <select className={KUTU} value={deger.sureDk ?? 15} onChange={(e) => degistir({ sureDk: Number(e.target.value) })}>
              {[...new Set([...QUIZ_SURELERI, deger.sureDk ?? 15])].sort((a, b) => a - b).map((n) => (
                <option key={n} value={n}>
                  {n} dakika
                </option>
              ))}
            </select>
          </Alan>
        )}
        {deger.tur === 'bulmaca' && (
          <>
            <Alan ad="Kelime sayısı">
              <input
                type="number"
                min={EN_AZ_KELIME}
                max={EN_COK_KELIME}
                className="giris-kutusu !w-24 !px-3 !py-2 text-sm"
                aria-label="Kelime sayısı"
                value={deger.adet ?? 8}
                onChange={(e) => {
                  const v = Math.round(Number(e.target.value))
                  if (v >= 1) degistir({ adet: Math.min(EN_COK_KELIME, v) })
                }}
                onBlur={() => degistir({ adet: Math.min(EN_COK_KELIME, Math.max(EN_AZ_KELIME, deger.adet ?? 8)) })}
              />
            </Alan>
            {deger.cengel && (
              <Alan ad="Takım">
                <select className={KUTU} value={deger.grup ?? 0} onChange={(e) => degistir({ grup: Number(e.target.value) || null })}>
                  {CENGEL_TAKIMLARI.map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'Bireysel' : `${n} takım`}
                    </option>
                  ))}
                </select>
              </Alan>
            )}
            <Alan ad={deger.cengel ? 'Toplam süre' : 'Kelime süresi'}>
              {deger.cengel ? (
                <select className={KUTU} value={deger.soruSure ?? 300} onChange={(e) => degistir({ soruSure: Number(e.target.value) })}>
                  {CENGEL_SURELERI.map((n) => (
                    <option key={n} value={n}>
                      {Math.round(n / 60)} dk
                    </option>
                  ))}
                </select>
              ) : (
                <select className={KUTU} value={deger.soruSure ?? 45} onChange={(e) => degistir({ soruSure: Number(e.target.value) })}>
                  {KELIME_SURELERI.map((n) => (
                    <option key={n} value={n}>
                      {n} sn
                    </option>
                  ))}
                </select>
              )}
            </Alan>
          </>
        )}
      </div>
    </div>
  )
}

const KUTU = 'giris-kutusu !w-auto !py-2 text-sm max-w-full min-w-0'
function Alan({ ad, children }: { ad: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1 min-w-0 max-w-full">
      <span className="block text-slate-300">{ad}</span>
      {children}
    </label>
  )
}
