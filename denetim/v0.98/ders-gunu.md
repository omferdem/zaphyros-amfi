# Ders günü senaryoları

`node scripts/ders-gunu-testi.mjs`: yerel üretim derlemesi, canlı veritabanı, test hocası, Chromium. Gerçek telefon ve gerçek sınıf denemesi değildir (ekran kilidi ve internet kopması benzetimdir).

Sonuç: 52 geçti, 0 kaldı, 1 yol arayüzde yok; sayfa hatası 0.

| Senaryo | Kontrol | Sonuç | Not |
|---|---|---|---|
| 1. Ders açma, karekod, geç gelen | karekod 8 sn içinde değişti (pencere 6 sn) | geçti |  |
| 1. Ders açma, karekod, geç gelen | yoklama kapalıyken kodla gelen derse girer | geçti |  |
| 1. Ders açma, karekod, geç gelen | kodla gelen yoklamaya yazılmaz | geçti |  |
| 2. Hoca sayfasını yenileme | lobi (yoklama ekranı) yenilenince karekod görünür | geçti |  |
| 2. Hoca sayfasını yenileme | soru ortasında yenileme: aynı soru, süre sürüyor | geçti |  |
| 2. Hoca sayfasını yenileme | sonuç ekranında yenileme: sonuç açık kalır | geçti |  |
| 2. Hoca sayfasını yenileme | oyun başında (oyuncu yok) yenileme: boş pist tam ekran açılmaz | geçti |  |
| 2. Hoca sayfasını yenileme | oyuncu gelince büyük sahne açılır | geçti |  |
| 2. Hoca sayfasını yenileme | oyun ortasında yenileme: sahne geri gelir | geçti |  |
| 2. Hoca sayfasını yenileme | "Küçült" tercihi yenilemede korunur | geçti |  |
| 2. Hoca sayfasını yenileme | oyun bitirilince podyum açılır | geçti |  |
| 2. Hoca sayfasını yenileme | oyun sonunda yenileme: podyum geri gelir | geçti |  |
| 2. Hoca sayfasını yenileme | oyun sonunda yenileme: oyun durumu korunur | geçti |  |
| 3. Telefon kilidi / sekme dönüşü | telefon soruyu görür | geçti |  |
| 3. Telefon kilidi / sekme dönüşü | kilit / sekme dönüşünde telefon güncel soruyu gösterir | geçti | Gün sorusu 4? |
| 3. Telefon kilidi / sekme dönüşü | doğru cevaptan sonra beceri (atış) ekranı açılır | geçti |  |
| 3. Telefon kilidi / sekme dönüşü | sekme dönüşünde atış ekranı ya da sonucu durur | geçti |  |
| 3. Telefon kilidi / sekme dönüşü | telefon yenilenince beceri aşaması doğru durumda döner | geçti | ejderha-atis |
| 4. Hoca internetinin kopması | internet kopunca uyarı bandı çıkar | geçti |  |
| 4. Hoca internetinin kopması | bağlantı gelince bant kaybolur | geçti |  |
| 4. Hoca internetinin kopması | aynı soru korunur | geçti |  |
| 5. Yanlışlıkla Bitir / Geri al | "Bitir" onay penceresi açar | geçti |  |
| 5. Yanlışlıkla Bitir / Geri al | vazgeçince ders açık kalır | geçti |  |
| 5. Yanlışlıkla Bitir / Geri al | onaylayınca ders biter ve "Dersi yeniden aç" görünür | geçti |  |
| 5. Yanlışlıkla Bitir / Geri al | yeniden açınca kaldığı soruya döner | geçti |  |
| 5. Yanlışlıkla Bitir / Geri al | yanlış başlatılan oyun "↶ Geri al" ile kalkar, aynı adıma dönülür | geçti | tur 0 |
| 6. Oyundan çıkıp derse dönme | "Derse dön" kaldığı adıma döner | geçti |  |
| 6. Oyundan çıkıp derse dönme | çıkılan oyunun cevapları saklanır | geçti | 4/4 |
| 6. Oyundan çıkıp derse dönme | çıkılan oyuna geri dönme | yok | Arayüzde böyle bir yol yok: "Derse dön" turu kapatır, tekrar açılan oyun baştan başlar. |
| 7. Yedek ve yoklama dışa aktarımı | boş şube yedeği iner | geçti |  |
| 7. Yedek ve yoklama dışa aktarımı | boş şubede rapor açıklama gösterir, hata vermez | geçti |  |
| 7. Yedek ve yoklama dışa aktarımı | boş yedek geri yüklenir | geçti |  |
| 7. Yedek ve yoklama dışa aktarımı | 250 öğrencili şube yedeği eksiksiz (1000 satırı aşan yoklama) | geçti | 250 öğrenci, 5 oturum, 1250 yoklama |
| 7. Yedek ve yoklama dışa aktarımı | Excel dışa aktarımında 250 öğrencinin hepsi var | geçti | 251 satır |
| 7. Yedek ve yoklama dışa aktarımı | 250 öğrencili yedek geri yüklenir | geçti | Yüklendi: 1 şube, 250 öğrenci, 5 oturum, 1250 yoklama kaydı. Aynı adlı şube zaten olduğu için yeni şube adı: yedek. |
| 8. Kapatma sırası ve yeniden açma | oyun bitirilip derse dönülür | geçti |  |
| 8. Kapatma sırası ve yeniden açma | ders bitince yoklama da kapanır | geçti |  |
| 8. Kapatma sırası ve yeniden açma | biten derse kodla girilemez | geçti | {"hata":"kod_yanlis"} |
| 8. Kapatma sırası ve yeniden açma | ertesi gün yeniden açılır, yoklama kapalı kalır | geçti |  |
| 8. Kapatma sırası ve yeniden açma | yoklama menüden yeniden açılır | geçti |  |
| 9. Projeksiyon ve kumanda | 1366x768: araç çubuğu ekrana sığar | geçti | taşma 0px |
| 9. Projeksiyon ve kumanda | 1366x768: "Kodu gizle" ders kodunu kaldırır | geçti |  |
| 9. Projeksiyon ve kumanda | 1366x768: tam ekran düğmesi çalışır | geçti |  |
| 9. Projeksiyon ve kumanda | 1366x768: kumandadan ileri | geçti |  |
| 9. Projeksiyon ve kumanda | 1366x768: kumandadan geri | geçti |  |
| 9. Projeksiyon ve kumanda | 1920x1080: araç çubuğu ekrana sığar | geçti | taşma 0px |
| 9. Projeksiyon ve kumanda | 1920x1080: "Kodu gizle" ders kodunu kaldırır | geçti |  |
| 9. Projeksiyon ve kumanda | 1920x1080: tam ekran düğmesi çalışır | geçti |  |
| 9. Projeksiyon ve kumanda | 1920x1080: kumandadan ileri | geçti |  |
| 9. Projeksiyon ve kumanda | 1920x1080: kumandadan geri | geçti |  |
| 10. 250 oyuncu sınırı | 251. öğrenci de katılabilir | geçti | 251/251 |
| 10. 250 oyuncu sınırı | 251 cevabın hepsi kabul edilir | geçti | 251/251  |
| 10. 250 oyuncu sınırı | perdede 250 sınırı uyarı bandı çıkar | geçti |  |
