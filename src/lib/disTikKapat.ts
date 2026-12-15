// Açılır menü (<details>) davranışı: menü dışına tıklayınca, Esc'ye basınca ve menü içinde bir düğmeye ya da bağlantıya
// tıklayınca kapanır. Birden çok değişiklik gereken öğeler `data-menu-acik` taşıyan bir kabın içine konursa menü açık kalır.
import { useEffect } from 'react'

/** Menü içi tıklama menüyü kapatmalı mı? (saf; hedefin yakın atalarına bakar) */
export interface DugumBenzeri {
  closest(secici: string): unknown
}
export function icTiklamaKapatir<T extends DugumBenzeri>(hedef: T | null, menu: { contains(d: never): boolean }): boolean {
  if (!hedef || !(menu.contains.call(menu, hedef as never))) return false
  if (hedef.closest('summary')) return false
  if (hedef.closest('[data-menu-acik]')) return false
  return !!hedef.closest('button, a, [role="menuitem"]')
}

/** `kapatSinyali` değişince (sahne adımı, oyun, final) menü de kendiliğinden kapanır. */
/** `menu`: <details> öğesi (ref geri çağrısıyla state'e alınır; menü sonradan, yükleme bitince çizilse de dinleyici kurulur). */
export function useDisTikKapat(menu: HTMLDetailsElement | null, kapatSinyali?: unknown) {
  useEffect(() => {
    if (!menu) return
    const kapat = () => {
      if (menu.open) menu.open = false
    }
    const disariTik = (e: PointerEvent) => {
      if (menu.open && e.target instanceof Node && !menu.contains(e.target)) kapat()
    }
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu.open) kapat()
    }
    const icTik = (e: MouseEvent) => {
      if (e.target instanceof Element && icTiklamaKapatir(e.target, menu)) kapat()
    }
    document.addEventListener('pointerdown', disariTik, true)
    document.addEventListener('keydown', tus)
    menu.addEventListener('click', icTik)
    return () => {
      document.removeEventListener('pointerdown', disariTik, true)
      document.removeEventListener('keydown', tus)
      menu.removeEventListener('click', icTik)
    }
  }, [menu])
  useEffect(() => {
    if (menu?.open) menu.open = false
  }, [menu, kapatSinyali])
}
