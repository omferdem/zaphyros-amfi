import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { OYUNLAR, OYUN_BASLIKLARI, type OyunAnahtari } from '../lib/oyun'
import { useOneriIste } from '../lib/oyunKullanimi'
import { oyunKisaAdi, type OyunOnerisi } from '../lib/oyunOnerisi'
import { OyunKapagi } from './UiGorsel'
import { GRUPLU_OYUNLAR, TAKIM_SECILEBILIR, grupSayilari } from '../lib/oyunAc'
import { ZORLUKLAR, ZORLUK_OYUNLARI, type Zorluk } from '../lib/zorluk'
import { adaGoreHafta, bulmacaPaketiMi, paketTuru } from '../lib/gecis'
import { tazeleGonder } from '../lib/tazele'

interface Paket {
  ad: string
  sayi: number
  mod: string
}

type Bolum = null | 'oyun' | 'quiz'

const MODLAR: { anahtar: string; ad: string; nasil: string }[] = [
  { anahtar: 'oneri', ad: '✨ Önerilen', nasil: 'Her paketin hazırlanmış oyun modu kullanılır.' },
  { anahtar: '', ad: '🧑 Bireysel', nasil: 'Herkes kendi adına yarışır.' },
  ...(Object.keys(OYUNLAR) as OyunAnahtari[]).map((k) => ({ anahtar: k, ad: `${OYUNLAR[k].emoji} ${OYUNLAR[k].ad}`, nasil: OYUNLAR[k].nasil })),
]

/**
 * Kumandadan "Oyun / Zapoot başlat" ve "Quiz başlat". Telefonun hoca girişi yoktur; kumanda bir istek bırakır,
 * perdedeki sahne ekranı (hoca girişli) bunu uygular. Bu yüzden sahne ekranı açık olmalıdır.
 */
export default function KumandaBaslat({ oturum, anahtar }: { oturum: string; anahtar: string }) {
  const [bolum, setBolum] = useState<Bolum>(null)
  const [paketler, setPaketler] = useState<Paket[] | null>(null)
  const [mod, setMod] = useState('oneri')
  const [grup, setGrup] = useState(3)
  const [secmeliTakim, setSecmeliTakim] = useState(false)
  const [adet, setAdet] = useState(20)
  const [zorluk, setZorluk] = useState<Zorluk>('orta')
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  // Öneriler perdeden gelir (telefonun hoca girişi yoktur); perde cevap vermezse yalnız bütün oyunlar listelenir
  const oneri = useOneriIste(oturum, bolum === 'oyun')

  async function ac(b: Exclude<Bolum, null>) {
    setBilgi(null)
    if (bolum === b) return setBolum(null)
    setBolum(b)
    if (!paketler) {
      const { data } = await supabase.rpc('kumanda_paketler', { p_session: oturum, p_anahtar: anahtar })
      const l = (data as { paketler?: Paket[] } | null)?.paketler
      setPaketler(l ?? [])
    }
  }

  async function istekGonder(istek: Record<string, unknown>, mesaj: string) {
    setMesgul(true)
    setBilgi(null)
    const { data, error } = await supabase.rpc('kumanda_istek', { p_session: oturum, p_anahtar: anahtar, p_istek: istek })
    setMesgul(false)
    if (error || (data as { hata?: string } | null)?.hata) {
      setBilgi('Gönderilemedi. Bağlantını kontrol edip tekrar dene.')
      return
    }
    tazeleGonder(oturum, 'perde')
    setBilgi(`${mesaj} Perde (sahne) ekranı açık olmalı.`)
    setBolum(null)
  }

  /** Öneri: bu haftanın paketi, orta zorluk ve seçili soru sayısıyla tek dokunuşta lobi açılır */
  const oneriyleBasla = (o: OyunOnerisi, paket: string) => istekGonder({ tur: 'kahoot', paket, mod: o.oyun, adet, zorluk: 'orta', sure: o.grup ?? 0 }, `${OYUNLAR[o.oyun].ad} "${paket}" ile açılıyor.`)

  const modDugmesi = (m: { anahtar: string; ad: string }) => (
    <button
      key={m.anahtar || 'bireysel'}
      onClick={() => setMod(m.anahtar)}
      aria-pressed={mod === m.anahtar}
      className={`rounded-full border px-2.5 py-1 text-xs ${mod === m.anahtar ? 'border-indigo-300 bg-indigo-500/25 font-bold' : 'border-white/10 bg-white/5'}`}
    >
      {m.ad}
    </button>
  )

  const kahootlar = (paketler ?? []).filter((p) => !bulmacaPaketiMi(p.ad) && paketTuru(p.ad) === 'kahoot').sort((a, b) => (adaGoreHafta(a.ad) ?? 99) - (adaGoreHafta(b.ad) ?? 99))
  const quizler = (paketler ?? []).filter((p) => !bulmacaPaketiMi(p.ad)).sort((a, b) => (adaGoreHafta(a.ad) ?? 99) - (adaGoreHafta(b.ad) ?? 99))

  return (
    <section className="cam-panel rounded-3xl p-4 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <button className={bolum === 'oyun' ? 'parlak-buton rounded-xl py-3 font-bold' : 'ikincil-buton !py-3'} onClick={() => ac('oyun')}>
          🎮 Oyun / Zapoot başlat
        </button>
        <button className={bolum === 'quiz' ? 'parlak-buton rounded-xl py-3 font-bold' : 'ikincil-buton !py-3'} onClick={() => ac('quiz')}>
          📝 Quiz başlat
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="ikincil-buton !py-2 text-sm" disabled={mesgul} onClick={() => istekGonder({ tur: 'derse_don' }, 'Derse dönülüyor.')}>
          ↩ Derse dön
        </button>
        <button className="ikincil-buton !py-2 text-sm" disabled={mesgul} onClick={() => istekGonder({ tur: 'quiz_bitir' }, 'Quiz bitiriliyor.')}>
          ⏹ Quizi bitir
        </button>
      </div>

      {bolum === 'oyun' && (
        <div className="space-y-3">
          {oneri === null && (
            <p role="status" data-denetim="kumanda-perde-yok" className="rounded-xl border border-amber-300/40 bg-amber-500/10 p-2.5 text-sm text-amber-100">
              Bilgisayardaki sahne ekranından cevap gelmiyor. Oyun orada açılır: sahneyi açınca öneriler burada görünür.
            </p>
          )}
          {oneri && oneri.paket && (
            <div className="space-y-1.5" data-denetim="kumanda-onerileri">
              <p className="text-xs font-bold text-slate-300">Tek dokunuşla: {oneri.paket}</p>
              {oneri.oneriler
                .filter((o) => o.oyun in OYUNLAR)
                .map((o) => (
                  <button key={o.oyun} disabled={mesgul} data-oneri={o.oyun} onClick={() => void oneriyleBasla(o, oneri.paket!)} className="flex w-full items-center gap-3 rounded-xl border border-emerald-300/40 bg-emerald-500/10 p-2 text-left active:scale-[0.99]">
                    <OyunKapagi oyun={o.oyun} boyut={40} className="shrink-0 rounded-lg" />
                    <span>
                      <b className="block text-sm">{oyunKisaAdi(o.oyun)} ile başla</b>
                      <span className="text-xs text-slate-300">
                        {o.neden}
                        {o.grup ? ` · ${o.grup} takım` : ''}
                      </span>
                    </span>
                  </button>
                ))}
            </div>
          )}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-slate-300">Nasıl oynansın?</p>
            <div className="flex flex-wrap gap-1.5">{MODLAR.slice(0, 2).map(modDugmesi)}</div>
            <details className="rounded-xl border border-white/10 px-2 py-1" data-denetim="kumanda-butun-oyunlar">
              <summary className="cursor-pointer select-none py-1.5 text-sm font-bold">Bütün oyunlar{mod in OYUNLAR ? `: ${OYUNLAR[mod as OyunAnahtari].ad}` : ''}</summary>
              <div className="space-y-2 pb-1.5">
                {OYUN_BASLIKLARI.map((b) => (
                  <div key={b.grup} className="space-y-1">
                    <p className="text-[11px] font-bold text-indigo-200">{b.ad}</p>
                    <div className="flex flex-wrap gap-1.5">{b.oyunlar.map((a) => modDugmesi({ anahtar: a, ad: `${OYUNLAR[a].emoji} ${OYUNLAR[a].ad}` }))}</div>
                  </div>
                ))}
              </div>
            </details>
            <p className="text-[11px] text-slate-400">{MODLAR.find((m) => m.anahtar === mod)?.nasil}</p>
            {GRUPLU_OYUNLAR.includes(mod as OyunAnahtari) && (
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-300">Kaç takım?</p>
                <div className="flex flex-wrap gap-1.5">
                  {grupSayilari(mod).map((n) => (
                    <button key={n} onClick={() => setGrup(n)} className={`rounded-full border px-2.5 py-1 text-xs ${Math.min(grup, grupSayilari(mod).at(-1) ?? grup) === n ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/10 bg-white/5'}`}>
                      {n} takım
                    </button>
                  ))}
                </div>
              </div>
            )}
            {TAKIM_SECILEBILIR.includes(mod as OyunAnahtari) && (
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-300">Takım düzeni</p>
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={() => setSecmeliTakim(false)} className={`rounded-full border px-2.5 py-1 text-xs ${!secmeliTakim ? 'border-indigo-300 bg-indigo-500/25 font-bold' : 'border-white/10 bg-white/5'}`}>
                    🧑 Bireysel
                  </button>
                  {grupSayilari(mod).map((n) => (
                    <button
                      key={n}
                      onClick={() => {
                        setSecmeliTakim(true)
                        setGrup(n)
                      }}
                      className={`rounded-full border px-2.5 py-1 text-xs ${secmeliTakim && grup === n ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/10 bg-white/5'}`}
                    >
                      {n} takım
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {ZORLUK_OYUNLARI.includes(mod as OyunAnahtari) && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-300">Zorluk</span>
              {ZORLUKLAR.map((z) => (
                <button key={z.anahtar} onClick={() => setZorluk(z.anahtar)} className={`rounded-full border px-2.5 py-1 text-xs ${zorluk === z.anahtar ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/10 bg-white/5'}`}>
                  {z.ad}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-300">Kaç soru?</span>
            {[10, 20, 30, 40].map((n) => (
              <button key={n} onClick={() => setAdet(n)} className={`rounded-full border px-2.5 py-1 text-xs ${adet === n ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/10 bg-white/5'}`}>
                {n}
              </button>
            ))}
          </div>
          {!paketler && <p className="text-sm text-slate-400">Paketler yükleniyor…</p>}
          {paketler && kahootlar.length === 0 && <p className="text-sm text-slate-400">Bu içerikte Zapoot paketi yok.</p>}
          <ul className="space-y-1.5">
            {kahootlar.map((p) => (
              <li key={p.ad}>
                <button
                  disabled={mesgul}
                  className="w-full text-left rounded-xl border border-white/10 bg-white/5 p-3 active:scale-[0.99]"
                  onClick={() =>
                    istekGonder(
                      {
                        tur: 'kahoot',
                        paket: p.ad,
                        mod,
                        adet,
                        zorluk: ZORLUK_OYUNLARI.includes(mod as OyunAnahtari) ? zorluk : 'orta',
                        sure: GRUPLU_OYUNLAR.includes(mod as OyunAnahtari) ? Math.min(grup, grupSayilari(mod).at(-1) ?? grup) : TAKIM_SECILEBILIR.includes(mod as OyunAnahtari) && secmeliTakim ? grup : 0,
                      },
                      `"${p.ad}" başlatılıyor (${Math.min(adet, p.sayi)} soru).`,
                    )
                  }
                >
                  <b className="block text-sm">{p.ad}</b>
                  <span className="text-xs text-slate-400">{p.sayi} soru</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {bolum === 'quiz' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-slate-300">Kaç soru?</span>
            {[10, 20, 30, 40].map((n) => (
              <button key={n} onClick={() => setAdet(n)} className={`rounded-full border px-2.5 py-1 text-xs ${adet === n ? 'border-emerald-300 bg-emerald-500/25 font-bold' : 'border-white/10 bg-white/5'}`}>
                {n}
              </button>
            ))}
          </div>
          {!paketler && <p className="text-sm text-slate-400">Paketler yükleniyor…</p>}
          {paketler && quizler.length === 0 && <p className="text-sm text-slate-400">Bu içerikte soru paketi yok.</p>}
          <ul className="space-y-1.5">
            {quizler.map((p) => (
              <li key={p.ad}>
                <button
                  disabled={mesgul}
                  className="w-full text-left rounded-xl border border-white/10 bg-white/5 p-3 active:scale-[0.99]"
                  onClick={() => istekGonder({ tur: 'quiz', paket: p.ad, adet, sure: Math.min(adet, p.sayi) }, `"${p.ad}" quizi başlatılıyor (${Math.min(adet, p.sayi)} soru, ${Math.min(adet, p.sayi)} dk).`)}
                >
                  <b className="block text-sm">{p.ad}</b>
                  <span className="text-xs text-slate-400">
                    {p.sayi} soru · {Math.min(adet, p.sayi)} dk önerilir
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {bilgi && <p className="text-sm text-emerald-300">{bilgi}</p>}
    </section>
  )
}
