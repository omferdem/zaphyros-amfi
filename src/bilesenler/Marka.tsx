import { useLocation } from 'react-router-dom'

/**
 * Altın sarısı, tıklanmayan "zaphyros" yazısı. Geniş ekranda sol altta sabit durur. Dar ekranda sayfanın en altındaki boşluğa
 * yazılır: sabit dursa kaydırırken düğmelerin üstüne binerdi. Sahnenin dar görünümünde boşluk olmadığı için yazılmaz.
 */
export default function Marka() {
  const sahne = useLocation().pathname.startsWith('/sahne')
  return (
    <div
      aria-hidden
      data-denetim="marka"
      className={`pointer-events-none select-none -mt-4 h-4 px-3 leading-4 sm:fixed sm:bottom-2 sm:left-3 sm:z-10 sm:mt-0 sm:h-auto sm:px-0 sm:leading-normal ${sahne ? 'max-sm:hidden' : ''}`}
    >
      <span className="marka-yazi text-[10px] sm:text-xs">zaphyros</span>
    </div>
  )
}
