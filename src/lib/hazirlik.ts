// Ders öncesi hazırlık kontrolünün saf değerlendirmesi: toplanan bilgiler yeşil / sarı / kırmızı satırlara çevrilir.

export type Renk = 'yesil' | 'sari' | 'kirmizi'

export interface HazirlikSatiri {
  renk: Renk
  baslik: string
  not: string
}

export interface SubeBilgisi {
  ad: string
  ogrenci: number
  /** Şubenin içeriğindeki soru paketleri (adı olan, tekrarsız) */
  paket: number
  /** Açık dersi varsa kodu; ders açık ama kod alınamadıysa null, açık ders yoksa undefined */
  kod?: string | null
}

export interface HazirlikBilgisi {
  /** null: sunucuya ulaşılamadı */
  subeler: SubeBilgisi[] | null
  realtime: boolean
  sesEfekti: boolean
  muzik: boolean
  tamEkran: boolean
}

const satir = (renk: Renk, baslik: string, not: string): HazirlikSatiri => ({ renk, baslik, not })

export function hazirlikSatirlari(b: HazirlikBilgisi): HazirlikSatiri[] {
  const s: HazirlikSatiri[] = [
    b.subeler ? satir('yesil', 'Sunucu bağlantısı', 'Veritabanı yanıt veriyor.') : satir('kirmizi', 'Sunucu bağlantısı', 'Sunucuya ulaşılamadı. İnterneti kontrol et; sürüyorsa Supabase projesi duraklatılmış olabilir.'),
    b.realtime ? satir('yesil', 'Canlı bağlantı', 'Telefonlar perdeyi anında izleyebilir.') : satir('kirmizi', 'Canlı bağlantı', 'Canlı kanal açılmadı. Ağ WebSocket bağlantısını engelliyor olabilir; başka ağ dene.'),
    b.sesEfekti || b.muzik
      ? satir('yesil', 'Ses', `Efekt ${b.sesEfekti ? 'açık' : 'kapalı'}, müzik ${b.muzik ? 'açık' : 'kapalı'}.`)
      : satir('sari', 'Ses', 'Ses ve müzik kapalı. İstersen sahnedeki menüden aç.'),
    b.tamEkran ? satir('yesil', 'Tam ekran', 'Bu tarayıcı destekliyor.') : satir('sari', 'Tam ekran', 'Bu tarayıcı tam ekrana geçemiyor; F11 dene.'),
  ]
  for (const d of b.subeler ?? []) {
    const eksik = [d.ogrenci === 0 && 'öğrenci listesi boş', d.paket === 0 && 'soru paketi yok', d.kod === null && 'ders açık ama kodu alınamadı'].filter(Boolean)
    const kod = d.kod ? `Açık dersin kodu ${d.kod}.` : d.kod === undefined ? 'Ders kodu ders başlayınca oluşur.' : ''
    const ozet = `${d.ogrenci} öğrenci, ${d.paket} soru paketi. ${kod}`.trim()
    s.push(eksik.length ? satir('sari', d.ad, `${eksik.join(', ')}. ${ozet}`) : satir('yesil', d.ad, ozet))
  }
  return s
}

export function genelRenk(satirlar: HazirlikSatiri[]): Renk {
  return satirlar.some((s) => s.renk === 'kirmizi') ? 'kirmizi' : satirlar.some((s) => s.renk === 'sari') ? 'sari' : 'yesil'
}
