# 80 telefonluk sınıf yük testi (1 Aralık 2026, 15:19-15:30, canlı site v0.79.1)

80 sanal öğrenci gerçek tarayıcıda canlı siteyi açtı, soruları cevapladı ve atış yaptı; perde gerçek derste olduğu gibi kendiliğinden ilerledi. Betik: `scripts/sinif-yuku-testi.mjs`, ham sonuç: `rapor-80.json`.

| Ölçüm | Dart | Keskin Nişancı |
|---|---|---|
| Sonuç | 6/6 soru bitti | 2. soruda sunucu yanıt vermez oldu, test durdu |
| Sorunun telefona ulaşması | 480/480 | durana kadar 240 |
| Ulaşma farkı (ortanca / %95) | 0,36 / 0,65 sn | 0,32 / 0,58 sn |
| Dakikada istek (toplam / telefon başına) | 3141 / 36 | 2017 / 22 |
| Sunucu hatası | 0 | 3844 |
| Yanıt süresi (ortanca / %95) | 97 ms / 1,5 sn | zaman aşımı |

Diğer oyunlar (Okçuluk, Kapışma, Kule) koşulamadı.

Sunucu kaydı: 15:24'te yavaşladı, 15:25-15:29 arasında neredeyse hiç yanıt vermedi ("statement timeout", bağlantı havuzu doldu), 15:30'da kendine geldi.

## Yorum
- Veritabanı küçük (26 MB), önbellek isabeti %100, tek tek sorgular ortalama 6-26 ms. Yavaşlayan belirli bir sorgu değil, her şey birden yavaşlıyor: büyük olasılıkla ücretsiz planın işlem gücü sürekli yük altında tükeniyor. Bu, doğrudan ölçülmedi.
- Aynı gün daha önce iki ders ve birçok test koştuğu için sunucu yorgun olabilir; dinlenmiş sunucuda süre daha uzun olabilir.
- v0.79.1 yükü azalttı ama yeterli değil.
