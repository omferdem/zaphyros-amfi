# v0.136.0 denetim raporu (23 Aralık 2026): sınıf filmi

Yerel üretim derlemesi, canlı veritabanı, uydurma test verisi. Süren ders yokken koşuldu (son ders 17:22'de bitmişti).

| Denetim | Sonuç |
|---|---|
| Birim testleri | 473 geçti (12'si yeni: az veri, tek şube, hepsi doğru, eşikler, gizlilik, dosya) |
| `scripts/film-testi.mjs`: 1366x768, 1920x1080, 1024x600, 390x844; uzun sorular ve 7 şube | Hiçbir sahnede taşma yok; hareketsiz kipte animasyon sayısı 0; tuşlar çalışıyor |
| Senaryo 49 (film: hafta planı, dönem özeti, düzenleme, oynatma, tek dosya) | 19 denetim geçti |
| Senaryo 5, 6, 8, 14, 26, 27, 37, 39, 40 | 50 denetim geçti |
| Senaryo 38 (kumanda düğme taraması) | Dört durumda tarandı, etkisiz düğme yok |
| Senaryo 45 (yalnız koşuldu) | 26 denetim geçti |
| Bitirme metinleri testi | Geçti |
| Tek ekran (sahne) testi | 16 geçişin hiçbirinde birden fazla sahne yok |
| Taşma denetimi | 0 bulgu |
| Görsel denetim | Bütün oyunlar, slayt, yoklama ve Zapoot, dört ekran boyu: ihlal yok. Projeksiyon ve telefon görüntülerine bakıldı |

## Gizlilik denetimi
- Senaryo 49'da 25 TEST-BOT öğrencisi numarasıyla katılıp 137 cevap verdi. İnen HTML dosyasında adları, soyadları ve numaraları tek tek arandı: 0 sonuç. 3 kişilik şubenin adı da dosyada yok.
- Birim testinde takma ad, öğrenci kimliği ve cihaz kimliği de arandı: 0 sonuç.
- Film yalıtılmış çerçevede oynar; sitenin verisine ve hoca girişine erişemez.

## Görüntülere bakarken bulunup düzeltilenler
- Uzun soruda içerik üstten taşıyordu ve ilk ölçüm bunu görmüyordu.
- Sıkıldım grafiğinin dakika sayıları üst üste biniyordu; denetime de eklendi.
- "Kapat (Esc)" düğmesi sahne sayacının üstüne biniyordu; filmin alt şeridine alındı.
- Az metinli sahneler perdede küçük kalıyordu; büyütüldü.

## Kurallar
- En hızlı cevapta 0,3 saniyenin altı ölçüm kayması sayılır, gösterilmez.
- Tam puan: en az 5 soru sorulan bir derste bütün soruları bilen kişi.
- Sıkıldım grafiği en az 3 basış ister. Kişi sayısı, telefonu yoklamayla bir öğrenciye bağlıysa öğrenci, değilse telefon sayılarak bulunur.
- Ciddi quiz cevapları filme girmez, yalnız derste ve yarışmada verilen cevaplar girer.

## Yapılmadı
- İstekte sözü edilen `sinif-filmi-ornek.html` bu oturuma ulaşmadı ve bilgisayarda bulunamadı. Film yazılı tarife göre yapıldı, örnekle karşılaştırılmadı; `docs/sinif-filmi-ornek.html` bu yüzden yok.
- Gerçek ders verisiyle, gerçek projeksiyonda ve gerçek sunum kumandasıyla denenmedi.
- Filmde ses yok.

Depo büyümesin diye oyun ekranlarının görüntüleri bakıldıktan sonra silindi; film, hazırlık sayfası ve Zapoot görüntüleri bu klasördedir.
