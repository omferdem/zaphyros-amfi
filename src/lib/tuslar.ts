// Sahnede ileri / geri tuşları (klavye ve sunum kumandası: kumandalar PageDown/PageUp ya da ok tuşu gönderir).

export interface TusOlayi {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  target?: unknown
}

/** Yazı yazılan bir alanda mıyız? Onay kutusu ve kaydırıcı sayılmaz: tıklandıktan sonra kumanda çalışmaya devam etmeli. */
export function yazidaMi(hedef: unknown): boolean {
  const h = hedef as { tagName?: string; type?: string; isContentEditable?: boolean } | null | undefined
  if (!h) return false
  if (h.isContentEditable || h.tagName === 'TEXTAREA') return true
  return h.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'submit'].includes(h.type ?? 'text')
}

export function adimTusu(e: TusOlayi): 'ileri' | 'geri' | null {
  if (e.ctrlKey || e.metaKey || e.altKey || yazidaMi(e.target)) return null
  if (['ArrowRight', 'PageDown', ' ', 'ArrowDown'].includes(e.key)) return 'ileri'
  if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)) return 'geri'
  return null
}
