# Perde sahnesi kare hızı (fps)

Ölçüm: `node scripts/fps-testi.mjs`. Oyun provası (sahte öğrenciler), üretim derlemesi, 1920x1080, penceresiz Chromium, Intel UHD ekran kartı, oyun başına 10 sn. Tek koşu; birkaç fps oynayabilir.
"Önceki" v0.97.0, "sonraki" v0.98. "4x yavaş" işlemciyi dörtte bire kısar (zayıf sınıf bilgisayarı benzetimi).
Hedef (normal hız): 100 oyuncuda en az 45, 60 oyuncuda en az 50.

| Oyun | Oyuncu | Önceki | Sonraki | Önceki 4x yavaş | Sonraki 4x yavaş |
|---|---|---|---|---|---|
| orman | 60 | 58.9 | 58.8 | 25.2 | 39.9 |
| orman | 100 | 58.7 | 58.4 | 22.5 | 39 |
| zombi | 60 | 51.9 | 56.4 | 8.8 | 39.1 |
| zombi | 100 | 44.8 | 50.9 | 3.8 | 28.7 |
| roket | 60 | 15.6 | 57.4 | 4.8 | 22 |
| roket | 100 | 9.5 | 53.9 | 2.8 | 17.1 |
| ejderha | 60 | 58.2 | 58.6 | 31.3 | 49.6 |
| ejderha | 100 | 54.4 | 54.6 | 21.8 | 43 |
| arena | 60 | 34 | 35.4 → 59.2 (v0.98.1) | 13.8 | 39.1 |
| arena | 100 | 31.9 | 31.1 → 58.7 (v0.98.1) | 8.5 | 28.1 |
| kule | 60 | 58.7 | 58.8 | 29.8 | 49.8 |
| kule | 100 | 59.5 | 59.3 | 30.4 | 51 |
| kale | 60 | 56.2 | 56.1 | 26.2 | 40.3 |
| kale | 100 | 57 | 56.7 | 26.9 | 40.6 |
| halat | 60 | 54.3 | 54.9 | 15 | 48.1 |
| halat | 100 | 49 | 48.7 | 5.4 | 28 |
| merdiven | 60 | 58.3 | 58.4 | 22 | 45.9 |
| merdiven | 100 | 59 | 58.9 | 24.4 | 44.5 |
| hoca | 60 | 60.1 | 60.1 | 59.6 | 60 |
| hoca | 100 | 60 | 60.1 | 59.8 | 60 |
| okculuk | 60 | 60 | 60 | 32.7 | 58.4 |
| okculuk | 100 | 60 | 60.1 | 29.5 | 58.7 |
| dart | 60 | 60.1 | 60 | 32.9 | 58.3 |
| dart | 100 | 60 | 60 | 31.9 | 58.6 |
| nisan | 60 | 60 | 60 | 58 | 60 |
| nisan | 100 | 60.1 | 60 | 59.7 | 59.8 |
| kavga | 60 | 60.1 | 60 | 60.1 | 60.1 |
| kavga | 100 | 60 | 60 | 60 | 60.1 |

Sonuç: normal hızda hedefin altında kalan tek oyun arenaydı; v0.98.1'de düzeldi. 4x yavaş işlemcide roket, zombi, halat ve arena 100 oyuncuda hâlâ 35 fps altında (arena düzeltmeden sonra 4x yavaşta 60 oyuncuda 43, 100 oyuncuda 34).
