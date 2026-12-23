/** Akış düzenlemede tahmini ders sonu: yalnız bilgi verir, sırayı etkilemez. */
export default function DersSonuCizgisi({ no, cikisEkle, geriAl, mesgul }: { no: number; /** Dersin sonunda soru yoksa ve akışta kopyalanacak soru varsa */ cikisEkle?: () => void; /** Buraya az önce soru kopyalandıysa */ geriAl?: () => void; mesgul: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1 text-xs text-turkuaz" data-denetim="ders-sonu">
      <span className="h-px flex-1 min-w-6 bg-turkuaz/40" aria-hidden />
      <span title="Son derslerinde ilerlediğin adım sayısına göre tahmin">{no}. ders burada biter</span>
      {geriAl ? (
        <button className="ikincil-buton !py-1 text-xs" disabled={mesgul} onClick={geriAl}>
          ↶ Çıkış sorusunu geri al
        </button>
      ) : (
        cikisEkle && (
          <button className="ikincil-buton !py-1 text-xs" disabled={mesgul} onClick={cikisEkle}>
            Çıkış sorusunu buraya al
          </button>
        )
      )}
      <span className="hidden sm:block h-px flex-1 min-w-6 bg-turkuaz/40" aria-hidden />
    </li>
  )
}
