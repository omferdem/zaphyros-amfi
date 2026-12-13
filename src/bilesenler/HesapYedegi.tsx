import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { subeleriYedekle, yedegiIndir } from '../lib/subeYedegi'
import { oku, sakla } from '../lib/cihaz'
import { yedekYasi } from '../lib/yedekYasi'

const ANAHTAR = 'zapedu_hesap_yedegi'

/** Hesaptaki bütün dönem ve şubelerin (öğrenci listesi ve yoklamalar) tek dosyalık yedeği; son yedek tarihi hatırlatılır. */
export default function HesapYedegi() {
  const [mesgul, setMesgul] = useState(false)
  const [mesaj, setMesaj] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [son, setSon] = useState<string | null>(() => oku(ANAHTAR))
  const yas = yedekYasi(son)

  async function al() {
    setMesgul(true)
    setHata(null)
    setMesaj(null)
    try {
      const { data, error } = await supabase.from('courses').select('id')
      if (error) throw error
      const idler = ((data ?? []) as { id: string }[]).map((d) => d.id)
      if (idler.length === 0) {
        setMesaj('Yedeklenecek şube yok.')
        return
      }
      const yedek = await subeleriYedekle(idler)
      yedegiIndir(yedek, 'tum-subeler')
      const simdi = new Date().toISOString()
      sakla(ANAHTAR, simdi)
      setSon(simdi)
      setMesaj(`${yedek.subeler.length} şubenin yedeği indirildi. Dosyayı OneDrive gibi güvenli bir yere kopyala.`)
    } catch {
      setHata('Yedek alınamadı. Bağlantını kontrol edip tekrar dene.')
    } finally {
      setMesgul(false)
    }
  }

  return (
    <section className="cam-panel rounded-2xl p-5 space-y-2" data-denetim="hesap-yedegi">
      <h2 className="font-bold">Hesap yedeği</h2>
      <p className="text-sm text-slate-400">
        Bütün dönem ve şubelerinin öğrenci listesi ile yoklama kayıtları tek dosyada iner. Geri yüklemek için "Şube yedeğini geri yükle" kullanılır.
        {yas === null ? ' Bu tarayıcıda henüz yedek alınmadı.' : ` Son yedek ${yas === 0 ? 'bugün' : `${yas} gün önce`} alındı.`}
      </p>
      {yas !== null && yas > 30 && <p className="text-sm text-amber-200">Son yedeğin 30 günden eski; dönem sonu gelmeden yenisini al.</p>}
      <button className="ikincil-buton" disabled={mesgul} onClick={al}>
        {mesgul ? 'Hazırlanıyor…' : 'Bütün şubelerin yedeğini indir'}
      </button>
      {mesaj && <p className="text-sm text-emerald-300">{mesaj}</p>}
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
    </section>
  )
}
