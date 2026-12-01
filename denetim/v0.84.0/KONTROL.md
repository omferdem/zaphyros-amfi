# v0.84 atış oyunu yük testi

## 1. koşu (1 Aralık 2026, 23:18-23:28 TR; `oyun-yuk-dart-onceki`, `oyun-yuk-nisan-onceki`)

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

## 2. koşu: sonuç sorguları 4 saniyeye yayıldıktan sonra (v0.84.0, 23:43-23:53 TR)
Aynı koşullar: ders yok (son 10 dakikada gerçek telefon isteği yok), hocanın "yay ve yinele" onayı, 50 ve 100 telefon.

| Ölçüm | Nişancı 50 | Nişancı 100 | Dart 50 | Dart 100 |
|---|---|---|---|---|
| Oyun bitti mi | evet | evet | evet | evet |
| Soruyu alan (en geç) | hepsi (0,44 sn) | hepsi (0,75 sn) | hepsi (0,73 sn) | hepsi (0,81 sn) |
| Atış tıklaması / sunucuya ulaşan | 110 / 110 | 290 / 290 | 108 / 108 | 300 / 300 |
| İstek/sn ortalama (en yoğun saniye) | 19,9 (136) | 33,8 (140) | 19,4 (86) | 32,0 (134) |
| Yanıt p95 | 255 ms | 818 ms | 490 ms | **5021 ms** |
| Hata / zaman aşımı | 0 / 0 | 0 / 0 | 0 / 0 | **2 / 2** |

- **Nişancı 100 telefonda iyileşti:** p95 1134 ms yerine 818 ms, en yoğun saniye 193 yerine 140 istek.
- **Dart 100 telefonda 40 saniyelik bir takılma oldu** (20:52:40-20:53:20 UTC): sunucu günlüğünde bu aralıkta en yavaş istek 9,2 sn, iki "statement timeout" ve iki 5xx var; istek sayısı 10 saniyede 600'den 230'a düştü. Sağlık yoklaması bir kez 4010 ms sürdü. Öncesinde yük normaldi (saniyede 30-60 istek) ve bu aralıkta checkpoint yoktu. Test kuralı gereği kademe sonunda durdu; oyun kilitlenmedi ve bütün atışlar ulaştı.
- **Neden bilinmiyor.** Aynı yük (100 telefon, Dart) 1. koşuda temiz geçmişti. Olası neden: ücretsiz planın paylaşımlı işlemcisinde bir saatte art arda altı yük testinden sonra işlemci kredisinin tükenmesi. Bu bir varsayım; doğrulanmadı. Kalıcı çözüm gerekiyorsa ücretli plana ya da veritabanı yükünü azaltmaya (sonuç anındaki puan sıralaması) bakılmalı.
- 100 telefonda en yavaş uçlar (p95, Dart, takılma dahil): `cevap_ver` 6718 ms, `telefon_sonucum` 5702 ms, `hedef_benim` 1656 ms.
- Sonrasında kalan test dersi, bot ve cevap 0.

## Art arda 3 oyun tanı denemesi (1 Aralık 2026, 00:19-00:23 TR; `oyun-ardarda/`)
`scripts/oyun-ardarda-testi.mjs`: aynı oturumda Dart, Nişancı, Dart; 20 telefon, perde ve hocanın telefondaki kumandası açık, oyun başına 2 soru. Soru: ikinci oyunda yük birikiyor mu?

| Ölçüm | Oyun 1 (Dart) | Oyun 2 (Nişancı) | Oyun 3 (Dart) |
|---|---|---|---|
| Perde istek/sn | 5,23 | 5,23 | 5,25 |
| Kumanda istek/sn | 0,90 | 0,91 | 0,93 |
| Telefon istek/sn (20 telefon) | 6,05 | 5,54 | 5,91 |
| Perde açık zamanlayıcı / Realtime kanalı | 14 / 4 | 14 / 4 | 14 / 4 |
| Kumanda zamanlayıcı / kanal | 6 / 2 | 6 / 2 | 6 / 2 |
| Tarayıcı bellek (JS) | 10 MB | 10 MB | 10 MB |
| Perde yanıt p95 (en yavaş uç) | 124 ms | 681 ms | 139 ms |

- **Birikme yok:** Oyundan oyuna istek hızı, zamanlayıcı, kanal ve bellek sabit. "Derse dön"den sonra da perdenin istek hızı oyun sırasındaki ile aynı (4,3-5,0/sn).
- **Perde boşta bile saniyede yaklaşık 5 istek yapıyor** ve 14 farklı uca gidiyor: `zombi_goster`, `hoca_yaris_goster`, `merdiven_goster`, `joker_durumu`, `takim_goster`, `takim_oyuncu_sonuclari`, `sinif_goster`, `session_players`, `responses`, `ders_durumu` vb. Bunların çoğu oynanmayan oyunların panelleri. Bu hız öğrenci sayısına bağlı değil, ama her çağrının maliyeti öğrenci sayısıyla büyüyor.
- **Nişancı oyunu 20 telefonda bile sunucuyu yavaşlattı:** perdenin ve kumandanın bütün sorgularının p95'i 90-120 ms yerine 250-860 ms. Dart'ta bu görülmedi. Nişancı'nın sunucu işi (`nisan_goster`, `nisan_baslat`, atış hesabı) incelenmeli.
- Sonrasında test verisi silindi.

## v0.85.0 sonrası ölçüm (aynı deneme, yeni sürüm; `denetim/v0.85.0/oyun-ardarda/`)
| | v0.84 | v0.85 |
|---|---|---|
| Perde istek/sn, oyun sırasında | 5,23 | 3,42 |
| Perde istek/sn, derse dönünce | 4,3-5,0 | 2,45-2,84 |
| Perde zamanlayıcısı | 14 | 11 |
| Perde `ders_durumu` (65 sn) | 41 | 7 |
| Perde `zombi_goster` (65 sn) | 38 | 17 |
| Perde `hoca_yaris_goster` (65 sn) | 21 | 4 |
- Birikme yine yok (oyun 1-3 aynı hızda). Nişancı oyununda perde p95'i bu koşuda 192 ms; önceki koşudaki 681 ms bir kez daha görülmedi (neden hâlâ belirsiz).
