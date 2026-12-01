/** Canlı provayı yeni sekmede açar; süren ders ve perde olduğu gibi kalır */
export default function DeneDugmesi({ oyun, akisId, adimId, className = '' }: { oyun?: string; akisId?: string; adimId?: string; className?: string }) {
  const sorgu = oyun ? `oyun=${oyun}` : `akis=${akisId}&adim=${adimId}`
  return (
    <button
      type="button"
      className={`ikincil-buton !py-1.5 text-sm whitespace-nowrap ${className}`}
      data-denetim="dene"
      title="Gerçek perde ve öğrenci telefonuyla, gizli prova dersinde dene"
      onClick={() => window.open(`${window.location.pathname}#/prova?${sorgu}`, '_blank')}
    >
      🧪 {oyun ? 'Dene' : 'Bu adımı dene'}
    </button>
  )
}
