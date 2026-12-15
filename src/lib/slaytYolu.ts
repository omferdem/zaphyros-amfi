// Slayt görseli depo yolu: "<içerik id>/<sunum id>/<sayfa no>". Telefon, perdedeki slaytı gösterirken bir sonraki sayfayı da önceden indirir
// (yalnız tek ileri slayt; tüm sunum değil). Veritabanı da yalnız perdedeki ve sonraki sayfanın okunmasına izin verir (0091).

/** Aynı sunumun sonraki sayfasının yolu; son sayfada ya da yol biçimsizse null. */
export function sonrakiSlaytYolu(yol: string | null | undefined, sayfaNo: number | null | undefined, sayfaSayisi: number | null | undefined): string | null {
  if (!yol || !sayfaNo || !sayfaSayisi || sayfaNo >= sayfaSayisi) return null
  const parcalar = yol.split('/')
  if (parcalar.length !== 3 || parcalar[2] !== String(sayfaNo)) return null
  return `${parcalar[0]}/${parcalar[1]}/${sayfaNo + 1}`
}

/** Telefonda slayt nasıl gösterilir: yazı yoksa veri tasarrufunda bile resim iner. */
export function slaytGosterimi(girdi: { gorselVar: boolean; yaziVar: boolean; tasarruf: boolean }): { resim: boolean; yaziNotu: boolean } {
  const resim = girdi.gorselVar && (!girdi.tasarruf || !girdi.yaziVar)
  return { resim, yaziNotu: girdi.gorselVar && girdi.tasarruf && !girdi.yaziVar }
}

/** Sunumun hiçbir sayfasında seçilebilir yazı yoksa (sayfalar resim olarak dışa aktarılmış PDF): öğrenci telefonda resmi görür. */
export function sunumYazisiz(metinler: readonly string[] | null | undefined): boolean {
  return !!metinler && metinler.length > 0 && metinler.every((m) => !(m ?? '').trim())
}
