// Şube sıralaması (saf fonksiyon; test edilebilsin diye Supabase'ten ayrı dosyada).

/** Şube sırası: elle verilen sıra önce (küçük önde), sonra ad doğal sırayla (A, B, 1, 2, 10). */
export function subeSirala<T extends { ad?: string; sube: string | null; sira?: number | null }>(liste: T[]): T[] {
  const kiyas = (a: T, b: T) =>
    (a.ad ?? '').localeCompare(b.ad ?? '', 'tr') ||
    (a.sira ?? 1e9) - (b.sira ?? 1e9) ||
    (a.sube ?? '').localeCompare(b.sube ?? '', 'tr', { numeric: true })
  return [...liste].sort(kiyas)
}
