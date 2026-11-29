# v0.73 kontrol

## Yapılan ve doğrulanan (yerel derleme, canlı veritabanı)
- `scripts/giris-testi.mjs` 9/9: ders yoklama ekranında 1 karekod; ders oyun lobisinde karekod yok; etkinlik lobisinde 1 karekod; karekodla gelen telefon hemen takma ad soruyor; ad yazılmadan Başlat kapalı; ad perdeye yaklaşık 2 saniyede yansıyor; perde ve telefonda yoklama/ders sözü yok; Başlat ile soru geliyor; bitince telefon kapanıyor. Görüntüler `giris/`.
- `scripts/hedef-testi.mjs --mod okculuk` bütün denetimler geçti (telefon akışı bozulmadı).
- `0057` için yerel SQL testi: yedek yoklama kapalıyken kod yazmıyor, açıkken "kod" olarak yazıyor, süre bitince kesiliyor, karekod aynı kaydı tek satırda "qr" yapıyor, tek cihaz tek numara, takma ad kuralları, takım kilidi, 24 saatlik temizlik.

## E4: kendiliğinden biten etkinlik
Veritabanı kayıtlarında süren etkinlik oturumu, aynı bölümde yeni oturum açılmadan 1 saniye önce bitmiş görünüyor (20:29:34 / 20:29:35 ve 20:30:14 / 20:30:15). `oturumBaslat` aynı şubenin açık oturumlarını kapatıyor; bir bölümün bütün etkinlikleri tek gizli şubeyi paylaşıyor. Artık önce soruluyor. Bu soru penceresi ayrıca ekranda denenmedi.

## Yapılmadı
Yedek yoklama için hoca/kumanda düğmesi, mod rozeti, kodla girenler listesi, E5 tek sayaç ve şerit başlığı, E7, E6 enerji ve takım toplamı, D4 mevcut sayısı, Bölüm 3 ek tasarımlar, Bölüm 4'ün tamamı; canlı sitede ayrıca denenmedi; görsel denetim kapısı bu sürümde çalıştırılmadı.
