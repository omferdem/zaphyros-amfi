import { useCallback, useLayoutEffect, useRef } from 'react'

/** Küçültmenin alt sınırı (px) */
const EN_KUCUK = 10

/**
 * Metni kutusuna sığdırır: sınıfın verdiği yazı boyuyla başlar, taşıyorsa sığana kadar küçültür. Kutunun yüksekliği
 * dışarıdan sınırlı olmalıdır (ör. max-h-full). Ekran ya da metin değişince yeniden ölçülür.
 */
export default function SiganMetin({ etiket: Etiket = 'span', className = '', children }: { etiket?: 'span' | 'h1'; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement | null>(null)
  const bagla = useCallback((e: HTMLElement | null) => {
    ref.current = e
  }, [])
  const sigdir = useCallback(() => {
    const e = ref.current
    if (!e) return
    e.style.fontSize = ''
    let boy = parseFloat(getComputedStyle(e).fontSize)
    while (boy > EN_KUCUK && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) {
      boy -= 1
      e.style.fontSize = `${boy}px`
    }
  }, [])
  useLayoutEffect(sigdir)
  useLayoutEffect(() => {
    const kutu = ref.current?.parentElement
    if (!kutu) return
    const gozcu = new ResizeObserver(sigdir)
    gozcu.observe(kutu)
    // Yazı tipi sonradan yüklenirse ölçü değişir
    void document.fonts?.ready.then(sigdir)
    return () => gozcu.disconnect()
  }, [sigdir])
  return (
    <Etiket ref={bagla} className={`break-words ${className}`} data-sigan="">
      {children}
    </Etiket>
  )
}
