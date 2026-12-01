# v0.79.0 denetim raporu (1 Aralık 2026)

Kapsam: v0.79 isteğinin 1. bölümü (kişi ve enerji görünürlüğü) ve 2. bölümü (bilgi ve atış anlatımı). Canlı prova, sesler ve yoklama birleştirme bu sürümde yok.

## Veritabanı
`0065` ve `0066`: PGlite testleri, canlıda `begin ... rollback` denemesi, onayla uygulama. Uygulama sonrası 8 fonksiyonun gövdesi yerel migration'larla karşılaştırıldı (aynı); deneme kayıtları kalmadı.

## Testler (yerel derleme, canlı veritabanı, geçici test hocası)
| Test | Sonuç |
|---|---|
| Birim (vitest) | 234/234 |
| SQL (`npm run sql-test`) | geçti |
| `kadro-testi` 40 sanal öğrenci, 15 oyun | 15/15 (Orman ilk koşuda sahnedeki küçük adlar yüzünden kaldı, adlar kaldırılınca geçti) |
| `kadro-testi` 120 ve 250 sanal öğrenci, 15 oyun | 30/30 (Nişancı 250 ilk koşuda tur sırasında veri değiştiği için kaldı; test turu yeniden alacak biçimde düzeltildi, geçti) |
| `hedef-testi` (Okçuluk, Dart) | geçti; telefon, kadro ve panel aynı kimlik, enerji ve takım toplamı |
| `nisan-testi`, `kavga-testi` | geçti |
| `atis-dugmeleri-testi` | 18/18 |
| `enerji-testi` (takımsız dahil) | 12/12 |
| `mod`, `gec`, `kumanda`, `canli-40`, `rozet`, `beceri-gunlugu`, `bitis-metni` | tamamı geçti |
| `sahne-sonuc-testi` | düzeltme sonrası geçti (Halat sahnesi ilk sonuçta birkaç saniye boş kalıyordu; eşik kadro şeridine göre %30 yapıldı) |
| Görsel denetim | tam koşuda ölçüm ihlali yok |

## Gözle bakışta bulunan ve düzeltilen
- 0065 canlıya alındıktan sonra kadro şeridinde puan ve sıra görünmüyordu: puan tablosu oyuncu anahtarı vermiyor. Adla eşleme eklendi (aynı adlı iki kişide puan boş kalır). Düzeltmeden sonra yalnız Orman ve Arena için görsel denetim yeniden koşuldu; `rapor.json` bu kısmi koşuyu gösterir.
- 900 px altındaki perdede bireysel kadroda adlar tek harfe iniyordu.
- Kumandanın atış tuşları "Zapoot ve Quiz" sekmesinde kalıyordu; ders sekmesine alındı.
- 360 px telefonda açık soruda "olarak girdin" satırı gizlendi, ısınma kartı tek satıra indi.

## Bilinen eksikler
- 1280x720 perdede kadro şeridi, sağ panel ve soru kutusu sahneye yaklaşık 380 px bırakıyor; Orman ve Bilgi merdiveni küçük görünüyor.
- Sonuç açılınca çıkan "%… doğru" bandı dar ekranda oyun başlığının üstüne biniyor (önceki sürümde de vardı).
- Aynı görünen adlı iki öğrencinin kadro puanı için `puan_tablosu`na oyuncu anahtarı eklenmeli (yeni migration, onay gerekir).
- Sahnede cevap vermemiş etkinlik katılımcıları bu sürümde de sahneye çizilmez (istek gereği değiştirilmedi).
