# Yük testi (29.11.2026 14:09:47)

200 bot tek bilgisayardan, 15 saniyeye yayılmış katılım, ardından 120 saniye trafik (canlı Supabase Free projesi, TEST-BOT şubesi).

| Ölçüm | Sonuç |
|---|---|
| QR bileti | 200 / 200 |
| Yoklama (check_in) başarısı | 200 / 200 (veritabanında 200 yoklama) |
| Katılım penceresi | 15.1 sn |
| Realtime aboneliği | 200 / 200 (abone olamayan 0) |
| Kopan bağlantı | 0 |
| Cevap | 200 / 200 |
| Alınan broadcast mesajı | 14000 (yayın 69) |

| İşlem | Adet | Ortalama ms | p95 ms | En yavaş ms |
|---|---|---|---|---|
| katilim_bileti | 200 | 78 | 97 | 126 |
| check_in | 200 | 77 | 90 | 162 |
| cevap_ver | 200 | 78 | 87 | 123 |
| ders_durumu | 1382 | 79 | 99 | 170 |

Hatalar: yok

Sınırlar: Free plan 200 eşzamanlı Realtime bağlantısı, ayda 2 milyon mesaj. Bu testte 201 eşzamanlı bağlantı ve yaklaşık 14069 mesaj kullanıldı. Gerçek derste hoca perdesi ve kumanda da bağlantı harcar; 200'e yakın sınıflarda pay kalmaz.
Testin sınırı: bütün botlar tek ağdan ve tek bilgisayardan bağlandı; amfi Wi-Fi'ı ölçülmedi.
