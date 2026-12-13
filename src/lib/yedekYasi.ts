/** Kaç gün önce yedek alındığı ("hiç" ise null). */
export function yedekYasi(kayit: string | null, simdi = Date.now()): number | null {
  const t = kayit ? Date.parse(kayit) : NaN
  return Number.isFinite(t) ? Math.floor((simdi - t) / 86400000) : null
}
