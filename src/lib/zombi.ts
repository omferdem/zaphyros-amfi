// Zombi Kaçışı: sınıf bir piramidin zirvesine çıkmaya çalışır, zombiler her soruda biraz yaklaşır.
// Saf kurallar (ekran ve veritabanı bilmez); zombi_goster (0023) sonuçlarından durum hesaplanır.

import { ZORLUK, type Zorluk } from './zorluk'
import type { VurusKaydi } from './ejderhaVurus'
import { barikatEsigi, becerideBasari, type ZombiBeceri } from './zombiBeceri'

export interface ZombiSorusu {
  adim: string
  sira: number
  /** Sonucu açılmış ya da geçilmiş ve en az bir cevap almış soru */
  acildi: boolean
}

export interface ZombiOyuncusu {
  ad: string
  /** Sunucunun oyuncu anahtarı (0065); aynı görünen adlı iki öğrenciyi ayırır */
  k?: string
  /** Soru sırasıyla: 1 doğru, 0 yanlış, -1 cevapsız; sonucu açılmamış soruda null */
  sonuc: (1 | 0 | -1 | null)[]
  /** Soru sırasıyla 1: doğru ve sürenin ilk üçte birinde cevaplandı (0044) */
  hizli?: (1 | 0)[]
  /** Soru sırasıyla beceri aşaması atışı (ejderha oku, roket turbosu); atış yoksa null (0073) */
  atis?: (VurusKaydi | null)[]
  /** Açık soruda cevap verdi mi (doğruluğu sızdırmaz) */
  cevapladi?: boolean
}

export type OyuncuDurumu = 'canli' | 'zirve' | 'yakalandi'

export interface ZombiOyuncuDurumu {
  ad: string
  /** 0 = zemin, zirve = piramidin tepesi */
  seviye: number
  durum: OyuncuDurumu
  /** Yakalandıysa hangi seviyede yakalandı */
  yakalandigiSeviye: number | null
  /** Son oynanan sorudaki sonucu (1 doğru, 0 yanlış, -1 cevapsız); animasyonlar için */
  son: 1 | 0 | -1 | null
  /** Hangi soruda yakalandı ya da zirveye çıktı (1'den); henüz olmadıysa null */
  bittigiSoru: number | null
  /** Son soruda hızlı doğruyla adrenalin sıçraması (+2 adım) yaptı mı */
  adrenalin: boolean
  /** Son soruda üst üste 2 doğruyla panzehir bulup zombilerden kurtuldu mu */
  panzehir: boolean
  /** Zombi hattının hemen 1 kat üstünde tehlikede mi */
  tehlike: boolean
  /** Son soruda arkadaşlarının kurtarma becerisiyle oyuna döndü mü (oyunda bir kez) */
  kurtarildi: boolean
}

export interface ZombiDurumu {
  /** Piramidin kat sayısı (zirve seviyesi) */
  zirve: number
  toplamSoru: number
  oynanan: number
  /** Zombi sürüsünün geldiği seviye */
  zombiSeviyesi: number
  oyuncular: ZombiOyuncuDurumu[]
  zirvede: number
  yakalanan: number
  /** Zirvedekilerin oyuncu sayısına oranı (0-1) */
  oran: number
  bitti: boolean
  kazandi: boolean
  /** Yakalanmadan kalanlar (zirvede + hayatta) */
  kurtulan: number
  /** Kurtulanların oyuncu sayısına oranı (0-1); kazanma koşulu bununla ölçülür */
  kurtulanOrani: number
  /** Son sorunun beceri aşaması (atış kaydı varsa): barikat ya da kurtarma */
  sonBeceri: ZombiBeceri | null
  /** Son soruda becerisi tutan oyuncu sayısı */
  sonBasari: number
  /** Son soruda barikat sürüyü yarım adım geri itti mi */
  barikatTuttu: boolean
  /** Şimdiye kadar tutan barikat sayısı (her biri sürüyü yarım adım geri itti) */
  barikatToplam: number
  /** Son soruda kurtarılan oyuncu sayısı */
  kurtarilanSon: number
}

/** Oyun sonunda sınıfın kurtulması için yakalanmadan kalması (zirvede ya da hayatta) gereken oran. */
export const KURTULMA_ORANI = 0.6
/** Zombiler zemin seviyesinin bu kadar altından başlar (oyuncuya toleranslı başlangıç). */
export const ZOMBI_BASLANGIC = -2
/** Zombi sürüsü her bu kadar soruda bir kat çıkar. Hız oyuncuların %40'ı bilirse yakalanacak, %60'ı bilirse kurtulacak biçimde ayarlandı (zombi.test.ts). */
export const ZOMBI_ADIMI = 3
/** Öğrenci her bu kadar doğruda bir kat çıkar. */
export const DOGRU_BASINA_KAT = 2
/** Üst üste bu kadar yanlışta öğrenci bir kat kayar. */
export const KAYMA_YANLISI = 3
/** Yakalanan oyuncu üst üste bu kadar doğru bilirse panzehir bulup oyuna döner. */
export const PANZEHIR_DOGRUSU = 2

/** Zirve kat sayısı: soru sayısının %40'ı (en az 3, en çok 12). */
export function zirveSeviyesi(toplamSoru: number): number {
  return Math.max(3, Math.min(12, Math.round(toplamSoru * 0.4)))
}

/** k soru oynandığında zombi sürüsünün ham seviyesi (zeminin altında başlar, negatif olabilir). */
export function zombiSeviyesi(oynanan: number, toplamSoru: number, _zirve?: number, zorluk: Zorluk = 'orta', barikat = 0): number {
  if (toplamSoru <= 0) return ZOMBI_BASLANGIC
  const adim = ZORLUK.zombiAdimi[zorluk]
  // Tutan her barikat sürüyü yarım adım (adım / 2 soruluk yol) geri iter
  return ZOMBI_BASLANGIC + Math.floor(Math.max(0, oynanan - (barikat * adim) / 2) / adim)
}

export function zombiHesapla(sorular: ZombiSorusu[], oyuncular: ZombiOyuncusu[], zorluk: Zorluk = 'orta'): ZombiDurumu | null {
  const toplamSoru = sorular.length
  if (toplamSoru === 0) return null
  const zirve = zirveSeviyesi(toplamSoru)
  const acik = sorular.map((s, i) => (s.acildi ? i : -1)).filter((i) => i >= 0)
  const oynanan = acik.length
  interface Durum {
    seviye: number
    dogru: number
    kayma: number
    ardisikYanlis: number
    panzehirSerisi: number
    durum: OyuncuDurumu
    yakalandigi: number | null
    bittigiSoru: number | null
    adrenalin: boolean
    panzehir: boolean
    kurtarildi: boolean
    kurtarildiSon: boolean
  }
  const d: Durum[] = oyuncular.map(() => ({ seviye: 0, dogru: 0, kayma: 0, ardisikYanlis: 0, panzehirSerisi: 0, durum: 'canli', yakalandigi: null, bittigiSoru: null, adrenalin: false, panzehir: false, kurtarildi: false, kurtarildiSon: false }))
  const esik = barikatEsigi(oyuncular.length)
  let barikat = 0
  let sonBeceri: ZombiBeceri | null = null
  let sonBasari = 0
  let barikatTuttu = false
  let kurtarilanSon = 0
  acik.forEach((idx, k) => {
    const sonTur = k === acik.length - 1
    // Bu sorunun beceri sonuçları: barikat tutarsa sürü bu turdan itibaren yarım adım geride kalır
    let barikatBasari = 0
    let kurtarmaBasari = 0
    let beceri: ZombiBeceri | null = null
    for (const o of oyuncular) {
      const a = o.atis?.[idx]
      if (a?.b === 'barikat' || a?.b === 'kurtarma') beceri = a.b
      if (becerideBasari(a, 'barikat')) barikatBasari++
      if (becerideBasari(a, 'kurtarma')) kurtarmaBasari++
    }
    const tuttu = barikatBasari >= esik
    if (tuttu) barikat++
    if (sonTur) {
      sonBeceri = beceri
      sonBasari = beceri === 'barikat' ? barikatBasari : beceri === 'kurtarma' ? kurtarmaBasari : 0
      barikatTuttu = tuttu
    }
    const zombi = zombiSeviyesi(k + 1, toplamSoru, zirve, zorluk, barikat)
    oyuncular.forEach((o, p) => {
      const s = d[p]
      s.kurtarildiSon = false
      if (s.durum === 'zirve') return
      if (s.durum === 'yakalandi') {
        if (o.sonuc[idx] === 1) {
          s.panzehirSerisi++
          if (s.panzehirSerisi >= PANZEHIR_DOGRUSU) {
            s.durum = 'canli'
            s.yakalandigi = null
            s.bittigiSoru = null
            s.ardisikYanlis = 0
            s.panzehirSerisi = 0
            s.seviye = Math.min(zirve - 1, Math.max(1, zombi + 1))
            s.dogru = s.seviye * DOGRU_BASINA_KAT
            s.kayma = 0
            if (sonTur) s.panzehir = true
          }
        } else {
          s.panzehirSerisi = 0
        }
        return
      }
      if (o.sonuc[idx] === 1) {
        const hizli = o.hizli?.[idx] === 1
        s.dogru += hizli ? 2 : 1
        s.ardisikYanlis = 0
        if (sonTur && hizli) s.adrenalin = true
      } else if (++s.ardisikYanlis >= KAYMA_YANLISI) {
        s.kayma++
        s.ardisikYanlis = 0
      }
      s.seviye = Math.max(0, Math.min(zirve, Math.floor(s.dogru / DOGRU_BASINA_KAT) - s.kayma))
      if (s.seviye >= zirve) {
        s.durum = 'zirve'
        s.bittigiSoru = k + 1
        return
      }
      // Zombi sürüsü oyuncunun katına geldiyse oyuncu yakalanır
      if (zombi >= s.seviye) {
        s.durum = 'yakalandi'
        s.yakalandigi = s.seviye
        s.bittigiSoru = k + 1
        s.panzehirSerisi = 0
      }
    })
    // Kurtarma: her başarılı dokunuş, bu sorudan önce yakalanmış ve daha önce kurtarılmamış bir oyuncuyu (en son yakalananı) oyuna döndürür
    let kurtarilan = 0
    if (kurtarmaBasari > 0) {
      const adaylar = d
        .map((s, p) => ({ s, p }))
        .filter((x) => x.s.durum === 'yakalandi' && !x.s.kurtarildi && x.s.bittigiSoru !== null && x.s.bittigiSoru <= k)
        .sort((a, b) => (b.s.bittigiSoru ?? 0) - (a.s.bittigiSoru ?? 0) || (b.s.yakalandigi ?? 0) - (a.s.yakalandigi ?? 0) || a.p - b.p)
      for (const { s } of adaylar.slice(0, kurtarmaBasari)) {
        s.durum = 'canli'
        s.yakalandigi = null
        s.bittigiSoru = null
        s.ardisikYanlis = 0
        s.panzehirSerisi = 0
        s.seviye = Math.min(zirve - 1, Math.max(1, zombi + 1))
        s.dogru = s.seviye * DOGRU_BASINA_KAT
        s.kayma = 0
        s.kurtarildi = true
        if (sonTur) s.kurtarildiSon = true
        kurtarilan++
      }
    }
    if (sonTur) kurtarilanSon = kurtarilan
  })
  const sonIdx = acik[acik.length - 1]
  const hamZombi = zombiSeviyesi(oynanan, toplamSoru, zirve, zorluk, barikat)
  const sonuclar: ZombiOyuncuDurumu[] = oyuncular.map((o, p) => {
    const s = d[p]
    return {
      ad: o.ad,
      seviye: s.seviye,
      durum: s.durum,
      yakalandigiSeviye: s.yakalandigi,
      son: sonIdx === undefined ? null : (o.sonuc[sonIdx] ?? null),
      bittigiSoru: s.bittigiSoru,
      adrenalin: s.adrenalin,
      panzehir: s.panzehir,
      tehlike: s.durum === 'canli' && s.seviye <= hamZombi + 1,
      kurtarildi: s.kurtarildiSon,
    }
  })
  const zirvede = sonuclar.filter((o) => o.durum === 'zirve').length
  const yakalanan = sonuclar.filter((o) => o.durum === 'yakalandi').length
  const oran = sonuclar.length > 0 ? zirvede / sonuclar.length : 0
  const bitti = oynanan >= toplamSoru
  return {
    zirve,
    toplamSoru,
    oynanan,
    zombiSeviyesi: Math.max(0, hamZombi),
    oyuncular: sonuclar,
    zirvede,
    yakalanan,
    oran,
    bitti,
    kurtulan: sonuclar.length - yakalanan,
    kurtulanOrani: sonuclar.length > 0 ? (sonuclar.length - yakalanan) / sonuclar.length : 0,
    // Oyun sonunda sınıfın %60'ı yakalanmadan kaldıysa sınıf kurtulur; herkes zirveye çıkarsa oyun beklemeden biter
    kazandi: sonuclar.length > 0 && ((bitti && (sonuclar.length - yakalanan) / sonuclar.length >= KURTULMA_ORANI) || zirvede === sonuclar.length),
    sonBeceri,
    sonBasari,
    barikatTuttu,
    barikatToplam: barikat,
    kurtarilanSon,
  }
}
