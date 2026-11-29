import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cihazKimligi } from '../lib/cihaz'

const SURE_SN = 20

/**
 * Öğrenci telefonunda "Hâlâ buradayım" penceresi: hoca açınca 20 saniye görünür. Basmayanın yoklaması değişmez.
 * `istek` her yeni pencerede değişen bir sayıdır (yayın geldiği an).
 */
export function BuradayimPenceresi({ oturum, istek }: { oturum: string; istek: number }) {
  const [kalan, setKalan] = useState(SURE_SN)
  const [sonuc, setSonuc] = useState<string | null>(null)
  const [acik, setAcik] = useState(true)
  const [mesgul, setMesgul] = useState(false)

  useEffect(() => {
    setKalan(SURE_SN)
    setSonuc(null)
    setAcik(true)
    const bitis = istek + SURE_SN * 1000
    const t = setInterval(() => {
      const k = Math.max(0, Math.ceil((bitis - Date.now()) / 1000))
      setKalan(k)
      if (k === 0) {
        clearInterval(t)
        setTimeout(() => setAcik(false), 2500)
      }
    }, 250)
    return () => clearInterval(t)
  }, [istek])

  async function bas() {
    setMesgul(true)
    const { data, error } = await supabase.rpc('buradayim', { p_session: oturum, p_cihaz: cihazKimligi() })
    setMesgul(false)
    const s = (data ?? {}) as { durum?: string; hata?: string }
    if (s.durum) {
      setSonuc('✓ Doğrulandın, teşekkürler.')
      setTimeout(() => setAcik(false), 2500)
    } else setSonuc(error ? 'Gönderilemedi, tekrar dene.' : s.hata === 'sure_doldu' ? 'Süre doldu.' : s.hata === 'yoklama_yok' ? 'Bu telefondan yoklama kaydı yok.' : 'Gönderilemedi.')
  }

  if (!acik) return null
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur flex items-center justify-center p-6" role="dialog" aria-label="Hâlâ burada mısın?">
      <div className="cam-panel rounded-3xl p-6 w-full max-w-sm text-center space-y-4">
        <p className="text-2xl font-extrabold">Hâlâ burada mısın?</p>
        <button className="parlak-buton w-full rounded-2xl py-5 text-2xl font-extrabold disabled:opacity-50" disabled={mesgul || kalan === 0 || !!sonuc?.startsWith('✓')} onClick={bas}>
          🙋 Buradayım
        </button>
        <p className="text-sm text-slate-300 tabular-nums">{kalan > 0 ? `${kalan} sn` : 'Süre doldu'}</p>
        {sonuc && <p className="text-sm font-bold">{sonuc}</p>}
        <p className="text-xs text-slate-400">Basmazsan yoklaman silinmez; yalnızca ders ortası doğrulaması boş kalır.</p>
      </div>
    </div>
  )
}

/** Hoca perdesinde: pencereyi açar, öğrencilere duyurur ve doğrulayan sayısını gösterir. */
export function BuradayimDugmesi({ oturum, yoklamaSayisi }: { oturum: string; yoklamaSayisi: number }) {
  const [durum, setDurum] = useState<string | null>(null)
  const [acik, setAcik] = useState(false)
  const zamanlayici = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(
    () => () => {
      if (zamanlayici.current) clearInterval(zamanlayici.current)
    },
    [],
  )

  async function iste() {
    setAcik(true)
    setDurum('Gönderiliyor…')
    const basladi = new Date(Date.now() - 3000).toISOString()
    const { data, error } = await supabase.rpc('burada_ac', { p_session: oturum })
    if (error || !(data as { durum?: string } | null)?.durum) {
      setDurum('Açılamadı, tekrar dene.')
      setAcik(false)
      return
    }
    const kanal = supabase.channel(`oturum:${oturum}`)
    await kanal.httpSend('burada', {}).catch(() => {})
    await supabase.removeChannel(kanal)
    const bitis = Date.now() + 27000
    if (zamanlayici.current) clearInterval(zamanlayici.current)
    const say = async () => {
      const { count } = await supabase.from('attendance').select('student_id', { count: 'exact', head: true }).eq('session_id', oturum).gte('ara_dogrulama', basladi)
      const bitti = Date.now() > bitis
      setDurum(`${count ?? 0} / ${yoklamaSayisi} doğruladı${bitti ? '' : ' (süre işliyor)'}`)
      if (bitti && zamanlayici.current) {
        clearInterval(zamanlayici.current)
        setAcik(false)
      }
    }
    zamanlayici.current = setInterval(() => void say(), 3000)
    void say()
  }

  return (
    <>
      <button className="ikincil-buton text-left" onClick={iste} disabled={acik || yoklamaSayisi === 0} title="Yoklaması olan öğrencilerin telefonunda 20 saniyelik bir doğrulama penceresi açar; basmayanın yoklaması silinmez">
        🙋 “Hâlâ buradayım” iste (20 sn)
      </button>
      {durum && <p className="px-1 text-xs text-emerald-300">{durum}</p>}
    </>
  )
}
