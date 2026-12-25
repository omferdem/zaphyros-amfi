/**
 * Sahne araç çubuğu ekrana sığmazsa etiketleri kademeli gizler: 1 çizim araçları, 2 oyun düğmeleri, 3 sayaç ve dolgu,
 * 4 telefonda bütün yazılar (yalnız simge).
 * Sabit genişlik eşiği yetmiyordu: kodla yoklama ya da süre rozeti açılınca "Bitir" düğmesi ekran dışında kalıyordu.
 * Ref olarak verilir; boyut ve içerik değiştikçe yeniden ölçer (öznitelik değişimini izlemediği için döngüye girmez).
 */
export function aracCubuguSigdir(el: HTMLDivElement | null) {
  if (!el) return
  const dar = () => {
    const secici = el.querySelector('select')
    return el.scrollWidth > el.clientWidth || (!!secici && secici.getBoundingClientRect().width < 90)
  }
  const olc = () => {
    el.dataset.sikisik = '0'
    for (const kademe of ['1', '2', '3', '4']) {
      if (!dar()) return
      el.dataset.sikisik = kademe
    }
  }
  const boyut = new ResizeObserver(olc)
  boyut.observe(el)
  const icerik = new MutationObserver(olc)
  icerik.observe(el, { childList: true, subtree: true, characterData: true })
  olc()
  return () => {
    boyut.disconnect()
    icerik.disconnect()
  }
}
