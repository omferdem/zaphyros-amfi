# v0.133.0 denetim raporu (23 Aralık 2026)

Yerel üretim derlemesi, canlı veritabanı, uydurma test verisi. Süren ders yokken koşuldu.

| Denetim | Sonuç |
|---|---|
| Birim testleri | 423 geçti |
| Senaryo 45 (Etkinlik, öneri, lobi; Araçlar; menü; telefon; kumanda önerisi) | 26 denetim geçti |
| Senaryo 32, 37, 38, 39, 40, 9, 8, 2 | 70 denetim geçti; 38 kumandadaki düğmeleri dört durumda taradı, etkisiz düğme yok |
| Mod testi (30 takma ad, yoklama, kumanda) | 19 denetim geçti |
| Süre ayarı testi | 23 denetim geçti |
| Hâlâ buradayım testi | Geçti |
| Tek ekran (sahne) testi | 16 geçişin hiçbirinde birden fazla sahne yok |
| Taşma denetimi | 0 bulgu |
| Görsel denetim (Zapoot, projeksiyon) ve lazer/kalem testi | İhlal yok |

1366x768 ve 1920x1080 ekran görüntülerine tek tek bakıldı: çubuk, Etkinlik, Araçlar, ⋯ menüsü, oyun sihirbazı, lobi.

## Ölçülen kabul koşulları
- ⋯ menüsü 1366x768'de, yoklama açıkken de (en kalabalık hâli) kaydırma çubuğu olmadan sığıyor: içerik 633, alan 633 piksel.
- Etkinlik, öneri, lobi: iki tıklama (iki boyutta da).

## Bulunup düzeltilenler
- Aynı sekmede bir dersten ötekine geçilince ekran görüntüsü tercihi yeni derse uygulanmıyordu.
- Oyun sihirbazı önerideki takım sayısını kullanmıyordu.

## Eskimiş testler (ürün hatası değildi)
- Senaryo 9: menü seçimden sonra kapandığı için "Tam ekran" bulunamıyordu.
- Senaryo 37: akış seçici v0.131'den beri "değiştir" altında.
- Süre ayarı testi: Esc menüyü kapattığı için "Sıfırla" adımı menüyü bulamıyordu.

## Yapılmadı
- Gerçek telefonda ve gerçek projeksiyonda denenmedi.
- `PaketGecisi.tsx` içindeki eski oyun seçici (KahootSecici) hiçbir yerde kullanılmıyor; istenmediği için silinmedi.
- "Dersin ilk 10 dakikası" bilgisi perdeden gelir. Sahne kapalıysa telefon kendi giriş anını esas alır.
