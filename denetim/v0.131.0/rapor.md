# v0.131.0 denetim raporu (23 Aralık 2026)

Yerel üretim derlemesi, canlı veritabanı, uydurma test verisi. Senaryolar 0092 canlıya uygulanmadan koşuldu; site iki durumda da çalışır.

Ek (23 Aralık, sabah): 0092 onayla canlıya uygulandı. Geri alınan denemede 1 oturum kapandı, oturum ve yoklama sayıları değişmedi, akışı kaldırılan oturumun adımı boşaldı.

| Denetim | Sonuç |
|---|---|
| Birim testleri | 404 geçti (17'si yeni: ders önerisi 13, dönem tarihi 4) |
| sql-test | Geçti. 0092'nin tetikleyici düzeltmesi çıkarılınca aynı test "adim bu akista yok" ile kalıyor |
| Senaryo 41 (ana sayfadan başlatma) | 18 denetim geçti |
| Senaryo 42 (unutulan oturum, dönem tarihi, hafta planı) | 12 denetim geçti |
| Senaryo 43 (kullanılmış akışı silme) | Düzeltmesiz derlemede kaldı, düzeltmeyle geçti |
| Senaryo 1, 3, 7, 8, 19, 25, 26 | Geçti. 8 paralel yükte bir kez kaldı, tek başına iki kez geçti |
| Yoklamadan derse geçiş testi | 6 denetim geçti |
| Taşma denetimi | 0 bulgu |
| Görsel denetim (Zapoot, projeksiyon) | İhlal yok |

## Kabul ölçütü
4 şubeli derste kaydırmadan görünen "Derse başla" düğmesi: 1366x768'de 4, 390x844'te 3 (istenen en az 2).

## Gözle bakılan ekranlar
Ana sayfa (iki boy), "değiştir" alanı, unutulan ders, Araçlar, perdede yoklama ve ders, ders sayfası, dolu hafta sorusu. Bakınca düzeltilenler: telefonda "değiştir" satır altına kayıyordu; şube sıra düğmeleri ayrı satır yiyordu; "SIRADAKİ" işareti düğmenin önerdiği haftadan farklıydı; dolu hafta sorusu ekranın altında kalıyordu.

## İstenenden ayrılan yerler
- Kimsenin katılmadığı oturum, şubede katılımlı ders varsa öneride "son ders" sayılmaz. Gerçek veride bir şubenin son oturumu katılımsız bir deneme; sayılsaydı düğme yanlış akışı önerirdi.
- Yoklaması alınmayan ders haftaya yazılmaz; yoksa hafta "alındı" görünürdü.
- Akış silmede (yalnız içerik silmede değil) aynı hata vardı, o da düzeltildi.

## Yapılmadı
- Depodaki sahipsiz dosyalar silinmedi. 120 küçük PDF (145 KB, hepsi `sunumlar` kovasında, 1240 baytlık test dosyaları). Betik service_role anahtarı istediği için canlıda koşulmadı; sayı salt okunur SQL ile alındı. 6 eski ders kopyası da duruyor.
- Senaryo 9 (tam ekran düğmesi) kalıyor; v0.130.0'da da aynı yerde kalıyor. Bu sürümde düzeltilmedi.
- Gerçek sınıfta ve gerçek telefonda denenmedi.
