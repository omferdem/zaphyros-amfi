# v0.76.1 kontrol (Keskin Nişancı)

Yerel derleme, canlı veritabanı. Canlı sitede ve gerçek telefonda denenmedi.

- `scripts/nisan-testi.mjs`: takımlı ve bireysel koşu, bütün maddeler geçti (`nisan/`, `nisan-bireysel/`): kumandadan istek, teselli ayarı, mermi birikmesi, kısa dokunuşun sayılmaması, küçük telefonda yerleşim, otomatik atış, puan formülü, takım toplamı, perde ve telefon finali.
- Görsel denetim (`--durum oyun-nisan`): 8 görüntü, ölçüm ihlali yok.
- Birim testleri ve `npm run sql-test` temiz.
- Sınır: nişan noktası telefondan gelir; hazırlanmış bir betik kusursuz nişan alabilir. Dürbünde sürükleme duyarlılığı ve titreşim gerçek telefonda denenmeli.
