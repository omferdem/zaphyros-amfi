# v0.134.0 denetim raporu (23 Aralık 2026)

Yerel üretim derlemesi, canlı veritabanı, uydurma test verisi. Süren ders yokken koşuldu.

| Denetim | Sonuç |
|---|---|
| Birim testleri | 426 geçti (3'ü yeni) |
| Senaryo 46 (lobide soru sayısı, düğme adları, kapalı sahnede kumanda) | 14 denetim geçti |
| Senaryo 2, 5, 8, 9, 14, 26, 27, 37, 39, 40 | Geçti |
| Senaryo 38 (kumanda düğme taraması) | Dört durumda tarandı, etkisiz düğme yok |
| Senaryo 45 | Yalnız koşulduğunda iki kez 26 denetim geçti. Birim testleriyle aynı anda koşulan ilk denemede kaldı: adım değişikliği geç ulaşınca açık panel kapanmış görünüyor; teste bekleme eklendi |
| Bitirme metinleri testi | 12 denetim geçti |
| Tek ekran (sahne) testi | 16 geçişin hiçbirinde birden fazla sahne yok |
| Taşma denetimi | 0 bulgu |
| Görsel denetim (Zapoot, projeksiyon) | İhlal yok |

1366x768, 1920x1080 ve 768 genişlikteki görüntülere tek tek bakıldı.

## Ekrana bakarken bulunup düzeltilenler
- Soru sayısı satırı 1366'da karekodu panelden taşırıyordu; Başlat ile aynı satıra alındı.
- "Geri al" bandı lobide Başlat düğmesinin üstüne biniyordu.
- İlk sorudaki sahne, oyun kaç soruluk olursa olsun "0 / 12" yazıyordu.

## Yapılmadı
- Gerçek telefonda ve gerçek projeksiyonda denenmedi.
- Lobide zorluk değiştirilemez; onun için Etkinlik > Oyunlar gerekir.
