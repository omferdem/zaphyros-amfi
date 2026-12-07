# Roket pisti simülasyonu (v0.98)

500 koşu, 40 öğrenci, 20 soru. Oran: kolay 0.85, orta 1, zor 1.2 itki/soru. Final sprint: son 3 soru x1,5.

| Sınıf doğruluğu | Zorluk | Pist (itki) | İlk bitiş (soru, medyan) | İlk 3 bitiş (soru) | İlk 3 son sorudan önce bitirdi |
|---|---|---|---|---|---|
| %35 | kolay | 17 | 14 | 19 (ort 18.1) | %11 |
| %35 | orta | 20 | 16 | 19 (ort 18.1) | %3 |
| %35 | zor | 24 | 17 | 19 (ort 18.3) | %2 |
| %50 | kolay | 17 | 9 | 14 (ort 14.3) | %93 |
| %50 | orta | 20 | 12 | 17 (ort 16.5) | %73 |
| %50 | zor | 24 | 14 | 18 (ort 17.9) | %40 |
| %65 | kolay | 17 | 8 | 9 (ort 9.2) | %100 |
| %65 | orta | 20 | 9 | 10 (ort 10.9) | %100 |
| %65 | zor | 24 | 11 | 13 (ort 13.4) | %100 |

Model varsayımları: yetenek ~ N(doğruluk, 0,15); doğru bilenin %30'u hızlı; turbo mükemmel %12, iyi %20, hafif %25, tutmadı %33, süre doldu %10. Gerçek sınıf verisi değildir.
