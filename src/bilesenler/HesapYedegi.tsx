import { useEffect, useState } from 'react'
import { hesapYedegiAl, sonYedek } from '../lib/hesapYedegi'
import { oku, sakla } from '../lib/cihaz'
import { yedekHatirlat, yedekYasi } from '../lib/yedekYasi'

const ERTELEME = 'zapedu_yedek_sonra'

function useYedek() {
  const [mesgul, setMesgul] = useState(false)
  const [mesaj, setMesaj] = useState<string | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  // undefined: daha okunmadı
  const [son, setSon] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let iptal = false
    sonYedek()
      .then((s) => !iptal && setSon(s))
      .catch(() => {})
    return () => {
      iptal = true
    }
  }, [])

  async function al() {
    setMesgul(true)
    setHata(null)
    setMesaj(null)
    try {
      const n = await hesapYedegiAl()
      if (n > 0) setSon(new Date().toISOString())
      setMesaj(n === 0 ? 'Yedeklenecek şube yok.' : `${n} şubenin yedeği indirildi. Dosyayı OneDrive gibi güvenli bir yere kopyala.`)
    } catch {
      setHata('Yedek alınamadı. Bağlantını kontrol edip tekrar dene.')
    } finally {
      setMesgul(false)
    }
  }
  return { mesgul, mesaj, hata, son, al }
}

/** Hesaptaki bütün dönem ve şubelerin (öğrenci listesi ve yoklamalar) tek dosyalık yedeği. */
export default function HesapYedegi() {
  const { mesgul, mesaj, hata, son, al } = useYedek()
  const yas = yedekYasi(son ?? null)
  return (
    <section className="cam-panel rounded-2xl p-5 space-y-2" data-denetim="hesap-yedegi">
      <h2 className="font-bold">Hesap yedeği</h2>
      <p className="text-sm text-slate-400">
        Bütün dönem ve şubelerinin öğrenci listesi ile yoklama kayıtları tek dosyada iner. Geri yüklemek için "Şube yedeğini geri yükle" kullanılır.
        {son === undefined ? '' : yas === null ? ' Henüz yedek alınmadı.' : ` Son yedek ${yas === 0 ? 'bugün' : `${yas} gün önce`} alındı.`}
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

/** Ana sayfada tek satır: yedek 30 günü geçtiyse ya da hiç alınmadıysa. "Sonra" bir hafta susturur. */
export function YedekHatirlatma({ kayitVar }: { kayitVar: boolean }) {
  const { mesgul, mesaj, hata, son, al } = useYedek()
  const [ertelendi, setErtelendi] = useState(() => oku(ERTELEME))
  if (son === undefined) return null
  if (!mesaj && !hata && !yedekHatirlat({ son, ertelendi, kayitVar })) return null
  const yas = yedekYasi(son)
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300 bg-white/5 rounded-xl px-3 py-2" data-denetim="yedek-hatirlatma">
      {mesaj ? (
        <span className="text-emerald-300">{mesaj}</span>
      ) : (
        <>
          <span>{yas === null ? 'Yoklama kayıtlarının yedeği henüz alınmadı.' : `Son yedek ${yas} gün önce alındı.`}</span>
          <button className="ikincil-buton !py-1 text-xs" disabled={mesgul} onClick={al}>
            {mesgul ? 'Hazırlanıyor…' : 'Yedeği indir'}
          </button>
          <button
            className="text-xs underline text-slate-400 hover:text-white"
            onClick={() => {
              const simdi = new Date().toISOString()
              sakla(ERTELEME, simdi)
              setErtelendi(simdi)
            }}
          >
            Sonra
          </button>
          {hata && <span className="text-rose-300">{hata}</span>}
        </>
      )}
    </div>
  )
}
