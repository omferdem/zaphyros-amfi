# Kale Kuşatması: dayanıklılık, isyan ve bitiş (v0.116.0)

Yapılan (koda ve birim testlere dayanır, `src/lib/kaleKusatma.ts`, `src/lib/kaleKusatma.test.ts`):
- Kale canı soru sayısına göre: toplam = soru x 6, en az 60, en çok 240; sur ve iç kale yarı yarıya (`kaleCanlari`). Ekranda can yüzde olarak çizildiği için görünüm aynı, yalnız ölçek değişti.
- Bir hedef tek soruda `hasarTavani` kadar hasar alır: toplam canın %12'si ile toplam can / (0,6 x soru) değerinin küçüğü. Bütün takımlar tek kaleye vursa da kale soruların %60'ı oynanmadan düşmez; 10, 20 ve 40 soruluk oyunda birim testle doğrulandı. Not: uygulama tek vuruş yerine hedef başına soru başına tavan koydu, çünkü birden çok takım aynı kaleye vurabilir.
- Onarım da aynı ölçekle çarpılır (`can.olcek`).
- İsyan: 3+ takımda düşen kalenin üyeleri doğru cevaplarla katılım payı biriktirir; kalan sorunun %40'ı kadar paya ulaşınca iç kale yarı canla geri gelir, sur kapalı (0) kalır; bir takım en çok bir kez geri gelir. Ekranda "İSYAN!" yazar. İki takımlı oyunda biri düşünce oyun biter.
- İki hesap (`kaleKusatma`, eski `kaleHarita`) bitiş kuralını ve can ölçeğini `kaleBittiMi` / `kaleCanlari` üzerinden paylaşır. Eski `kaleHarita` hasar formülleri değişmedi (yalnız can ve bitiş ortak).

Ölçülmedi:
- 8 takımlı, 20 soruluk gerçek koşuda oyun süresi (hedef 8 ila 14 dakika) ölçülmedi. Gerçek sınıfta ve prova botuyla denenmedi. Kaba tahmin: soru 20-30 sn + hamle penceresi 10 sn + sonuç yaklaşık 8 sn, yani soru başına 40 ila 50 sn; 20 soru için 13 ila 17 dakika. Hedefin üstünde kalabilir; ders gününden önce prova botuyla ölçüp soru süresini ya da hamle penceresini kısaltmak gerekebilir.
- Yeni tavan yüzünden kale düşmesi seyrekleşir; çoğu oyun soruların bitişiyle ve puan sıralamasıyla sonlanacaktır. Denge gerçek oyunda gözlenmeli.
