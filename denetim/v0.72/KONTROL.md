# v0.72 kontrol

## Bölüm 2: tek ekran kuralı (v0.71.2)
`scripts/sahne-testi.mjs`, yerel derleme ve canlı veritabanı, 1280x720, 8 bot. "Sahne": ekranın en az %55'ini kaplayan, görünür ve dokunulabilir tam ekran katman sayısı. Zamanlayıcı: sayfadaki etkin setInterval; ses: son 3 saniyede başlatılan ses kaynağı. Görüntüler `sahne-once/` ve `sahne-sonra/`.

| Geçiş | Sahne önce | Sahne sonra | Zamanlayıcı | Ses (3 sn) |
|---|---|---|---|---|
| yoklama | 1 | 1 | 8 → 8 | 0 → 0 |
| yoklama → soru | 1 | 1 | 10 → 10 | 43 → 47 |
| soru → Zapoot sihirbazı | 2 | 1 | 10 → 9 | 59 → 48 |
| soru → Zapoot lobisi | 2 | 1 | 8 → 8 | 2 → 8 |
| lobi → Zapoot sorusu | 1 | 1 | 11 → 11 | 61 → 57 |
| ders → oyun lobisi | 2 | 1 | 9 → 9 | 0 → 0 |
| lobi → oyun | 1 | 1 | 12 → 12 | 60 → 60 |
| oyun → oyun sonucu | 1 | 1 | 12 → 12 | 46 → 46 |
| oyun → final | 2 | 1 | 12 → 11 | 32 → 4 |
| final → ders | 1 | 1 | 11 → 8 | 61 → 24 |
| lobi → halat | 2 | 1 | 11 → 11 | 70 → 72 |
| halat sonucu | 1 | 1 | 11 → 11 | 73 → 71 |
| halat → ders | 1 | 1 | 9 → 10 | 12 → 59 |
| ders → merdiven | 2 | 1 | 11 → 11 | 27 → 28 |
| ders → quiz | 2 | 1 | 10 → 10 | 0 → 0 |
| ders → bitiş | 0 | 0 | 2 → 2 | 0 → 0 |

Birden fazla sahne görülen geçiş: önce 7, sonra 0.

- Yöntem: `src/lib/katmanlar.ts`. Alttaki sahne bellekten kaldırılmıyor; görünmez, `inert` ve `aria-hidden` oluyor, oyun ve soru sesleri susuyor, kendiliğinden ilerleme duruyor. Oyun başlayınca önizleme bütünüyle kaldırılıyor.
- Zamanlayıcılar durdurulmadı: gizli ekranların veri yenilemesi sürüyor (sayıdaki azalma yalnız kaldırılan bileşenlerden).
- Denetimde bulunup düzeltilen iki hata: orman haritası alt şeridin altına taşıyordu; ilk sürümde gizlenen önizleme kale haritasının zeminini yok ediyordu.
- Görsel denetim: 124 görüntü, ölçüm ihlali yok; son düzeltmeden sonra kale, orman, halat ve okçuluk yeniden alındı, ihlal yok. Depoya seçilmiş görüntüler küçültülerek alındı.
- Yapılmadı: öğrenci telefonu ve kumanda için aynı kural (madde 4); testte etkinlik bitişi ayrı denenmedi, quiz ekranını kapatan düğme bulunamadığı için quiz → ders geçişi ölçülmedi; canlı sitede ayrıca denenmedi.

## Bölüm 1, 3, 4 (sürüyor)
Henüz yapılmadı.
