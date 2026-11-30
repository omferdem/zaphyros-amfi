# v0.77 kontrol raporu (30 Kasım 2026)

Kapsam: v0.77.1 görsel işleme, v0.77.5 birleşik sürüm (görsel bağlama, yerel pencereler, eski maddeler, küçük hatalar), v0.77.6 etkinlik metinleri, v0.77.7 rozetler, v0.77.8 küçük düzeltme. Canlı: https://zapedu.app/. Bütün denemeler geçici test hocası ve uydurma verilerle.

Prompttaki v0.77.2, .3, .4 aynı dosyalara dokunduğu için tek sürümde (v0.77.5) yayınlandı. v0.77.0 numarası kullanılmadı.

## Canlıda doğrulananlar

| Test | Sonuç | Görüntü |
|---|---|---|
| 40 bot: Kule, Kale, Mahalle Kapışması (tek sahne, takım enerji toplamı = üyelerin toplamı, 40 kişi) | üç oyunda üçer soru geçti | `canli-40/` |
| Yoklama: iki tur, birleşme, kodla giriş, yedek mod, etkinlikte yoklama yok | 19/19 | `mod-canli/` |
| Arayüz görselleri: panel, telefon, lobi, Kule/Kale, final; 404 ve kırık resim yok; emoji yedeği | 36/36 | `gorsel-ui-canli/` |
| Mahalle Kapışması ve Keskin Nişancı uçtan uca | geçti | `canli/` |
| Etkinlik ve ders bitirme metinleri, bitiş görselleri | 12/12 | `bitis-canli/` |
| Rozetler: sekiz kural, iki mod, hoca şeridi, telefon | 26/26 | `rozet-canli/` |
| Kumanda ve perde maddeleri (#4, #5, #7, #11, #14, #16, #18, final rozet şeridi) | 11/11 (v0.77.8) | `kumanda/` |

Yeni arayüz görsellerinin ilk açılış yükü: panel 87 KB, öğrenci telefonu 181 KB (sınır 400 KB).

## Bölüm 2: v0.72 Bölüm 5 maddeleri

| # | Durum | Açıklama |
|---|---|---|
| 2 | kısmen | Katman rolü `useSahne` ile vardı, `data-katman` eklendi. `.perde-alan` sınıfı oyun dışında lobi ve çizim katmanında da kullanılıyor. |
| 3 | var | Soru sayısı sunucudan gelir (kod incelemesi). Bunun için ayrı test yazılmadı. |
| 4 | kısmen | Oyun adı, soru n/N, cevap sayısı, takım toplamları ve yeni kalan süre var. "Sahne onayı" yalnız adım geçişinde gösterilen "Perdeye gönderildi" (sunucuya yazıldığı anlamında). |
| 5 | var | Gönderiliyor / gönderildi bildirimi. |
| 7 | var | Önceki/Sonraki alta sabit. |
| 8 | kısmen | Sayı sihirbazda seçilir; perdedeki takım menüsü süren oyunun kaldırdığı sayılarla sınırlandı. İki giriş noktası duruyor. |
| 9 | var | "kişi · toplam enerji · ort." ve `data-enerji` / `data-takim`. |
| 11 | var | Test edildi. |
| 12 | var | Sahne geçişi 100 ms bekleme + 180 ms belirme. |
| 13 | var | Sahne ve panel başlıkları `OYUNLAR` kaynağından. |
| 14 | var | Test edildi. |
| 15 | var | Kod 28 ile 31 px (720 ve 1080 yükseklikte). |
| 16 | var | Perde menüsünde "açık / kapalı"; kumandada son seçim işaretli (perdenin gerçek durumu telefondan okunamaz). |
| 17 | var | "Lazeri kapat" ayrı satırda. |
| 18 | var | Görünürlük olayıyla karekodun hemen istendiği ölçüldü; gerçek arka plan sekmesiyle elle denenmedi. |

## Bölüm 3

1. Puan yoksa kazanan yazılmaz; eşitlikte "Berabere". v0.77.8: takımların hiçbiri puan almadıysa takım satırı da yazılmaz.
2. Katılım adresi `index.html` atılarak kurulur. Prompttaki sabit `SITE_ADRESI` kullanılmadı: `CLAUDE.md` kurulum adresinin koda gömülmesini yasaklıyor.
3. Etkinlikte lobi açıkken yoklama bileşeni kurulmaz.
4. `sessions.bitis_nedeni` (0062): hoca / yeni_etkinlik. "sure" ve "hata" değerleri ayrılmış durumda, bunları yazan bir yol henüz yok. Neden, oturum sayfasında görünür.

## Çalışma sırasında bulunan ve düzeltilen

- Sonuç açıldığında hiç cevap yoksa perde boş kalıyordu (v0.76.2'de de vardı). `scripts/sahne-sonuc-testi.mjs` 14 oyunda denetler.

## Rozetler: kurallardan sapmalar ve yorumlar

- "5'li seri" ve "Geri dönüş": cevaplanmayan soru seriyi bozar.
- Derste rozet yalnız kayıtlı öğrenciye (yoklaması ya da numarayla katılımı olana) verilir; yalnız takma adla katılan alamaz.
- "Takım lideri", "Sessiz kahraman" oyun finalinde de hesaplanır: aynı oturumda takımlar değişirse birden çok kişi alabilir.
- "Soru avcısı" ve "Tam yoklama" oturum bitince verilir.
- "Tam yoklama": tek turlu derste yoklaması olan herkes alır. Elle yazılan yoklama tam sayılır. v0.77.7'den önceki derslerde tur kaydı yoktur.
- Çerçeveler (`ui-cerceve-*`) bu işe dahil edilmedi; avatar görselleri etkinlikte takma adın yanında kullanılıyor.

## Prompttan bilerek ayrılınan diğer yerler

- Hedef tahtaları çizim olarak kaldı: `ok-hedef-tahta` ve `ok-dart-tahta` halkaları puan halkalarıyla örtüşmüyor.
- Mahalle Kapışması'nda hasar sunucunun yazdığı hamle sayılarından perdede hesaplanır (canlar sunucuda saklanmaz). Salto için ayrı "2 saniye havada" zamanlaması yok; saltonun yumruğu boşa çıkarması kuralıdır.
- "Mahalle Kahramanı" soru puanı en yüksek olandır.

## Denenmedi

- Gerçek telefon (Android, iPhone): Keskin Nişancı dürbün sürükleme, Hedefi Vur salınımı, titreşim.
- Gerçek projeksiyon, ses çakışması, 40'tan fazla katılımcı.
- Gerçek kamerayla karekod yoklaması.

## Bilinen küçük kusurlar (düzeltilmedi)

- Telefon genişliğinde açılan hoca perdesinde çok uzun soru ve şıklar kesiliyor; 1024 genişlikte uzun sorunun son satırı kısalıyor.
- Bazı yorum cümlelerinde sayı eki uyumsuz ("%73'i").
- Öğrenci ekranında alttaki tepki şeridi takım bildiriminin üstüne biniyor.
