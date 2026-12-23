# v0.138.0 denetim raporu (23-24 Aralık 2026)

## Koşulanlar
- Birim testleri 480, tip denetimi, derleme, `sql-test` (0095 ve 0096 dahil): geçti.
- Canlı: 0094 ve 0095 uygulandı; üç fonksiyonun gövdesi yerelle birebir, 0095 öncesi gerçek kayıt taşıma denemesi geri alındı (10/10 cevap taşındı).
- Senaryo 52 (sıralama ekleme, hafta kutusu, serbest bırakma, hoca karakteri) 14/14. Senaryo 50, 51, 42: 41/41. Senaryo 44: 13/13.
- Senaryo 5, 8, 30, 37: geçti. Taşma denetimi 0 bulgu, tam görsel denetim ihlalsiz; ekranlara gözle bakıldı.

## Kararsız kalan
- Senaryo 2 ilk koşuda "oyun modunda Küçült görünmez" denetiminde kaldı, ikincide test tarayıcısının sekmesi çöktü, son iki tam koşuda 11/11 geçti. Nedeni bulunamadı. Bu sürüm oyun sahnesinin koduna dokunmuyor.

## Yapılmadı
- 0096 (metin kartı) canlıya uygulanmadı, onay bekliyor.
- Serbest bırakma gerçek telefonla ve puanlı oyun sürerken denenmedi; kumandadaki düğme tarayıcıda ayrıca denenmedi.
- Taşımadan sonra eski telefon girmiş gibi görünmeye devam eder; sunucu cevabını kabul etmez.
