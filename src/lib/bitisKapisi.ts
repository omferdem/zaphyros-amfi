// Oyun bitişinin tek kapısı: aynı oyunun finali ne kadar çok haber gelirse gelsin yalnız bir kez açılır.
// Haber birkaç yerden gelir (son soru, erken bitiş, süre, yeniden render). Hoca "Derse dön" dediği anda bekleyen
// zamanlayıcı iptal edilir; sayfa yenilense ya da bitti bilgisi dalgalansa da aynı oyun için final tekrar açılmaz.

type Depo = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const FINAL_GECIKMESI_MS = 9000

export class BitisKapisi {
  private zamanlayici: ReturnType<typeof setTimeout> | undefined
  private donuyor = false

  private depo: Depo
  private ac: () => void
  private gecikmeMs: number

  constructor(depo: Depo, ac: () => void, gecikmeMs = FINAL_GECIKMESI_MS) {
    this.depo = depo
    this.ac = ac
    this.gecikmeMs = gecikmeMs
  }

  private goruldu(anahtar: string): boolean {
    try {
      return this.depo.getItem(`${anahtar}_acildi`) === '1'
    } catch {
      return false
    }
  }

  private acildiYaz(anahtar: string) {
    try {
      this.depo.setItem(`${anahtar}_acildi`, '1')
      this.depo.setItem(anahtar, '1')
    } catch {
      /* depolama kapalıysa yalnız bu sayfada geçerli kalır */
    }
  }

  /** Oyun bitti haberi: gecikmeyle (skor görünsün) bir kez açar. Bekleyen varsa yenisi onu uzatmaz. */
  bildir(anahtar: string | null, gecikmeMs = this.gecikmeMs): void {
    if (!anahtar || this.donuyor || this.goruldu(anahtar) || this.zamanlayici) return
    this.zamanlayici = setTimeout(() => {
      this.zamanlayici = undefined
      this.hemenAc(anahtar)
    }, gecikmeMs)
  }

  /** Bekleme olmadan açar (son soru bittiğinde); yine de aynı oyun için en çok bir kez */
  hemenAc(anahtar: string | null): void {
    if (!anahtar || this.donuyor || this.goruldu(anahtar)) return
    clearTimeout(this.zamanlayici)
    this.zamanlayici = undefined
    this.acildiYaz(anahtar)
    this.ac()
  }

  /** Hoca "Derse dön" dedi: bekleyen açılış iptal olur ve yeni oyun başlayana kadar bir şey açılmaz */
  don(): void {
    this.donuyor = true
    clearTimeout(this.zamanlayici)
    this.zamanlayici = undefined
  }

  /** Yeni bir oyun başladı */
  yeniOyun(): void {
    this.donuyor = false
    clearTimeout(this.zamanlayici)
    this.zamanlayici = undefined
  }

  /** Final açıkken yenilenen sayfada podyumun geri gelmesi gerekiyor mu? Hoca kapattıysa gelmez. */
  acikMi(anahtar: string | null): boolean {
    if (!anahtar) return false
    try {
      return this.depo.getItem(anahtar) === '1'
    } catch {
      return false
    }
  }

  /** Hoca podyumu kapattı: yenilemede geri gelmez ve aynı oyun için yeniden açılmaz */
  kapandi(anahtar: string | null): void {
    clearTimeout(this.zamanlayici)
    this.zamanlayici = undefined
    if (!anahtar) return
    try {
      this.depo.removeItem(anahtar)
      this.depo.setItem(`${anahtar}_acildi`, '1')
    } catch {
      /* önemsiz */
    }
  }

  temizle(): void {
    clearTimeout(this.zamanlayici)
    this.zamanlayici = undefined
  }
}
