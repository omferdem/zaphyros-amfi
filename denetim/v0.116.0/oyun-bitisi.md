# Oyun bitişi tablosu (v0.116.0)

Tek kapı: `src/lib/bitisKapisi.ts` (`BitisKapisi`). Sahne'deki `otoFinal` (son soru) ve `amfi-oyun-bitti` olayı (erken bitiş) aynı kapıdan geçer.
Anahtar: `zapedu_final_<tur>`; depo `localStorage` (sekme kapansa da yenilemede podyum geri gelir, hoca kapattıysa gelmez).

Kurallar (birim testle doğrulandı, `src/lib/bitisKapisi.test.ts`, 6 test):
- Aynı bitiş haberi 5 kez gelse final 1 kez açılır; bekleyen haber zamanlayıcıyı uzatmaz.
- "Derse dön" bekleyen 9 sn zamanlayıcısını iptal eder; yeni oyun başlayana kadar final açılmaz (20 sn içinde de).
- Hoca podyumu kapattıysa sayfa yenilenince geri gelmez ve aynı oyun için yeniden açılmaz.
- Podyum yenilenen sayfada açık kalmışsa geri gelir.

| Oyun | Bitiş koşulu (koddan) | Bitiş haberi | Final yolu |
|---|---|---|---|
| Zombi | oynanan >= toplam soru | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Roket | oynanan >= toplam soru | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Ejderha | ejderha öldü ya da oynanan >= toplam | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Arena (Son kalan) | kimse kalmadı / tek kişi ya da oynanan >= toplam | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Kule | hedefe ulaşan ya da oynanan >= toplam | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Kale | erken fetih, tüm kaleler düştü ya da oynanan >= toplam | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Orman | oynanan >= toplam ya da kimse yolda değil | GrafikOyunlari olayı | kapı: 9 sn gecikmeli |
| Halat, Merdiven, Hocayla yarış, Kapışma, Okçuluk, Dart, Keskin nişancı, Mahalle | son soru | olay yok | `otoFinal`: son sorunun sonucundan 9 sn sonra, aynı kapıdan |

Doğrulanmayanlar: gerçek telefonla ve gerçek sınıfla denenmedi; yukarıdaki tablo kod okumasına ve birim testlere dayanır.
Başka cihazdan devam: final bilgisi bu tarayıcıdadır (`localStorage`); başka cihazda açılan sahnede oyun bitmişse podyum bir kez daha açılabilir. Sunucuya yazmak migration ister, bu sürümde yapılmadı.
