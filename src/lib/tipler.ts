/** Akademik dönem (ör. "2026-2027 Güz"). Gelecek dönemler önceden açılabilir. */
export interface Donem {
  id: string
  ad: string
  baslangic: string
}

/** Bir dönemdeki ders şubesi: kendi sınıf listesi, oturumları ve yoklaması vardır. */
export interface Ders {
  id: string
  subject_id: string
  term_id: string
  ad: string
  kod: string | null
  donem: string | null
  sube: string | null
  /** Elle verilen sıra (boşsa ada göre doğal sıra) */
  sira?: number | null
  /** Şubenin kaç yoklama (hafta ya da ders) alacağı ve birimi */
  yoklama_sayisi?: number
  yoklama_birimi?: 'hafta' | 'ders'
  olusturuldu: string
}

/** Hafta planında bir şubenin bir akışla yaptığı oturum (şube x hafta özeti). */
export interface PlanSatiri {
  course_id: string
  lesson_id: string
  oturum_id: string
  basladi: string
  katilan: number
  mevcut: number
}

export interface Ogrenci {
  id: string
  course_id: string
  ogrenci_no: string
  ad_soyad: string
  /** Misafir öğrencide: asıl kaydın (başka şubedeki) kimliği */
  asil_id?: string | null
}

export interface Oturum {
  id: string
  course_id: string
  baslik: string | null
  yoklama_acik: boolean
  /** Oturumun modu; modun tek kaynağıdır */
  tur?: 'ders' | 'etkinlik'
  basladi: string
  bitti: string | null
  lesson_id: string | null
  aktif_adim: string | null
  /** Perdedeki Zapoot oyun turu (boşsa oyun yok) */
  aktif_tur?: string | null
  soru_durum: 'acik' | 'sonuc' | null
  telefon_modu: boolean
  ekran_goruntusu?: boolean
  /** Hocanın toplu süre ayarı (sn); boşsa soruların kendi süresi */
  sure_ezme?: number | null
  /** Duraklatma anı (boşsa sürüyor) */
  duraklatildi?: string | null
  /** Oturumun ait olduğu yoklama haftası (boşsa ek ders ya da yoklamasız oturum) */
  hafta_no?: number | null
}

/** Dönemler arasında ortak ders içeriği: akışlar ve sunumlar buna bağlıdır. */
export interface Icerik {
  id: string
  ad: string
}

export interface Sunum {
  id: string
  subject_id: string
  ad: string
  kaynak: 'pdf' | 'pptx' | 'ppt'
  durum: 'hazir' | 'cevriliyor' | 'hata'
  sayfa_sayisi: number
  metinler: string[]
  gorseller_hazir: boolean
  olusturuldu: string
}

export interface Akis {
  id: string
  subject_id: string
  ad: string
  sira: number
  olusturuldu: string
}

export interface Soru {
  id: string
  subject_id: string
  soru: string
  dogru: string
  yanlislar: string[]
  sure_sn: number
  ek: Record<string, string>
  olusturuldu: string
}

export type AdimTuru = 'yoklama' | 'slayt' | 'soru' | 'fikir' | 'oylama' | 'video' | 'oyun'

/** Etkinlik adımlarının ayarı: fikir ve oylamada soru, oylamada iki etiket, videoda adres ve başlık. */
/** Akışta tek kart olarak duran etkinlik: soruları soru bankasındadır */
export interface KartEtkinligi {
  tur: 'zapoot' | 'oyun' | 'quiz' | 'bulmaca'
  /** Soruların geldiği paketin adı (kartta konu olarak görünür) */
  paket: string
  sorular: string[]
  oyun?: string
  /** Takım sayısı; boşsa bireysel */
  grup?: number | null
  /** Soru (bulmacada kelime) başına saniye; boşsa soruların kendi süresi */
  soruSure?: number | null
  zorluk?: 'kolay' | 'orta' | 'zor'
  /** Quizin toplam süresi */
  sureDk?: number
  /** Bulmacada kelime sayısı */
  adet?: number
  /** true ise serbest çengel bulmaca (tüm tahta açık); boşsa sıralı kare bulmaca */
  cengel?: boolean
}

export interface AdimAyari {
  soru?: string
  etiketler?: string[]
  url?: string
  baslik?: string
  /** Oyun adımında: 'takim' | 'halat' | 'hoca' | 'merdiven' */
  oyun?: string
  aciklama?: string
  /** Fikir ve oylama adımında cevap süresi (saniye); yoksa süresiz */
  sure_sn?: number
  /** Fikir adımının kipi: 'bulut' (varsayılan), 'firtina' ya da 'acik' */
  mod?: 'bulut' | 'firtina' | 'acik' | 'gorsel_secim' | 'gorsel_siralama'
  /** Görselli anketin seçenekleri (2-10) ve gelişmiş etkinlik alt kipi */
  secenekler?: { ad: string; gorsel?: string; sag?: string; kip?: 'pin' | 'barometre' | 'eslestir' | 'dogru_sira' }[]
  /** Görselde bul (pin) sorusunun doğru hedef bölgesi (0-100 yüzde; yalnız hocada durur) */
  pin?: { x: number; y: number; g: number; yk: number }
  /** Eşleştirme ve doğru sıralamada beklenen seçenek dizilimi (yalnız hocada durur) */
  dogruSira?: number[]
  /** Metin kartı: adresi olmayan video adımı; metin baslik alanında durur */
  kart?: boolean
  /** Etkinlik kartı (Zapoot, oyun, quiz, bulmaca); `kart` da true olur */
  etkinlik?: KartEtkinligi
  /** Slayt arasına konan tek soruluk durak (soru, kelime bulutu, oylama) */
  durak?: boolean
  /** Kare bulmacanın kelimesi: yalnız hocanın ekranı okur, telefona gitmez */
  bulmaca?: { no: number; yatay: boolean; x: number; y: number; kelime: string; ipucu: string }
  /** Serbest çengel bulmaca tahtası: yalnız hocanın ekranı okur, telefona gitmez */
  cengel?: { en: number; boy: number; takim?: number; kelimeler: { no: number; yatay: boolean; x: number; y: number; kelime: string; ipucu: string }[] }
  /** Hocanın bu adım için notu (yalnızca düzenleme ekranında görünür) */
  not?: string
}

export interface Adim {
  id: string
  lesson_id: string
  sira: number
  tur: AdimTuru
  presentation_id: string | null
  sayfa_no: number | null
  question_id: string | null
  ayar: AdimAyari
  /** Zapoot oyun turu (boşsa ders akışının kendi adımı) */
  tur_id?: string | null
}

/** Öğrenci ve kumandanın gördüğü ders durumu (ders_durumu / kumanda_durumu RPC'leri). */
export interface DersDurumu {
  ders: string
  baslik: string | null
  bitti: boolean
  yoklama_acik: boolean
  telefon_modu?: boolean
  /** Öğrenci telefonunda "Ekran görüntüsü" düğmesi görünsün mü (boşsa evet) */
  ekran_goruntusu?: boolean
  adim: {
    id: string
    tur: AdimTuru
    sira: number
    toplam: number
    sunum: string | null
    sayfa_no: number | null
    sayfa_sayisi: number | null
    metin: string | null
    /** Telefon modunda slayt görselinin depo yolu */
    gorsel?: string | null
    // Soru adımında
    soru?: string
    secenekler?: string[]
    sure_sn?: number
    soru_durum?: 'acik' | 'sonuc' | null
    kalan_ms?: number | null
    /** Hoca duraklattıysa true; kalan süre bekler */
    duraklatildi?: boolean
    /** Hocanın toplu süre ayarı (sn); yoksa sorunun kendi süresi geçerli */
    sure_ezme?: number
    cevap_sayisi?: number
    /** Oyun turunun son 3 sorusu: doğru cevabın puanı iki katı */
    final_turu?: boolean
    dogru_index?: number | null
    dagilim?: number[] | null
    /** Yarı yarıya jokeri: telefonda silinen şıkların sırası */
    elenen?: number[] | null
    // Beyin fırtınası, oylama ve video adımlarında (soru, soru_durum ve cevap_sayisi alanları ortaktır)
    video?: string | null
    fikirler?: { m: string; n: number }[]
    /** Fikir adımının kipi: kelime bulutu, beyin fırtınası ya da açık uçlu soru */
    mod?: 'bulut' | 'firtina' | 'acik'
    /** Açık uçlu soruda cevaplar hoca yansıtana kadar perdeye gönderilmez */
    gizli_cevap?: boolean
    etiketler?: string[]
    /** Görselli anket: 'secim' ya da 'siralama'; seçenekler ve sonuçta dizilimler */
    anket?: 'secim' | 'siralama'
    anket_secenekleri?: { ad: string; gorsel?: string; sag?: string; kip?: 'pin' | 'barometre' | 'eslestir' | 'dogru_sira' }[]
    siralamalar?: { o: string; n: number }[] | null
    /** Oylamada sonuç açıklanınca [sol, sağ] oy sayısı */
    sayilar?: number[] | null
    gerekceler?: { t: number; m: string }[] | null
  } | null
}

export interface PuanSatiri {
  ad: string
  /** Sunucunun oyuncu anahtarı (0065) */
  k?: string
  puan: number
  dogru: number
  /** En uzun doğru serisi */
  seri?: number
  sira: number
}

export interface Yoklama {
  session_id: string
  student_id: string
  yontem: 'qr' | 'elle' | 'kod'
  zaman: string
  /** Ders ortası "hâlâ buradayım" doğrulaması (yoksa boş) */
  ara_dogrulama?: string | null
  /** Başka şubede misafir olarak katıldığı için bu şubenin oturumunda var sayılan kayıt (gerçek kayıt değil) */
  baska_sube?: boolean
}
