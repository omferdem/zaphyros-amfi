# v0.80 kontrol

## Yapılan denetimler (1 Aralık 2026)
| Test | Sonuç |
|---|---|
| Birim testleri | 251 geçti |
| SQL testleri (PGlite) | hepsi geçti |
| 0068 canlı deneme (geri alınan) | 26 oturum, 23 soru adımı; eski ve yeni ders durumu farkı 0 |
| Ders durumu süresi (canlı, sunucu saati, 24 oturum) | önbelleksiz 2,11 ms, önbellekli 0,36 ms (en çok 0,81 ms) |
| Bekleyen telefon | nabız varken dakikada 4-5 istek, nabız yokken 17-18 |
| donus, kadro, hedef, atis-dugmeleri, mod, gec, yoklama-gecis, kumanda | geçti |
| Görsel denetim | 52 ekran, 0 ihlal |

## Bekleyen
- A7: varlık (presence) kanalının msg/s ölçümü.
- D: 20, 50, 100 sanal telefonla kademeli yük testi (ders dışında, onayla, en çok 5 dakika, öncesinde ve sonrasında bağlantı sayısı, sonrasında `scripts/bot-temizle.sql`). Sonuç tablosu buraya yazılacak.
