# v0.76.2 kontrol (Mahalle Kapışması)

Yerel derleme, canlı veritabanı. Canlı sitede ve gerçek telefonda denenmedi.

- `scripts/kavga-testi.mjs`: 2 ve 3 takımlı koşu, bütün maddeler geçti (`kavga-2/`, `kavga-3/`): kumandadan istek, hedef seçimi, otomatik hamle, hak olmayan soru, küçük telefonda yerleşim, canların azalması, finalde kazanan takım.
- Görsel denetim (`--durum oyun-kavga`): 8 görüntü, ölçüm ihlali yok.
- Kurallar için birim testi (`src/lib/kavga.test.ts`); `npm run sql-test` temiz.
- Görülen sınırlar: kavga pozları ve sokak zemini görselleri yok, yerine koşan/sevinen öğrenci karakterleri ve arena zemini var; dövüş hissi görseller gelince tamamlanır. Hareketler durağan görüntüde doğrulanamaz. Yere serilme ve ayağa kalkma uçtan uca testte oluşmadı, yalnız birim testinde doğrulandı. Güç dengesi (bir dövüşçü yaklaşık 8-10 soruda yere serilir) sınıfta denenmeli.
- Testten sonra "boşa gitti" yazısı, takımın hiçbir hamlesi hasar vermediğinde görünecek şekilde düzeltildi (birim testiyle).
