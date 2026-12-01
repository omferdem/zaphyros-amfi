import { useEffect, useState } from 'react'

const SURE = 1200

/** Doğru bilen öğrenciye atış ekranı açılmadan hemen önce kısa bilgi. Sunucudaki süre bu andan sonra başlar. */
export default function HakAni({ goster, hamle, children }: { goster: boolean; hamle: boolean; children: React.ReactNode }) {
  const [bekliyor, setBekliyor] = useState(goster)
  useEffect(() => {
    if (!bekliyor) return
    const t = setTimeout(() => setBekliyor(false), SURE)
    return () => clearTimeout(t)
  }, [bekliyor])
  if (bekliyor)
    return (
      <p className="glass-panel p-4 text-center font-display font-extrabold text-xl text-ze-lime animate-pop" role="status" data-denetim="hak-ani">
        🎯 Doğru bildin: 1 {hamle ? 'hamle' : 'atış'} kazandın
      </p>
    )
  return <>{children}</>
}
