/** Canlı provayı yeni sekmede açar; süren ders ve perde olduğu gibi kalır */
export default function DeneDugmesi({ oyun, className = '' }: { oyun: string; className?: string }) {
  return (
    <button
      type="button"
      className={`ikincil-buton !py-1.5 text-sm whitespace-nowrap ${className}`}
      data-denetim="dene"
      title="Gerçek perde ve öğrenci telefonuyla, gizli prova dersinde dene"
      onClick={() => window.open(`${window.location.pathname}#/prova?oyun=${oyun}`, '_blank')}
    >
      🧪 Dene
    </button>
  )
}
