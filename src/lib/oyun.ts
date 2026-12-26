// Akıştaki "oyun" adımı için oyun listesi ve açıklamaları (perde kartı ve akış düzenleyici kullanır).

export type OyunAnahtari = 'takim' | 'halat' | 'hoca' | 'merdiven' | 'zombi' | 'roket' | 'ejderha' | 'arena' | 'kule' | 'kale' | 'orman' | 'okculuk' | 'dart' | 'nisan' | 'kavga'

export interface OyunBilgisi {
  ad: string
  emoji: string
  /** Perdede ve akış düzenleyicide görünen kısa açıklama */
  nasil: string
  /** Tek cümlelik oyun kuralı: oyun seçiminde, lobide ve soru boyunca perdede yazar */
  kural: string
  /** Soru sonucundan sonra telefonda atış ya da hamle aşaması var */
  beceri?: boolean
  /** "Oyunu başlat" düğmesinin yaptığı iş */
  baslat: string
}

export const OYUNLAR: Record<OyunAnahtari, OyunBilgisi> = {
  takim: {
    ad: 'Takım yarışması',
    emoji: '👥',
    nasil: 'Sınıf üç takıma ayrılır. Herkes telefonundan takımını seçer; sorulara verilen puanlar takım bazında toplanır, üye başına ortalamayla sıralanır.',
    kural: 'Herkes soruyu cevaplar; takımlar üye başına ortalama puana göre sıralanır.',
    baslat: '3 takımlı takım modunu açar.',
  },
  halat: {
    ad: 'Halat çekme',
    emoji: '🪢',
    nasil: 'Sınıf iki takıma ayrılır. Her soruda daha çok bilen takım halatı kendi tarafına çeker; halat ucuna ulaşan takım kazanır, sorular biterse halatı kendi tarafında tutan.',
    kural: 'Daha çok bilen takım halatı kendine çeker.',
    baslat: '2 takımlı takım modunu ve halat görünümünü açar.',
  },
  hoca: {
    ad: 'Hocayla yarış',
    emoji: '🥊',
    nasil: 'Sınıf hocaya karşı oynar. Hoca her soruda cevabını gizlice verir; hoca doğru bilirse hoca, sınıfın en az %60\'ı doğru bilirse sınıf puan alır. Hoca cevap vermezse o soruyu kaybeder.',
    kural: 'Sınıfın en az %60\'ı bilirse puan sınıfın, hoca bilirse hocanın.',
    baslat: 'Hocayla yarış skorunu açar.',
  },
  arena: {
    ad: 'Son kalan arenası',
    emoji: '⚔️',
    nasil: 'Bireysel eleme oyunu. Her öğrencinin canı soru sayısına bağlıdır (soruların %40\'ı kadar yanlış hakkı); canı bitenler arenadan düşer. Ayakta kalıp soruların yarısını bilenler kazanır.',
    kural: 'Her yanlış bir can götürür; ayakta kalan kazanır.',
    baslat: 'Son kalan arenası sahnesini perdede açar.',
  },
  kule: {
    ad: 'Kule yarışı',
    emoji: '🏗️',
    nasil: 'Sınıf 3 takıma ayrılır. Her soruda takım, doğru oranına göre 0-3 blok ekler; takımın yarısından fazlası bilmezse rüzgâr üst bloğu düşürür. Önce hedef yüksekliğe çıkan takım kazanır.',
    kural: 'Takımın doğru oranı kulesine blok ekler; yarıdan fazlası bilmezse üst blok düşer.',
    baslat: '3 takımlı takım modunu ve kule sahnesini açar.',
  },
  kale: {
    ad: 'Kale kuşatması',
    emoji: '🏰',
    nasil: 'Her takımın kendi kalesi vardır. Doğru bilen öğrenci 10 saniye içinde telefonundan hedef kaleyi seçer ve mancınık zamanlama atışı, asker hücumu ya da kalkan-onarım hamlesi yapar. Dış suru yıkıp iç kaleyi düşüren kazanır.',
    kural: 'Doğru bil, komuta ver: mancınıkla nişan al, askerle hücum et ya da kalkan aç.',
    beceri: true,
    baslat: 'Takımlı modu ve stratejik kale kuşatması sahnesini açar.',
  },
  orman: {
    ad: "Orman'dan eve dönüş",
    emoji: '🌲',
    nasil: 'Öğrenciler ormanda kaybolmuştur; her doğru bir adım, her yanlış ya da cevapsız bir kalp götürür. 3 kalbi biten kurda yakalanır, üst üste 3 doğru fener bulup kalp kazandırır. Eve varanlar evin ışığını yakar.',
    kural: 'Doğru cevap bir adım ilerletir, yanlış cevap bir kalp götürür.',
    baslat: 'Orman patikası sahnesini perdede açar.',
  },
  nisan: {
    ad: 'Keskin Nişancı',
    emoji: '🔭',
    nasil: 'Her doğru cevap bir atış (mantar mermi) kazandırır, en çok 3 birikir. Öğrenci zorluğa göre 8-12 saniye içinde telefonundaki dürbünle yürüyen balon, teneke ve dronları vurur; küçük ve hızlı hedef daha çok puan getirir. Aynı hedefi ilk vuran tam, sonrakiler %70 puan alır.',
    kural: 'Doğru bil, atış kazan: atışların birikir, istediğin soruda dürbünle hedef vurursun.',
    beceri: true,
    baslat: 'Nişan alanını perdede açar.',
  },
  kavga: {
    ad: 'Mahalle Kapışması',
    emoji: '🥋',
    nasil: '2 ya da 3 takım, takım başına bir dövüşçü. Doğru bilen öğrenci 8 saniye içinde telefonunda yumruk, uçan tekme ya da salto seçer; salto yumruğu boşa çıkarır, yumruk tekmeyi keser, tekme saltoyu yakalar. Kimse elenmez: yerdeki takımı doğru bilen üyeleri kaldırır.',
    kural: 'Doğru bil, hamle kazan: yumruk, tekme ya da salto seç ve rakip takıma vur.',
    beceri: true,
    baslat: 'Sokak sahnesini perdede açar.',
  },
  okculuk: {
    ad: 'Hedefi Vur: Okçuluk',
    emoji: '🏹',
    nasil: 'Her doğru cevap bir atış kazandırır. Öğrenci 8 saniye içinde telefonunda salınan nişanı durdurur; rüzgâr nişanı kaydırır. Halka ne kadar içteyse puan o kadar yüksektir.',
    kural: 'Doğru bil, atış kazan: salınan nişanı durdur, ok ne kadar ortaya saplanırsa o kadar puan.',
    beceri: true,
    baslat: 'Okçuluk hedefini perdede açar.',
  },
  dart: {
    ad: 'Hedefi Vur: Dart',
    emoji: '🎯',
    nasil: 'Her doğru cevap bir atış kazandırır. Rüzgâr yoktur ama nişan çok daha hızlı salınır; 8 saniye içinde durdur. Puan halkanın karesidir: kenarda 1, tam isabette 100, altın noktada 121. Süre dolarsa atış kendiliğinden yapılır ve puanı yarımdır.',
    kural: 'Doğru bil, atış kazan: hızlı nişanı ortada durdur; puan merkeze doğru katlanır.',
    beceri: true,
    baslat: 'Dart hedefini perdede açar.',
  },
  roket: {
    ad: 'Roket yarışı',
    emoji: '🚀',
    nasil: 'Her öğrenci perdede ilk adıyla bir roket olur. Doğru cevap roketi ileri iter ve telefonda turbo ibresini yeşilde durdurarak ek itki kazandırır; yanlışta motor arızası olur. Bitiş çizgisine ilk varanlar podyuma çıkar.',
    kural: 'Doğru bil, turbo ibresini yeşilde durdur ve roketini ileri fırlat.',
    beceri: true,
    baslat: 'Roket yarışı sahnesini perdede açar.',
  },
  ejderha: {
    ad: 'Ejderha savaşı',
    emoji: '🐉',
    nasil: 'Bütün sınıf birlikte bir ejderhaya karşı savaşır. Doğru bilen öğrenci telefonundan gezinen nişanla ejderhanın göz, kalp, kafa ya da gövdesine ok atar; zayıf noktalar kat kat fazla hasar verir. Yanlış bilen bir can kaybeder.',
    kural: 'Doğru bil, ejderhanın zayıf noktasına ok at; yanlış cevap bir can götürür.',
    beceri: true,
    baslat: 'Ejderha savaşı sahnesini perdede açar.',
  },
  zombi: {
    ad: 'Zombi kaçışı',
    emoji: '🧟',
    nasil: 'Sınıf bir piramidin zirvesine çıkmaya çalışır; her öğrenci perdede ayrı bir karakterdir. Doğru cevap bir kat yükseltir, zombiler her soruda yaklaşır. Oyun sonunda sınıfın %60\'ı yakalanmadan kalırsa kurtulur. Doğru bilen telefonunda tek sorularda barikat kurar (yeterince kişi tutturursa sürü yarım adım geri çekilir), çift sorularda arkadaşını kurtarır (yakalanan oyuna döner).',
    kural: 'Doğru cevap seni bir kat yukarı çıkarır; zombiler her soruda yaklaşır.',
    baslat: 'Zombi kaçışı piramidini perdede açar.',
  },
  merdiven: {
    ad: 'Bilgi merdiveni',
    emoji: '🪜',
    nasil: 'Sınıf tek bir yarışmacı gibi basamak çıkar. Cevap verenlerin en az yarısı doğru bilirse bir basamak çıkılır; yanlışta son güvenli basamağa inilir. İki jokeri var.',
    kural: 'Sınıfın en az yarısı bilirse bir basamak çıkılır.',
    baslat: 'Bilgi merdivenini açar.',
  },
}

export type OyunGrubu = 'bireysel' | 'takim' | 'birlikte'

/** Oyunun asıl oynanışı (yukarıdaki açıklamalardan): herkes kendi adına, takımlar birbirine karşı ya da bütün sınıf tek hedefe karşı */
export const OYUN_GRUBU: Record<OyunAnahtari, OyunGrubu> = {
  roket: 'bireysel',
  orman: 'bireysel',
  arena: 'bireysel',
  okculuk: 'bireysel',
  dart: 'bireysel',
  nisan: 'bireysel',
  kale: 'takim',
  kule: 'takim',
  halat: 'takim',
  kavga: 'takim',
  takim: 'takim',
  ejderha: 'birlikte',
  zombi: 'birlikte',
  merdiven: 'birlikte',
  hoca: 'birlikte',
}

/** Oyun listelerindeki üç başlık ve altındaki oyunlar */
export const OYUN_BASLIKLARI = (
  [
    ['bireysel', '🧑 Bireysel'],
    ['takim', '👥 Takım'],
    ['birlikte', '🤝 Bütün sınıf birlikte'],
  ] as const
).map(([grup, ad]) => ({ grup, ad, oyunlar: (Object.keys(OYUN_GRUBU) as OyunAnahtari[]).filter((o) => OYUN_GRUBU[o] === grup) }))

const TAKIMLI_ANLATIM = 'Doğru cevap takımınızı ileri taşır.'
const SINIF_ANLATIM = 'Doğru cevap sınıfı ileri taşır.'
const BIREYSEL_ANLATIM = 'Doğru cevap sizi ileri taşır.'

/** Hocanın öğrenciye söyleyeceği kısa anlatım */
export const OYUN_ANLATIMI: Record<OyunAnahtari, string> = {
  okculuk: 'Soruyu doğru bilen bir atış kazanır. Yanlış bilen de izler, sonraki soruda yine kazanır. Bilginiz size atış verir, atış puanınıza ekler.',
  dart: 'Soruyu doğru bilen bir atış kazanır. Yanlış bilen de izler, sonraki soruda yine kazanır. Bilginiz size atış verir, atış puanınıza ekler.',
  nisan: 'Her doğru cevap bir mermi. Mermiler birikir, istediğiniz soruda kullanırsınız.',
  kavga: 'Takımınız soruyu bilirse mahalleye hamle hakkı kazanır. Hamleyi takım içinde sırayla kullanırız.',
  takim: TAKIMLI_ANLATIM,
  halat: TAKIMLI_ANLATIM,
  kule: TAKIMLI_ANLATIM,
  kale: 'Soruyu doğru bilen 10 saniye içinde hedef kaleyi seçer; mancınık zamanlama atışı, asker hücumu ya da kalkan-onarım komutu verir.',
  ejderha: 'Soruyu doğru bilen telefonundan ejderhanın göz, kalp ya da kafasına nişan alıp ok atar; zayıf noktalar çok daha fazla hasar verir.',
  merdiven: SINIF_ANLATIM,
  hoca: SINIF_ANLATIM,
  arena: BIREYSEL_ANLATIM,
  orman: BIREYSEL_ANLATIM,
  roket: 'Soruyu doğru bilen roketini ilerletir, ardından telefonunda turbo ibresini yeşilde durdurup ek itki kazanır.',
  zombi: BIREYSEL_ANLATIM,
}

/** Başka panellerin (takım, merdiven) dinlediği, oyunun başlatıldığını bildiren tarayıcı olayı. */
export const OYUN_OLAYI = 'amfi-oyun'

/** Hem bireysel hem takımla oynanabilen oyunlar: takım seçilirse (grup sayısı verilirse) öğrenciler takımlara ayrılır, oyunun sahnesi aynı kalır, sıralama ve final takım bazında da gösterilir. Sınıfça birlikte oynanan oyunlarda (ejderha, zombi, merdiven, hoca) takım bölünmesi açılmaz. */
export const TAKIM_SECILEBILIR: OyunAnahtari[] = ['okculuk', 'dart', 'nisan']
