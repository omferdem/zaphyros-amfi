import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Ogrenci } from '../lib/tipler'

interface Deneme {
  cihaz_id: string
  numara: string
  zaman: string
}

/**
 * "Kim kayıp?": sınıf listesinde olmayan numarayla giriş deneyenler. Hoca doğru öğrenciyi seçince o öğrenci elle "Var"
 * yazılır ve deneme listeden kalkar. Deneme yoksa hiçbir şey görünmez.
 */
export default function KayipDenemeleri({ oturum, ogrenciler, varOlanlar, degisti }: { oturum: string; ogrenciler: Ogrenci[]; /** Yoklaması olan öğrenci kimlikleri */ varOlanlar: Set<string>; degisti: () => void }) {
  const [liste, setListe] = useState<Deneme[]>([])
  const [hata, setHata] = useState<string | null>(null)
  const yukle = useCallback(async () => {
    const { data } = await supabase.from('giris_denemeleri').select('cihaz_id, numara, zaman').eq('session_id', oturum).order('zaman', { ascending: false })
    if (data) setListe(data as Deneme[])
  }, [oturum])
  // Listedeki numarayla başka telefondan gelenler burada değil, derste "Serbest bırak" olarak görünür
  const kayitli = new Set(ogrenciler.map((o) => o.ogrenci_no.toUpperCase()))
  const yabanci = liste.filter((d) => !kayitli.has(d.numara.toUpperCase()))
  useEffect(() => {
    void yukle()
    const t = setInterval(() => void yukle(), 6000)
    return () => clearInterval(t)
  }, [yukle])

  async function kaldir(cihaz: string) {
    await supabase.from('giris_denemeleri').delete().eq('session_id', oturum).eq('cihaz_id', cihaz)
    await yukle()
  }
  async function eslestir(d: Deneme, ogrenci: string) {
    setHata(null)
    const { error } = await supabase.from('attendance').insert({ session_id: oturum, student_id: ogrenci, yontem: 'elle' })
    if (error) return setHata('Yoklamaya eklenemedi.')
    await kaldir(d.cihaz_id)
    degisti()
  }

  if (yabanci.length === 0) return null
  const yoklar = ogrenciler.filter((o) => !varOlanlar.has(o.id))
  return (
    <section className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-4 space-y-2" data-denetim="kayip">
      <h2 className="font-bold text-amber-100">Kim kayıp? Listede olmayan numarayla deneyenler ({yabanci.length})</h2>
      {yabanci.map((d) => (
        <div key={d.cihaz_id} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-mono font-bold">{d.numara}</span>
          <span className="text-xs text-slate-400">{new Date(d.zaman).toLocaleTimeString('tr-TR')}</span>
          <select className="giris-kutusu !w-auto !py-1 text-sm" defaultValue="" aria-label={`${d.numara} numarasını eşleştir`} onChange={(e) => e.target.value && void eslestir(d, e.target.value)}>
            <option value="">Bu aslında kim? Seçince “Var” yazılır</option>
            {yoklar.map((o) => (
              <option key={o.id} value={o.id}>
                {o.ogrenci_no} · {o.ad_soyad}
              </option>
            ))}
          </select>
          <button className="ikincil-buton !py-1 text-xs" onClick={() => void kaldir(d.cihaz_id)}>
            Yoksay
          </button>
        </div>
      ))}
      {hata && <p className="text-sm text-rose-300">{hata}</p>}
    </section>
  )
}
