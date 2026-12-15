// Enerji çubuğunun saf hesabı: değer sınırlanır, renk yeşilden kırmızıya akar (hsl 0..120).
export function enerjiYuzdesi(enerji: number): number {
  if (!Number.isFinite(enerji)) return 0
  return Math.round(Math.max(0, Math.min(100, enerji)))
}

export function enerjiRengi(enerji: number): string {
  return `hsl(${Math.round(enerjiYuzdesi(enerji) * 1.2)}, 80%, 50%)`
}
