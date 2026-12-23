import { useEffect, useState } from 'react'
import { DURAK_ISTEGI } from '../lib/hizliDurak'
import { supabase } from '../lib/supabase'
import { tazeleGonder } from '../lib/tazele'

/** Kumandada slayt açıkken "Hızlı durak", durak sürerken "Slayta dön". İşi perdedeki sahne yapar. */
export default function KumandaDurak({ oturum, anahtar, adimTuru }: { oturum: string; anahtar: string; adimTuru: string | undefined }) {
  const [durakta, setDurakta] = useState(false)
  const [mesaj, setMesaj] = useState<string | null>(null)
  const slaytta = adimTuru === 'slayt'
  useEffect(() => {
    setMesaj(null)
    if (slaytta) setDurakta(false)
  }, [slaytta])

  async function gonder(istek: Record<string, unknown>) {
    setMesaj('Gönderiliyor…')
    const { data, error } = await supabase.rpc('kumanda_istek', { p_session: oturum, p_anahtar: anahtar, p_istek: istek })
    if (error || (data as { hata?: string } | null)?.hata) return setMesaj('Gönderilemedi. Bağlantını kontrol edip tekrar dene.')
    tazeleGonder(oturum, 'perde')
    setDurakta(true)
    setMesaj('Gönderildi. Bilgisayardaki sahne ekranı açık olmalı.')
  }

  if (!slaytta && !(durakta && adimTuru === 'soru')) return null
  return (
    <div className="space-y-1" data-denetim="kumanda-durak">
      {slaytta ? (
        <button className="ikincil-buton w-full !py-3 font-bold" onClick={() => void gonder({ tur: 'kahoot', paket: DURAK_ISTEGI, mod: '' })}>
          ⏱ Hızlı durak (tek soru, 20 sn)
        </button>
      ) : (
        <button className="ikincil-buton w-full !py-3 font-bold" onClick={() => void gonder({ tur: 'derse_don' })}>
          ↩ Slayta dön
        </button>
      )}
      {mesaj && <p className="text-xs text-slate-400">{mesaj}</p>}
    </div>
  )
}
