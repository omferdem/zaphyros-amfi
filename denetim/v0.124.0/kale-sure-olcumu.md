# Kale süre ölçümü (14 Aralık 2026, gece, canlı site)

Araç: `scripts/oyun-sure-olcumu.mjs --oyun kale --takim 8 --n 40 --soru 20` (perde gerçek tarayıcıda; 40 sanal öğrenci `scripts/bot.mjs` ile, 3 gerçek tarayıcı telefonu çevrimiçi sayımı için). Soru süresi 20 sn.

| Ölçü | Değer |
|---|---|
| Başlat'tan finale toplam | 7,3 dk (438 sn) |
| Soru başına ortalama | 21 sn |
| Sayfa hatası | 0 |

## Okuma ve sınırlar
- Bu, ALT SINIRDIR. Botlar 1-8 sn'de cevap verir, Kale hamlesi yapmaz, öğrenciler gerçek hayattaki gibi tereddüt etmez. Gerçek sınıfta soru süresi çoğu soruda dolar ve hamle penceresi (10 sn) tam kullanılır.
- Önceki kod sabiti hesabı (`kale-sure-tahmini.md`) 11-17 dk veriyordu; ölçüm botlarla 7,3 dk çıktı. Gerçek sınıf için bu iki değerin arası (yaklaşık 8-14 dk) beklenir; kesin değil, gerçek sınıfta ölçülmedi.
- Kale tamamen sonuna kadar bitti, takılma olmadı. 20 soruluk paket 8 takımla ders saatine rahat sığıyor.
- Ek bulgu (Kule ve Kale): perde, çevrimiçi öğrenci görmezse (yalnız `bot.mjs` botları varken) sonraki soruya kendiliğinden geçmez. Gerçek telefonlar bağlıyken kendiliğinden ilerler. 14 Aralık yük koşusunda Kule'nin "ilerlemedi" demesinin nedeni büyük olasılıkla bu ve takım seçmeyen telefonlar; üründe bir kusur olarak doğrulanmadı.
