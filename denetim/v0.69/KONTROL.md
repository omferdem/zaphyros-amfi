# v0.69 kontrol

## B: giriş ve karekod kuralı (`node scripts/giris-testi.mjs`, yerel derleme, canlı veritabanı)
| Test | Sonuç | Kanıt |
|---|---|---|
| (a) ders yoklama ekranında tam 1 karekod (1920x1080 ve 390x844) | geçti | giris/a-yoklama-*.png |
| (b) dersten açılan Kale lobisinde karekod yok | geçti | giris/b-ders-oyun-lobisi.png |
| (c) etkinlik lobisinde tam 1 karekod, oyuncu yokken Başlat kapalı, katılınca açılır, soru gelir | geçti | giris/c-*.png |
| (d) etkinlik bitince telefon 7 sn içinde kapanır | geçti | giris/d-ogrenci-bitti.png |

## A: görseller (gözle bakılanlar)
- `gorsel-kontrol.png`: 88 görsel koyu ve açık zeminde; kenar halesi görülmedi, `kale-asker` zemin gölgesi temiz. `ogrenci-8-tirman` üretilmedi (kayalardan ayrılamadı); Zirve'de 8. öğrenci `kos` pozuna düşer. Diğer tırmanış pozlarında kaya parçası pozun içinde duruyor.
- `oyun-kale-sonuc__projeksiyon-tam.png`: harita zemini, merkez kale, kırmızı ve mavi boyalı çadır ile asker, mancınıklar görünüyor. Mancınıkların sürekli kalmaması için sonradan solma eklendi (bu düzeltmeden sonra yeniden bakılmadı).
- `oyun-orman-sonuc__projeksiyon-tam.png`: orman zemini, öğrenciler, kurt gözleri görünüyor; bu görüntüde eski çizim ağaçlar zemini kapatıyordu ve ev çizimdi; ağaçlar soluklaştırıldı, ev görseli bağlandı (sonradan yeniden bakılmadı). Sol üstte başlık sahnenin altında kalıyor.
- `oyun-hoca-sonuc__projeksiyon-tam.png`: hoca üzgün pozunda ve öğrenciler görünüyor, ama örnek sahne gerçek sahnenin arkasında ikinci kez çiziliyordu; örnek sahne artık yalnız ilk soruda cevap yokken çiziliyor (sonradan yeniden bakılmadı).
- Zirve, Ejderha ve telefon görünümleri bu turda gözle bakılmadı; otomatik ölçüm ihlalsiz.

## D
- D1 yük testi: `YUK-TESTI.md`. D2 kopma: `KOPMA.md`. D4: `MARKA.md` (karar bekliyor). D5: `KURULUM-RAPORU.md`.
- D3 ("hâlâ buradayım") yapılmadı: yeni migration ve onay gerektiriyor.

## Son durum
- Orman büyük sahnesi yeniden bakıldı: zemin, ev, öğrenciler doğru.
- Hocayla yarış sahnesi HÂLÂ BOZUK (yukarı kayık, üstte ikinci çizim).
- Canlı sitede (zapedu.app) bu sürümle ekran görüntüsü alınmadı; testler yerel derleme ve canlı veritabanıyla koştu.
