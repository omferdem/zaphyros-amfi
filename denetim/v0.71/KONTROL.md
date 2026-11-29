# v0.71 kontrol

## Bölüm 1: Kule (`oyun-butunlugu-testi.mjs --oyun kule`, yerel derleme, canlı veritabanı)
- `butunluk/kule-isciler-projeksiyon.png` (1920x1080): 3 takım 12/12 blok; dokuz işçi sevinç pozunda ve görünür, altlarında üye adları, takım etiketleri okunuyor.
- `butunluk/kule-isciler-telefon.png` (390x844): dokuz işçi görünür; adların yalnızca ilk sırası sığıyor, takım etiketleri yan yana sıkışıp üst üste biniyor (düzeltilmedi, telefonda perde görünümü).
- Yerleşim kararı: işçiler kamerayla kaymayan sabit katmanda. Gerekçe: yükselen iskele de kamerayla hareket ettiği için aynı kaybolma riskini taşır; sabit katman her zaman görünür.
- Görülen ve düzeltilen: final ekranının "Tamam" düğmesi alt kontrol şeridinin altında kalıyordu; final şeridin üstüne alındı.
- Canlı sitede (zapedu.app) ayrıca görüntü alınmadı.

## Bölüm 2: marka
`MARKA-TARAMASI.md`.

## Bölüm 3, Oyun 1: Hedefi Vur (v0.71.1)
`scripts/hedef-testi.mjs`, yerel derleme ve canlı veritabanı; 12 bot + ekrandan oynayan bir telefon, 5 soru. Görüntüler `hedef/` (3 takım) ve `hedef-bireysel/`.
- Okçuluk (3 takım), dart (3 takım, lobide okçuluktan darta çevrildi, teselli açık) ve okçuluk bireysel turlarında bütün denetimler geçti: nişan ekranı yalnız hakkı olana açılıyor, 360x600 telefonda AT düğmesi sığıyor, puanlar formüle uyuyor, süre dolunca yarım puanlı otomatik atış, takım puanı atışların toplamı, finalde Nişancı ödülü, telefon finalinde nişan sıralaması.
- Gözle bakılıp düzeltilen: telefonda nişan ekranı kartın içine sıkışıyor ve emoji şeridi AT düğmesinin üstüne biniyordu (tam ekrana taşındı); teselli kutusu geç işaretleniyordu.
- Tasarımdan sapma: puan ve isabet RPC ile sunucuda hesaplanıyor, Broadcast mesajı yok. Hazır gelen hedef tahtası görselleri (`ok-hedef-tahta`, `ok-dart-tahta`) kullanılmadı: halkaları puan halkalarıyla örtüşmüyor, tahta çizimle yapılıyor. `ok-yay` kullanılmadı (iç beyazı silinemiyor).
- Bilinen sınırlar: telefonu kapalı olan ya da sonucu görmeyen öğrenci için atış açılmaz; özel hazırlanmış bir betik nişan yolunu hesaplayabilir; telefonda son 3 sorudaki "FİNAL TURU ×2 puan" rozeti quiz puanı içindir, nişan puanını katlamaz.
- Canlı sitede (zapedu.app) tam tur ayrıca denenmedi.

- Görsel denetim kapısı (`npm run gorsel-denetim`, iki yeni oyun listeye eklendi): 124 görüntü, ölçüm ihlali yok. `rapor.json` sonraki yalnız halat koşusunun raporudur.
- Gözle bakarken bulunan eski hata: halat çekme perdesi sayfa yenilenince boş kalıyordu (v0.69 görüntüsünde de boş). Açık durumu tarayıcıda saklanıyor; `oyun-halat-sonuc__*.png` yeniden alındı.

## Bölüm 3, Oyun 2 ve 3
Henüz yapılmadı.
