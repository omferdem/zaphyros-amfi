import { useEffect, useState } from 'react'
import { oku, sakla } from '../lib/cihaz'
import { sessizDakika } from '../lib/sessizlik'
import { DURAK_ISTEGI } from '../lib/hizliDurak'
import { supabase } from '../lib/supabase'
import { tazeleGonder } from '../lib/tazele'

/** Kumandada slayt açıkken "Hızlı durak", durak sürerken "Slayta dön". İşi perdedeki sahne yapar. Sınıftan 12 dakika ses gelmezse düğmenin üstünde yalnız hocanın gördüğü satır çıkar. */
export default function KumandaDurak({ oturum, anahtar, adimTuru, sessizSn, engel }: { oturum: string; anahtar: string; adimTuru: string | undefined; sessizSn: number | null | undefined; /** Yoklama, quiz, mola ya da duraklatma sürüyor */ engel: boolean }) {
  const [durakta, setDurakta] = useState(false)
  const [mesaj, setMesaj] = useState<string | null>(null)
  const slaytta = adimTuru === 'slayt'
  const susmaYeri = `amfi_sessiz_${oturum}`
  const [sustu, setSustu] = useState<number | null>(() => Number(oku(susmaYeri)) || null)
  const sus = () => {
    const an = Date.now()
    sakla(susmaYeri, String(an))
    setSustu(an)
  }
  const sessiz = sessizDakika({ sessizSn, adimTuru, engel, sustu, simdi: Date.now() })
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
      {sessiz !== null && (
        <p className="flex items-center justify-between gap-3 text-sm text-amber-200" data-denetim="sessizlik">
          <span>{sessiz} dakikadır sınıftan ses yok</span>
          <button className="py-2 text-xs underline text-slate-300" onClick={sus}>
            Şimdi değil
          </button>
        </p>
      )}
      {slaytta ? (
        <button className="ikincil-buton w-full !py-3 font-bold" onClick={() => {
            if (sessiz !== null) sus()
            void gonder({ tur: 'kahoot', paket: DURAK_ISTEGI, mod: '' })
          }}>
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
