# Sınıf denemesi (30 Kasım 2026, v0.76.0 adayı)

Betik: `scripts/sinif-denemesi.mjs`. Ekran görüntüleri ve ham rapor: `denetim/v0.76/sinif/` (küçültülmüş kopyalar).

## Nasıl yapıldı

- Perde 1920x1080 (hoca), telefon kumandası 390x844, 2 gerçek tarayıcı telefonu ve 8 bot. Canlı veritabanı, geçici TEST-BOT dersi.
- Akış: karekodla ve kodla giriş, kumandadan ileri ve geri, Zapoot, takım yarışması, Kale, Kule, Merdiven, Halat (ikişer soru), 8 saniyelik bağlantı kopması, dersi bitirme, ders dışı etkinlik.
- Her soruda şık sırası, renk, telefon enerjisi ve takım toplamı perdeyle karşılaştırıldı.
- Yerel derleme kullanıldı; gerçek cep telefonu, projeksiyon ve amfi ağı denenmedi. 10 katılımcı vardı, kalabalık yük ölçülmedi.

## Gecikme

29 ölçüm, ortanca 0,4 sn. Komut, cevabı gösterme ve sonraki soru telefona 0,3 ile 0,5 sn arasında yansıdı; takma ad perdede yaklaşık 3 sn'de göründü. En yüksek dilimdeki 7 sn'lik değerler "derse dön" ölçümleridir ve betiğin 3,5 sn'lik sabit beklemesini ve düğme aramalarını içerir; gecikme sayılmaz.

## Bulgular ve yapılanlar

| Önem | Bulgu | Durum |
|---|---|---|
| Kritik | Bir oyundan ötekine geçerken perde "Bu sayfa açılırken bir sorun oldu" ekranına düşüyordu (henüz soru yokken sonuç listesi boş geliyor). | Düzeltildi (`src/lib/zombiGoster.ts`), test eklendi |
| Orta | Oyun değişince takımı silinen telefon yeniden takıma yerleşmiyordu. | Düzeltildi |
| Orta | Sahnesi olmayan takım yarışmasında perdede takım enerjisi toplamı yoktu. | Düzeltildi: sağda enerji paneli |
| Orta | Sade Zapoot perdesinde sonuçtan sonra "Sonraki soru" düğmesi yoktu. | Düzeltildi |
| Küçük | Soru sırasında telefonda yoklama bandı yer kaplıyordu. | Düzeltildi |
| Küçük | Soru perdesinde alt satır marka yazısının üstüne biniyordu; takım düğmesi enerji panelinin altında kalıyordu. | Düzeltildi |
| Küçük | Kumandadaki yoklama sayısı perdeden en çok 6 sn geriden gelebiliyor (düzenli sorgu). | Açık, bilinen davranış |
| Bilgi | Lobisiz başlatılan takım oyununda öğrenci takım seçemez; en az kişili takıma kendiliğinden yerleşir (oyun sürerken takım kilitli). Seçsinler isteniyorsa oyun lobiyle başlatılmalı. | Tasarım gereği |

Tutarlı çıkanlar: şık sırası ve renkleri, telefon ile perde enerjisi, takım toplamları, kopan telefonun geri dönmesi, dersi bitirince telefonun kapanması, etkinlik lobisinde tek karekod ve etkinlik bitişi.

## Ayrıca sınananlar (`scripts/ek-testi.mjs`)

Geri al (tur silindi, ekran boşa döndü), kural cümlesi, lobide takma ad simgeleri, finalde oyun özeti, skor görselinin indirilmesi. Hepsi geçti.
