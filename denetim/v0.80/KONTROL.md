# v0.80 kontrol

## Yapılan denetimler (1 Aralık 2026)
| Test | Sonuç |
|---|---|
| Birim testleri | 251 geçti |
| SQL testleri (PGlite) | hepsi geçti |
| 0068 canlı deneme (geri alınan) | 26 oturum, 23 soru adımı; eski ve yeni ders durumu farkı 0 |
| Ders durumu süresi (canlı, sunucu saati, 24 oturum) | önbelleksiz 2,11 ms, önbellekli 0,36 ms (en çok 0,81 ms) |
| Bekleyen telefon | nabız varken dakikada 4-5 istek, nabız yokken 17-18 |
| donus, kadro, hedef, atis-dugmeleri, mod, gec, yoklama-gecis, kumanda | geçti |
| Görsel denetim | 52 ekran, 0 ihlal |

## Kademeli yük testi (1 Aralık 2026, 18:23-18:27)
Canlı sitede, ders yokken, hocanın onayıyla. `scripts/kademeli-yuk-testi.mjs`: 20, 50, 100 gerçek tarayıcı telefonu ve bir perde, her kademede 5 soru geçişi (soru yaklaşık 8 saniyede bir; gerçek dersten sık). Toplam 250 saniye. Bekleme süresi 2 dakika yerine 20, 25 ve 40 saniye tutuldu (5 dakika sınırı için). Oyun modu (atış ekranları) bu testte yok. Etkinlik oturumu (takma adla) kullanıldı.

| Ölçüm | 20 telefon | 50 telefon | 100 telefon |
|---|---|---|---|
| Yeni soruyu 3 saniyede alan | 20/20 (en geç 0,36 sn) | 50/50 (en geç 0,36 sn) | 100/100 (en geç 0,96 sn) |
| Cevabı ulaşan | 20/20 | 50/50 | 100/100 |
| Sonucu gören (p95, 0-2,5 sn yayılım dahil) | 2,8 sn | 2,7 sn | 3,2 sn |
| İstek/sn, bekleme | 8,2 | 11,4 | 10,9 |
| İstek/sn, soru geçişleri (en yoğun saniye) | 13,4 (31) | 27,1 (72) | 56 (150) |
| Yanıt süresi p95 (bütün kademe) | 741 ms | 175 ms | 738 ms |
| Hata / zaman aşımı | 0 / 0 | 0 / 0 | 0 / 0 |
| Realtime ileti/sn, ortalama (en yoğun saniye) | 7,6 (58) | 20,2 (160) | 40 (307) |
| Bunun katılma anındaki varlık iletisi/sn | 23,5 | 72,8 | 147,7 |
| Eşzamanlı Realtime bağlantısı | 21 | 51 | 101 |

- Veritabanı bağlantısı (pg_stat_activity): önce 22, sonra 26. Sağlık yoklaması ortanca 84 ms, en çok 368 ms.
- Sunucu günlüğü (15:22-15:29 UTC): 6911 istek, 4xx 0, 5xx 0.
- Test verisi silindi: kalan test dersi, oturum, cevap ve oyuncu 0.
- İleti sayıları Supabase panelinden değil, tarayıcıların aldığı ve yolladığı çerçevelerden sayıldı.

**Başarı ölçütü:** zaman aşımı 0 ve hata fırtınası yok: sağlandı. "100 telefonda saniyede 12'den az istek" yalnız beklemede sağlandı (10,9); soru geçişlerinde 56. Geçişte her telefon soru başına yaklaşık 5 istek yolluyor; bunların biri (`oyun_kurali`) oyun yokken de her soruda gidiyor.

**A7:** Dinleyicisi olmayan telefon da öteki telefonların katılma iletilerini alıyor (ayrı 5 bağlantılık denemeyle doğrulandı), yani katılma anında ileti sayısı kişi sayısının karesiyle büyüyor. Beklemede varlık iletisi 0; katılma anında 100 telefonda 147,7 ileti/sn (sınır 60). Karar (1 Aralık): presence kaldırıldı, yerine "buradayım" yayını kondu (v0.80.1). Veritabanından sayma yolu, her telefonun yazma yükü getireceği için seçilmedi.
