/** Kaç gün önce yedek alındığı ("hiç" ise null). */
export function yedekYasi(kayit: string | null, simdi = Date.now()): number | null {
  const t = kayit ? Date.parse(kayit) : NaN
  return Number.isFinite(t) ? Math.floor((simdi - t) / 86400000) : null
}

/** İki tarihten geçerli ve yeni olanı */
export function yeniOlan(a: string | null, b: string | null): string | null {
  const gecerli = [a, b].filter((x): x is string => !!x && Number.isFinite(Date.parse(x)))
  return gecerli.sort((x, y) => Date.parse(y) - Date.parse(x))[0] ?? null
}

/** Ana sayfadaki hatırlatma: yoklama kaydı varken yedek hiç alınmadıysa ya da 30 günü geçtiyse; "sonra" denince bir hafta susar. */
export function yedekHatirlat({ son, ertelendi, kayitVar, simdi = Date.now() }: { son: string | null; ertelendi: string | null; kayitVar: boolean; simdi?: number }): boolean {
  if (!kayitVar) return false
  const erteleme = yedekYasi(ertelendi, simdi)
  if (erteleme !== null && erteleme < 7) return false
  const yas = yedekYasi(son, simdi)
  return yas === null || yas > 30
}
