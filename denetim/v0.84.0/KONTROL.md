# v0.84 atış oyunu yük testi (1 Aralık 2026, 23:18-23:28 TR)

Canlı sitede, ders yokken (son 10 dakikada gerçek telefon isteği yok), hocanın "şimdi test yapabilirsin" onayıyla. `scripts/oyun-yuk-testi.mjs`: gerçek tarayıcı telefonları, perde kendiliğinden ilerler; 50 telefonla 3 soru, ardından 100 telefonla 4 soru. Dart ve Nişancı ayrı koşuldu (266 ve 276 saniye). Soru süresi 20 saniye.

| Ölçüm | Dart 50 | Dart 100 | Nişancı 50 | Nişancı 100 |
|---|---|---|---|---|
| Oyun bitti mi | evet | evet | evet | evet |
| Soruyu 3 saniyede alan (en geç) | hepsi (0,53 sn) | hepsi (0,97 sn) | hepsi (0,71 sn) | hepsi (0,87 sn) |
| Cevaplayan | hepsi | 400/400 | hepsi | 400/400 |
| Atış tıklaması / sunucuya ulaşan | 110 / 110 | 285 / 285 | 112 / 112 | 311 / 305 |
| Hata / zaman aşımı | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| İstek/sn ortalama (en yoğun saniye) | 20,3 (103) | 33,8 (140) | 20,8 (95) | 34,6 (193) |
| Yanıt p95 | 275 ms | 761 ms | 580 ms | 1134 ms |
| Realtime ileti/sn ortalama (en yoğun) | 10,7 (55) | 21,4 (124) | 11,4 (83) | 21,9 (203) |
| Eşzamanlı bağlantı | 51 | 101 | 51 | 101 |

- Sunucu günlüğü (20:17-20:29 UTC): 18950 istek, 4xx 0, 5xx 0. Veritabanı bağlantısı önce ve sonra 25. Kalan test dersi, bot ve cevap 0.
- Sağlık yoklaması ortanca 79-86 ms; **Nişancı testinde bir yoklama 2433 ms** sürdü (Dart'ta en çok 424 ms). Test durdurma eşiği 2 ardışık yoklamada 2500 ms; eşiğe yaklaşıldı ama aşılmadı.
- En yavaş uç noktalar 100 telefonda (p95): `nisan_gonder` 1874 ms, `telefon_sonucum` 1064-1197 ms, `hedef_benim` 1131 ms, `nisan_benim` 722 ms, `nisan_baslat` 855 ms.
- 50 telefon kademesinde "soruyu gören" sayısı 100/150 göründü: oyun 4 soruluk havuzdan 3 rastgele soru seçiyor, betik yalnız ilk 3 soruyu sayıyordu. Cevap sayısı 150 soruda hepsi cevaplandığını gösteriyor. Betik düzeltildi.
- Bu testte gerçek öğrenci yoktu; açık duran bir hoca oturumu (42 dakikalık) test sırasında dokunulmadan kaldı.

**Sonuç:** 100 telefonda iki atış oyunu da kilitlenmeden bitti. Sınır noktası: sonuç açıldığında her telefonun yaptığı `telefon_sonucum` ve ardından atış ekranının `*_benim` sorguları aynı birkaç saniyeye yığılıyor (p95 yaklaşık 1,1 sn), Nişancı'da veritabanı bir an 2,4 saniye yanıt verdi.
