# v0.76.0 kontrol

Yerel derleme, canlı veritabanı. Canlı sitede denenmedi.

- Görsel denetim: tam koşuda 124 görüntü, ölçüm ihlali yok. Son iki yerleşim düzeltmesinden sonra Zapoot ve Halat durumları yeniden koşuldu, ihlal yok. Burada yalnız birkaç küçültülmüş örnek duruyor (`rapor.json` son koşunundur).
- `scripts/sinif-denemesi.mjs`: üç rollü sınıf denemesi, bulgular `denetim/v0.72/SINIF-DENEMESI.md` (`sinif/`).
- `scripts/ek-testi.mjs` 6/6: geri al, kural cümlesi, takma ad simgeleri, oyun özeti, skor görseli (`ek/`).
- Birim testleri 198/198, `npm run sql-test` temiz (0060 dahil).
- Görülen sınırlar: 1024 genişliğinde çok uzun soru metninin son satırı kesiliyor (bu sürümden önce de vardı). Perde ekranı telefon genişliğinde sıkışık; hoca telefonda kumandayı kullanmalı. Müzik, titreşim ve karakter hareketleri durağan görüntüde doğrulanamaz.
