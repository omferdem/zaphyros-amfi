// "Mahalle Kapışması" kuralları. Saf hesap: sunucunun yazdığı hamle sayılarından (kavga_goster, 0061) canlar çıkar.
// Perde ve telefon aynı fonksiyonu kullanır, ikisi de aynı sonucu görür.

export type Hamle = 'yumruk' | 'tekme' | 'salto'
export const HAMLELER: Hamle[] = ['yumruk', 'tekme', 'salto']
export const KAVGA_SURESI_MS = 8000
export const TAM_CAN = 100
export const KALKIS_CANI = 50

export const HAMLE_BILGISI: Record<Hamle, { ad: string; emoji: string; guc: number; kural: string }> = {
  yumruk: { ad: 'Yumruk', emoji: '👊', guc: 10, kural: 'Hızlı, az hasar. Uçan tekmeyi keser, saltoya boşa gider.' },
  tekme: { ad: 'Uçan tekme', emoji: '🦵', guc: 14, kural: 'Orta hasar. Saltoyu yakalar, yumruk tarafından kesilir.' },
  salto: { ad: 'Salto', emoji: '🤸', guc: 18, kural: 'Çok hasar. Yumruğu boşa çıkarır, uçan tekmeye yakalanır.' },
}

/** Anahtardaki hamleyi boşa çıkaran hamle */
const KARSI: Record<Hamle, Hamle> = { yumruk: 'salto', tekme: 'yumruk', salto: 'tekme' }

export interface KavgaHamleOzeti {
  takim: number
  hamle: Hamle
  hedef: number
  otomatik: boolean
  teselli: boolean
  sayi: number
}
export interface KavgaSorusu {
  adim: string
  dogru: Record<string, number>
  hamleler: KavgaHamleOzeti[]
}
export interface KavgaOzeti {
  takim_sayisi: number
  uyeler: Record<string, number>
  bekleyen: number
  aktif: string | null
  sorular: KavgaSorusu[]
}

export interface Dovuscu {
  takim: number
  uye: number
  can: number
  yerde: boolean
  /** Art arda iyi bilinen soru sayısı (doğru oranı en az %60) */
  kombo: number
  /** Toplam verdiği hasar */
  verilen: number
  /** Son soruda takımın en çok seçtiği hamle (yoksa null) */
  hamle: Hamle | null
  /** Son soruda aldığı hasar ve ayağa kalkıp kalkmadığı */
  alinan: number
  kalkti: boolean
  /** Son soruda takımın hiçbir hamlesi hasar vermedi */
  bosa: boolean
  /** Son soruda en çok vurduğu takım */
  hedef: number | null
}

export interface KavgaDurumu {
  oynanan: number
  dovusculer: Dovuscu[]
  /** Sıralama: ayaktakiler önce, sonra can, sonra verilen hasar */
  siralama: Dovuscu[]
}

/** Takımın en çok seçtiği hamle; eşitlikte salto, tekme, yumruk sırası */
function baskinHamle(hamleler: KavgaHamleOzeti[], takim: number): Hamle | null {
  const say = (h: Hamle) => hamleler.filter((x) => x.takim === takim && x.hamle === h).reduce((a, x) => a + x.sayi, 0)
  const sirali = (['salto', 'tekme', 'yumruk'] as Hamle[]).map((h) => ({ h, n: say(h) })).sort((a, b) => b.n - a.n)
  return sirali[0].n > 0 ? sirali[0].h : null
}

export function kavgaHesapla(o: KavgaOzeti): KavgaDurumu {
  const sayi = Math.max(2, Math.min(3, o.takim_sayisi || 2))
  const dovusculer: Dovuscu[] = Array.from({ length: sayi }, (_, i) => ({
    takim: i + 1, uye: o.uyeler[String(i + 1)] ?? 0, can: TAM_CAN, yerde: false, kombo: 0, verilen: 0, hamle: null, alinan: 0, kalkti: false, bosa: false, hedef: null,
  }))
  const bul = (t: number) => dovusculer.find((d) => d.takim === t)

  for (const soru of o.sorular) {
    const basta = new Map(dovusculer.map((d) => [d.takim, d.yerde]))
    const baskin = new Map(dovusculer.map((d) => [d.takim, basta.get(d.takim) ? null : baskinHamle(soru.hamleler, d.takim)]))
    const hasar = new Map<number, number>()
    for (const d of dovusculer) {
      const dogru = soru.dogru[String(d.takim)] ?? 0
      d.kombo = d.uye > 0 && dogru / d.uye >= 0.6 ? d.kombo + 1 : 0
      d.hamle = baskin.get(d.takim) ?? null
      d.alinan = 0
      d.kalkti = false
      d.bosa = false
      d.hedef = null
      if (basta.get(d.takim)) continue
      const vurus = new Map<number, number>()
      for (const h of soru.hamleler.filter((x) => x.takim === d.takim)) {
        // Hedef yerdeyse hamle, canı en yüksek ayaktaki öteki rakibe yönelir
        let hedef = bul(h.hedef)
        if (!hedef || basta.get(hedef.takim)) {
          hedef = dovusculer.filter((r) => r.takim !== d.takim && !basta.get(r.takim)).sort((a, b) => b.can - a.can || a.takim - b.takim)[0]
        }
        if (!hedef) continue
        const rakip = baskin.get(hedef.takim) ?? null
        const carpan = rakip === KARSI[h.hamle] ? 0 : rakip && KARSI[rakip] === h.hamle ? 1.5 : 1
        const guc = (HAMLE_BILGISI[h.hamle].guc * h.sayi * (h.otomatik ? 0.5 : 1) * (h.teselli ? 0.25 : 1)) / Math.max(1, d.uye)
        const toplam = guc * carpan * (1 + 0.1 * Math.min(3, d.kombo))
        vurus.set(hedef.takim, (vurus.get(hedef.takim) ?? 0) + toplam)
      }
      for (const [t, v] of vurus) {
        hasar.set(t, (hasar.get(t) ?? 0) + v)
        d.verilen += Math.round(v)
      }
      d.bosa = vurus.size > 0 && [...vurus.values()].every((v) => v === 0)
      d.hedef = [...vurus.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    }
    // Hasarlar aynı anda uygulanır
    for (const d of dovusculer) {
      if (basta.get(d.takim)) {
        // Kimse elenmez: yerdeki takımın doğru bilen üyesi hamle yollarsa takım yarım canla kalkar
        if (soru.hamleler.some((h) => h.takim === d.takim)) {
          d.yerde = false
          d.can = KALKIS_CANI
          d.kalkti = true
        }
        continue
      }
      d.alinan = Math.min(d.can, Math.round(hasar.get(d.takim) ?? 0))
      d.can -= d.alinan
      d.yerde = d.can <= 0
    }
  }
  const siralama = [...dovusculer].sort((a, b) => Number(a.yerde) - Number(b.yerde) || b.can - a.can || b.verilen - a.verilen || a.takim - b.takim)
  return { oynanan: o.sorular.length, dovusculer, siralama }
}
