# v0.75.0 kontrol

Yerel derleme, canlı veritabanı.

- `scripts/enerji-testi.mjs --oyun kule,kale,merdiven,halat` geçti (takım toplamı = üye barları; kule 40 öğrenci dahil). Görüntüler `enerji/`.
- `scripts/gec-testi.mjs` 4/4 (`gec/`): geç gelen en az kişili takıma yerleşiyor; yanlış numara hoca listesinde; seçilen öğrenciye "elle" Var yazılıyor.
- Görülen sınırlar: Zirve'de kalabalıkta tırmanıcılar aynı kampta üst üste yaklaşıyor ve 14 kişiden sonra adlar gizleniyor. Karakter hareketleri durağan görüntüde doğrulanamaz; yalnız yerleşim görüldü.
- Canlı sitede denenmedi.
- Görsel denetim: 124 görüntü, ölçüm ihlali yok. Gözle görülen: 1024 genişliğinde Kule'de dördüncü işçi ikinci satıra düşüp takım etiketine yaklaşıyor (v0.76.0'da düzeltildi).
