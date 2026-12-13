# Yük koşusu (13 Aralık 2026, gece, canlı site ve canlı Free veritabanı)

Araç: `scripts/sinif-yuku-testi.mjs` (gerçek tarayıcıda sanal öğrenci telefonları, 4 soru). Bu bir "gece botu" koşusu değil, tek seferlik elle koşudur. Ham günlükler yerelde `yuk60.log` ve `yuk100.log`.

| Telefon | Oyun | Sonuç | Süre | Sunucu hatası | Soru telefona ulaşma p50/p95 (ms) | RPC yanıt p50/p95 (ms) |
|---|---|---|---|---|---|---|
| 60 | Dart | 4/4 bitti, 173 atış | 2,3 dk | 0 | 311 / 568 | 90 / 577 |
| 100 | Dart | 4/4 bitti, 282 atış | 2,3 dk | 0 | 253 / 677 | 98 / 1153 |
| 60 | Kule | 2/4'te 75 sn ilerlemedi, koşu kendini kesti | 2,2 dk | 0 | 250 / 516 | 91 / 2203 |
| 100 | Kule | 3/4'te 75 sn ilerlemedi, koşu kendini kesti | 2,5 dk | 0 | 278 / 645 | 121 / 2218 |

## Okuma
- Dart 60 ve 100 telefonda sorunsuz bitti; hata yok, soru görme ve cevap sayıları tam (400/400).
- Kule'de oyun sonuç ekranında ilerlemedi ve atış sayısı 0. Bunun üründe bir kusur mu, yoksa betiğin Kule'de takım seçmemesinden mi kaynaklandığı AYRIŞTIRILMADI. Kule için ayrı inceleme gerekiyor; "çalışıyor" ya da "bozuk" denemez.
- Kule koşularında `takim_otomatik`, `oyun_kurali`, `takim_durumum`, `sinif_durumum` yaklaşık 2,2-2,5 sn'ye çıktı (p95). Kalabalık sınıfta bu RPC'ler en yavaş olanlar.
- Kale koşulmadı: betik Kale'yi oynamıyor. Kale süresi ölçümü hâlâ yapılmadı (`kale-sure-tahmini.md` yalnız hesap).
- Gerçek telefon ve gerçek sınıf ağı ile denenmedi; sanal telefonlar tek bilgisayardan açıldı.
