# v0.140.1 denetim raporu (24 Aralık 2026)

## Koşulanlar
- Birim testleri 503, tip denetimi, derleme: geçti. `sql-test` 0099 ile v0.140.0'da geçti, bu sürümde SQL değişmedi.
- Senaryo 55 (yeni): yalnız deneme varsa ders 1. adımdan başlar ve "Kaldığın yerden" çıkmaz; katılımlı ders 15'te, sonraki deneme 51'de kaldıysa ders 15'ten sürer; kumandanın hedefi aynıdır; deneme kaydı değişmez. Marka yazısı beş sayfada, her kaydırma konumunda içeriğin dışında.
- Ders günü testinden ders başlatma, kumanda ve sahneyle ilgili 21 senaryo: 1, 2, 5, 8, 12, 16, 24, 30, 37, 39, 41, 42, 44, 45, 46, 50 ile 55 arası. 12, 45 ve 50 ilk koşuda kaldı, tek başına 65 denetimin hepsi geçti.
- Taşma denetimi 0 bulgu. Tam görsel denetimde arena ve ejderha karelerinde 5 ihlal çıktı; iki oyun tek başına yeniden koşuldu, ihlal yok. Kavga, roket ve yoklama durumlarında bazı kareler yükleme anını ya da yanlış ekranı yakalamıştı; bunlar da tek başına yenilendi, ihlal yok, görüntüler doğru.
- Bu kalmaların nedeni aynı: görsel denetim ile ders günü testi aynı test hocasını kullanıyor ve aynı anda koştu.
- Canlıda 4A1Ö (salt okuma): 16 Aralık denemesi 8. haftada 51/53, katılan 0; 15 Aralık dersi 6. haftada 21/41, katılan 45. Yeni kurala göre 8. haftanın kaldığı yeri yok, 6. hafta 21. adımdan sürer.

## Yapılmadı
- Ders günü testinin kalan senaryoları bu sürümde yeniden koşulmadı (hepsi v0.140.0'da geçti).
- Marka yazısı gerçek telefonda denenmedi.
