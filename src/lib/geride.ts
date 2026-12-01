// Soru süresinin yarısında cevap sayısı çevrimiçi telefonların yüzde 60'ının altındaysa bazı telefonlar soruyu almamış
// olabilir: hoca uyarılır ve tek dokunuşla soruyu yeniden yayınlar. Telefon başına alındı yayını yoktur.
export const GERIDE_ORANI = 0.6
/** Bu sayıdan az telefon varken uyarı çıkmaz (birkaç kişinin düşünmesi uyarı sayılmasın) */
export const EN_AZ_TELEFON = 5

export function geridekiVar(cevap: number, cevrimici: number, kalanMs: number | null, sureSn: number): boolean {
  return kalanMs !== null && kalanMs > 0 && kalanMs <= sureSn * 500 && cevrimici >= EN_AZ_TELEFON && cevap < cevrimici * GERIDE_ORANI
}

/** Telefon: yeniden yayında, bu soruyu açık olarak zaten gösteriyorsa sunucuya yeniden sormaz */
export function yenidenSorulsunMu(yenile: unknown, gosterilen: { id?: string; soru_durum?: string | null } | null | undefined): boolean {
  return !gosterilen || gosterilen.id !== yenile || gosterilen.soru_durum !== 'acik'
}
