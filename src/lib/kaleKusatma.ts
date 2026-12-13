// "Kale Kuşatması" strateji + beceri kuralları.
// Doğru bilen öğrenciler 10 saniye içinde telefonda komuta verir:
//   - Mancınık (beceri atışı): zamanlama barıyla nişan alır; dış sura ×1,25, tam isabette (85+) KRİTİK ×1,45 vurur.
//   - Hücum (ordu baskını): hedef kaleye asker yollar; suru yıkılmış iç kaleye ×1,5, mancınık kuran rakibe ×1,35 baskın vurur.
//   - Savunma & Onarım: gelen saldırıları %60'a kadar keser, dış suru onarır; 3+ takımda düşmüş kaleyi direnişle kurtarır.
// Hesap üye sayısına göre normalize edilir; kalabalık takım avantajlı olmaz. Perde ve telefon aynı saf fonksiyonu kullanır.

export type KaleHamleTuru = 'mancinik' | 'hucum' | 'savunma'
export const KALE_HAMLELERI: KaleHamleTuru[] = ['mancinik', 'hucum', 'savunma']
export const KALE_SURESI_MS = 10_000
/** Referans değerler: 50 + 50. Gerçek can soru sayısına göre `kaleCanlari` ile ölçeklenir. */
export const SUR_TAM = 50
export const KALE_TAM = 50
export const TOPLAM_DAYANIKLILIK = SUR_TAM + KALE_TAM

/** Bir kalenin canı soru sayısına göre ölçeklenir: toplam = soru × 6 (en az 60, en çok 240); sur ve iç kale yarı yarıya. */
export function kaleCanlari(toplamSoru: number): { toplam: number; sur: number; icKale: number; olcek: number } {
  const toplam = Math.min(240, Math.max(60, Math.round(Math.max(0, toplamSoru) * 6)))
  const sur = Math.round(toplam / 2)
  return { toplam, sur, icKale: toplam - sur, olcek: sur / SUR_TAM }
}

/**
 * Bir hedefin tek soruda alabileceği en çok hasar: toplam canın %12'si ve ayrıca toplam canın "soru sayısının %60'ına bölünmüşü".
 * Böylece bütün saldırı bir kaleye yığılsa da kale soruların en az %60'ı oynanmadan düşmez (kısa oyunda en az 9 soru).
 */
export function hasarTavani(toplamSoru: number): number {
  const { toplam } = kaleCanlari(toplamSoru)
  const soru = Math.max(1, toplamSoru)
  return Math.max(1, Math.min(toplam * 0.12, toplam / (0.6 * soru)))
}

/** İsyan eşiği: düşen takımın kalan sorularda toplamda ulaşması gereken katılım payı (kalan sorunun %40'ı) */
export function isyanEsigi(toplamSoru: number, dusenSoruIndeksi: number): number {
  return Math.max(1, 0.4 * Math.max(0, toplamSoru - dusenSoruIndeksi - 1))
}

/** Oyunun bitişi: perdedeki iki hesap da (strateji ve harita) aynı kuralı kullanır */
export function kaleBittiMi(erkenFatih: number | null, hepsiDustu: boolean, oynanan: number, toplamSoru: number): boolean {
  return erkenFatih !== null || hepsiDustu || (toplamSoru > 0 && oynanan > 0 && oynanan >= toplamSoru)
}

export const KALE_HAMLE_BILGISI: Record<KaleHamleTuru, { ad: string; emoji: string; kisa: string; kural: string }> = {
  mancinik: {
    ad: 'Mancınık (Sur Yıkıcı)',
    emoji: '🪨',
    kisa: 'Mancınık',
    kural: 'Zamanlama barıyla at! Dış sura ×1,5 vurur (KRİTİK ×1,45), iç kaleye zayıf kalır.',
  },
  hucum: {
    ad: 'Kılıçlı Hücum (Fetih)',
    emoji: '⚔️',
    kisa: 'Hücum',
    kural: 'Yıkık surda iç kaleye ×1,8 vurur, mancınık kuranı basar (×1,4). Sağlam sura takılır.',
  },
  savunma: {
    ad: 'Kalkan & Sur Onarımı',
    emoji: '🛡️',
    kisa: 'Savunma',
    kural: 'Gelen taş ve hücumu %60 keser, dış surunu +10 onarır. Düşen kaleyi kurtarır.',
  },
}

/** Zamanlama barının t (ms) anındaki konumu (0..100; 50 tam merkez = 100 güç). */
export function mancinikKonumu(ms: number): number {
  const faz = ((ms % 1500) / 1500) * 2
  const u = faz <= 1 ? faz : 2 - faz
  return Math.round(u * 100)
}

/** Bar konumundan (0..100) atış gücü (0..100): merkezde 100, uçlarda 0. */
export function mancinikGucu(konum: number): number {
  const uzaklik = Math.abs(Math.max(0, Math.min(100, konum)) - 50)
  return Math.max(0, Math.round(100 - uzaklik * 2))
}

/** Kale kapısında kayan rakip kalkanın t (ms) anındaki yatay konumu (6..94; 50 = tam kapı ortası). */
export function kalkanKonumu(ms: number): number {
  return Math.round(50 + 44 * Math.sin((2 * Math.PI * ms) / 1450))
}

/** Kalkan konumuna göre kılıç darbesinin gücü: kalkan kenardayken kapı açıktır (100), ortadayken bloklar (20). */
export function kilicGucu(kalkanX: number): number {
  const aciklik = Math.abs(Math.max(0, Math.min(100, kalkanX)) - 50)
  if (aciklik >= 26) return 100
  if (aciklik >= 16) return 75
  if (aciklik >= 8) return 45
  return 20
}

/** Savunma mini-oyununda düşen kayanın t (ms) anındaki dikey konumu (0..100; 76 = mavi blok halkası). */
export function kayaKonumu(ms: number): number {
  return Math.round(((ms % 1400) / 1400) * 100)
}

/** Düşen kayanın dikey konumuna göre blok gücü: mavi halka (66..86) içinde 100, yakında 75, dışında 40. */
export function blokGucu(kayaY: number): number {
  const uzaklik = Math.abs(Math.max(0, Math.min(100, kayaY)) - 76)
  if (uzaklik <= 10) return 100
  if (uzaklik <= 20) return 75
  return 40
}

/** Atış gücünden isabet sınıfı ve hasar çarpanı. */
export function mancinikDerecesi(guc: number): { etiket: string; carpan: number; kritik: boolean; iska: boolean } {
  if (guc >= 85) return { etiket: '🔥 KRİTİK İSABET!', carpan: 1.45, kritik: true, iska: false }
  if (guc >= 55) return { etiket: '🎯 İSABET!', carpan: 1.0, kritik: false, iska: false }
  if (guc >= 25) return { etiket: '💨 HAFİF VURUŞ', carpan: 0.6, kritik: false, iska: false }
  return { etiket: '❌ ISKA', carpan: 0.2, kritik: false, iska: true }
}

/** Kılıçlı hücum beceri gücünden (0..100) vuruş sınıfı ve hasar çarpanı. */
export function hucumDerecesi(guc: number): { etiket: string; carpan: number; kritik: boolean } {
  if (guc >= 85) return { etiket: '🔥 KAPI YARILDI!', carpan: 1.35, kritik: true }
  if (guc >= 55) return { etiket: '⚔️ GÜÇLÜ HÜCUM!', carpan: 1.0, kritik: false }
  if (guc >= 30) return { etiket: '💨 HAFİF HÜCUM', carpan: 0.7, kritik: false }
  return { etiket: '🛡️ KALKANA ÇARPTI!', carpan: 0.45, kritik: false }
}

/** Savunma şarj gücünden (0..100) kalkan sınıfı ve etki çarpanı. */
export function savunmaDerecesi(guc: number): { etiket: string; carpan: number } {
  if (guc >= 85) return { etiket: '🛡️ TAM KALKAN!', carpan: 1.15 }
  if (guc >= 55) return { etiket: '🛡️ GÜÇLÜ KALKAN', carpan: 1.0 }
  return { etiket: '🛡️ HAFİF KALKAN', carpan: 0.7 }
}

export interface KaleHamleOzeti {
  takim: number
  hamle: KaleHamleTuru
  hedef: number
  guc_ort: number
  kritik: number
  otomatik: boolean
  teselli: boolean
  sayi: number
}

export interface KaleSorusu {
  adim: string
  dogru: Record<string, number>
  hamleler: KaleHamleOzeti[]
}

export interface KaleKusatmaOzeti {
  takim_sayisi: number
  toplam_soru?: number
  uyeler: Record<string, number>
  bekleyen: number
  aktif: string | null
  sorular: KaleSorusu[]
}

export interface KaleSavasOlayi {
  saldiran: number
  hedef: number
  hamle: 'mancinik' | 'hucum'
  hasar: number
  kritik: boolean
  baskin: boolean
  kalkanKesildi: boolean
  adet: number
}

export interface KaleTakimDurumu {
  takim: number
  uye: number
  sur: number
  icKale: number
  /** Bu oyundaki tam sur ve iç kale canı (soru sayısına göre) */
  surTam: number
  icTam: number
  /** İsyan için biriken katılım payı ve gereken eşik (kale düşünce belirlenir) */
  direnis: number
  direnisEsik: number | null
  /** Bu takım isyanını kullandı (en çok bir kez geri gelir) */
  isyanKullandi: boolean
  kalanCan: number
  gedikAcildi: boolean
  dustu: boolean
  fetheden: number | null
  verilenHasar: number
  fetih: number
  /** Son turdaki baskın strateji */
  sonHamle: KaleHamleTuru | null
  /** Son turda rakibe vurduğu toplam hasar */
  sonVurus: number
  /** Son turda vurduğu ana hedef */
  sonHedef: number | null
  /** Son turda kritik mancınık vuruşu yaptı mı */
  sonKritik: boolean
  /** Son turda aldığı net hasar */
  sonAlinan: number
  /** Son turda açtığı savunma kalkanı oranı (0..0.6) */
  sonKalkan: number
  /** Son turda onardığı dış sur miktarı */
  sonOnarim: number
  /** Son turda direnişle kurtuldu mu */
  kurtardi: boolean
  /** Son turda dış suru yeni yıkıldı mı */
  yeniGedik: boolean
  /** Son turda kalesi yeni düştü mü */
  yeniDustu: boolean
  sira: number
}

export interface KaleKusatmaDurumu {
  oynanan: number
  toplamSoru: number
  bekleyen: number
  kaleler: KaleTakimDurumu[]
  siralama: KaleTakimDurumu[]
  /** Son turda gerçekleşen görsel saldırı olayları */
  sonOlaylar: KaleSavasOlayi[]
  /** Son turun kısa spiker başlığı */
  turOzeti: string | null
  kusatan: number | null
  bitti: boolean
  kazanan: number | null
}

function baskinHamle(hamleler: KaleHamleOzeti[], takim: number): KaleHamleTuru | null {
  const say = (h: KaleHamleTuru) => hamleler.filter((x) => x.takim === takim && x.hamle === h).reduce((a, x) => a + x.sayi, 0)
  const sirali = (['mancinik', 'hucum', 'savunma'] as KaleHamleTuru[]).map((h) => ({ h, n: say(h) })).sort((a, b) => b.n - a.n)
  return sirali[0].n > 0 ? sirali[0].h : null
}

function ayaktaRakipSec(
  saldiran: number,
  istenen: number,
  kaleler: { takim: number; sur: number; icKale: number; dustu: boolean }[],
): number | null {
  const direk = kaleler.find((k) => k.takim === istenen && k.takim !== saldiran && !k.dustu)
  if (direk) return direk.takim
  const aday = kaleler
    .filter((k) => k.takim !== saldiran && !k.dustu)
    .sort((a, b) => b.sur + b.icKale - (a.sur + a.icKale) || a.takim - b.takim)[0]
  return aday?.takim ?? null
}

export function kaleKusatmaHesapla(o: KaleKusatmaOzeti): KaleKusatmaDurumu | null {
  const sayi = Math.max(0, Math.min(10, o.takim_sayisi || 0))
  if (sayi < 2) return null

  const toplamSoru = Math.max(o.toplam_soru ?? 0, o.sorular.length)
  const can = kaleCanlari(toplamSoru)
  const tavan = hasarTavani(toplamSoru)
  const durum = Array.from({ length: sayi }, (_, i) => {
    const takim = i + 1
    return {
      takim,
      uye: o.uyeler[String(takim)] ?? 0,
      sur: can.sur,
      icKale: can.icKale,
      surTam: can.sur,
      icTam: can.icKale,
      direnis: 0,
      direnisEsik: null as number | null,
      isyanKullandi: false,
      dustu: false,
      fetheden: null as number | null,
      verilenHasar: 0,
      fetih: 0,
      sonHamle: null as KaleHamleTuru | null,
      sonVurus: 0,
      sonHedef: null as number | null,
      sonKritik: false,
      sonAlinan: 0,
      sonKalkan: 0,
      sonOnarim: 0,
      kurtardi: false,
      yeniGedik: false,
      yeniDustu: false,
    }
  })

  const bul = (t: number) => durum[t - 1]
  let sonOlaylar: KaleSavasOlayi[] = []
  let erkenFatih: number | null = null

  for (const [soruIndeksi, soru] of o.sorular.entries()) {
    if (erkenFatih !== null) break
    sonOlaylar = []
    const bastaDustu = new Map(durum.map((k) => [k.takim, k.dustu]))
    const bastaSur = new Map(durum.map((k) => [k.takim, k.sur]))
    const anlik = durum.map((k) => ({ takim: k.takim, sur: k.sur, icKale: k.icKale, dustu: k.dustu }))
    const baskin = new Map(durum.map((k) => [k.takim, bastaDustu.get(k.takim) ? null : baskinHamle(soru.hamleler, k.takim)]))

    for (const k of durum) {
      k.sonHamle = baskin.get(k.takim) ?? null
      k.sonVurus = 0
      k.sonHedef = null
      k.sonKritik = false
      k.sonAlinan = 0
      k.sonKalkan = 0
      k.sonOnarim = 0
      k.kurtardi = false
      k.yeniGedik = false
      k.yeniDustu = false
    }

    // 1) Savunma kalkanı ve sur onarımı hesapla (üye başına oranla)
    for (const k of durum) {
      const payda = Math.max(1, k.uye)
      const takimHamleleri = soru.hamleler.filter((h) => h.takim === k.takim)
      if (bastaDustu.get(k.takim)) {
        // 3+ takımda düşmüş kalenin üyeleri doğru cevaplarıyla direniş payı biriktirir; kalan sorunun %40'ı kadar katılıma
        // ulaşınca İSYAN: iç kale yarı canla geri gelir, sur kapalı kalır. Bir takım en çok bir kez geri gelir.
        if (sayi >= 3 && !k.isyanKullandi) {
          const aktifPay = Math.min(1, takimHamleleri.reduce((a, h) => a + h.sayi * (h.otomatik ? 0.5 : 1), 0) / payda)
          k.direnis += aktifPay
          if (k.direnisEsik !== null && k.direnis >= k.direnisEsik) {
            k.dustu = false
            k.sur = 0
            k.icKale = Math.round(k.icTam / 2)
            k.fetheden = null
            k.kurtardi = true
            k.isyanKullandi = true
          }
        }
        continue
      }
      const savunmaGucu = takimHamleleri
        .filter((h) => h.hamle === 'savunma')
        .reduce(
          (a, h) => a + h.sayi * savunmaDerecesi(h.guc_ort).carpan * (h.otomatik ? 0.5 : 1) * (h.teselli ? 0.3 : 1),
          0,
        ) / payda
      if (savunmaGucu > 0) {
        k.sonKalkan = Math.min(0.65, savunmaGucu * 0.6)
        const onarim = Math.min(k.surTam - k.sur, Math.round(savunmaGucu * 11 * can.olcek))
        if (onarim > 0) {
          k.sur += onarim
          k.sonOnarim = onarim
        }
      }
    }

    // 2) Saldırı hamlelerini eşzamanlı topla (mancınık + hücum)
    const gelen = new Map<number, { saldiran: number; hamle: 'mancinik' | 'hucum'; hasar: number; kritik: boolean; baskin: boolean; adet: number }[]>()

    for (const k of durum) {
      if (bastaDustu.get(k.takim)) continue
      const payda = Math.max(1, k.uye)
      const saldirilar = soru.hamleler.filter((h) => h.takim === k.takim && h.hamle !== 'savunma')
      // Aynı hedefe ve aynı hamle türüne giden saldırıları birleştir
      const grup = new Map<string, { hedef: number; hamle: 'mancinik' | 'hucum'; hasar: number; kritik: boolean; baskin: boolean; adet: number }>()

      for (const h of saldirilar) {
        const hedefNo = ayaktaRakipSec(k.takim, h.hedef, anlik)
        if (hedefNo === null) continue
        const hedefBastaSur = bastaSur.get(hedefNo) ?? 0
        const hedefBaskin = baskin.get(hedefNo)
        const otoCarpan = h.otomatik ? 0.5 : 1
        const teselliCarpan = h.teselli ? 0.3 : 1
        const pay = (h.sayi * otoCarpan * teselliCarpan) / payda

        let ham = 0
        let kritik = false
        let baskinVurdu = false
        if (h.hamle === 'mancinik') {
          // Mancınık = Sur Yıkıcı: dış sura ×1,5, sursuz iç kaleye ×0,6
          const der = mancinikDerecesi(h.guc_ort)
          const surCarpani = hedefBastaSur > 0 ? 1.5 : 0.6
          ham = 24 * pay * der.carpan * surCarpani
          kritik = h.kritik > 0 || der.kritik
        } else {
          // Kılıçlı Hücum = Kale Fethedici & Baskıncı + Kapı Yarma becerisi:
          // - Sur yıkılmışsa iç kaleye ×1,8 bitirici hasar
          // - Rakip o tur mancınık kuruyorsa kampa ×1,4 baskın
          // - Sur sağlam ve rakip mancınık kurmuyorsa duvara takılır (×0,5)
          const hDer = hucumDerecesi(h.guc_ort)
          const surYikik = hedefBastaSur === 0
          const kampBaskini = hedefBaskin === 'mancinik'
          baskinVurdu = kampBaskini
          kritik = hDer.kritik
          const carpan = surYikik ? (kampBaskini ? 2.1 : 1.8) : kampBaskini ? 1.4 : 0.5
          ham = 20 * pay * carpan * hDer.carpan
        }

        const anahtar = `${hedefNo}:${h.hamle}`
        const onceki = grup.get(anahtar)
        if (onceki) {
          onceki.hasar += ham
          onceki.kritik = onceki.kritik || kritik
          onceki.baskin = onceki.baskin || baskinVurdu
          onceki.adet += h.sayi
        } else {
          grup.set(anahtar, {
            hedef: hedefNo,
            hamle: h.hamle as 'mancinik' | 'hucum',
            hasar: ham,
            kritik,
            baskin: baskinVurdu,
            adet: h.sayi,
          })
        }
      }

      for (const g of grup.values()) {
        const liste = gelen.get(g.hedef) ?? []
        liste.push({ saldiran: k.takim, hamle: g.hamle, hasar: g.hasar, kritik: g.kritik, baskin: g.baskin, adet: g.adet })
        gelen.set(g.hedef, liste)
      }
    }

    // 3) Kalkanları ve hasarları eşzamanlı uygula
    for (const hedef of durum) {
      if (bastaDustu.get(hedef.takim)) continue
      const liste = gelen.get(hedef.takim) ?? []
      if (liste.length === 0) continue

      const kalkan = hedef.sonKalkan
      const oncekiSur = hedef.sur
      const oncekiToplam = hedef.sur + hedef.icKale
      let toplamHasar = 0
      let enCokVuran: { takim: number; hasar: number } | null = null

      // Bir hedef tek soruda `tavan`dan fazla hasar almaz: kale soruların en az %60'ı oynanmadan düşmez
      const netler = liste.map((v) => Math.max(1, Math.round(v.hasar * (1 - kalkan))))
      const netToplam = netler.reduce((a, b) => a + b, 0)
      const kisma = netToplam > tavan ? tavan / netToplam : 1

      for (const [vi, v] of liste.entries()) {
        const net = Math.max(1, Math.floor(netler[vi] * kisma))
        toplamHasar += net
        const saldiran = bul(v.saldiran)
        saldiran.verilenHasar += net
        saldiran.sonVurus += net
        if (saldiran.sonHedef === null || net > 0) saldiran.sonHedef = hedef.takim
        if (v.kritik) saldiran.sonKritik = true
        if (!enCokVuran || net > enCokVuran.hasar) enCokVuran = { takim: v.saldiran, hasar: net }
        sonOlaylar.push({
          saldiran: v.saldiran,
          hedef: hedef.takim,
          hamle: v.hamle,
          hasar: net,
          kritik: v.kritik,
          baskin: v.baskin,
          kalkanKesildi: kalkan >= 0.2,
          adet: Math.min(4, Math.max(1, v.adet)),
        })
      }

      const surHasari = Math.min(hedef.sur, toplamHasar)
      hedef.sur -= surHasari
      const icHasar = toplamHasar - surHasari
      hedef.icKale = Math.max(0, hedef.icKale - icHasar)
      hedef.sonAlinan = oncekiToplam - (hedef.sur + hedef.icKale)

      if (oncekiSur > 0 && hedef.sur === 0 && hedef.icKale > 0) hedef.yeniGedik = true
      if (hedef.sur + hedef.icKale <= 0) {
        hedef.dustu = true
        hedef.yeniDustu = true
        hedef.direnis = 0
        hedef.direnisEsik = isyanEsigi(toplamSoru, soruIndeksi)
        hedef.fetheden = enCokVuran?.takim ?? null
        if (enCokVuran) bul(enCokVuran.takim).fetih += 1
      }
    }

    const ayaktakiler = durum.filter((k) => !k.dustu)
    if (ayaktakiler.length === 1) {
      erkenFatih = ayaktakiler[0].takim
    } else if (ayaktakiler.length === 0) {
      const enGuclu = [...durum].sort((a, b) => b.verilenHasar - a.verilenHasar)
      if (enGuclu[0].verilenHasar > enGuclu[1].verilenHasar) {
        erkenFatih = enGuclu[0].takim
        enGuclu[0].dustu = false
        enGuclu[0].icKale = Math.max(1, Math.round(enGuclu[0].icTam / 10))
        enGuclu[0].fetheden = null
      } else {
        break
      }
    }
  }

  const kartlar: KaleTakimDurumu[] = durum.map((k) => ({
    ...k,
    kalanCan: k.sur + k.icKale,
    gedikAcildi: k.sur === 0 && !k.dustu,
    sira: 1,
  }))

  const gucKarsilastir = (a: KaleTakimDurumu, b: KaleTakimDurumu) =>
    Number(a.dustu) - Number(b.dustu) ||
    b.fetih - a.fetih ||
    b.kalanCan + b.verilenHasar - (a.kalanCan + a.verilenHasar) ||
    b.verilenHasar - a.verilenHasar

  const siralama = [...kartlar].sort((a, b) => gucKarsilastir(a, b) || a.takim - b.takim)
  for (const k of kartlar) k.sira = siralama.findIndex((x) => x.takim === k.takim) + 1

  const oynanan = o.sorular.length
  const herkesDurdu = kartlar.every((k) => k.verilenHasar === 0 && k.sonOnarim === 0)
  const bitti = kaleBittiMi(erkenFatih, kartlar.every((k) => k.dustu), oynanan, toplamSoru)
  let kazanan: number | null = erkenFatih
  if (kazanan === null && bitti && !herkesDurdu) {
    const birinci = siralama[0]
    const ikinci = siralama[1]
    kazanan = ikinci && gucKarsilastir(birinci, ikinci) === 0 ? null : birinci.takim
  }

  return {
    oynanan,
    toplamSoru,
    bekleyen: o.bekleyen,
    kaleler: kartlar,
    siralama,
    sonOlaylar,
    turOzeti: turOzetiUret(kartlar, sonOlaylar),
    kusatan: erkenFatih,
    bitti,
    kazanan,
  }
}

function turOzetiUret(kaleler: KaleTakimDurumu[], olaylar: KaleSavasOlayi[]): string | null {
  const dusen = kaleler.find((k) => k.yeniDustu)
  if (dusen) return `🚩 ${dusen.takim}. takımın kalesi düştü!`
  const gedik = kaleler.find((k) => k.yeniGedik)
  if (gedik) return `💥 ${gedik.takim}. takımın dış suru yıkıldı!`
  const kurtulan = kaleler.find((k) => k.kurtardi)
  if (kurtulan) return `⚔️ İSYAN! ${kurtulan.takim}. takım direnişle kalesini geri aldı!`
  const kritik = olaylar.find((o) => o.kritik)
  if (kritik) return `🔥 Kritik mancınık isabeti (−${kritik.hasar})!`
  const baskin = olaylar.find((o) => o.baskin)
  if (baskin) return `⚔️ Mancınık kampına baskın (−${baskin.hasar})!`
  const kalkan = kaleler.find((k) => k.sonKalkan >= 0.25 && k.sonAlinan > 0)
  if (kalkan) return `🛡️ Kalkan kubbesi saldırıyı hafifletti!`
  return null
}
