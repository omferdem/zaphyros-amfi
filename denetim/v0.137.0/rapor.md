# v0.137.0 denetim raporu (23 Aralık 2026)

İstekler: işlenecek haftayı dersi başlatmadan seçmek, kumandayı ders açılmadan bağlamak, dersten düşen öğrencinin yoklama uyarısı görmeden dönmesi.

## Koşulanlar (canlı veritabanı, test hocası; açık ders yoktu)
- Birim testleri 480, tip denetimi, derleme, `sql-test` (0094 dahil): geçti.
- Senaryo 50 (hafta seçimi ve kumanda eşleştirme) ve 51 (düşen öğrenci): geçti.
- Senaryo 2, 5, 8, 37, 41, 42, 44, 46, mod-testi, yoklama-gecis-testi: geçti. 44 tek başına koşmalı; başka senaryoların dersleri ana sayfadayken yanlış karta basıyor.
- Taşma denetimi: 0 bulgu. Kumanda testi 11 denetim (betikteki düğme yolu v0.133 menüsüne göre düzeltildi). Tam görsel denetim: ihlal yok; ekranlara gözle bakıldı.

## Denemede bulunup düzeltilenler
- Eşleştirme penceresi bulanık kartın içinde kesiliyor, karekod okunmuyordu. Pencere sayfa gövdesine alındı; senaryo 50 karekodun kesilmediğini ölçüyor.
- 390 px telefonda ikinci "Derse başla" ekranın altına kaymıştı. Seçiciler yan yana, üst düğmeler dar; "Kumandayı bağla" dar ekranda gizli.

## Yapılmadı
- 0094 canlıya uygulanmadı (onay bekliyor). O zamana kadar yoklama kapandıktan sonra BAŞKA tarayıcıdan dönen öğrenci "Yoklama şu an kapalı… girdiysen kaydın duruyor" notunu görür; derse girer.
- Eşleştirme gerçek telefon ve kamerayla değil, ayrı tarayıcı bağlamıyla denendi. Telefonun kilitlenip açılması denenmedi.
- Aynı numarayla derse iki ayrı tarayıcıdan numara yazarak girilmesi eskisi gibi reddedilir ("başka telefondan girilmiş").
- Tam görsel denetimde halat oyununun birkaç karesi yükleme bitmeden çekilmişti; ayrı koşuda 8 karenin hepsi çizildi.
