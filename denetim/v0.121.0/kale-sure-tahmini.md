# Kale süresi: kod sabitlerinden hesap (ölçüm DEĞİL)

Prova botuyla gerçek bir 8 takım x 20 soru koşusu yapılmadı; aşağıdaki rakamlar koddaki sabitlerden hesaplandı.

- Soru süresi: pakette soru başına 15 ila 30 sn (otomatik süre kısa soruda 15, orta soruda 20). Çevrimiçi herkes cevaplarsa 1,5 sn sonra sonuç açılır, yani kalabalıkta çoğu soru süresinin yarısında kapanır.
- Kale hamle penceresi: 10 sn (`KALE_SURESI_MS`).
- Sonuç ekranı: kendiliğinden geçiş 10 sn (`otoSure`, oyun açıkken).
- Soru başına toplam: 12 sn (erken kapanan soru) ile 30 sn (süre dolan soru) arası soru + 10 sn hamle + 10 sn sonuç = 32 ila 50 sn.
- 20 soru: en iyi durumda yaklaşık 11 dk, en kötü durumda yaklaşık 17 dk; tipik sınıfta 13 dk civarı. Hedef (8-14 dk) içinde ama üst sınıra yakın.
- Hızlandırmak istenirse en etkili ayar: sonuç ekranı bekleyişini (otoSure) Kale için 10 yerine 7 sn yapmak (20 soruda yaklaşık 1 dk kazandırır) ya da 15 soruluk paket seçmek.

Önerilen ölçüm: ders saati dışında `scripts/canli-40-testi.mjs` benzeri bir betikle 8 takım ve 20 soruluk paketle gerçek süre ölçülmeli.
