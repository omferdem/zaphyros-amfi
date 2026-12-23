# v0.139.0 denetim raporu (24 Aralık 2026)

## Koşulanlar
- Birim testleri, tip denetimi, derleme, `sql-test` (0097 dahil): geçti.
- Ders günü testi, bütün senaryolar: tam koşuda 422 denetim geçti, 10 denetim kaldı (12, 20, 21, 29, 41). Yeniden koşuda bu beş senaryo ve 53 geçti.
  - 12, 20, 21, 29: testler "Araçlar" bölümüne taşınan düğmeleri eski yerinde arıyordu, testler düzeltildi.
  - 41: telefonda ikinci "Derse başla" ekranın altında kalıyordu (v0.138.1'den beri), düzeltildi. Tam koşudaki öteki hatalar tek başına koşuda çıkmadı.
- Taşma denetimi 0 bulgu, tam görsel denetim ihlalsiz. Projeksiyon ve telefon görüntülerine küçültülmüş toplu görünümde bakıldı.
- 0097 canlıda: önce geri alınan denemede 12 oturumun eski ve yeni çıktısı karşılaştırıldı.

## Bilinen
- Görsel denetimin ilk karesi (son kalan arenası, projeksiyon) oyun yerine yoklama ekranını yakaladı; aynı oyunun 1024 ve telefon görüntüleri doğru. Bu karenin ölçümü oyun ekranını denetlemedi.
- Taşma ve görsel denetim, "Dersi önizle" bağlantısının yeri değişmeden önce koşuldu. Bugün sayfasının yeni hâline 1366 ve 390 genişlikte ayrıca bakıldı.

## Yapılmadı
- `scripts/depo-temizligi.mjs` canlıda çalıştırılmadı (service_role anahtarı ister); yalnız taklit sunucuyla denendi.
- Titreşim gerçek telefonda denenmedi.
