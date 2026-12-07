# Heyecan tablosu (v0.98.3)

Kod taramasıyla çıkarıldı. "var" önceden vardı, **yeni** bu sürümde eklendi, "yok" boş hücredir.

| Oyun | Geri sayım | Seri / combo | Lider değişimi | Final gerilimi | Beceri aşaması (telefon) | Tur sonu özet | Ses ve titreşim |
|---|---|---|---|---|---|---|---|
| Takım yarışması | var (lobi, süre) | yok | yok | **yeni** | yok | var | var |
| Halat çekme | var (lobi, süre) | var (3'te 🔥) | yok | **yeni** | yok | var | var |
| Hocayla yarış | var (lobi, süre) | yok | yok | **yeni** | yok | var | var |
| Son kalan arenası | var (lobi, süre) | var (yorum bandı) | yok | **yeni** (ayrıca "SON TURLAR") | yok | var | var |
| Kule yarışı | var (lobi, süre) | yok | var (lider etiketi, bant yok) | **yeni** | yok | var | var |
| Kale kuşatması | var (lobi, süre) | var (kritik vuruş) | var (👑, bant yok) | **yeni** | var, süre çubuklu | var | var |
| Orman'dan eve dönüş | var (lobi, süre) | var (yorum bandı) | yok | **yeni** | yok | var | var |
| Keskin Nişancı | **yeni** soru başı 3-2-1 | yok | **yeni** (bant) | **yeni** | var, süre çubuklu | var | var |
| Mahalle Kapışması | var (lobi, süre) | var (kombo) | yok | **yeni** | var, süre çubuklu | var | var |
| Okçuluk | var (lobi, süre) | yok | yok | **yeni** | var, süre çubuklu | var | var |
| Dart | var (lobi, süre) | yok | yok | **yeni** | var, süre çubuklu | var | var |
| Roket yarışı | **yeni** soru başı 3-2-1 | var (seri bonusu, yorum bandı) | **yeni** (bant) | **yeni** (ayrıca "FİNAL SPRINT") | var, süre çubuklu | var | var |
| Ejderha savaşı | **yeni** soru başı 3-2-1 | var (yorum bandı) | **yeni** (bant) | **yeni** | var, süre çubuklu | var | var |
| Zombi kaçışı | **yeni** soru başı 3-2-1 | var (yorum bandı) | **yeni** (bant) | **yeni** | var (açıksa), süre çubuklu | var | var |
| Bilgi merdiveni | var (lobi, süre) | yok | yok | **yeni** | yok | var | var |

## Eklenenler

- **Son soruda "FİNAL" yazısı ve podyum öncesi 2 saniyelik "Ve kazanan…" anı:** bütün oyunlarda ortak.
- **Roket, Ejderha, Zombi, Nişancı:** her soru açılırken 3-2-1 (soru süresini durdurmaz), tek başına öne geçen için "… 1. sıraya çıktı" bandı.
- **Telefon:** sonuç ekranında "Titreşimi kapat" düğmesi.
- Yeni animasyonlar yalnız `transform` ve `opacity` kullanır; "hareketi azalt" ayarında 3-2-1 gizlenir.

"Oyun başına en çok 2 ekleme" sınırı: dört oyunda ikişer oyuna özel ek var; ortak final geçişi bunun dışında, tek yerden bütün oyunlara uygulanır.

## İstekte olup zaten bulunanlar

- Doğru cevapta telefon titreşimi vardı (`SoruCevabi.tsx`); eksik olan yalnız kapatma düğmesiydi.
- Bütün beceri ekranlarında kalan süre çubuğu vardı.
- Roket, Ejderha ve Zombi'de seri bilgisi yorum bandında vardı. Nişancı'da seri kavramı yok (puan hedefin büyüklüğüne göre), eklenmedi.

## Ses varsayılanı

`src/lib/ses.ts` varsayılanı açıktı (kayıt yoksa açık sayılıyordu). Kapalıya çevrildi. Menüden daha önce açıp kapatmış tarayıcıda tercih korunur; hiç dokunmamış tarayıcıda ses artık kapalı gelir.

## Denenmeyen

Gerçek sınıfta ve gerçek telefonda denenmedi. Boş hücreler bu sürümde bırakıldı.
