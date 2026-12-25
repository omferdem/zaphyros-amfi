# v0.146.1 denetim raporu (25 Aralık 2026)

Sistemin baştan sona taraması; sürüm bulunan eksikleri düzeltir.

## Koşulanlar
- Birim testleri, SQL testleri, tip denetimi, derleme: geçti.
- Ders senaryoları 1-60. İlk koşuda 17, 35, 45, 46, 50, 52, 58 kaldı. 58 ürün hatasıydı (uydurma 50:00). Ötekiler eski düğme adı arıyor ya da perde hazır olmadan tuşa basıyordu; güncellenip yeniden koşuldu, hepsi geçti.
- 2-6 numaralı senaryolar v0.146.0 derlemesiyle koşuldu; sonraki değişiklikler onlara dokunmaz.
- Kumanda testi: 11 denetim geçti. Taşma denetimi: 0 bulgu.
- Görsel denetim: ilk tam koşuda 43 ihlal (telefonda kod kulakçığı küçük ve slayta biniyor; dart ekranı bir kez açılmadı). Düzeltmeden sonra bütün boylar yeniden koşuldu, ihlal yok.
- Gözle bulunan, ölçümün yakalamadığı iki kusur: ilk soruda üçüncü takım listenin altında, yatay telefonda ders kodunun başı kesik. İkisi de düzeltildi. Üçüncü takım düzeltmesi kale, kule, kapışma, nişancı, hoca ve halatta yeniden denetlendi.
- Canlı veritabanı: açık ders yok, sahipsiz dosya yok, kopuk etkinlik kartı yok, zamanlanmış işlerde hata yok.

## Yapılmadı
- Yük testi (çok sayıda telefon) koşulmadı.
- Dart ekranının ilk koşuda neden açılmadığı bulunamadı; sonraki üç koşuda yinelenmedi.
