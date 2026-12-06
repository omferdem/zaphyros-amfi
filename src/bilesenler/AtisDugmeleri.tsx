// Kumandadaki iki tuş: soru açılmadan 15 saniyelik ısınma turu, sonuç perdedeyken atışları durdurma.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { atisHaberi, oyunDurumuSor, type OyunDurumu } from '../lib/atisKanali'
import { useTazele } from '../lib/tazele'

export default function AtisDugmeleri({ oturum, anahtar, soruDurumu }: { oturum: string; anahtar: string; soruDurumu: string | null }) {
  const [d, setD] = useState<OyunDurumu>({ mod: null, dur: false })
  const [mesaj, setMesaj] = useState<string | null>(null)
  const [haber, setHaber] = useState(0)
  useEffect(() => {
    let iptal = false
    const sor = () => {
      // Sekme gizliyken sorulmaz
      if (document.hidden) return
      void oyunDurumuSor(oturum).then((v) => !iptal && v && setD(v))
    }
    sor()
    // Yedek yoklama 12 sn (±%10 sapma: yüzlerce istemci aynı saniyede vurmasın); asıl tetik atis: Broadcast haberidir
    const t = setInterval(sor, 12000 * (0.9 + Math.random() * 0.2))
    return () => {
      iptal = true
      clearInterval(t)
    }
  }, [oturum, soruDurumu, haber])
  useTazele('oyun', () => setHaber((h) => h + 1), 1500)
  useEffect(() => setMesaj(null), [soruDurumu])
  if (!d.mod) return null
  const hamle = d.mod === 'kavga'
  return (
    <section className="cam-panel rounded-2xl p-3 space-y-2" data-denetim="atis-dugmeleri">
      {soruDurumu !== 'acik' && (
        <button
          className="ikincil-buton w-full"
          onClick={() => {
            void atisHaberi(oturum, 'isinma')
            setMesaj('Isınma turu telefonlarda 15 saniye açık.')
          }}
        >
          🎯 15 sn ısınma turu
        </button>
      )}
      {soruDurumu === 'sonuc' && (
        <button
          className="ikincil-buton w-full"
          disabled={d.dur}
          onClick={async () => {
            const { data, error } = await supabase.rpc('atisi_durdur', { p_session: oturum, p_anahtar: anahtar })
            if (error || (data as { hata?: string } | null)?.hata) return setMesaj('Durdurulamadı, tekrar dene.')
            setD((v) => ({ ...v, dur: true }))
            void atisHaberi(oturum, 'dur')
          }}
        >
          {d.dur ? (hamle ? 'Hamleler durduruldu' : 'Atışlar durduruldu') : hamle ? '✋ Hamleleri durdur' : '✋ Atışları durdur'}
        </button>
      )}
      {mesaj && <p className="text-xs text-slate-300 text-center">{mesaj}</p>}
    </section>
  )
}
