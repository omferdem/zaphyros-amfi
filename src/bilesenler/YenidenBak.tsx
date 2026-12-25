import { useState } from 'react'

/** Bilgisayarı yeniden arar; bulunamazsa basıldığı ve sonucun değişmediği düğmede yazar */
export default function YenidenBak({ ara, sinif }: { ara: () => Promise<unknown>; sinif: string }) {
  const [durum, setDurum] = useState<'bos' | 'bakiliyor' | 'yok'>('bos')
  return (
    <button
      type="button"
      className={sinif}
      disabled={durum === 'bakiliyor'}
      onClick={() => {
        setDurum('bakiliyor')
        void ara().then((k) => setDurum(k ? 'bos' : 'yok'))
      }}
    >
      {durum === 'bakiliyor' ? 'Bakılıyor…' : durum === 'yok' ? 'Bulunamadı, yeniden bak' : 'Yeniden bak'}
    </button>
  )
}
