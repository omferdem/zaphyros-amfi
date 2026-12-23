# v0.132.0 denetim raporu (23 Aralık 2026)

Yerel üretim derlemesi, canlı veritabanı, uydurma test verisi. Süren ders yokken koşuldu.

| Denetim | Sonuç |
|---|---|
| Birim testleri | 414 geçti (10'u yeni) |
| sql-test | Geçti (0093: boş başlar, doğru biçim yazılır, bozuk biçim reddedilir, başka hoca yazamaz) |
| Senaryo 44 (ders saatleri, toplu bağlama, yedek) | 13 denetim geçti |
| Senaryo 41, 42, 43 | 31 denetim geçti |
| Taşma denetimi | 0 bulgu |
| Görsel denetim (Zapoot, projeksiyon) | İhlal yok |

Senaryo 44 önce taklit sütunla, 0093 canlıya uygulandıktan sonra gerçek sütunla koşuldu; ikisinde de 13 denetim geçti.

## Bulunup düzeltilenler
- Yedek hatırlatması tarihi tarayıcıda saklı eski oturum bilgisinden okuyordu; başka bilgisayarda alınan yedeği görmüyordu. Artık hatırlatmadan önce hesaba soruluyor.
- Saat kutusu 12 saatlik biçimde kırpılıyordu.
- Telefonda ders kartının başlığı düğmelerin arasında sıkışıyordu.

## Yapılmadı
- Ders saatleri şube yedeğine girmez; geri yüklenen şubede yeniden girilir.
- Resmî tatil ve sınav haftası bilinmez: o gün de "bugün dersi var" görünür.
- Gerçek telefonda denenmedi.
