# v0.78.0 kontrol: Faz 0 beceri denemesi kaydı (30 Kasım 2026)

Oyun kuralları değişmedi: Hedefi Vur, Keskin Nişancı ve Mahalle Kapışması'nda 8 saniye ve "otomatik hamle yarım güç" aynen duruyor.

## Eklenenler

- `0064_beceri_gunlugu.sql` (onayla canlıda): `beceri_gunlugu`, `beceri_anketi`, `beceri_kaydet`, `beceri_anketi_durumu`, `beceri_anketi_yaz`, `beceri_ozeti`; etkinlik temizliği iki tabloyu da siler.
- Yalnız etkinlikte kayıt: cihazın rastgele kimliği, tarayıcı ailesi (Android / iPhone / diğer), ekran genişliği, beceri ekranında ilk dokunmaya kadar geçen süre.
- Etkinlik bitince beceri oynayan telefonda atlanabilir üç soruluk anket (1 ile 5).
- Panel: "Beceri denemesi özeti" sayfası (Derslerim ekranında, etkinlik kartlarının altında).

## Prompttan farklar

- Prompt "aşama açılış zamanı, dokunma anı, sonuç" alanlarını günlük tablosunda istiyordu. Bunlar oyun tablolarında zaten olduğu için günlükte tekrar tutulmadı; özet ikisini birleştirir.
- "Tamamlama süresi" Keskin Nişancı'da ilk elle atışın, Kapışma'da hamlenin sunucuya ulaşma süresidir.
- Hiç gönderilmeyen hak (telefon kapandı, bağlantı koptu) otomatik atış sayılır.

## Test

| Test | Sonuç |
|---|---|
| `npm run sql-test` (`0064_beceri_gunlugu_test.sql`) | geçti |
| `scripts/beceri-gunlugu-testi.mjs` yerel (botlar ve bir telefon ekranı, üç oyun, anket, özet sayfası) | 13/13 (`faz0/`) |
| Aynı test canlı (https://zapedu.app/, v0.78.0) | 13/13 (`faz0-canli/`) |
| Görsel denetim (`denetim/v0.78.0/`, 140 görüntü) | ölçüm ihlali yok, görüntüler gözle bakıldı |

## Ömer Hoca için deneme adımları

1. zapedu.app > panel > **Oyunlar** > bir etkinlik ekle (soru paketi seç), **Başlat**.
2. 6 ile 10 öğrenci gerçek telefonla karekodu okutup takma adla girer.
3. Sırayla Hedefi Vur (okçuluk ya da dart), Keskin Nişancı ve Mahalle Kapışması'nı oyna; her birinde 4 ya da 5 soru yeter.
4. Üstteki **Bitir** ile etkinliği bitir. Öğrenciler telefonda üç soruluk anketi doldurur.
5. Panel > **Beceri denemesi özeti**. Özet etkinlik bitişinden 24 saat sonra silinir; ekran görüntüsü al.

## Karar eşiği (karar senin)

- Otomatik atış oranı %25'in üstündeyse süre ya da mekanik gözden geçirilmeli.
- "Süre yeterliydi" ortalaması 3'ün altındaysa 8 saniye artırılmalı.

Özet sayfası eşik aşılınca bunu yazar; hiçbir ayarı kendisi değiştirmez.

## Denenmedi

Gerçek telefon (Android, iPhone), gerçek sınıf, projeksiyon, dürbünde sürükleme duyarlılığı ve titreşim. Faz 0'ın amacı bunları ölçmek.

## Sırada

Faz 1 (beceri motoru, Kule ve Roket) bu denemenin sonucundan ve "Faz 1 başlasın" onayından sonra kodlanacak.

Geçici test hocası hesabı bu rapordan sonra silindi (doğrulandı: hesap 0, hoca kaydı 0, test verisi 0).
