# Perde yükü (v0.98.3)

## "EnerjiSeridi 3,5 saniyede bir soruyor" iddiası: tutmuyor

`EnerjiSeridi` bileşeni ve içindeki 3,5 saniyelik yoklama hiçbir ekranda kullanılmıyordu; yalnız `SeritOyuncusu` türü alınıyordu. Canlıda istek üretmiyordu. Ölü kod kaldırıldı, tür kaldı. Perdedeki enerji bilgisi `EnerjiPaneli`'nden gelir; o da ortak kaynağı kullanır (aynı veri için tek istek, gizli sekmede durur).

## Ölçüm: perdenin bir dakikadaki istek sayısı

Tek perde, 1920x1080, canlı veritabanı, TEST-BOT oturumu, öğrenci bağlı değil (`node scripts/ders-gunu-testi.mjs --senaryo 11`, 7 Aralık 2026).

| Durum | İstek / dakika | Saniyede |
|---|---|---|
| Yoklama ekranı | 96 | 1,6 |
| Roket oyunu, soru açık | 199 | 3,3 |
| Roket oyunu, sonuç açık | 169 | 2,8 |

Oyunda en sık gidenler: `responses` 30 (yalnız soru açıkken), `zombi_goster` 29, `sessions` 28, `takim_oyuncu_sonuclari` 19, `session_players` 15.

Perdenin istek sayısı öğrenci sayısıyla artmaz (her istek sınıfın toplamını getirir); artan yanıtın boyutudur. 100 öğrencide yanıt boyutu ve sunucu süresi ölçülmedi, çünkü gerçek 100 botlu yük istenmedi.

## Sahne yenileme sıklığı

- Oyun sahnesi: soru açılıp kapanınca hemen, ayrıca 6 saniyede bir yedek.
- Enerji ve sıralama paneli: ortak kaynak döngüsü, gizli sekmede durur.
- 100 sahte öğrencide kare hızı: `fps.md`.

## Kalan fazlalıklar (bu sürümde değiştirilmedi)

- Oyun sahnesinin 6 saniyelik yedeği gizli sekmede durmuyor.
- Yoklama kapalıyken de `attendance`, `students`, `yoklama_ozeti` dakikada 10'ar kez soruluyor.
- Roket oynanırken `takim_goster` ve `hoca_yaris_goster` dakikada 4'er kez soruluyor.
