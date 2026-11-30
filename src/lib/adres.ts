// Katılım adresi ve karekodlar için sitenin kök adresi. Kurulum adresi koda gömülmez; açık olan sayfadan çıkarılır,
// sonundaki "index.html" atılır (site /index.html ile açılsa da perdede ve karekodda temiz adres görünür).

const kokYol = (yol: string) => yol.replace(/index\.html$/, '')

/** Sitenin kök adresi (HashRouter olduğu için sayfa yolları # işaretinden sonra gelir). */
export function kokAdres(konum: Pick<Location, 'origin' | 'pathname'> = window.location): string {
  return konum.origin + kokYol(konum.pathname)
}

/** Öğrencinin perdede okuyup yazacağı kısa adres, ör. zapedu.app */
export function kisaAdres(konum: Pick<Location, 'host' | 'pathname'> = window.location): string {
  return (konum.host + kokYol(konum.pathname)).replace(/\/$/, '')
}
