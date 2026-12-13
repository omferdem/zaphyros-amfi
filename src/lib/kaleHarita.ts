// Kale Kuşatması: her takımın kendi kalesi (dış sur + iç kale) ve kuşatma ordusu vardır.
// Takım doğru cevap verdikçe ordusu önce rakip sur önüne yürüyüp mancınık kampını kurar, ardından mancınıklarla
// rakibin dış surunu yıkıp iç kalesini kuşatır. Savunan takım da doğru bildikçe kalkan açarak hasarı azaltır.
// Hesap üye başına doğru oranıyla yapılır; kalabalık takım avantajlı olmaz. Saf fonksiyonlar, birim testli.

import { KALE_TAM, SUR_TAM, TOPLAM_DAYANIKLILIK, kaleBittiMi, kaleCanlari } from './kaleKusatma'
export { KALE_TAM, SUR_TAM, TOPLAM_DAYANIKLILIK }

export interface KaleOyuncusu {
  ad: string
  /** 1'den başlar */
  takim: number
  /** 1 doğru, 0 yanlış, -1 cevapsız, null açılmamış */
  sonuc: (1 | 0 | -1 | null)[]
}

export type KusatmaAsamasi = 'yuruyor' | 'kusatiyor' | 'dustu'

export interface KaleDurumKarti {
  takim: number
  uye: number
  /** Dış sur dayanıklılığı (0..50) */
  sur: number
  /** İç kale dayanıklılığı (0..50) */
  icKale: number
  /** Toplam kalan dayanıklılık (sur + icKale, 0..100) */
  kalanCan: number
  /** Kuşatma kampı yürüyüş ilerlemesi (0..hazirlikHedefi) */
  hazirlik: number
  /** Yürüyüş oranı (0..1); 1 olunca mancınık kampı kurulmuştur */
  ilerlemeOrani: number
  kampKuruldu: boolean
  /** Dış sur tamamen yıkıldıysa true */
  gedikAcildi: boolean
  /** Kale tamamen düştüyse true */
  dustu: boolean
  /** Kaleyi düşüren rakip takım (ayaktaysa null) */
  fetheden: number | null
  asama: KusatmaAsamasi
  /** Bu takımın şu an kuşattığı / hedef aldığı rakip kale */
  hedefTakim: number
  /** Oyun boyunca rakip kalelere verdiği toplam hasar */
  verilenHasar: number
  /** Düşürdüğü rakip kale sayısı */
  fetih: number
  /** Son açılan sorudaki doğru oranı (0..1) */
  sonOran: number
  /** Son soruda rakip kaleye vurduğu net hasar */
  sonVurus: number
  /** Son soruda vurduğu rakip takım (atış yoksa null) */
  sonHedef: number | null
  /** Son soruda kendi kalesinin aldığı toplam hasar */
  sonAlinan: number
  /** Son soruda savunma kalkanı açtıysa engellediği oran (0..0.4) */
  sonKalkan: number
  /** Son soruda sur onardıysa miktarı */
  sonOnarim: number
  /** Son soruda düşmüş kalesini direnişle geri aldıysa true */
  kurtardi: boolean
  /** Sıralamadaki yeri (1'den başlar) */
  sira: number
}

export interface KusatmaAtisi {
  saldiran: number
  hedef: number
  hasar: number
  /** Atılan mancınık taşı sayısı (1..3, görsel animasyon için) */
  tasSayisi: number
}

export interface KaleHaritasi {
  kaleler: KaleDurumKarti[]
  /** Güç sırasına göre dizilmiş kaleler */
  siralama: KaleDurumKarti[]
  /** Son soruda gerçekleşen mancınık atışları */
  sonAtislar: KusatmaAtisi[]
  /** Kamp kurmak için gereken yürüyüş adımı */
  hazirlikHedefi: number
  /** Rakip kalelerin tümünü düşürüp sahada tek ayakta kalan fatih takım (yoksa null) */
  kusatan: number | null
  oynanan: number
  toplamSoru: number
  bitti: boolean
  kazanan: number | null
}

/** Mancınık kampını kurmak için gereken adım: kısa oyunlarda 1, normal oyunlarda 2 adım. */
export function kusatmaHazirlikHedefi(toplamSoru: number): number {
  return toplamSoru <= 6 ? 1 : 2
}

/** Soru sayısına göre dengelenmiş taban mancınık hasarı. */
export function tabanMancinikHasari(toplamSoru: number): number {
  const etkiliSoru = Math.max(4, Math.min(12, Math.round(toplamSoru * 0.6)))
  return Math.max(14, Math.round(120 / etkiliSoru))
}

/** Saldıran takımın hedef alacağı ayaktaki en sağlam rakip kaleyi seçer; eşitlikte saat yönündeki ilk rakip seçilir. */
export function hedefKaleSec(
  saldiran: number,
  takimSayisi: number,
  kaleler: { takim: number; sur: number; icKale: number; dustu: boolean }[],
): number {
  const rakipler = kaleler.filter((k) => k.takim !== saldiran && !k.dustu)
  const havuz = rakipler.length > 0 ? rakipler : kaleler.filter((k) => k.takim !== saldiran)
  const daireselUzaklik = (hedef: number) => ((hedef - saldiran + takimSayisi) % takimSayisi) || takimSayisi
  return [...havuz].sort(
    (a, b) => b.sur + b.icKale - (a.sur + a.icKale) || daireselUzaklik(a.takim) - daireselUzaklik(b.takim),
  )[0].takim
}

export function kaleHaritasiHesapla(
  oyuncular: KaleOyuncusu[],
  takimSayisi: number,
  toplamSoru: number,
): KaleHaritasi | null {
  if (takimSayisi < 2 || toplamSoru <= 0) return null

  const hazirlikHedefi = kusatmaHazirlikHedefi(toplamSoru)
  const tabanHasar = tabanMancinikHasari(toplamSoru)

  // Açılmış soru sayısı: en az bir oyuncuda null olmayan son soru
  const oynanan = Math.min(
    toplamSoru,
    oyuncular.reduce((m, o) => Math.max(m, o.sonuc.filter((s) => s !== null && s !== undefined).length), 0),
  )

  const uyeler = new Map<number, KaleOyuncusu[]>()
  for (let t = 1; t <= takimSayisi; t++) {
    uyeler.set(
      t,
      oyuncular.filter((o) => o.takim === t),
    )
  }

  const durum = Array.from({ length: takimSayisi }, (_, i) => {
    const takim = i + 1
    return {
      takim,
      uye: uyeler.get(takim)?.length ?? 0,
      sur: kaleCanlari(toplamSoru).sur,
      icKale: kaleCanlari(toplamSoru).icKale,
      hazirlik: 0,
      dustu: false,
      fetheden: null as number | null,
      verilenHasar: 0,
      fetih: 0,
      sonOran: 0,
      sonVurus: 0,
      sonHedef: null as number | null,
      sonAlinan: 0,
      sonKalkan: 0,
      sonOnarim: 0,
      kurtardi: false,
    }
  })

  const bul = (t: number) => durum[t - 1]
  let sonAtislar: KusatmaAtisi[] = []
  let erkenFatih: number | null = null

  for (let q = 0; q < oynanan; q++) {
    if (erkenFatih !== null) break
    if (!oyuncular.some((o) => o.sonuc[q] !== null && o.sonuc[q] !== undefined)) break

    sonAtislar = []
    const bastaDustu = new Map(durum.map((k) => [k.takim, k.dustu]))
    const oranlar = new Map<number, number>()

    for (const k of durum) {
      const liste = uyeler.get(k.takim) ?? []
      const dogru = liste.filter((o) => o.sonuc[q] === 1).length
      const oran = liste.length > 0 ? dogru / liste.length : 0
      oranlar.set(k.takim, oran)
      k.sonOran = oran
      k.sonVurus = 0
      k.sonHedef = null
      k.sonAlinan = 0
      k.sonKalkan = 0
      k.sonOnarim = 0
      k.kurtardi = false
    }

    // Bu soruda hedefler soru başındaki kale durumuna göre eşzamanlı belirlenir (takım sırası avantaj yaratmaz)
    const anlikGorunum = durum.map((k) => ({ takim: k.takim, sur: k.sur, icKale: k.icKale, dustu: k.dustu }))
    const gelenVuruslar = new Map<number, { saldiran: number; hasar: number }[]>()

    for (const k of durum) {
      const oran = oranlar.get(k.takim) ?? 0
      if (bastaDustu.get(k.takim)) continue

      const hedefNo = hedefKaleSec(k.takim, takimSayisi, anlikGorunum)
      const hedefOran = oranlar.get(hedefNo) ?? 0

      // 1) Henüz mancınık kampı kurulmadıysa ordu rakip kaleye yürür
      if (k.hazirlik < hazirlikHedefi) {
        const adim = oran >= 0.75 ? 2 : oran >= 0.4 ? 1 : oran >= 0.2 ? 0.5 : 0
        const onceki = k.hazirlik
        k.hazirlik = Math.min(hazirlikHedefi, k.hazirlik + adim)
        // Püskürtme: saldıran çok düşük kalır ve rakip kale çok güçlü savunursa ordu yarım adım geriler
        if (adim === 0 && hedefOran >= 0.65 && k.hazirlik < hazirlikHedefi) {
          k.hazirlik = Math.max(0, k.hazirlik - 0.5)
        }
        // Tek soruda fazladan adımla kampa varan takım (ör. %75+ doğru) ilk öncü atışını da yapar
        const tasan = onceki + adim - hazirlikHedefi
        if (tasan <= 0) continue
        const ham = tabanHasar * (0.45 + 0.75 * oran) * 0.55
        const liste = gelenVuruslar.get(hedefNo) ?? []
        liste.push({ saldiran: k.takim, hasar: ham })
        gelenVuruslar.set(hedefNo, liste)
        continue
      }

      // 2) Kamp kurulu: doğru oranı en az %25 ise mancınıklar hedef kaleyi döver
      if (oran < 0.25) continue
      const ham = tabanHasar * (0.45 + 0.75 * oran)
      const liste = gelenVuruslar.get(hedefNo) ?? []
      liste.push({ saldiran: k.takim, hasar: ham })
      gelenVuruslar.set(hedefNo, liste)
    }

    // Savunma kalkanı ve hasarların eşzamanlı uygulanması
    for (const hedef of durum) {
      // 3+ takımlı oyunda düşmüş bir kale %60 ve üzeri doğruyla direniş başlatıp yarım iç kaleyle kurtulur
      if (bastaDustu.get(hedef.takim)) {
        if (takimSayisi >= 3 && (oranlar.get(hedef.takim) ?? 0) >= 0.6) {
          hedef.dustu = false
          hedef.icKale = 25
          hedef.fetheden = null
          hedef.kurtardi = true
        }
        continue
      }

      const vuruslar = gelenVuruslar.get(hedef.takim) ?? []
      const savunmaOrani = oranlar.get(hedef.takim) ?? 0
      const kalkan = savunmaOrani >= 0.5 ? Math.min(0.4, (savunmaOrani - 0.3) * 0.55) : 0
      const zayifSavunma = savunmaOrani < 0.3 ? 1.15 : 1
      if (vuruslar.length > 0 && kalkan > 0) hedef.sonKalkan = kalkan

      let toplamAlinan = 0
      let enCokVuran: { takim: number; hasar: number } | null = null

      for (const v of vuruslar) {
        const net = Math.max(1, Math.round(v.hasar * (1 - kalkan) * zayifSavunma))
        toplamAlinan += net
        const saldiran = bul(v.saldiran)
        saldiran.verilenHasar += net
        saldiran.sonVurus = net
        saldiran.sonHedef = hedef.takim
        if (!enCokVuran || net > enCokVuran.hasar) enCokVuran = { takim: v.saldiran, hasar: net }
        sonAtislar.push({
          saldiran: v.saldiran,
          hedef: hedef.takim,
          hasar: net,
          tasSayisi: net >= 22 ? 3 : net >= 13 ? 2 : 1,
        })
      }

      if (toplamAlinan > 0) {
        const oncekiToplam = hedef.sur + hedef.icKale
        const surHasari = Math.min(hedef.sur, toplamAlinan)
        hedef.sur -= surHasari
        const kalanHasar = toplamAlinan - surHasari
        hedef.icKale = Math.max(0, hedef.icKale - kalanHasar)
        hedef.sonAlinan = oncekiToplam - (hedef.sur + hedef.icKale)

        if (hedef.sur + hedef.icKale <= 0) {
          hedef.dustu = true
          hedef.fetheden = enCokVuran?.takim ?? null
          if (enCokVuran) bul(enCokVuran.takim).fetih += 1
        }
      }

      // Ayakta kalan ve %80+ bilen takım surlarını +5 onarır
      const surTam = kaleCanlari(toplamSoru).sur
      if (!hedef.dustu && savunmaOrani >= 0.8 && hedef.sur < surTam) {
        const onarim = Math.min(5, surTam - hedef.sur)
        hedef.sur += onarim
        hedef.sonOnarim = onarim
      }
    }

    const ayaktakiler = durum.filter((k) => !k.dustu)
    if (ayaktakiler.length === 1) {
      erkenFatih = ayaktakiler[0].takim
    } else if (ayaktakiler.length === 0) {
      // İki kale aynı soruda aynı anda sıfırlandıysa daha çok toplam hasar veren (eşitse berabere)
      const enGuclu = [...durum].sort((a, b) => b.verilenHasar - a.verilenHasar)
      if (enGuclu[0].verilenHasar > enGuclu[1].verilenHasar) {
        erkenFatih = enGuclu[0].takim
        enGuclu[0].dustu = false
        enGuclu[0].icKale = 5
        enGuclu[0].fetheden = null
      } else {
        break
      }
    }
  }

  const anlikSon = durum.map((k) => ({ takim: k.takim, sur: k.sur, icKale: k.icKale, dustu: k.dustu }))
  const hamKartlar = durum.map((k) => {
    const kalanCan = k.sur + k.icKale
    const kampKuruldu = k.hazirlik >= hazirlikHedefi
    const asama: KusatmaAsamasi = k.dustu ? 'dustu' : kampKuruldu ? 'kusatiyor' : 'yuruyor'
    return {
      takim: k.takim,
      uye: k.uye,
      sur: k.sur,
      icKale: k.icKale,
      kalanCan,
      hazirlik: k.hazirlik,
      ilerlemeOrani: Math.min(1, k.hazirlik / hazirlikHedefi),
      kampKuruldu,
      gedikAcildi: k.sur === 0 && !k.dustu,
      dustu: k.dustu,
      fetheden: k.fetheden,
      asama,
      hedefTakim: k.sonHedef ?? hedefKaleSec(k.takim, takimSayisi, anlikSon),
      verilenHasar: k.verilenHasar,
      fetih: k.fetih,
      sonOran: k.sonOran,
      sonVurus: k.sonVurus,
      sonHedef: k.sonHedef,
      sonAlinan: k.sonAlinan,
      sonKalkan: k.sonKalkan,
      sonOnarim: k.sonOnarim,
      kurtardi: k.kurtardi,
      sira: 1,
    }
  })

  const gucKarsilastir = (a: KaleDurumKarti, b: KaleDurumKarti) =>
    Number(a.dustu) - Number(b.dustu) ||
    b.fetih - a.fetih ||
    b.kalanCan + b.verilenHasar - (a.kalanCan + a.verilenHasar) ||
    b.verilenHasar - a.verilenHasar ||
    b.hazirlik - a.hazirlik

  const siralama = [...hamKartlar].sort((a, b) => gucKarsilastir(a, b) || a.takim - b.takim)
  for (const k of hamKartlar) {
    k.sira = siralama.findIndex((x) => x.takim === k.takim) + 1
  }

  const herkesDurdu = hamKartlar.every((k) => k.verilenHasar === 0 && k.hazirlik === 0)
  const bitti = kaleBittiMi(erkenFatih, hamKartlar.every((k) => k.dustu), oynanan, toplamSoru)

  let kazanan: number | null = erkenFatih
  if (kazanan === null && bitti && !herkesDurdu) {
    const birinci = siralama[0]
    const ikinci = siralama[1]
    kazanan = ikinci && gucKarsilastir(birinci, ikinci) === 0 ? null : birinci.takim
  }

  return {
    kaleler: hamKartlar,
    siralama,
    sonAtislar,
    hazirlikHedefi,
    kusatan: erkenFatih,
    oynanan,
    toplamSoru,
    bitti,
    kazanan,
  }
}
