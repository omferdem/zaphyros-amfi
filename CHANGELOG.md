# Sürüm Geçmişi

## v0.149.0 (27 Aralık 2026)
Yeni etkileşimli amfi ve ders dışı çalışma araçları. Yeni migration yoktur.

- **📍 Görselde Pin Sorusu eklendi.** Akış Düzenle'de harita, şema ya da fotoğraf yüklenip doğru hedef bölgesi sürüklenerek çizilir; öğrenciler telefonlarında görsele pin koyar, sonuç açıldığında bütün sınıfın pin haritası ile doğru/yanlış oranı perdede, telefonda ve ders raporunda görünür.
- **🌡️ Görüş Barometresi (1-5 katılım ölçeği) eklendi.** İki uçlu önermelerde öğrenciler 1 ile 5 arasında puan ve isteğe bağlı gerekçe gönderir; sonuçta sınıfın ağırlıklı ortalaması, termometre ibresi ve 1-5 dağılımı yansır.
- **🔗 Kavram Eşleştirme ve 🔢 Doğru Sıralama puanlaması eklendi.** `Kavram = Karşılığı` çiftleri (elle ya da hazır soru/bulmaca paketinden tek tıkla) telefonlarda eşleştirilir; sıralama etkinliğine de "Doğru bir sırası var (puanla)" kipi eklendi.
- **📋 Beğenili Açık Soru Panosu (kapalı zarfa alternatif).** Mevcut kapalı zarf kipi korunurken sahne ve telefon kumandasından tek dokunuşla "Açık pano" kipine geçilebilir; öğrenciler birbirinin sorusuna `+1` beğeni verir, çok oy alan soru en üste çıkar.
- **😕 Slayt bazlı "Bu slaytta anlamadığım yer var" sayacı.** Öğrenci telefonunda slayt izlerken zorlandığı slaytı işaretleyebilir; eşik aşılınca sahne ve kumandada uyarı çıkar, oturum detayında ve indirilen ders raporunda en çok zorlanılan slaytlar listelenir.
- **🔄 İki Turlu Akran Tartışması (Peer Instruction).** Çoktan seçmeli soru ve oylama/anket/barometre adımlarında hoca sonucu göstermeden "Tartıştır, yeniden oylat" diyerek 2. tur başlatabilir; sonuç açıldığında 1. Tur ve 2. Tur yüzdelik değişimi yan yana gösterilir.
- **🏠 Ders Dışı Kendi Hızında Çalışma (`/calis`) ve 🎯 Yanlışlardan Tekrar Paketi üretici.** Soru bankasındaki her paket için tek tıkla girişsiz çalışma bağlantısı (Kartlar, Kendini Dene Testi, Eşleştirme ve Çengel Bulmaca modlarıyla) kopyalanabilir; geçmiş oturumlarda doğru oranı düşük sorulardan tek tıkla tekrar paketi üretilir; Quiz sekmesine de paylaşılabilir ödev bağlantısı eklendi.

## v0.148.3 (26 Aralık 2026)
Baştan sona tarama. Yeni migration yoktur.

- **Ders içi Oyun Sihirbazı ve Kumanda takım seçenekleri eşitlendi.** Oyun Sihirbazı kendi ayrı listesi yerine `OYUN_GRUBU` ve `TAKIM_SECILEBILIR` kaynaklarını kullanır: sınıfça birlikte ve bireysel oyunlarda devre dışı Bireysel/Takım düğmeleri hiç görünmez; Kumanda'da yalnız takımlı oyunlardaki çelişkili "Herkes bireysel" düğmesi kaldırıldı, seçmeli takımlı oyunlara takım seçimi eklendi.
- **Çengel bulmacanın Kumanda, Prova, Lobi ve Sahne kenar durumları tamamlandı.** Çengel bulmaca açıkken sağ ok / sunum kumandası tuşu bulmacayı yanlışlıkla yarıda kapatmaz; telefon kumandasında kelime bulutu yerine çengel bulmaca durumu ve "Bulmacadan çık" düğmesi çıkar; önizleme/prova sanal öğrencileri çengel bulmaca kelimelerini canlı çözer; etkinlik lobisi ve karne filtreleri çengel bulmacayı doğru ayırır.
- Tüm `oxlint` uyarıları temizlendi (`0 hata, 0 uyarı`).

## v0.148.2 (26 Aralık 2026)
Yeni migration yoktur.

- **Oyun grupları ve takım seçenekleri netleşti.** "Bütün sınıf birlikte" oynanan Ejderha savaşı, Bilgi merdiveni ve Hocayla yarış oyunlarından takım bölünmesi seçeneği kaldırıldı, anlatımları düzeltildi. Etkinlikler ve Akış Düzenle içindeki oyun seçim listeleri `🧑 Bireysel`, `👥 Takım` ve `🤝 Bütün sınıf birlikte` başlıklarıyla gruplandı.
- **Çengel bulmaca akış kartı olarak öne çıkarıldı.** Akış Düzenle'de "Etkinlik ekle" bölümünde `🗂️ Çengel bulmaca` kendi düğmesiyle (Kare bulmacanın yanında) seçilebilir; kart başlığı ve özeti ("14 kelime · 3 takım · 5 dakika") çengel bulmacaya göre görünür. Ana sayfa ve serbest etkinlik başlığı "Bulmaca" (Kare ve çengel bulmaca) olarak güncellendi.

## v0.148.1 (26 Aralık 2026)
Yeni migration yoktur.

- **Serbest Çengel Bulmacaya takım modu eklendi.** Etkinliklerde, ders içi bulmaca penceresinde ve akış kartlarında 2, 3 ya da 4 takımlı çengel bulmaca seçilebilir. Öğrenciler telefonlarında kendi takım renklerini ve takım skorunu görür; çözülen kelimeler perdedeki tahtada o takımın rengiyle boyanır ve sonunda kazanan takım ilan edilir.

## v0.148.0 (26 Aralık 2026)
Yeni migration yoktur.

- **Serbest Çengel Bulmaca eklendi.** Etkinlikler bölümünde, ders içi bulmaca penceresinde ve akış kartlarında artık "Sıralı kare bulmaca" yanında "Serbest çengel bulmaca" (3, 5, 8 veya 10 dakika) seçilebilir. Bütün tahta ve numaralı ipuçları baştan açılır; öğrenciler telefonlarından istedikleri numaralı kelimeyi seçip çözer, bir kelimenin açtığı harfler kesişen bütün kelimelerde herkese anında görünür. Perdede canlı sıralama ve hocanın "Harf aç" ipucu düğmesi bulunur.
- **Prova odak ve klavye kısayolları düzeldi.** Prova içindeki öğrenci telefonu çerçevesi artık üst sayfanın odağını çalmaz; `PageDown`/`ArrowDown` ile adım geçişi ve `Esc` ile yalnız oyun provasını kapatma kararlı çalışır.
- **Öğrenci telefonunda ilk açılış hafifledi.** Oyun, etkinlik, final ve tekrar kartı bileşenleri yalnız ilgili adım gelince indirilir (`App` ana paketi ~127 KB / ~35 KB gzip küçüldü).
- Ana sayfadaki 5 etkinlik kartına göre denetim senaryosu (57) güncellendi.

## v0.147.1 (26 Aralık 2026)
Yeni migration yoktur.

- **Kare bulmacada 12 kelime sınırı kalktı.** Etkinlik satırında, ders içi bulmaca penceresinde ve akış kartı ayarlarında kelime sayısı paketteki uygun soru sayısına göre (100 kelimeye kadar) serbestçe artırılabilir.
- 12 kelimenin üstündeki bulmacalarda ızgara eni ve boyu orantılı olarak büyür; 12 ve altındaki bulmacalar projeksiyon okunurluğunu korur.

## v0.147.0 (26 Aralık 2026)
Yeni migration yoktur.

- **Önizleme artık dersin kendisidir.** Elle çizilmiş örnek perde ve telefon kalktı. "Önizle" ve "Demo / prova", akışı gerçek perde, gerçek öğrenci telefonu ve istenirse kumandayla açar. Solda dersin adımları durur; ok tuşlarıyla ilerlenir, listeden istenen adıma atlanır.
- **Provada "sorular silinmiş" uyarısı düzeldi.** Perde, bulmaca ve etkinlik kartlarının sorularını dersin içeriği yerine boş prova dersinde arıyordu. Bulmaca, Zapoot, oyun, quiz, durak ve çıkış sorusu artık akışın kendi sorularıyla açılır; oyun adımları örnek soru sormaz.
- Sanal öğrenciler kelime bulutuna, açık uçlu soruya, oylamaya, görselli ankete, bulmacaya ve quize de katılır. Açık bir ders ya da etkinlik varken önizleme sanal öğrencisiz başlar.
- Provanın içeriğe yazdığı gizli adımlar prova bitince silinir. Sayfa kapatılırsa sonraki provada temizlenir.
- **Serbest etkinliklere Kare bulmaca eklendi.** Derslerdeki bulmaca paketleri "Başka dersten paket çek" ile alınır; kelime sayısı ve kelime süresi seçilir, etkinlik lobiyle başlar.
- "Başka dersten paket çek" bütün etkinlik bölümlerinde, yüklenen pakette olduğu gibi etkinlik satırını da açar.
- Provada fark kalan yerler: yoklama alınmaz ve perdedeki karekod çalışmaz.

## v0.146.2 (25 Aralık 2026)
Yeni migration yoktur.

- Soru arşivi "kullanıldığı akışlar" bilgisini ve soruların geçmiş cevaplarını yirmişer parça yerine birer istekte alır; çok sorulu içerik daha hızlı açılır, sunucuya yük binmez.

## v0.146.1 (25 Aralık 2026)
Baştan sona tarama. Yeni migration yoktur.

- **Çok sorulu içerikte soru arşivi düzeldi.** Yüzlerce sorusu olan içerikte paketlerin yanındaki "kullanıldığı akışlar" yazısı hiç çıkmıyordu: soru kimlikleri tek isteğe sığmıyor, sunucu isteği geri çeviriyordu. İstek parçalara bölündü; aynı sınıra takılabilecek paket silme, etkinlik silme, toplu süre değiştirme ve ders raporu da bölündü.
- **Perdedeki sayaç hazır süre uydurmaz.** Bitiş saati yazılmamış derste "50:00" yerine "Süre kur" yazar; süre girilmeden Başlat çalışmaz.
- Ders sürerken bitiş saati değiştirilirse geri sayım yeni saate uyar. Hocanın elle eklediği süre korunur.
- **Oyunun ilk sorusunda üçüncü takım sağdaki listenin altında kalmıyor.** İlk sonuç açılana kadar duran başlangıç sahnesi artık listeye yer bırakır.
- Ders telefondan yönetilirken: perdenin kenarındaki kod kulakçığının dokunma alanı büyüdü; yatay telefonda ders kodunun başı kesilmiyor.
- Denemeler: arayüzde adı değişen düğmeler yüzünden kalan senaryolar güncellendi; geri sayım (58), kumandadan ders değiştirme (59), bulmaca kartı ve tekrar kartları (60) için yeni senaryolar eklendi.

## v0.146.0 (25 Aralık 2026)
Yeni migration: `0102_ders_bitis_saati.sql`.

- **Ders saatine bitiş eklendi.** Ders saatleri formunda her günün başlangıcı ve bitişi yazılır, süresi yanında görünür. Perdedeki sayaç, kumanda ve telefon görünümü yazılan bitiş saatine göre geri sayar.
- Süre tahmin edilmez: 0.145'teki 90 dakikalık varsayım ve "Ders kaç dakika sürüyor?" alanı kaldırıldı. Bitiş yazılmamış derste sayaç kendiliğinden başlamaz.

## v0.145.0 (25 Aralık 2026)
Yeni migration yoktur.

- **Derse kalan süre kendiliğinden sayar.** Şubenin ders saati girilmişse ders açılınca (yoklama ekranından başlayarak) perdenin üstündeki sayaç dersin bitişine göre geri sayar. Geç başlanan derste de bitiş ders saatinden hesaplanır. Kalan dakika kumandanın üstünde ve sahnenin telefon görünümünde de yazar; son 5 dakikada kumandada sarıya döner.
- Ders saatleri formuna "Ders kaç dakika sürüyor?" eklendi (başlangıçta 90; hocanın hesabında durur, bütün şubelerde aynıdır).
- Kendiliğinden başlayan sayaç bitince perdeyi kaplamaz ve ses çalmaz, "Süre doldu" yazar. Hocanın elle kurduğu sayaç önceliklidir ve eskisi gibi çalışır. Ders saati girilmemiş ya da ders başka saatte açılmışsa sayaç kendiliğinden başlamaz.

## v0.144.0 (25 Aralık 2026)
Yeni migration yoktur.

- **Kumandadan ders değiştirme.** Yeni "Dersler" sekmesi şubeleri listeler: sıradaki dersi başlatır, açık başka derse geçer, ana sayfa etkinliğini açar. Bilgisayarda ZAPEDU'nun herhangi bir sayfası açık olsun yeter; perde kendiliğinden o derse geçer. Aynı sekmeden süren derste başka haftanın akışına da geçilir. Ders bitince ve ders başlamadan önce de liste kumandada durur.
- **Kumandadan perde.** Lobi, podyum, quiz penceresi ve yarım oyun telefondan yönetilir; puan tablosu, karekod, ders kodu, tahta, sade görünüm ve "Temizle" düğmeleri eklendi. YouTube videosu telefondan oynatılır ve durdurulur. Perde bağlı değilse kumanda bunu söyler.
- **Tam ekran slayt.** Kumandada ve sahnenin telefon görünümünde slayta çift dokununca tam ekran olur; sağa dokunma ya da sola kaydırma ileri, tersi geri, yeniden çift dokunma çıkış.
- **Ders sürerken sınıf listesine öğrenci ekleme.** Kumandada, sahnenin ⋯ menüsünde ve oturum sayfasında. Listede olmadığı için giremeyenlerin numaraları hazır gelir; istenirse yoklamaya "var" yazılır. Listede olan öğrencinin adı değişmez.
- **Yalnız telefonla ders.** Sahnenin telefon görünümünde sağdaki boş şerit kalktı, lobide karekod yazılara binmiyor, oylama şıkları taşmıyor. ⋯ menüsüne "İşlenen akış" ve "Adıma git", slayta hoca notu düğmesi geldi. Kumandadan sahne aynı telefonda açılabilir.
- Kumandada slayt ekranın üstüne alındı, sıradaki adım düğmelerin üstünde yazar, ders sürerken telefon kilitlenmez.
- Bilgisayar ile telefon Realtime Broadcast üzerinden, kumanda anahtarından türeyen gizli kanalda konuşur (`src/lib/kopru.ts`); veritabanına yazılmaz.

## v0.143.0 (25 Aralık 2026)
Yeni migration yoktur.

- **Öğrenciye tekrar kartları.** Derste sorulan ve cevabı açıklanan sorular öğrencinin telefonunda kart olur. Ders bitince ve kodla giriş sayfasında "Kaçırdıklarımı çalış" düğmesi çıkar: soru okunur, cevap açılır, "Biliyorum" denen kart bir daha sorulmaz. Kartlar yalnız o telefondadır, sunucuya yazılmaz, hoca görmez; yoklamasız etkinlikte tutulmaz.
- **Haftanın kartları tek dokunuşla.** Akış düzenlemede "Haftanın kartlarını ekle", ders içeriğinde "Bütün haftalara ekle" o haftanın bulmaca, Zapoot ve quiz kartlarını akışın sonuna koyar. Aynı türden kart yinelenmez, toplu ekleme geri alınabilir.
- **Silinen adım geri alınır.** Akıştan silinen adım ya da seçili adımlar "Geri al" ile eski yerine döner.
- **Kartın içinden yeni soru.** Etkinlik kartı açıkken "+ Yeni soru yaz" ile soru hem karta hem pakete eklenir.
- **Hoca telefonundan ders.** Sahnenin üst çubuğu dar ekranda simgeye iner; "⋯" ve "Bitir" artık ekran dışında kalmaz. Etkinlik kartı yatay telefonda sığar.
- Soru bankasında bulmaca kelimelerinin kendi sekmesi var, Zapoot sekmesinde görünmez.
- Kumandadaki "Karekodu gizle / göster" ve etkinliklerdeki "Paketleri yenile" sonucu söyler. Doğrudan bağlantıyla açılan akışta "Geri" ana sayfaya gider.
- Veri: Din Felsefesi 2'ye 14 haftalık 160 bulmaca kelimesi; Din Felsefesi I'in 11, 13, 14. haftalarına ve Din Felsefesi 2'nin 6, 8, 11, 13. haftalarına Zapoot ve quiz soruları.

## v0.142.0 (25 Aralık 2026)
Yeni migration yoktur.

- **Zapoot, oyun, quiz ve bulmaca akışta tek kart.** Akış düzenlemede önce türü (Zapoot, oyun ve hangi oyun, quiz, kare bulmaca), sonra soru paketi ve yer seçilir; akışa tek kart eklenir. Karta dokununca ayarları ve soruları açılır: soru düzenlenir, işareti kaldırılan soru o kartta sorulmaz, tür sonradan değiştirilebilir.
- **Derste:** Sırası gelince perdede etkinliğin kartı çıkar; "ileri" ya da Başlat ile açılır, bitince aynı karta dönülür, bir sonraki "ileri" derse devam eder. Kumandada "Perdede başlat" düğmesi vardır.
- **Eski akışlar:** Tek tek eklenmiş sorular seçilip "Tek Zapoot kartında topla" ile bir karta indirilir. Soruları ayrı adımlar olarak eklemek de durur.
- Hafta başka derse kopyalanınca kartın soruları da kopyalanır.
- Etkinlik formundaki eski "Oyun" seçeneği kaldırıldı: 15 oyundan yalnız 4'ü eklenebiliyordu, ötekiler hata veriyordu. Yeni kartta hepsi var. Akışta duran eski oyun adımları çalışır.
- Lobi açıkken üst çubuktaki "Derse dön" lobiyi kapatmıyordu; düzeltildi.

## v0.141.0 (25 Aralık 2026)
Yeni migration: `0101_bulmaca_sonucu.sql` (bulmaca cevaplarını yalnız dersin hocasına adla verir; yeni tablo yoktur). Uygulanmadan da oyun çalışır, yalnız adlar görünmez.

- **Yeni oyun: Kare bulmaca.** Sahnede Etkinlik menüsünden ya da kumandadan açılır. İpucu perdede ve telefonda çıkar, herkes kelimeyi telefonundan yazar (3 deneme; Türkçe harf ve şapka farkı sayılmaz). Bilenler arttıkça harfler belirir, telefonların yarısı bilince kelime açılır; süre biterse kelime sarı açılır. Kelime sayısı (6, 8, 10, 12), süre ve hocanın kendi kelimeleri açılış penceresinde seçilir. Bitince ders kaldığı adımdan sürer. Cevap telefona gönderilmez.
- **Bulmacada kim ne kadar çözdü.** Perdede bilenlerin adı bilme sırasıyla yazılır, bitişte en çok kelime bilen altı kişi listelenir. Oturum sayfasındaki "Kare bulmaca" bölümünde her kelimenin doğru sayısı ve sık yanlışları, her öğrencinin bildiği kelimeler ve yazmayanlar görünür; CSV olarak iner. Telefonda öğrenci kendi sayısını görür. Beyin fırtınası ve açık uçlu cevaplar isimsiz kalır.
- **Haftanın soruları ünitenin sonunda.** Akışın son adımında perdenin sol altında o haftanın Zapoot ve quiz paketleri ile Bulmaca düğmesi durur; tek dokunuşla açılır. Etkinlik menüsünün paket listesi "Bu hafta" ve "Diğer paketler" diye ikiye ayrılır.
- **Paket adları üniteyle aynı.** Din Felsefesi I ve Din Felsefesi 2'deki Zapoot ve quiz paketleri "8. hafta: Konu | Zapoot" biçiminde yeniden adlandırıldı; eski numaralar ünitelerle uyuşmuyordu, hafta soruların konusuna göre belirlendi. Eski ad `ek.eski_paket` alanındadır (yalnız veri değişikliği).
- **Hocayla yarış yenilendi.** Stadyumda iki kulvar: her puanda bir adım koşulur, bayrak bütün soruların bilindiği yerdir.
- Kare bulmaca paketleri Zapoot, quiz ve "Hızlı durak" listelerinde görünmez.

## v0.140.4 (25 Aralık 2026)

- **Ana sayfanın alt kısmı yeniden düzenlendi.** "Serbest etkinlik" altında Zapoot, Oyunlar, Quiz ve TEK Ders görselli, büyük kartlar oldu (telefonda ikişerli). "Yönetim" altında Yeni ders ekle, Soru arşivi, Hazırlık kontrolü ve Araçlar tek sırada durur; açılan içerik kartların altında tam genişlikte görünür, aynı anda yalnız biri açıktır.
- Soru arşivine Araçlar açılmadan, ana sayfadan tek dokunuşla girilir. Hazırlık kontrolü karta basınca kendiliğinden başlar.
- Araçlar içindeki satırlar aynı boyda ve iki sütunda. Yedek hatırlatması Yönetim başlığının altına alındı.
- **Soru arşivinde yalnız sorusu olan içerikler listelenir.** Son paketi silinen ders içeriği de listeden çıkar; yeni paket dersin akış sayfasından yüklenir.
- Telefonda "Perdedeki hocam" satırındaki "Değiştir" düğmesi kırpılmaz.

## v0.140.3 (24 Aralık 2026)

- **Silinen soru paketi listeden de gider.** Etkinlik bölümünün soru bankasında paket silinince o paketi kullanan etkinlik satırları da kalkar; onay penceresi kaç satır olduğunu yazar. Paketin adı değişince satır yeni adı izler.
- Soruları tek tek silinip boşalan paketin satırında "Soru yok: başka paket seç ya da satırı sil" yazar, soru sayısı görünmez ve satır başlatılamaz.
- **Soru arşivinde güncel sayı.** İçerik listesindeki soru sayısı silme ve eklemeden sonra hemen değişir. Sorusu kalmayan etkinlik bölümü listeden çıkar, sorusu olmayan ders içeriğinde "boş" yazar.
- Etkinlikler sayfasında "Başlat" ve "Etkinlik ekle" düğme gibi görünür, soru sayısı kutusunda sayı kesilmez.
- `scripts/depo-temizligi.mjs` sahipsiz klasör listesini SQL sorgusundan alır (`service_role` tabloları okuyamıyor). 24 Aralık 2026'da 149 klasördeki 1523 sahipsiz dosya (60,6 MB) silindi.
- Ders günü testi, test hocasının etkinlik bölümünde satır bırakmaz.

## v0.140.2 (24 Aralık 2026)
Canlıya uygulanan migration: `0100_oyunda_biten_ders.sql` (24 Aralık 2026). Yalnız `kumanda_durumu` içindeki hedef adımı değiştirir, yeni tablo yoktur.

- **Oyun sürerken biten ders kaldığı adımı korur.** Ders oyun açıkken (örneğin sahne kapalıyken kumandadan) bitirilirse sıradaki ders oyundan önceki adımdan sürer; Bugün sayfasındaki öneri, "Kaldığın yerden", ders hızı ve kumanda aynı kuralı kullanır. Oturum kaydı değişmez: ders yeniden açılırsa yarım oyun da sürer.
- Görsel denetim yüklediği deneme sunumunu bitince siler; depodaki sahipsiz küçük PDF'leri bu test bırakıyordu.
- Görsel denetim her karede beklenen ekranın geldiğini arar. Yükleme anı ya da başka ekran yakalanırsa sayfa bir kez yenilenir, yine gelmezse test kalır.

## v0.140.1 (24 Aralık 2026)

- **Denemeler kaldığı yeri belirlemez.** Kimsenin katılmadığı bitmiş oturum hocanın denemesidir; sıradaki ders artık onun bıraktığı adımdan açılmaz. Kural Bugün sayfasındaki öneride, "Kaldığın yerden" seçeneğinde, sahnedeki "derse geç"te, ders hızında ve kumandada (`0099`, v0.140.0 ile canlıya uygulandı) aynıdır. Şubede yalnız deneme varsa ders 1. adımdan başlar, ders önerisi de ilk haftadır. Açık oturum deneme sayılmaz, kayıtlar değişmez.
- **Telefonda marka yazısı.** Dar ekranda sabit durmaz, sayfanın en altındaki boşluğa yazılır; "Derse başla" düğmesinin üstüne binmez. Sahnenin telefon görünümünde yazılmaz.
- Ders günü testi her senaryodan sonra kurduğunu siler; önceki senaryonun dersleri sonrakini bozmaz.

## v0.140.0 (24 Aralık 2026)
Canlıya uygulanan migration'lar (24 Aralık 2026): `0098_ara_ekranda_biten_ders.sql` (`sessions` üzerine bir tetikleyici) ve `0099_deneme_kaldigi_yeri_belirlemez.sql` (v0.140.1'in kumanda tarafı). Yeni tablo yoktur.

- **Çıkış sorusu.** Sahnede ya da kumandada "Dersi bitir"e basınca tek pencere çıkar: "Son 2 dakika: çıkış sorusu sorulsun mu?" "Sor" telefonlarda iki kısa alan açar ("Bugün aklında kalan tek şey", "Anlamadığın yer"), "Bitir" dersi kapatır. Hızlı duraktaki gibi gizli bir akışla çalışır, hocanın akışı değişmez. Perdede yalnız kaç kişinin yazdığı görünür. Etkinlikte ve panelden bitirmede eski onay penceresi kalır.
- **Ders sonu kartı.** Biten dersin sayfasında yoklama sayısı, fikir ya da oy veren telefon sayısı, en çok bölünen oylama dağılımıyla, en sık yazılan üç "anlamadım" cevabı ve kalınan adım. Sayım yalnız sıklıktır, dış servise metin gitmez.
- **Geçen ders.** Aynı şubenin sonraki dersinde yoklama ekranı kapanınca ilk ekran budur: en çok bölünen oylama ve hocanın kartta işaretlediği "anlamadım" cevapları, isimsiz. Sonraki tuşuyla geçilir, bir oturumda bir kez çıkar. Çıkış sorusu sorulmamışsa çıkmaz.
- **Perdeye ne gider.** "Anlamadım" cevaplarından yalnız işaretlenenler. Başta hiçbiri işaretli değildir.
- Hızlı durak, çıkış sorusu ya da "Geçen ders" açıkken biten ders kaldığı adıma geri alınır, sahne kapalıyken kumandadan bitirilse de; sonraki ders oradan sürer.

## v0.139.0 (24 Aralık 2026)
Canlıya uygulanan migration: `0097_kumanda_sessizlik.sql` (24 Aralık 2026). `kumanda_durumu` cevabına tek alan ekler, yeni tablo ve yeni istek yoktur.

- **Ders hızı.** Katılımlı ve en az 30 dakika sürmüş derslerden şubenin ders başına ortanca adım sayısı bulunur; en az iki ders yoksa hiçbir şey yazılmaz. Başlatma kartında "Kalan 38 adım, senin hızınla yaklaşık 2-3 ders" satırı çıkar (kalan bir derse sığıyorsa çıkmaz).
- **Ders sonu çizgisi.** Akış düzenlemede tahmini ders sonlarının altında "1. ders burada biter" yazar. Akış bütün şubelerde ortak olduğu için buradaki hız, içeriğin bütün şubelerinden hesaplanır.
- **Çıkış sorusunu buraya al.** Akışın çıkış bileti (yoksa son sorusu) dersin son adımı olarak kopyalanır; aslı yerinde kalır. Önce ne ekleneceği gösterilir, "Çıkış sorusunu geri al" kopyayı kaldırır.
- **Sessizlik satırı.** Slaytta 12 dakika cevap ya da katkı gelmezse yalnız kumandada "12 dakikadır sınıftan ses yok" yazar, altında "Hızlı durak" durur. "Şimdi değil" 12 dakika susturur. Yoklama, oyun, mola ve duraklatmada çıkmaz.
- **Cevap verenler.** Soru, fikir ve oylama açıkken kumandada "24 / 37 telefon cevapladı" yazar; payda son 2 dakikada derste görünen telefonlardır. Sayı perdenin zaten gönderdiği nabızla gelir, ek istek yoktur.
- **Hatırlat.** Yalnız cevaplamayan telefonlar kısa titrer ve "Hocan cevabını bekliyor" yazar. Adım başına en çok iki kez. İsim gösterilmez.
- **Dönem tarihi.** Bahar ocak-mart, güz eylül-ekim dışında başlıyorsa hafta planında da sarı satır çıkar. Tarih kendiliğinden değişmez.
- **Sahipsiz dosyalar.** İçerik silinirken depodaki sunum, slayt görseli ve fotoğraf dosyaları da silinir; dosya silinemezse içerik de silinmez. Eskiler için `scripts/depo-temizligi.mjs`: önce sayar ve listeler, `--sil` ile siler. Klasör adı içerik, ders ya da oturum olarak kayıtlıysa dokunmaz.
- Ders günü testi başarısız olsa ya da kesilse de kurduğunu siler. Kalan "TEST-BOT Mod Dersi" silindi. Bot, takımı varsa yeniden takım seçmez. Görsel denetim ve taşma denetimi bitince deneme sunucularını açık bırakmaz.
- Bugün sayfasında "Dersi önizle" bağlantısı düğmenin altındaki satıra alındı. v0.138.1'de ayrı satırdaydı ve telefonda ikinci şubenin "Derse başla" düğmesi ekranın altında kalıyordu.

## v0.138.1 (24 Aralık 2026)
Canlıya uygulanan migration: `0096_metin_karti.sql` (24 Aralık 2026). Akışa metin kartı eklenebilir.

- **Kumandada lazer başta kapalı.** Dokunmatik yüzey yalnız "Lazer" ya da "Kalem" açılınca çıkar; aynı düğmeye yeniden basmak kapatır. Sayfayı kaydırırken lazer kendiliğinden açılmaz. Başka sekmeye geçince perdedeki lazer de kapanır.
- **Dersi önizle.** Başlatma kartında seçili haftanın önizlemesi düzenleme sayfasına girmeden açılır, "Derse dön" aynı seçimle karta döndürür.
- **Ders başlığı akışı izler.** Sahnede başka haftaya geçilince başlık eski haftanın adında kalıyordu. Hocanın elle yazdığı başlık değişmez.
- **Boş deneme haftayı doldurmaz.** Kimsenin katılmadığı bitmiş oturum "Alındı" görünmez, haftası yeni derse açılır. Oturumun kendisi silinmez.
- `npm audit`: react-router ve Vite güvenlik güncellemeleri (0 açık).

## v0.138.0 (23 Aralık 2026)
Canlıya uygulanan migration'lar: `0094_yoklama_var.sql`, `0095_girisi_serbest_birak.sql`. Hazır, onay bekleyen: `0096_metin_karti.sql`.

- **Sıralama matrisi akışa eklenir.** Soru satırı boşken ekleme duruyor, uyarısı sayfanın en üstünde kaldığı için görünmüyordu. Sıralama ve ankette soru artık boş bırakılabilir (hazır soru yazılır), seçenekler tek satırda virgülle de yazılabilir, uyarı ve "eklendi" yazısı "Akışa ekle" düğmesinin yanında çıkar.
- **Serbest bırak.** Numarası başka telefonda kayıtlı öğrenci girmek isteyince sahnede ve kumandada "Ayşe Y. başka telefondan girmek istiyor" çıkar. Serbest bırakınca kaydı, puanı, takımı ve yoklaması yalnız o telefona geçer.
- Adı ve soyadının ilk iki harfi aynı olan üçüncü öğrenci artık yanlışlıkla "başka telefondan girilmiş" uyarısı almaz; adının sonuna numarasının son üç hanesi eklenir.
- **Hafta kutuları** ("Yoklamayı aç") yukarıdaki kartta seçilen haftayı ve "Baştan" seçimini kullanır.
- Hoca karakteri telefon ekranında çizilmez; şıkların üstüne biniyordu.
- Metin kartı düğmesinin hiç çalışmadığı görüldü: veritabanı her video adımından adres istiyordu. 0096 uygulanınca düzelir.

## v0.137.0 (23 Aralık 2026)
Yeni migration: `0094_yoklama_var.sql` (v0.138.0 ile canlıya uygulandı).

### İşlenecek haftayı başlatmadan seçme
- Başlatma kartında **İşlenecek hafta** ve **Yoklama haftası** artık açıkta durur. Listede hangi haftanın işlendiği, hangisinin yarım kaldığı yazar.
- Yarım kalan haftada **Kaldığın yerden** (seçili gelir) ya da **Baştan** seçilir. İki durumda da yoklama yeni haftaya yazılır.
- Başlık, "Yoklama alma" ve "Projeksiyon yok" "diğer ayarlar" altında.

### Kumandayı dersten önce bağlama
- Bugün sayfasında ve şube sayfasında **📱 Kumandayı bağla**: karekod ders açılmadan okutulur, telefon bekler, ders başlayınca kumanda kendiliğinden açılır. Bir kez bağlamak yeter; sonraki derslere de geçer. Telefonda süren ders varken başka ders açılırsa önce sorar.
- "Başka telefon bağla" eski telefonu yeni derslerden ayırır.
- Yoklama açıkken ya da telefon bağlıyken sahnedeki kumanda karekodu kendiliğinden belirmez; "Karekodu yine de göster" ile açılır.

### Dersten düşen öğrenci
- Yoklaması alınmış telefon perdedeki kodu yeniden okutunca (yoklama kapalı ya da kod eski olsa da) hata görmeden derse döner; numara yeniden sorulmaz.
- Başka tarayıcıdan dönen öğrenciye "Bu numaranın yoklaması alınmış" denir ve **Derse dön** düğmesi çıkar. İkinci yoklama yazılmaz.
- Yoklama kapandıktan sonra gelen öğrenci hata yerine numara kartını görür, derse girer; yoklaması yazılmaz.

## v0.136.0 (23 Aralık 2026)
Veritabanı değişikliği yok.

### Sınıf filmi
- Hafta planında ve Dönem özetinde **🎬 Filmini oynat**: bir haftanın ya da dönemin cevaplarından perdede oynatılan kısa film. Sahneler: açılış perdesi, sayılar, sıkıldım grafiği, en hızlı parmak, şube yarışı, rövanş, en iyi bilinen soru, jenerik. Verisi yetmeyen sahne çıkmaz.
- Hoca oynatmadan önce dersleri seçer, sahneleri kapatır, cümleleri değiştirir. Değişiklikler o bilgisayarda saklanır.
- Rövanşta en zor 4 soru (en az 20 cevap, %50 altı) yeniden sorulur; hoca "Bu kez bildik" ya da "Yine kaçtı" der, sonuç jenerikte yazar.
- Tuşlar: oklar ve PageUp/PageDown sahne değiştirir, boşluk duraklatır, F tam ekran, Esc kapatır.
- **Tek dosya indir**: aynı film internetsiz açılan bir HTML dosyası olarak iner.
- Gizlilik: filmde ad, numara, takma ad bulunmaz; 8 kişiden az katılan şube yarışta görünmez. Yoruma öğrencinin tam adı ya da numarası yazılırsa film oynamaz ve inmez.

### Kod ve test
- `lib/sinifFilmi.ts` ve `lib/filmHtml.ts` birim testleri; `scripts/film-testi.mjs` (taşma, tuşlar, hareketsiz kip; veritabanı kullanmaz); senaryo 49.

## v0.135.0 (23 Aralık 2026)
Veritabanı değişikliği yok.

### Akış sağlığı
- Akış düzenle sayfasının üstünde ve ders başlatma kartında "En uzun etkileşimsiz bölüm: 20 slayt (2-21)" satırı. 8 slaydın altında görünmez.

### Durak ekle (Akış düzenle)
- Her 5-7 slaytta bir durak önerir; sırayla haftanın paketinden tek soru, kelime bulutu ve iki uçlu oylama. Soru, slaytın yazısıyla en çok ortak kelimesi olan paket sorusudur; yazı yoksa paketten sırayla gelir.
- Öneri listesi satır satır değişir ya da kaldırılır, "Ekle" ile akışa girer, tek dokunuşla geri alınır.
- Durakta kullanılan soru, yarışma ve quiz soru seçiminde "bu soru durakta kullanıldı" diye işaretlenir; lobide sayısı yazar. Kendiliğinden çıkarılmaz.

### Hızlı durak (canlı ders)
- Slayt açıkken **D** tuşu, Etkinlik > Hızlı durak ya da kumanda: tek soru, 20 saniye, sonuç, 12 saniye sonra aynı slayta dönüş (durdurulabilir). Puan tablosuna yazılır; lobi ve final açılmaz, derste ayarlı soru süresi geri gelir.

### Başka içerikten hafta getir (ders içeriği sayfası)
- Seçilen haftaların akışı, adımları, sunumları, telefon görselleri ve soru paketi kopyalanır; kaynak değişmez. Dosyalar depoda sunucu tarafında kopyalanır, PDF yeniden işlenmez.
- Hafta hedefte varsa "Yanına ekle" (adına "(yeni)" eklenir) ya da "Yerine geçsin" (eski akış "(Arşiv)" ekiyle sona taşınır, geçmiş dersler ona bağlı kalır, yeni derste önerilmez).
- Yarıda kalırsa "Kaldığı yerden sürdür"; kopya kayıt oluşmaz. Hocanın toplam dosya alanı 1 GB sınırıyla birlikte gösterilir.

### Kod ve test
- 1000'den çok sorusu olan içerikte soruların tamamı okunur (sunucu bir istekte en çok 1000 satır verir).
- Senaryo 47 ve 48; akış nabzı, durak önerisi ve hafta kopyası birim testleri. Senaryo 6, v0.133'te Etkinlik paneline taşınan "Oyuna dön" düğmesine uyarlandı.

## v0.134.0 (23 Aralık 2026)
Veritabanı değişikliği yok.

### Sahne
- Oyunda yan yana duran iki "Bitir" ayrıldı: **Oyunu bitir** ve **Dersi bitir** (etkinlikte "Etkinliği bitir"). Dar ekranda ikisi de kısa yazılır.
- Lobide **Kaç soru?** (10, 20, 30, 40, Hepsi): öneriyle ya da kumandadan açılan oyunun soru sayısı lobiden çıkmadan değişir. Artınca eldeki sorular kalır, eksik olanlar aynı paketten eklenir. Paket 10 soruyu geçmiyorsa ve oyun sihirbazdan açıldıysa çıkmaz (sihirbazda sayı zaten seçilir).
- "Geri al" bandı lobide sol üste alındı; ▶ Başlat düğmesinin üstüne biniyordu.
- İlk soruda oyun sahnesi oyunun gerçek soru sayısını yazar; hep "0 / 12" yazıyordu.

### Kumanda
- Sahne ekranı kapalıyken "Bilgisayardaki sahne ekranından cevap gelmiyor" yazar; sahne açılınca oyun önerileri kendiliğinden gelir.

### Kod ve test
- Kullanılmayan eski oyun seçici (`KahootSecici`) silindi.
- Senaryo 46 ve `adediDegistir` birim testleri.

## v0.133.0 (23 Aralık 2026)
Veritabanı değişikliği yok. Hiçbir işlev kaldırılmadı; klavye kısayolları aynı.

### Sahnenin üst çubuğu sadeleşti
- Çubukta akış adı, ◀ sayı ▶, **Etkinlik**, **Araçlar**, sayaç, ⋯ ve Bitir durur. Soru açıkken ⏸ ve sınıf nabzı eklenir; oyunda Bitir ve Derse dön kalır.
- **Etkinlik**: yarım oyuna dön, üç oyun önerisi, Zapoot, Oyunlar, Quiz.
- **Araçlar**: not, tahta, kalem, lazer, puan tablosu, kumanda karekodu. Açık olan araç çubukta renkli görünür, tek dokunuşla kapanır. Kalem açıkken paneller çizim katmanının altında kalmaz.

### ⋯ menüsü üç küme
- Yoklama ve Görünüm açık, Ses ve oyun ayarları kapalı gelir. 1366x768'de menü kaydırma çubuğu olmadan açılır.
- Soru süresi ve telefonlardaki ekran görüntüsü ayarı da bu bilgisayarda hatırlanır, yeni ders ilk açıldığında bir kez uygulanır (ötekiler zaten hatırlanıyordu). Ses ve müzik varsayılan olarak kapalıdır.

### Hangi düğme nereye gitti?
| Düğme | Eski yeri | Yeni yeri |
|---|---|---|
| Zapoot, Oyunlar, Quiz | Üst çubukta ayrı düğmeler | Etkinlik |
| Oyuna dön (yarım oyun) | Üst çubuk | Etkinlik, en üstte |
| Not, Tahta, Kalem, Lazer | Üst çubukta ayrı düğmeler | Araçlar |
| Puan tablosu, Kumanda karekodu | Üst çubuk (🏆, 📱) | Araçlar |
| Kaldığın yerden devam | Geniş ekranda düğme | Akış listesinde ↺ işaretli satır |
| Baştan başla | Geniş ekranda düğme | Akış listesinde "↺ Akışa baştan başla" |
| DERS / ETKİNLİK rozeti | Üst çubuğun başı | ⋯ menüsünün ilk satırı |
| Bütün sesleri aç / kapat | Üst çubukta hep görünürdü | Ses açıkken çubukta 🔊; açmak için ⋯ › Ses ve oyun ayarları |
| Yoklama düğmeleri ve listesi | ⋯ menüsünde dağınık | ⋯ › Yoklama |
| Kod, mevcut, sade görünüm, alt şerit, tam ekran | ⋯ menüsünde dağınık | ⋯ › Görünüm |
| Ses, müzik, düzey, kendiliğinden geç, süre, oklar, emoji, ekran görüntüsü | ⋯ menüsünde dağınık | ⋯ › Ses ve oyun ayarları |
| Hızlı prova, rehber, ana sayfa | ⋯ menüsünün altı | ⋯ menüsünün en alt satırı |

Aynı tablo Ders günü rehberinde de var (? tuşu).

### Oyun seçimi
- Üç öneri: son oynattığın, en çok oynattığın ve henüz denemediğin oyun. Provalar sayılmaz. Etkinlik, sonra "Kale ile başla": iki tıklamada lobi (haftanın paketi, 20 soru, orta zorluk, o oyunda son kullandığın takım sayısı).
- Sihirbazda ve kumandada 15 oyun "Bütün oyunlar" altında kapalı gelir: Bireysel, Takım, Bütün sınıf birlikte.
- Kumandanın önerileri perdeden gelir; sahne ekranı kapalıysa yalnız oyun listesi görünür.

### Öğrenci telefonu
- "Sıkıldım" yoklama ekranında, dersin ilk 10 dakikasında ve soru ekranında görünmez. Mola ve çekiliş aynı.
- Slaytta "Soru sor" ilk sırada ve bütün genişlikte.

### Kod ve test
- Araç çubuğu ve menü `bilesenler/SahneAracCubugu.tsx` dosyasına taşındı.
- Senaryo 45 (Etkinlik, öneri, lobi) eklendi; 32 yeni menüye uyarlandı. Senaryo 9'daki eskimiş tam ekran adımı düzeltildi. `oyunOnerisi`, `dersTercihi`, `dersBasiKurali` birim testleri.

## v0.132.0 (23 Aralık 2026)
Veritabanı: `0093_ders_saatleri.sql` (23 Aralık 2026'da canlıya uygulandı). Sütun yokken site çalışır, yalnız ders saati düğmesi çıkmaz.

### Bugünkü ders en üstte
- Ders kartında **Ders saatleri**: her şubenin haftalık günü ve saati tek formda girilir. Boş şubeye son yoklamalı dersin günü ve saati (yarım saate yuvarlanmış) önerilir, kaydedilmeden yazılmaz. Haftada birden çok ders eklenebilir.
- Bugün dersi olan şube, saatiyle ve "Derse başla" düğmesiyle ana sayfanın en üstüne çıkar; sıradaki ders önce gelir, saati geçip yapılmayan sona iner. Yoklaması alınınca şube kartında "Bugünkü ders yapıldı" yazar.
- Yalnız başlamış ve 20 haftayı geçmemiş dönemde çalışır.

### Haftasız dersleri toplu bağlama
- Ana sayfada ve ders sayfasında "4 dersin yoklaması haftaya bağlı değil · Haftalarını bağla". Her derse tarihinden hafta önerilir, yanlış olan değiştirilir, tek düğmeyle hepsi bağlanır. Haftası dolu ya da dönem dışında kalan derse öneri yazılmaz.

### Yedek hatırlatması
- Yoklama kaydı varken yedek hiç alınmadıysa ya da 30 günü geçtiyse derslerin altında tek satır çıkar; "Sonra" bir hafta susturur.
- Son yedeğin tarihi hocanın hesabına da yazılır; başka bilgisayarda alınan yedek için boşuna hatırlatılmaz.

### Düzeltme
- Telefonda ders kartının başlığı düğmelerin arasında sıkışmıyor.

### Test
- `dersSaati.test.ts`, `haftaBaglama.test.ts`, `yedekYasi.test.ts`, `0093` sql testi. Senaryo 44: ders saatleri, bugünkü dersler, toplu bağlama, yedek.

## v0.131.0 (23 Aralık 2026)
Veritabanı: `0092_eski_oturum_ve_icerik_silme.sql` (23 Aralık 2026'da canlıya uygulandı).

### Ana sayfa: bugünkü ders tek düğmeyle
- En üstte **Bugün**: açık ders varsa o, altında şubeler ve her birinde "▶ Derse başla: 7. hafta, Varlık meselesi" düğmesi. Düğme şubenin son dersine bakar: akış yarım kaldıysa kaldığı yerden, bittiyse sıradaki akışla başlar.
- Alt satırda "Yoklama haftası 10 · değiştir". Hafta, dönem başlangıcından bugüne takvim haftasıdır; doluysa ya da dönem dışındaysa ilk boş hafta. Akış numarasıyla yoklama haftası birbirine bağlanmaz.
- "Değiştir" altında akış, yoklama haftası, başlık, "yoklama alma" ve "projeksiyon yok" seçilir. Ayrı onay penceresi yok.
- Öğrencisi olan dersler önce gelir; öğrencisi ve oturumu olmayanlar kapalı "Hazırlık (N)" başlığında. Zapoot, Oyunlar, Quiz ve TEK Ders derslerin altında tek satır küçük düğme. Perdedeki hocam, Demo, Soru arşivi, dönem işlemleri, notlar, geri yükleme ve hesap yedeği kapalı "Araçlar" bölümünde. Afiş görseli kalktı.
- Kimsenin katılmadığı oturum, şubenin katılımlı dersi varsa deneme sayılır ve önerinin sırasını bozmaz.

### Ders başlatma tek yola indi
- Eskiden bir yol yalnız haftayı, öteki yalnız akışı yazıyordu; bu yüzden gerçek dersler yoklama haftalarında "alınmadı" görünüyordu. Artık her başlatma `dersiBaslat` üzerinden geçer ve ikisini birlikte yazar. "Ek ders başlat" formu kalktı.
- Seçilen haftanın oturumu zaten varsa hiçbir şey değişmez; "O oturuma devam et" ya da "İlk boş haftaya yaz" sorulur.
- Yoklama haftaları kartındaki "Yoklamayı aç" da sıradaki akışı bağlar. Yoklaması alınmayan ders haftaya yazılmaz.
- Sonuna kadar gidilmiş akış yeniden açılırsa son adımdan değil baştan başlar.

### Haftasız eski dersler ve unutulan oturum
- Yoklaması olup haftası boş derslerin satırında "Haftaya bağla" seçicisi (yalnız boş haftalar) ve üstte "4 dersin yoklaması haftaya bağlı değil" uyarısı. Kendiliğinden yazılmaz.
- 12 saatten eski açık derste "Devam" yerine "16 Aralık'tan açık kalmış" yazar: "Kapat ve bugünün dersini başlat" ya da "O derse dön".
- Sunucu, 12 saatten eski ve son 2 saatte yoklama, cevap ya da katkı almamış oturumları saatte bir kapatır (0092). Kayıt silinmez.

### Dönem tarihi
- Yeni dönemde tarih ada göre önerilir (Bahar: Şubat ortası, Güz: Eylül sonu, pazartesiye denk gelir); eskiden seçili dönemin bir yıl sonrası yazılıyordu. Başlangıç tarihi sonradan düzenlenebilir. Tarih adındaki yıllarla tutmuyorsa "2026-2027 Bahar 18.10.2027'de başlıyor, doğru mu?" diye sorulur, önerilen tarihe tek dokunuşla geçilir.

### İçerik silme ve artık dosyalar
- Bir derste kullanılmış akış ve onu içeren içerik silinemiyordu ("adım bu akışta yok" hatası), üstelik dosyaları hatadan önce siliniyordu. Tetikleyici düzeltildi (0092), site de silmeden önce adım işaretini boşaltır.
- `scripts/depo-temizligi.mjs`: içeriği artık olmayan depo klasörlerini listeler, listeye özel onay koduyla Storage API üzerinden siler.

### Testler
- `dersOnerisi.test.ts`, `donemTarihi.test.ts`, `0092` sql testi. Senaryo 41: ana sayfadan başlatma, doğru akış ve hafta, haftaya bağlama, dolu hafta. Senaryo 42: unutulan oturum, dönem tarihi, hafta planı bağlantısı. Senaryo 43: kullanılmış akışın silinmesi.

## v0.130.0 (17 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltmeler
- **Akış sırası:** "10. hafta" artık "9. haftadan" sonra gelir. Hafta numaralı akışlar (ders sayfası, hafta planı, demo seçici, ders raporundaki akış listesi) ve hafta numaralı soru paketleri sayısal sıraya dizilir; "Giriş" gibi numarasız akışlar yerinde kalır. Önce 10. hafta açılmış, sonra diğerleri eklenmişse sıra eskiden bozuk geliyordu.
- **Takım lobisi:** çok oyunculu takım oyununda liste aşağı taşıp altındaki ayarlarla üst üste biniyor, ▶ Başlat ekranın altında kalıyordu. Ayarlar ve düğmeler artık altta sabit çubukta durur; dört ve daha çok takım iki sırada dizilir, karekod takımlı lobide biraz küçülür, uzun listeler taşmaz.
- **Ekran uykuya geçmesin:** sahne açıkken ve ders sürerken tarayıcı ekran uyku kilidi (Screen Wake Lock) alınır; kumandayla slayt yönetirken bilgisayar uykuya geçmez. Masaüstü uygulamasında sahne sayfası açıkken ekran uykusu engellenir (uygulamanın yeniden kurulması gerekir). Uykudaki bilgisayarı telefondan uyandırmak mümkün değildir; amaç hiç uykuya geçmemesidir.
- **Oyunda "büyüt" düğmesi:** "Sahneyi büyüt" ve "Piramidi büyüt" düğmeleri büyük sahneyi açarken tarayıcıyı da tam ekrana alır. Hocayla yarış panelindeki ⛶ düğmesi de öyle.
- **Kumanda, yoklama düğmesi:** "Yoklamayı aç / kapat" basılınca yazı 30 saniyeye kadar eski kalıyordu; düğme işlevsiz sanılıp tekrar basılınca yoklama geri kapanıyordu. Yazı artık hemen değişir.

### Testler
- `haftaSirasi.test.ts`. Senaryo 37: 60 öğrencili altı takımlı lobi (Başlat ekranda, liste taşmaz) ve akış sırası. Senaryo 39: kumandanın emoji, ses, müzik, kalem, kod ve lazer düğmeleri perdede etki eder; yoklama yazısı hemen değişir. Senaryo 40: uyku kilidi alınır ve bırakılır, büyüt düğmesi tam ekrana alır. Senaryo 38 (yalnız istenince): kumanda düğme taraması.

## v0.129.0 (16 Aralık 2026)
Veritabanı değişikliği yok.

### Oturum sayfası: ders raporu
- **Raporu indir:** yoklama (gelenler, gelmeyenler), yarışma sıralaması, soru bazında doğru oranı (zordan kolaya), tekrar edilmeye değer sorular ve anket/kelime bulutu sonuçları tek bir HTML dosyasında; tarayıcıda açılıp yazdırılabilir ya da PDF'e kaydedilebilir. Hocanın gizlediği katkılar rapora girmez.
- **Zor sorular:** en az 3 cevabı olup yarıdan azı doğru cevaplanan sorular listelenir ve seçili gelir; seçilen bir akışın sonuna "tekrar sorusu" olarak eklenir. Akışta zaten olan soru ikinci kez eklenmez.
- Etkinlik (ders dışı) oturumlarında kart gösterilmez. Rapor dosyasında öğrenci adları ve numaraları vardır; dosyayı paylaşırken buna dikkat edin.

### Testler
- `dersRaporu.test.ts`. Senaryo 36: rapor indirilir ve bölümleri kontrol edilir, zor soru akışa eklenir, ikinci eklemede yinelenmez.

## v0.128.5 (16 Aralık 2026)
Veritabanı değişikliği yok.

### Kumanda
- Oyun özeti kartı (yardım gereken üç kişi ve katılmayanlar zaten vardı) artık **en çok gelişen** (açılan soruların ikinci yarısındaki doğru eksi ilk yarısındaki doğru, en az 4 soru) ve **en hızlı** (sürenin ilk üçte birinde verilen doğru sayısı) üçer kişiyi de gösterir. Artışı ya da hızlı doğrusu olmayan listeye girmez.
- Kart yalnız hocanın telefonundadır; adlar perdede gösterilmez (yardım gereken öğrenci sınıf önünde işaretlenmesin).

### Testler
- `takimEnerjisi.test.ts` (gelişim ve hız). Senaryo 35: 6 sanal öğrenci, 6 soru, Kumanda'da üç liste; perdede kart yok.

## v0.128.4 (16 Aralık 2026)
Veritabanı değişikliği yok.

### Telefon
- Oyun sonu kartına (sıra, puan, doğru, en iyi seri zaten vardı) o oturumda kazanılan ve derste biriken rozetler eklendi. Perde rozetleri final sırasında hesapladığı için kart açıldıktan 2,5 saniye sonra sorulur. Rozet yoksa hiçbir şey çizilmez. Kart uzarsa kendi içinde kayar.

### Testler
- Senaryo 34: cevap veren telefon, final kartında doğru sayısı, seri ve "İlk doğru" rozeti. Final yayını testten gönderildi; perdeden açılan final yolu ayrıca denenmedi.

## v0.128.3 (16 Aralık 2026)
Veritabanı değişikliği yok.

### Soru bankası
- **Zorluk işareti:** her sorunun altında geçmiş doğru oranı ve cevap sayısı yazar (ör. "Geçmişte %72 doğru (34 cevap)"). En az 5 cevapta %90 ve üstü "çok kolay", %30 ve altı "çok zor" işareti alır. Hocanın kendi oturumlarının cevaplarından hesaplanır (RLS), gizli canlı prova oturumları sayılmaz. Hiç sorulmamış soruda satır yoktur. Aynı ders içeriği görünümü (Soru arşivi, ders içeriği sayfası, etkinlik alanı) aynı bileşeni kullanır.

### Testler
- `soruZorlugu.test.ts` (oran ve eşikler). Senaryo 33: 10 sanal öğrenci, biri herkesin, biri tek kişinin bildiği iki soru; bankada %100 "çok kolay" ve %10 "çok zor".

## v0.128.2 (15 Aralık 2026)
Veritabanı değişikliği yok.

### Sahne
- **Sınıf nabzı:** soru açıkken hocanın üst çubuğunda küçük bir gösterge cevap veren sayısını ve çevrimiçi telefon sayısını çubukla gösterir (ör. ✍ 12/30). Büyük kutular kapanmaz. Sayı mevcut 2 saniyelik cevap sayımından gelir, yeni sorgu eklenmedi. Çubuk dar olduğunda (900 px altı) gizlenir, çünkü "Bitir" düğmesini kesiyordu.

### Testler
- Senaryo 32: açık soruda sınıf nabzı çubukta görünür. Cevap sayısının artışı bu sürümde ayrıca denenmedi (sayı, perdedeki "N cevap" ile aynı kaynaktan gelir).

## v0.128.1 (15 Aralık 2026)
Veritabanı değişikliği yok.

### Sahne
- **Sade görünüm:** S tuşu ya da ⋯ menüsündeki "Sade görünüm" anahtarı enerji panelini, alt öğrenci şeridini ve kod şeridini kapatır; araç çubuğu ve oyun alanı kalır. Hata bildirimleri açık kalır. (Önerideki "F" tuşu zaten tam ekran olduğu için bozulmadı, S kullanıldı.) Sayfa yenilenince kapanır.
- **Kısayol rehberi:** ? tuşu ders günü rehberini açıp kapatır; Rehber'deki kısayol listesi güncellendi (L lazer, S sade görünüm, ?, Esc). Önerideki N ve B tuşları sistemde yok, ok tuşları ve PageDown/PageUp zaten ileri geri yapıyor; eklenmedi.

### Testler
- Senaryo 32: ? ile rehber açılır ve Esc ile kapanır, S ile sade görünüm açılıp kapanır. Senaryo 30: telefonda sayfa sonunda son sıralama satırı alt çubukların üstünde kalıyor (tepki çubuğunun listeyi örttüğü şüphesi doğrulanmadı, kod değişmedi).
- Öneri 2-6 (oyun sonrası özet, ders sonu raporu, soru zorluk işareti, telefonda kişisel özet, sınıf nabzı çubuğu) bu sürümde yok.

## v0.128.0 (15 Aralık 2026)
Veritabanı: 0090 ve 0091 15 Aralık 2026'da Supabase MCP apply_migration ile canlıya uygulandı (önce canlı fonksiyon gövdeleri yerel tabanla karşılaştırıldı; sonra kısıt ve gövdeler doğrulandı).

### Sahne: çift gösterge ve enerji çubuğu
- Alttaki ortak öğrenci şeridi artık sahnenin kendi öğrenci satırı olan oyunlarda çıkmaz (`lib/kadroKurali.ts`, `KENDI_KADROSU`: ejderha, arena, zombi, roket, kale, kule, halat). Orman ve bilgi merdiveni görünen sayıyı sınırladığı, hocayla yarış ve mahalle kapışması öğrenci göstermediği için şeritle kalır. ⋯ menüsüne "Alt öğrenci şeridi: açık/kapalı" anahtarı eklendi (varsayılan sahneye göre, tercih bu bilgisayarda saklanır).
- Kale asker satırında gösterilmeyen askerler "+N" ile belirtilir.
- Yeni `EnerjiCubugu` bileşeni (`lib/enerjiCubugu.ts`: 0..100 sınırlı, `hsl(enerji*1.2, 80%, 50%)`; rakam yok, `title` ve `aria-label` "enerji N"). Kadro şeridi, Kale, Kule ve Halat'taki her öğrencinin üstünde aynı çubuk durur; "son cevap" renk çizgisi (`SON_RENK`) kaldırıldı. Sağ panele (`EnerjiPaneli`) dokunulmadı. Orman ve bilgi merdiveninde öğrenci başına enerji verisi olmadığı (oyunun kendi durumu: kalp, doğru sayısı) için çubuk eklenmedi.
- Yeni oyun alanı oranı ölçümü (`ders-gunu-testi.mjs --senaryo 29`, rapor `denetim/v0.128.0/alan-orani.md`): Kale, Kule, Halat, Mahalle Kapışması, Orman; 1366x768 ve 1920x1080; 30 ve 100 oyuncu: hepsi en az %70, öğrenci başına en fazla bir çubuk. Prova çubuğunda 30 oyuncu seçeneği eklendi.

### Telefonda slayt: resim varsayılan (0091)
- Telefon modu artık resmin ön koşulu değil. Resim varsayılan; "Veri tasarrufu" açıkken yazı görünür; slaytın yazısı yoksa tasarrufta bile resim iner ("Yazı yok, resim gösteriliyor"). Resim yüklenemezse yazı açık kalır; resmin altında "Yazıyı göster" geçişi (oturum boyunca hatırlanır).
- Perdedeki slaytın bir sonraki sayfası telefona önceden iner (tek ileri slayt).
- Hocaya bilgi: PDF'te seçilebilir yazı yoksa yükleme sonunda uyarı, sunum kartında "yazısız" rozeti. "Telefon modu kapalıyken yalnız yazı" diyen metinler güncellendi.
- Not: 0033 (14 Kasım) depo trafiği için görseli telefon moduna bağlamıştı; hoca kararıyla (15 Aralık) geri alındı. Görseller webp, ortalama 38 KB; 100 öğrenci bir derste yaklaşık 76 MB indirir (ücretsiz plan ayda 5 GB).

### Anket ve sıralama: 10 seçenek (0090)
- Seçenek sınırı 6'dan 10'a çıktı (`EN_COK_SECENEK`; sunucuda `katki_gonder` ve `contributions.taraf` 0-9). Akış düzenle seçici 2-10; sıralama için "resimlerinde numara olduğundan emin ol" uyarısı.
- Perde matrisi 10 sütunda ölçeklenir (sütun başlığı yalnız numara, yazı boyu seçenek sayısına göre); "Genel sıralama" satırı eklendi (eşit puan aynı sırayı alır). Telefonda 10 satır sıkı düzende (↑ ↓ düğmeleri 48 px; genel `button` min 40 px kuralı Tailwind sınıfını ezdiği için `!` ile zorlandı). 1366x768'de 10x10 matris taşmasın diye 8+ seçenekte açıklama satırı gizlenir ve satır aralığı daralır.

### Menü
- Sahne ⋯ menüsü dış tıklamada, Esc'de, bir düğmeye ya da bağlantıya tıklanınca ve sahne adımı/oyun/final değişince kapanır; `data-menu-acik` taşıyan kap içindeki öğeler menüyü açık tutar (`lib/disTikKapat.ts`). Sahne araç çubuğu tablet ve bilgisayar içindir; 390 genişlikte denenmedi (çubuk yana kayıyor), 768 ve 1366 denendi. Başka `<details>` menü yok (kalanlar içerik bölümü).

### Testler
- Yeni senaryolar: 29 (alan oranı), 30 (100 botla 10 seçenekli sıralama; 0090 canlıda gerekir), 31 (telefonda slayt; 0091 canlıda gerekir), 32 (menü, geçti).
- sql-test: 0090 (10 seçenek, 11 reddi, tekrarlı sıra reddi) ve 0006 testi yeni telefon davranışına göre güncellendi.

## v0.127.1 (15 Aralık 2026)
Veritabanı değişikliği yok. Uygulama koduna dokunulmadı.

### Bakım
- GitHub Actions aksiyonları Node.js 24 ile çalışan sürümlere yükseltildi: `checkout` v7, `setup-node` v7, `configure-pages` v6, `upload-pages-artifact` v5, `deploy-pages` v5 (beş iş akışında). Yayın çalışmalarındaki "Node.js 20 is deprecated" uyarısı bununla kalkar.
- README güncel duruma getirildi: eski "v0.2.1, Faz 1" satırı yerine CHANGELOG'a yönlendirme; ortak sistem ve davetle hoca katılımı anlatıldı, bağımsız kopya isteğe bağlı olarak kaldı.
- CLAUDE.md: Faz 5b'nin v0.37.0'da uygulandığı yazıldı; migration listesine `0071`-`0073` eklendi (canlıda var, Supabase migration geçmişinde kaydı yok, 15 Aralık 2026'da canlıda doğrulandı); aynı sürüm numarasının iki commit'te kullanılmaması kuralı eklendi.
- YOL-HARITASI: Faz 6'daki eski "her hoca kendi kopyasını kurar" kararının yerini ortak sistemin aldığı not edildi.

### Not
- Bu sürüm iş akışı dosyalarını değiştirdiği için "Sürüm etiketi" iş akışı `v0.127.1` etiketini atamayabilir. Atanmazsa yerel oturumdan atılır: `git tag v0.127.1 <commit> && git push origin v0.127.1`.

## v0.127.0 (14 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltme
- Hızlı prova çubuğu lobinin kodunu ve Başlat düğmesini, oyunda da sahnenin alt kısmını kapatıyordu (v0.126.0'daki düzeltme yalnız alt şerit olan sahneleri kapsıyordu). Artık şerit olmasa da sahne çubuğun üstünde biter; altında düz zemin görünür. Senaryo 21'e iki gerçek ölçüm eklendi (lobide Başlat düğmesi, oyunda alt şerit) ve ekran görüntüsüne bakıldı.

## v0.126.0 (14 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Ana sayfada "Hesap yedeği": bütün dönem ve şubelerin öğrenci listesi ve yoklamaları tek dosyada iner; son yedek tarihi gösterilir, 30 günden eskiyse uyarır. Geri yükleme mevcut "Şube yedeğini geri yükle" ile yapılır.
- Hızlı prova çubuğu açıkken yüksekliği `--prova-alt` olarak yayınlanır; alt şerit (`AltSerit`) çubuğun üstüne oturur ve sahne onun üstünde biter. Takım ve hoca yarışı panelleri gibi sabit konumlu bazı öğeler henüz bu boşluğu kullanmıyor.
- Senaryo 28 (öğrenci düşmesi): telefon çevrimdışıyken hoca sonraki soruya geçer, bağlantı gelince telefon güncel soruya yetişir (geçti).

### Yapılmadı
- Başka ders içeriğine akış kopyalama (sunum dosyaları ve sorular da taşınmalı; doğrulayamadan eklenmedi). Aynı içerik zaten dönemler ve şubeler arasında ortak olduğu için "Çoğalt" çoğu ihtiyacı karşılar.
- Kule'nin yük koşusunda durmasının kesin nedeni; gerçek telefon ve sınıf denemesi.

## v0.125.0 (14 Aralık 2026)
Veritabanı: `0089_sahne_notu.sql` (sessions.sahne_notu jsonb, nesne ve en çok 4 KB; yalnız dersin hocası okur ve yazar).

### Eklendi
- Podyumun açık olması ve Zapoot sonrası "Derse dön" noktası artık oturuma da yazılır. Sahne sayfası başka cihazda ya da yeni sekmede açılınca podyum ve dönüş noktası geri gelir (önceden yalnız aynı tarayıcıda kalıyordu). Sütun yoksa ya da ağ yoksa sessizce atlanır.

### Hâlâ yapılmadı
- Öğrenci düşme testi, hesap geneli yedek, prova alt çubuğu. Başka ders içeriğine akış kopyalama.

## v0.124.0 (14 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Ders akışları listesinde "Çoğalt": akış, bütün adımlarıyla (slayt, soru, etkinlik, oyun) aynı ders içeriğinde kopyalanır. Başka ders içeriğine kopyalama yapılmadı (sunum dosyaları ve sorular da taşınmalı).
- Hoca ağı koparsa sahnedeki son adım değişikliği bekletilir; bağlantı gelince ya da 8 saniyede bir sunucuya yazılır, telefonlar sonunda yetişir.
- `scripts/oyun-sure-olcumu.mjs`: bir oyunun gerçek süresini ölçer.

### Ölçüm (denetim/v0.124.0/kale-sure-olcumu.md)
- Kale, 8 takım, 20 soru, 40 bot: 7,3 dk, soru başına 21 sn (alt sınır; gerçek sınıfta daha uzun).

## v0.123.0 (13 Aralık 2026)
Veritabanı değişikliği yok.

Not (15 Aralık 2026): `v0.123.0` numarası iki commit'te kullanıldı. Etiket bu sürümün asıl commit'inde (270a161) duruyor. Ardından gelen 094119b yalnızca yük koşusu raporunu (`denetim/v0.123.0/yuk.md`) ekleyip yayını yeniden tetikledi; uygulama kodu değişmediği için ayrı sürüm sayılmaz ve etiketi yok.

### Düzeltme: anket ve sıralama, kullanıcının anlattığı biçime getirildi
- Önceki sürümde seçeneklere tek tek görsel adresi yazmak gerekiyordu. Şimdi resimler bir slayt kartında yan yana durur; sıralama etkinliği "Seçenek sayısı" seçilerek eklenir, seçenekler 1, 2, 3… diye otomatik numaralanır (anket için A, B, C…). İstenirse seçeneklere kendi adın verilebilir.
- Anket ya da sıralama adımı bir slaytın arkasına eklenmişse perdede o önceki slayt etkinliğin üstünde görünür (ekrandaki 6 resim ve numaralar bir arada).
- Sıralama sonucu gerçek bir matris: satır seçenek, sütun sıra, hücre "kaç kişi o seçeneği o sıraya koydu"; her seçeneğin en çok konduğu sıra renkli, yanında Borda puanı.
- Anket sonucu her seçenek için kişi sayısı ve yüzde gösterir (ör. 80 kişi · %80).
- En çok 6 seçenek: veritabanındaki seçim kısıtı 0-5 olduğu için. Daha fazlası migration ister.

## v0.122.0 (13 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Oyun ya da etkinlik bitmeden "Bitir" denirse son skora göre sonuçlar ve podyum açılır; podyum kapanınca oturum biter (önceden doğrudan kapanıyordu).
- Soru bankasında her soruda seçim kutusu, paket başında "Hepsini seç", üstte seçim çubuğu: seçilen sorular "Yeni pakete kopyala" ile yeni pakete (kaynak yerinde kalır) ya da "Var olan pakete ekle" ile bir pakete gider. "Başka dersten paket çek" panelinde de "Soruları gör ve seç" ile başka ders içeriğinin sorularından tek tek seçilebilir.
- Sunum kitaplığında sunum adına tıklayınca sayfa kartları açılır; kartlar tek tek ya da topluca seçilip var olan bir akışın sonuna ya da yeni bir akışa slayt olarak eklenir.

## v0.121.0 (13 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Hafif görünüm otomatiği: perdede 60 ve üzeri oyuncu varsa ya da ekran üst üste iki ölçümde 24 FPS'in altına düşerse bulanıklık, gölge ve süs animasyonları kapanır (`data-hafif`). Karar fonksiyonu birim testli. Gerçek 60 oyunculu sahnede denenmedi.
- Akış önizlemesi görselli anketi (seçim ve sıralama) seçenek kartlarıyla gösterir; etkileşimli deneme bu adımlarda kapalıdır.

### İncelendi, değişiklik gerekmedi
- Takım ve hoca yarışı panelleri zaten kapalıyken 15 sn, açıkken 3-5 sn aralıkla sorar; ders durumu yalnız takım ya da yarış açıkken istenir.
- Kale oyun süresi için `denetim/v0.121.0/kale-sure-tahmini.md`: kod sabitlerinden hesap, 20 soruda yaklaşık 11-17 dk (tipik 13). Ölçülmüş değerdir DEĞİL.

## v0.120.0 (13 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- "Dersi bitir" artık açık kalan soruyu, anketi ve açık uçlu soruyu sonuç durumuna alır ve şubenin açık quizlerini kapatır (öğrencinin telefonunda süren iş kalmaz). Ders, oturum sayfasından, şube sayfasından ya da sahneden bitirilse de aynı yol işler.
- 12 saatten uzun süredir açık görünen ders, oturum sayfasında uyarı bandı ve şube sayfasında "12 saati geçti" rozetiyle işaretlenir.
- Oturum sayfasında "Özeti JSON indir": oturum bilgisi, yoklama (öğrenci numarasıyla) ve puanlar tek dosyada (ders sonrası yedek).
- Dönem kopyası ders içeriğini (akışlar, sunumlar, sorular) aynı kimlikle paylaştığı için yeni dönemde akışlar zaten gelir; kontrol edildi, değişiklik gerekmedi.

### Yapılmadı (madde 8'den)
- Final açık/kapalı bilgisini oturuma yazma, öğrenci düşme testi, hoca çevrimdışı dayanıklılığı, donusKaydi'nin oturuma yazılması, akışı başka derse kopyalama.

## v0.119.0 (13 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Oturum özetinde "Etkinlik sonuçları": kelime bulutu, açık uçlu soru, şeytanın avukatı oylaması ve görselli anket sonuçları (anket seçimde oy, sıralamada Borda puanı) çubuklarla görünür, her etkinlik CSV olarak indirilir (Excel için UTF-8). Senaryo 24 bunu doğruluyor.

### Hâlâ eksik
- Akış önizlemesi görselli anketi iki taraflı oylama gibi gösterir.

## v0.118.0 (13 Aralık 2026)
Veritabanı: `0088_gorselli_anket.sql` (ozel.etkinlik, katki_gonder, contributions.taraf kısıtı 0-5; SQL ile uygulandı, canlıda fonksiyon gövdeleri, kısıt ve yetkiler doğrulandı).

### Eklendi
- Görselli anket: akış düzenleyicide "Görselli seçim" (2-6 seçenek, her birine isteğe bağlı görsel) ve "Görselli sıralama". Telefonda görselli kartlar ya da ↑ ↓ ile sıralama; perdede seçenekler, sonuçta oy çubukları, sıralamada Borda puanı ve sıra matrisi. Seçenek numarası ve sıralamanın geçerliliği sunucuda denetlenir. Kelime bulutu ve açık uçlu soru zaten vardı. Senaryo 24 (100 sanal öğrenci) geçti.
- Ana sayfada "Soru arşivi" düğmesi: bütün ders içeriklerinin Quiz ve Zapoot paketleri tek sayfada; paket adı ve sorular değiştirilir.

### Eksik
- Anket sonuçları oturum özetine eklenmedi; CSV üretici (`anketCsv`) yazıldı ama indirme düğmesi yok; akış önizlemesi anketleri iki taraflı oylama gibi gösterir.

## v0.117.1 (13 Aralık 2026)
### Düzeltildi
- Provada (ve başka dersin akışıyla açılan oturumlarda) oyun sırasında ve sonunda "Derse dön" düğmesi çıkmıyor, çıksa da dönülemiyordu. Düğme artık oyun turu açıkken her zaman görünür; dönülecek akışın varlığı bu sayfanın akış listesine değil veritabanına bakılarak denetlenir. Kumandadan "derse dön" isteği de aynı koşula bağlandı.
- Görselli anket (kelime bulutu ve açık uçlu soru zaten vardı; görselli seçim ve sıralama eklenecek) için migration taslağı `supabase/taslak/0088_gorselli_anket.sql` olarak bekliyor; denenmedi, uygulanmadı.

## v0.117.0 (13 Aralık 2026)
Veritabanı: `0087_sube_sirasi.sql` (courses.sira, boş başlar; SQL ile uygulandı).

### Eklendi
- Soru paketi merkezi: Soru bankasında "Tümü / Quiz paketleri / Zapoot paketleri / Paketsiz" sekmeleri (tür paket adından anlaşılır: adında "quiz" geçen Quiz, diğerleri Zapoot). Paket satırında soru sayısı, süre, tür, son ekleme tarihi ve kullanıldığı akışlar görünür. Paketi çoğaltma ve "Başka dersten paket çek" (kopya, kaynak değişmez). Yeniden adlandırma, silme ve soru düzenleme zaten vardı. Ayrı bir paket tablosu açılmadı, bu yüzden paket `tip` alanı için migration gerekmedi.
- Şubeler doğal sırada (A, B, 1, 2, 10) listelenir; ana sayfadaki şube kartlarında ↑ ↓ ile sıra elle değiştirilebilir (`courses.sira`).

### Değişmedi
- Quiz seçicisi tüm paketleri göstermeyi sürdürür (Zapoot paketi de quiz olarak koşulabilir); Zapoot seçicisi yalnız Zapoot paketlerini gösterir.

## v0.116.0 (13 Aralık 2026)
Veritabanı değişikliği yok (v0.115.1 değişiklikleri de bu sürümle çıkar).

### Değişti
- Çiçek veren hoca: kalp limiti 100 yerine 50 oldu (eski sürümlerin kaydına dokunulmadı).
- Kale Kuşatması: kale canı soru sayısına göre ölçeklenir (soru x 6, en az 60, en çok 240; sur ve iç kale yarı yarıya). Bir kale tek soruda toplam canın %12'sinden ve (can / soru sayısının %60'ı) değerinden fazla hasar almaz; böylece bütün takımlar vursa da soruların %60'ı oynanmadan düşmez. Ekranda can yüzde olarak çizildiği için görünüm değişmedi.
- Kale isyanı: 3+ takımda düşen kale, üyelerin doğru cevap katılımı kalan sorunun %40'ına ulaşınca iç kale yarı canla geri gelir ("İSYAN!"), sur kapalı kalır, bir takım en çok bir kez geri gelir. İki takımlı oyunda biri düşünce oyun biter.
- Kale: iki hesap (strateji ve eski harita) bitiş kuralını ve can ölçeğini ortak fonksiyonlardan alır.
- Oyun bitişi tek kapıdan geçer (`BitisKapisi`): aynı oyunun finali en çok bir kez açılır, "Derse dön" bekleyen 9 sn zamanlayıcıyı anında iptal eder, hoca kapattıysa yenilemede podyum geri gelmez. Durum `localStorage`'da tutulur.
- Hoca ekranında dar genişlikte (390 px) taşan yerler düzeltildi: akış düzenleyicideki sunum ve süre seçicileri, üst başlık, soru bankası biçim seçicisi.

### Eklendi
- Şube sayfasında "Yedeksiz sil": şube adı yazılarak onaylanır, kaç öğrenci, oturum ve yoklama kaybolacağı gösterilir, yedek indirilmez.
- `npm run tasma-denetimi`: hoca ve öğrenci sayfalarını 390, 768 ve 1366 px'te gezer, yatay taşmaları `denetim/<sürüm>/tasma.md`'ye yazar.
- Raporlar: `denetim/v0.116.0/oyun-bitisi.md`, `kale.md`, `tasma.md`.

## v0.115.1 (13 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltildi
- Yoklamasız Quiz etkinliğinde açık quiz panelindeki "Derse girmiş öğrencilerin telefonunda..." notu gizlendi (yalnız kodla girilir).

## v0.115.0 (10 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Seçili hoca artık ana sayfada, bölüm kutularının hemen altında görseliyle duruyor; "Değiştir" ile seçim açılıyor.
- "Perdedeki hocam" için kel, başörtülü hanım ve başı açık hanım hoca görselleri (beşer poz).

### Düzeltildi
- Yoklamasız Quiz bölümünde lobi "Zapoot" başlığıyla açılıyordu; artık "Quiz" yazıyor ve kural cümlesi quize göre (Başlat zaten quiz açıyordu).
- Seçim ekranında "Klasik hoca" kartı kapalı kalıyordu; başka görünüm seçen geri dönemiyordu.

## v0.114.0 (10 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Ana sayfadaki yoklamasız bölümün adı "TEK Ders".
- Takım sayıları arasında 2 ya da daha fazla fark varsa lobide hocaya uyarı ve "Takımları dengele" önerisi görünür. Oyun başladıktan sonra gelen ve takım seçmeyen öğrenci zaten en az kişili takıma yerleşiyordu.

## v0.113.0 (10 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Yoklamasız derste lobide katılanlar yüzleri ve takma adlarıyla görünür.
- Hızlı provada takımlı oyunların (halat vb.) lobisinde takım sütunları ve "dengele/rastgele dağıt" düğmeleri çalışır.

### Değişti
- Sahne ekranları ve lobi arka planı bir tık açıldı; ikincil düğmeler daha belirgin.

## v0.112.0 (9 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltildi
- Açılış ve hoca giriş sayfaları ile paneller daha okunaklı: kod kutusu, giriş alanları ve paneller bir tık açıldı, arka plandaki renk ışıkları biraz güçlendi, çok soluk küçük yazılar (slate 500/600) bir kademe açıldı, "Hoca girişi" bağlantısı belirgin. Renkler ve efektler aynı.

## v0.111.0 (9 Aralık 2026)
Veritabanı: `0086_dart_farki.sql` (Supabase MCP apply_migration ile uygulandı; canlıda dart konumu TS ile aynı çıktı, puan yaması doğrulandı).

### Eklendi
- Hoca görünümü seçimi: Derslerim sayfasında "Perdedeki hocam". Klasik, kel, hanım (başörtülü) ve hanım (başı açık) görünümleri; seçim hesaba kaydolur. Üç yeni görünümün görselleri henüz yok, dosyalar `public/gorseller` içine konunca seçilebilir olur (liste: docs/GORSEL-LISTESI.md, Öncelik 8). Dosya yoksa kart soluk kalır ve klasik hoca gösterilir.

### Değişti
- Dart, okçuluktan ayrıldı. Nişan daha hızlı salınır (yatay 1350, dikey 1000 ms; okçuluk aynı, rüzgârlı). Puan halkanın karesidir: kenar 1, 5. halka 25, tam isabet 100, altın nokta 121. Okçuluk önceki gibi halka x 10. Dart merkeze vurana cömert, kenara vurana cimridir. Telefonda dart ekranında bu kural yazar.

## v0.110.0 (9 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Anasayfada Zapoot, Oyunlar ve Quiz'in yanında "Ders" bölümü. Slayt, video ve soru adımlarından oluşan dersler burada kurulur; yoklama ve sınıf listesi gerekmez, öğrenci perdedeki karekod ya da kodla takma adıyla girer. "Ders ekle" ile ad yazılır, "Akışı düzenle" ile slayt ve sorular eklenir, "Başlat" ile perde açılır.

## v0.109.0 (9 Aralık 2026)
Veritabanı: `0085_duraklatma_atis_penceresi.sql`.

### Eklendi
- Duraklatma atış ve hamle pencerelerini de dondurur (ejderha, roket, zombi becerisi, okçuluk, dart, nişan, kale, kavga). Telefonda atış ekranı kapanır, devam edince geri gelir ve süre kaldığı yerden sürer. Sunucu tarafında açık atışların başlangıcı duraklama süresi kadar ileri alınır.

### Bilinen sınır
- Duraklama sırasında telefon sayfası yenilenirse atış saati o öğrencide bir an şaşabilir; devamdan sonraki ilk atış sunucu saatine göre sayılır.

## v0.108.0 (9 Aralık 2026)
Veritabanı: `0084_duraklatma.sql` (Supabase MCP apply_migration ile uygulandı).

### Eklendi
- Duraklatma. Perdede "⏸ Duraklat" düğmesi ya da P tuşu, kumandada "⏸ Duraklat". Açık soru, beyin fırtınası, oylama, süreli oyun sayacı ve kendiliğinden geçiş birlikte durur; devam edince kaldığı saniyeden sürer, hız puanı etkilenmez.
- Duraklamada telefonda "Hocan duraklattı" yazar, cevap ve oy gönderilemez.
- Quizde herkesin süresi birlikte durur (perdedeki quiz paneli, ders sayfasındaki Quiz sekmesi ya da kumanda).

### Bilinen sınır
- Atış ve beceri turu açılmışken duraklatılırsa telefonlardaki birkaç saniyelik atış penceresi kendi süresinde biter.

### Düzeltildi
- Lobide "Geri al" düğmesi oyun adının üstüne binmiyor.

## v0.107.0 (9 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Derste açılan oyun lobisinde de karekod, ders kodu ve site adresi görünür. Yoklama alınmayan derste öğrenci buradan katılır.
- Telefon kumandasından başlatılan oyun da önce lobiye gelir. Perdeden "Başlat" ya da kumandadan "Sonraki" ile başlar.
- Hızlı prova gerçek oyun gibi lobiyle açılır: örnek öğrenciler katılır, "Başlat" ve geri sayımdan sonra oyun oynar. Lobideki kod örnektir.
- Canlı provada ("Bu adımı dene") perdede ders kodu görünür.

## v0.106.0 (9 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Akış önizlemesinde "Bu adımı dene" artık adım oklarının yanında. Bulunulan adım oyunsa "Hızlı prova" doğrudan o oyunu açar; değilse düğme "Oyunları izle" adını alır (akışın adımlarından bağımsızdır).
- Soru süresi seçeneklerine 10 saniye eklendi (oyun sihirbazı ve perdedeki süre ayarı).

### Düzeltildi
- Hızlı provada sahnenin "Küçült" düğmesi görünmüyor; alttaki çubuğun düğmesi "Çubuğu gizle" oldu.
- Hızlı prova açıkken Esc yalnız provayı kapatır, önizlemeden çıkarmaz.

## v0.105.0 (9 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Bir derste 100 kalp gelince hoca ekranın ortasında kocaman belirir, elindeki buketi uzatır ve öğrencilere çiçek saçar ("Bu çiçekler size"). Yaklaşık 11 saniye sürer, ders başına bir kez çıkar. Soru süresi işliyorsa sonuç açılana kadar bekler.
- Hoca karakteri öteki tepkilere de karşılık verir: 👏 selam verir, 🤔 düşünür, 😂 güler, 😮 şaşırır, 👍 başını sallar.

### Değişti
- Sakin hâldeki hoca karakteri perdede daha büyük (64 yerine 96 piksel).
- Hoca tepki verirken oyun ekranlarının önüne çıkar; önceden oyun sırasında alttaki şeritlerin arkasında kalıyordu.

## v0.104.0 (9 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Kalp gelince perdedeki hoca karakteri daha coşkulu sevinir: büyür, ezilip esneyerek hoplar; kalpler üst üste gelirse kollarını kaldırıp yükseğe zıplar ve havada döner. Kalp ona ulaştığında etrafa kalp saçılır, sevinç o ana kadar sürer.

## v0.103.0 (8 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Takımlı okçuluk, dart ve nişancıda takım puanı artık atış puanlarının toplamı değil, üye başı "yetenek + soru" puanıdır. Perdedeki takım çubukları, sağdaki skor tablosu ve final aynı sayıyı gösterir. Atış yapmayan üye de bölene girer, böylece kalabalık takım avantajlı olmaz.

### Düzeltildi
- Finalde alttaki "Tamam" çubuğunun altından liste görünmüyor.

## v0.102.0 (8 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Oyun sonu finalinde podyumun altında sıralamanın ilk 10'u doğrudan görünür; "Tümünü göster" herkesi listeler. Liste uzasa da "Tamam" düğmesi ekranda kalır.
- Beceri aşaması olan oyunlarda (ejderha, roket, zombi, okçuluk, dart, nişancı) iki ayrı sıralama var: "Soru" (soru puanı ve doğru sayısı) ve "Yetenek + Soru" (toplam). Podyum ve telefondaki sıra toplama göredir.
- Yetenek puanı: en iyi vuruş ya da turbo 500 puan (bir soru en çok 1000). Ejderhada göz 500, kalp 417, kafa 333; rokette mükemmel 500, iyi 333, hafif 167; zombide tutan barikat/kurtarma 500; okçuluk ve dartta tam isabet 500; nişancıda altın hedef 500.
- Sağdaki skor tablosunda eski itki/hasar/kat sütunu yerine "Toplam" var. "Soru" ya da "Toplam" başlığına basınca sıralama ona göre yapılır.
- Arena gibi beceri aşaması olmayan oyunlarda sıralama soru puanınadır.

### Düzeltildi
- Kapatılan final ekranı artık kendiliğinden geri açılmıyor.
- Roket yarışının kendi bitiş ekranındaki ikinci "Tümünü göster" listesi kaldırıldı.

### Değişmedi / yapılmadı
- Takım kazananını belirleyen kurallar aynı (ör. okçulukta takım atış puanı, kalede kalan can).
- Kale ve mahalle kapışmasında kişi başı beceri verisi tutulmadığı için tek (soru) sıralama gösterilir.
- Gerçek telefonda ve sınıfta denenmedi. Görsel denetimde oyun ekranlarının 56 görüntüsü temizdi; betik en sonda tarayıcı çökmesiyle durdu, rapor dosyası yazılmadı.

## v0.101.2 (8 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltildi
- Akış düzenlemedeki büyük slayt önizlemesi sunum kumandasının ileri/geri düğmelerine de yanıt veriyor.
- Demo / prova ekranında yukarı ve aşağı ok tuşu gönderen kumandalar da çalışıyor.

### Yapılmadı
- Slayt önizlemesi tarayıcıda denenmedi (aynı tuş eşlemesini kullanıyor). Görsel denetim çalıştırılmadı; görünüm değişmedi.

## v0.101.1 (8 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltildi
- Perdedeki not kutusuna yazarken boşluk ve ok tuşları artık slaytı kaydırmıyor.
- Oyun lobisinde ve podyumda ileri/geri tuşları adım değiştirmiyor (lobide "ileri" oyundan atıp ders akışına geçirebiliyordu).
- Videoya tıkladıktan sonra klavye ve sunum kumandası çalışmaya devam ediyor.
- Menüdeki bir onay kutusu ya da kaydırıcı odaktayken kumanda çalışıyor.

### Yapılmadı
- Gerçek sunum kumandasıyla denenmedi; kumandaların gönderdiği PageDown/PageUp ve ok tuşları tarayıcıda denendi.

## v0.101.0 (8 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Ana sayfada "🧪 Demo / prova" düğmesi: ders başlatmadan, içeriklerdeki akışlardan biri seçilir ve akış düzenlemedeki önizleme açılır (perde ve öğrenci telefonu, "Hızlı prova", "Bu adımı dene"). Buradan girilince geri düğmesi ana sayfaya döner.

## v0.100.0 (8 Aralık 2026)
Veritabanı: `0083_oyuna_donus.sql` (takim_beklet) 8 Aralık 2026'da canlıya uygulandı; takım oyununa aynı takımlarla dönüş canlı veritabanında denendi.

### Eklendi
- Yarım bırakılan oyuna geri dönme: "Derse dön"den sonra araç çubuğunda "↪ Oyuna dön" çıkar; aynı tur aynı soruda, aynı puanlar ve takımlarla açılır. Biten oyunda ya da yeni oyun başlayınca düğme kalkar. 0083 uygulanmamış kurulumda takımlı oyunlarda düğme çıkmaz.

### Değişti
- Skor tablosu, podyum, takım sıralaması ve telefondaki final sırası oyun puanına göre dizilir (eşitlikte soru puanı). Kişi puanı olmayan oyunda soru puanı kullanılır. Halat çekmede takım puanı halatın konumudur.

### Düzeltildi
- Ejderha savaşında kahramanlar alçak ekranda alttan kesilmiyor.
- Soru açıkken skor tablosunun puanları değişmiyor; kimin doğru bildiği sonuçtan önce anlaşılmıyor.
- 768 yükseklikte podyumdaki "Tamam" düğmesi ekranda.
- Süreli oyundan çıkınca süre sayacı arkada çalışmaya devam etmiyor.

### Yapılmadı
- Gerçek telefonda ve sınıfta denenmedi.

## v0.99.0 (7 Aralık 2026)
Veritabanı değişikliği yok.

### Değişti
- Perdedeki skor tablosu üç şey gösterir: öğrencinin cevapları (son cevap ✓/✗ ve doğru sayısı), soru puanı ve oyun puanı (Roket'te itki, Ejderha'da hasar, Zombi'de kat, Arena'da can, atışlı oyunlarda atış puanı). Takımlı oyunda üstte takımların soru ortalaması ve oyun puanı (blok, kale, can, atış) durur.
- Enerji göstergeleri kaldırıldı: tablodaki ve karakterlerin üstündeki çubuklar, telefondaki ⚡ ve "Enerjin düşük" uyarısı, oyun sonundaki "ortalama enerji". Alttaki avatar şeridindeki çizgi artık son cevabın rengidir. Kumandada "Yardım gereken" doğru sayısına bakar.
- Tablo açıkken sahnelerin ayrı lider listeleri (Roket "Liderler", "Nişancılar") gizlenir.
- Final ekranında soru puanının yanında oyun puanı da yazar.
- Lider bandının metni "… oyunda öne geçti" oldu.

### Düzeltildi
- Oyun açıkken sağ üstte kalan işlevsiz "Küçült" düğmesi gizlendi (lobi önizlemesi kapanırken oyun kilidini de siliyordu).
- Kale kuşatması ve Mahalle Kapışması'nda büyük sahne kendiliğinden açılmıyordu; küçük kart da skor tablosunun altında kalıyordu.
- Yorum bandı sahne başlığının üstüne binmiyor.
- Yoklama kapalıyken perde yoklama bilgisini 6 yerine 30 saniyede bir soruyor; oyun sahnesinin yedek sorgusu gizli sekmede duruyor.

### Yapılmadı
- Gerçek telefonda ve sınıfta denenmedi. Telefonun üst kimlik şeridinin metni testle doğrulandı, görünümü gözle incelenmedi.

## v0.98.3 (7 Aralık 2026)
Veritabanı değişikliği yok.

### Eklendi
- Roket, Ejderha, Zombi ve Keskin Nişancı: her soru açılırken 3-2-1 (süreyi durdurmaz) ve tek başına öne geçen için "… 1. sıraya çıktı" bandı.
- Bütün oyunlar: son soruda "FİNAL" yazısı, podyumdan önce 2 saniyelik "Ve kazanan…" anı.
- Telefonda sonuç ekranında "Titreşimi kapat" düğmesi.
- Hoca panelinde tek tıklık "Hazırlık kontrolü": sunucu, canlı bağlantı, ses, tam ekran, her şubenin öğrenci ve soru paketi sayısı, açık dersin kodu. Yeşil, sarı, kırmızı.
- [Heyecan tablosu](denetim/v0.98/heyecan-tablosu.md) ve [perde yükü ölçümü](denetim/v0.98/yuk.md).

### Düzeltildi
- Yeni cihazda ses ve müzik artık kapalı gelir. Daha önce menüden seçim yapılmış tarayıcıda tercih korunur.
- Hiçbir yerde kullanılmayan enerji şeridi ve 3,5 saniyelik yoklaması kaldırıldı (canlıda istek üretmiyordu).

### Yapılmadı
- Gerçek telefon ve gerçek sınıf denemesi.
- 100 gerçek botla sunucu yükü ölçümü (istenmedi).
- Heyecan tablosunda boş kalan hücreler.

## v0.98.2 (7 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltildi
- 1181-1390 px genişlikte (1366x768 dahil) sahne araç çubuğunda "Bitir" düğmesi ekran dışında kalıyordu. Çubuk sığmayınca etiketleri kademeli gizler; kodla yoklama ve süre rozeti açıkken de sığar.
- Aynı dönemde aynı şube varken yedek geri yüklenemiyor, ekran nedenini söylemiyordu. Artık "(yedek)" ekiyle yeni şube olarak yüklenir ve yeni ad yazılır.
- Oyun sonu podyumu açıkken sayfa yenilenince podyum kayboluyordu; artık geri gelir.

### Eklendi
- `scripts/ders-gunu-testi.mjs`: 10 ders günü senaryosu. Sonuç tablosu [denetim/v0.98/ders-gunu.md](denetim/v0.98/ders-gunu.md): 52 kontrol geçti.

### Yapılmadı
- Çıkılan oyuna geri dönme yolu arayüzde yok ("Derse dön" turu kapatır).
- Gerçek telefonda ekran kilidi ve gerçek sınıf ağında kopma denenmedi (benzetimle sınandı).

## v0.98.1 (7 Aralık 2026)
Veritabanı değişikliği yok.

### Düzeltildi
- Son Kalan Arenası kalabalıkta takılıyordu: 30 oyuncudan sonra savaşçıların boşta sallanması kapatıldı (60 oyuncuda 35 fps'ten 59'a, 100 oyuncuda 31'den 59'a).

### Eklendi
- `scripts/fps-testi.mjs`: 14 oyunun perde sahnesinde kare hızı ölçümü (giriş ve veritabanı gerekmez). Sonuç tablosu [denetim/v0.98/fps.md](denetim/v0.98/fps.md).

### Denetim düzeltmesi
- v0.98.0 görsel denetimi yanlış durum adıyla çalıştırılmış ve hiçbir ekran yakalamamıştı. Bu sürümde roket, zombi ve arena için 24 ekran yakalandı, ihlal yok; betik artık boş koşuda hata verir.

### Yapılmadı
- İşlemcisi 4 kat yavaş benzetimde roket, zombi, halat ve arena 100 oyuncuda hâlâ 35 fps altında.

## v0.98.0 (7 Aralık 2026)
Veritabanı değişikliği: [0082_roket_sprint_hiz.sql](supabase/migrations/0082_roket_sprint_hiz.sql) ([kurulum.sql](supabase/kurulum.sql) güncellendi). Canlıya uygulandı (7 Aralık 2026, Supabase MCP apply_migration ile; sütunlar, kısıtlar, fonksiyon yamaları ve yetkiler doğrulandı), ardından yayına alındı.

**Eklendi**
- Roket final sprint: en az 6 soruluk oyunda son 3 soruda kazanılan itki x1,5; perdede "FİNAL SPRINT" bandı. Kural sunucuda (`ozel.roket_ilerleme`) ve TS'de aynı.
- Hız ayarı (Yavaş x0,7 / Normal / Hızlı x1,3) ejderha nişanı ve roket turbosu için: sihirbazda ve etkinlik satırında seçilir, seçilmezse zorluğa göre önerilir (kolay yavaş, zor hızlı). Sunucu ve telefon aynı formülü kullanır; hız atış başlarken kayda yazılır.
- Etkinlik satırında zorluk önizlemesi (roket: "Pist N itki · tahmini ilk bitiş: soru M", ejderha: ıska ve isabet oranları) ve başlatma öncesi tek satır özet.
- `scripts/roket-simulasyon.mjs`: sınıf doğruluğu x zorluk x 500 koşu; rapor `denetim/v0.98/roket-simulasyon.md`.
- Sahne kalite basamakları (`src/lib/kalite.ts`): 30 oyuncuya kadar tam, 31-60 filtre ve bulanıklık yok, 60 üstü sürekli animasyon da yok.

**Değişti**
- Roket pisti simülasyonla ayarlandı: soru sayısı x 0,85 / 1,0 / 1,2 (kolay / orta / zor), en az 8. Sınıf doğruluğu %50, 20 soruda ilk 3'ün son sorudan önce bitirme oranı: kolay %93, orta %73, zor %40. Kolayda ilk bitiş %35 doğrulukta soru 14, %50'de soru 9 (hedef 10-14'ün altında kalıyor). Model kaba bir tahmindir, gerçek sınıfla doğrulanmadı.
- Roket sahnesi: konum `transform` ile kayıyor (layout yok), kalabalıkta (60 üstü) yalnız öndeki 12 roket ad ve rozet taşıyor, iz yalnız ilk 10'da. Arena ve Zombi sahnelerine de kalite basamağı bağlandı. fps ölçümü bu sürümde yapılmadı (aşağıya bak).
- Perde: büyük oyun sahnesi artık lobide açılmıyor (karekod ve kod görünür kalır); oyuncu ya da ilk sonuç gelince açılır. Küçült/Büyüt tercihi yenilemede korunur.
- Sahne verisi içerik değişmediyse yeniden çizilmiyor.
- Hızlı prova paneli kapalı başlıyor, alttaki oyuncu şeridini örtmüyor.
- Ejderha atış prova betiği oyunun erken bitmesini hata saymıyor.

**Yapılmadı**
- `scripts/fps-testi.mjs` ve fps önce/sonra tablosu; kalite basamaklarının 100 öğrencide ≥45 fps verdiği ölçülmedi.
- Final sprint bandı, lobi davranışı ve hız ayarı için Playwright testi; gerçek telefon ve gerçek sınıf denemesi.
- Heyecan tablosu ve oyun başına eklemeler, ses varsayılanı doğrulaması, ders günü senaryoları (`ders-gunu-testi.mjs`), hazırlık kontrolü düğmesi, `EnerjiSeridi` yoklama aralığı, `PaketGecisi`'ne hız seçimi.
- Zorluk önizlemesi nişancı için yok.

## v0.97.0 (7 Aralık 2026)
Veritabanı değişikliği: [0080_ejderha_rotalari.sql](supabase/migrations/0080_ejderha_rotalari.sql) ve [0081_roket_zorlugu.sql](supabase/migrations/0081_roket_zorlugu.sql) ([kurulum.sql](supabase/kurulum.sql) güncellendi). Canlıya uygulandı (7 Aralık 2026); 0081, 0080'deki tohum sütununa dayanır.

**Değişti: Ejderha nişanı her atışta farklı rotada ve daha hızlı**
- Nişan herkes için ve her soruda aynı yolu izliyordu; ezberlenince kafadan vurmak kolaylaşıyordu. Artık sunucu her atış hakkında 12544 rotadan birini seçer (tohum): yatay ve dikey salınım hızları, başlangıç evreleri ve yatay yön değişir. Telefon tohumu `beceri_baslat` yanıtından alır, sunucu noktayı kayıtlı tohumla hesaplar.
- Hız arttı: nişan 1,4 kat hızla başlar, 12. saniyede 2 kata çıkar (eskiden 1 kat ile 1,4 kat).
- Rastgele zaman ve tohumlarda dağılım: ıska %28,8, gövde %32,3, kanat %25,3, kuyruk %4,5, kafa %7,5, göz %0,8, kalp %0,9.
- Telefondaki çarpan satırı ıska için ×0,2 yazıyor (eskiden ×0,4 kalmıştı).
- Gerçek telefonla denenmedi.

**Değişti: Roket yarışı zorlaştı ve çekişmeli oldu**
- Sorun: bitiş çizgisi "doğru sayısı" olarak tanımlıydı (soruların %70'i, en az 3) ama bir soruda 1 + 1 (hızlı) + 0,75 (turbo) = 2,75 itki kazanılabildiği için iyi bir oyuncu 2. soruda bitiriyordu.
- Pist artık itkiyle ölçülür: soru sayısı x 1,1 / 1,4 / 1,8 (kolay / orta / zor), en az 8. Bir soruda en çok 3,75 itki kazanıldığından hiç kimse 2 soruda bitiremez; orta zorlukta en iyi oyuncu bile soruların yarısından önce varamaz. 10 soruluk oyunda pist 14 itki (eskiden 7 doğru).
- Seri bonusu: arka arkaya 3. doğrudan itibaren +0,5, 5. doğrudan itibaren +1. Perdede serideki roketin yanında 🔥 ve seri sayısı görünür.
- Yanlış ya da cevapsız soru -0,5 itki götürür (0'ın altına inmez), seriyi sıfırlar; motor arızası eskisi gibi sürer.
- Turbo ibresi zorlaştı: her atışın turu 1000-1400 ms arasında rastgele, süre ilerledikçe ibre hızlanır, yeşil bölge merkezden +-7 (eskiden +-8, sabit 1500 ms tur). Telefondaki bölge çubuğu buna göre yeniden çizildi.
- Perde ve zorluk metinleri "doğru" yerine "itki" diyor. Ayrıntılı kural yukarıdaki sürümde: src/lib/roket.ts ve 0081.
## v0.96.2 (7 Aralık 2026)
**Düzeltildi: bireysel oyunda perdede sahte "Bağlantı sorunu" bandı**
- Takımsız oyunda sunucu takım sayısını 0 döndürür; perdedeki enerji paneli bunu hata sayıp art arda başarısız isteğe çeviriyor ve "Bağlantı sorunu, son bilinen değerler gösteriliyor" bandını çıkarıyordu. Ejderha provasında iki perde görüntüsünde de görünen bu bandın nedeni budur. Yanıt geldiyse takımsız da başarılı sayılır; gerçek ağ hatasında band yine çıkar. Veritabanı değişikliği yok.
- Görsel denetim betiği ekran görüntülerini varsayılan olarak çalışan sürümün klasörüne yazar (eskiden sabit v0.66 klasörünün üzerine yazıyordu).
- Gerçek telefonla ve canlı derste denenmedi.

## v0.96.1 (7 Aralık 2026)
**Düzeltildi: ejderha okları telefon atışlarından önce uçuyordu**
- Perdedeki ejderha sahnesi soru sonucu açılınca hemen başlıyordu, oysa doğru bilenlerin 12 saniyelik atışları o sırada henüz kaydedilmemişti; bu yüzden oklar yedek noktaya gidiyor ve hasar atış çarpanlarına göre hesaplanmıyordu. Sahne artık doğru bilen herkesin atışı kaydedilene kadar (en çok 13 saniye) bekler, sonra en güncel veriyle oynar. Herkes attıysa beklemeden başlar. Veritabanı değişikliği yok. Gerçek telefonla denenmedi.

## v0.96.0 (6 Aralık 2026)
Veritabanı değişikliği: [0078_ejderha_zorluk.sql](supabase/migrations/0078_ejderha_zorluk.sql) ([kurulum.sql](supabase/kurulum.sql) güncellendi). Canlıya uygulandı.

**Değişti: Ejderha atışı zorlaştırıldı**
- Nişan yolu yeniden yazıldı: yaklaşık 2 kat hızlı, süre ilerledikçe hızlanır, iki küçük ek salınım yolu ezberlenmez kılar. Eski yolda 12 saniyede göz %1,9 ve kalp %0 idi; yeni yolda kalp de ulaşılabilir. TS ve SQL formülü aynı (240 ortak vektör yeniden üretildi).
- Iska çarpanı ×0,4 yerine ×0,2.

**Düzeltildi: oklar hep ejderhanın sırtına gidiyordu**
- Prova botları 0074'te kaldırılan eski `beceri_at` imzasını çağırıyordu; çağrılar sessizce başarısız oluyor, kaydı olmayan her ok gövde ortasına (sırt) gidiyordu. Botlar artık `beceri_baslat` + `beceri_at(p_adim, p_ms)` kullanır ve zombi becerisini de oynar.
- Kayıtlı atışı olmayan ok artık sırta yığılmaz; gövde, kanat ya da kuyruk üzerinde rastgele bir noktaya gider (göz ve kalp seçilmez).
- Süresi dolan (otomatik) atışlar hepsi 12000. ms'deki aynı noktaya düşüyordu; dokunmayan öğrencilerin okları da tek noktada toplanıyordu. [0079](supabase/migrations/0079_otomatik_atis_dagilimi.sql) ile otomatik atışın noktası cihaz kimliğinden türetilen sabit bir anda alınır (canlıya uygulandı).
- Açık nokta: perde animasyonu soru sonucu açılınca başlar; telefondaki atışlar o sırada henüz kaydedilmemiş olabilir. Gerçek telefonla doğrulanmadı.

## v0.95.0 (6 Aralık 2026)
Veritabanı değişikliği: [0077_zombi_becerisi.sql](supabase/migrations/0077_zombi_becerisi.sql) ([kurulum.sql](supabase/kurulum.sql) güncellendi). **Canlıya uygulanmadan** zombi eskisi gibi çalışır; telefon beceri ekranı yalnız `oyun_kurali` `zb` döndürürse açılır.

**Eklendi: Zombi Kaçışı'nda gerçek beceri (v0.94 Parça 3)**
- Doğru bilen öğrenci 12 saniyelik beceri aşaması kazanır; beceriyi sunucu soru sırasına göre dönüşümlü verir (tek soru barikat, çift soru kurtarma), oyuncu seçmez. Aynı `beceri_baslat` / `beceri_at` / `beceri_goster` RPC'leri (`oyun='zombi'`), ek tablo ve ek istek yok.
- 🪵 Barikat: açılıp kapanan tahta çıtası; çıta açıkken (turun ortasında ±168 ms) dokunmak tutar. Sunucu zamanı kendisi hesaplar. Bir sorudaki başarılı barikat sayısı oyuncuların %10'una (en az 2) ulaşırsa sürü o turdan itibaren yarım adım (adım / 2 soruluk yol) geri çekilir; sınıfa etki eder.
- 🤝 Kurtarma: 900 ms tempoya ±150 ms içinde dokunmak tutar. Her başarılı dokunuş, daha önce yakalanmış ve daha önce kurtarılmamış bir oyuncuyu (en son yakalananı) oyuna döndürür (oyunda bir kez). Kurtarılan, panzehirle aynı kuralla zombi hattının 1 kat üstünde döner.
- Otomatik (süre dolan) atış tutmaz. İstemci yalnız ms gönderir; ±400 ms tolerans ejderha ve roketle aynı.
- Perde: küçük ve kısa "🤝 KURTARILDI!" ve "🪵 BARİKAT TUTTU" yazıları, alt satırda son sorunun beceri özeti. Hoca sihirbazda "Beceri aşaması: Açık / Kapalı" seçer (`oyun_turlari.beceri_kapali`); kapalıyken zombi eskisi gibi çalışır.
- `zombiHesapla` soru-soru durum makinesine çevrildi (kurtarma başka oyuncuların durumuna bağlı); beceri kaydı yoksa sonuçlar eskisiyle aynıdır.

**Kanıt**
- `zombiBeceriUyum.json` (251 vektör) hem vitest'te (TS) hem `supabase/test/0077` içinde (SQL) aynı sonucu verdi. 303 vitest, lint, tsc, build ve 147 sql-test dosyası geçti.
- 0077 testi: tek soru barikat, çift soru kurtarma, tutan ve tutmayan atış, otomatik atış, `beceri_goster` beceri adı, `oyun_kurali` `zb`, kapalıyken `oyun_degil`.

**Yapılmadı**
- Zapoot'ta ayrı takım biçimli zombi yoktur; beceri zombinin tek (sınıf) biçiminde çalışır. Gerçek telefonla deneme yapılmadı. Prova botlarıyla 20 bot koşusu henüz yapılmadı.

## v0.94.0 (6 Aralık 2026)
Migration'lar canlıya uygulandı ve doğrulandı (0074, 0075, 0076; 6 Aralık 2026, Supabase MCP apply_migration ile; yayında tablo kalmadı, 9 indeks var, `beceri_at` yeni imzada).

**Eklendi**
- Ejderha nişanı artık gerçek: telefon bölge ve güç göndermez, yalnız atış anını (`ms`) yollar. Sunucu gezinen nişanın yerini (`ozel.ejderha_nisani`) ve bölgeyi (`ozel.ejderha_bolge`, çokgenler) kendisi hesaplar, isabet noktasını (`x, y`) kaydeder; hile (konsoldan `bolge='goz'`) kapandı. İstemci ms'si sunucu ölçümünden 400 ms'den fazla saparsa sunucunun ölçtüğü kullanılır. Otomatik atış çarpanı (0,8) sunucuda.
- Yeni ejderha görselleri (`ejderha-nisan`, `-kor`, `-yaralandi`; üçü aynı kırpma kutusuyla 1313x1092 şeffaf webp) ve çokgen bölgeler (göz > kalp > kafa > kanat > kuyruk > gövde; boyun gövdeye dahil). Bölgeler hocanın onayıyla sabitlendi (`denetim/v0.94/ejderha-bolgeler.png`). Üretim: `scripts/ejderha-nisan-hazirla.mjs`.
- Perde: ok, telefondaki gerçek noktaya iner (`bolgeNoktasi` kalktı); aynı noktaya binen oklar hafif açıyla kayar; oklar 8 sn sonra solar; aynı anda en çok 36 ok ve 6 etiket ("GÖZ ×3 · Ayşe"); sağ üstte canlı bölge sayacı; can %40 altında yaralı görsel, göz vurulunca 2 sn kör görsel.
- Roket: turbo gücü sunucuda `turbo_konumu(ms)` ile hesaplanır. Bitişe varan oyuncu `beceri_baslat` ile turbo alamaz (`ozel.roket_ilerleme` / `roket_bitis_kontrol`, roketHesapla ile aynı hesap; yeni `roket_bitirenler` tablosu). Telefonda bitiren öğrenci soru yerine "Bitişe vardın! N. oldun" bayrağını görür (bilgi mevcut `beceri_baslat/at` yanıtından gelir, ek istek yok).
- Roket bitiş kuralı oyun sihirbazında seçilir: ilk 3 (varsayılan) / herkes / tüm sorular. Kural sağlanınca perdede "Podyum tamam" çıkar; hoca "Oyunu bitir" ya da "Devam et" der, oyun kendiliğinden kapanmaz.
- `0075_yayin_temizligi.sql`: `supabase_realtime` yayınındaki 6 tablo çıkarılır (istemci hiçbir yerde postgres_changes dinlemiyor, canlıda abonelik yok). `0076_yabanci_anahtar_indeksleri.sql`: öncelikli 9 yabancı anahtar için indeks. MIMARI.md ve CLAUDE.md'deki postgres_changes anlatımı düzeltildi.
- Kumanda atış düğmeleri yoklaması: 5 sn yerine Broadcast haberi + 12 sn yedek (±%10 sapma, sekme gizliyken durur); hoca yoklama özeti de ±%10 sapma ve gizli sekmede durur.

**Kanıt**
- `ejderhaUyum.json` (240 vektör) hem vitest'te (TS) hem `supabase/test/0074` içinde (SQL) aynı bölge, turbo konumu ve gücünü verdi. 297 vitest, lint, tsc, 146 sql-test dosyası geçti.
- 0074 testi: sunucu süresi kullanımı (istemci 9000 ms dese de ~3000), x-y-bölge sunucu hesabı, çift atış, yanlış adım, roket bitişi (hedef 3, 2. soruda biten oyuncuya hak verilmez, bitirmeyen alır, turbo gücü 100).

**Düzeltildi**
- 0073 testi yeni `beceri_at` imzasına uyarlandı. Ejderha atış ekranı eski kare görselden yeni görsele ve çokgen ipucu bölgelerine geçti.

**Yapılmadı**
- Parça 3 (zombi becerisi) v0.95.0'a kaldı.
- Parça 4: quiz soru süresi, ders sonu isabet raporu, okçuluk/dart ölçümü, kale işi denetimi yapılmadı. Gerçek telefonla canlı ders denemesi yapılmadı.
- Parça 5: perde parçacık tavanı (60) ve tek "öğrenci_durum" RPC yapılmadı. İddia "tutmuyor": `EnerjiSeridi.useOyuncuSonuclari` hiçbir yerde kullanılmıyor, `AtisDugmeleri` kumandada (hoca tarafı), `oturumBaglami` hoca perdesi ve kumanda içindir; yani 100 öğrenci telefonunun saniyede 60-80 istek yaptığı bu dosyalardan gelmiyor. 100 kişilik yük testi yapılmadı; `pg_stat_statements` sonrası sayıları yayından sonra alınmalı (önce: Realtime WAL sorgusu 593.761 çağrı, ortalama 6,01 ms, toplam 3569 sn).
- Çerçeve (bronz, gümüş, altın, elmas) seviye kuralı bekliyor. Beceri motoru (v0.78 Faz 1) bu sürümde dokunulmadı.

## v0.93.0 (5 Aralık 2026)
Veritabanı değişikliği: [0073_beceri_atislari.sql](supabase/migrations/0073_beceri_atislari.sql) ([kurulum.sql](supabase/kurulum.sql) güncellendi). Canlı Supabase'te bu dosya çalıştırılana kadar ejderha ve roket oyunları eski kurallarla kesintisiz çalışmaya devam eder.

**Ejderha ok atışı, Roket turbo becerisi ve gereksiz alt enerji şeridi temizliği**
- **🐉 Ejderha Savaşı: Zayıf nokta ok atışı ([EjderhaAtisi.tsx](src/bilesenler/EjderhaAtisi.tsx), [ejderhaVurus.ts](src/lib/ejderhaVurus.ts), [ejderha.ts](src/lib/ejderha.ts), [GrafikOyunlari.tsx](src/bilesenler/GrafikOyunlari.tsx)):** Doğru bilen öğrenci 12 saniye içinde telefonunda ejderha üzerinde gezinen nişanı durdurup ok atar (`👁️ Göz ×3`, `💎 Kalp ×2,5`, `🎯 Kafa ×2`, `Gövde ×1,25`, `Kanat ×1`, `Kuyruk ×0,75`, `Iska ×0,4`). Perdede kahramanların okları (`ok-ok.webp`) tam vurulan bölgeye uçar, saplanan yerlerde parlayan izler ve çarpan yazıları çıkar.
- **🚀 Roket Yarışı: Turbo zamanlama göstergesi ([RoketTurbo.tsx](src/bilesenler/RoketTurbo.tsx), [roket.ts](src/lib/roket.ts), [GrafikOyunlari.tsx](src/bilesenler/GrafikOyunlari.tsx)):** Doğru bilen öğrenci telefonunda 60 FPS gidip gelen turbo ibresini yeşil merkezde durdurur (`🔥 MÜKEMMEL +0,75`, `⚡ İYİ +0,5`, `💨 HAFİF +0,25` ek itki). Perdede büyük turbo patlaması ve ek itki etiketi oynar.
- **Gereksiz çift enerji barı kaldırıldı ([Sahne.tsx](src/sayfalar/Sahne.tsx)):** Her oyuncuyu kendi karakteri, enerji barı ve adıyla zaten sahne içinde gösteren `ejderha`, `arena`, `zombi` ve `roket` oyunlarında en alttaki ikinci kadro/enerji şeridi (`SahneKadro`) gizlendi; sahnelere daha geniş dikey alan açıldı.

**Kanıt**
- `vitest run`: 60/60 dosya, 295/295 test geçti; `npm run lint`: 0 hata; `npm run build` (`tsc -b && vite build`) temiz.

## v0.92.0 (5 Aralık 2026)
Yeni veritabanı değişikliği yok (mevcut `0072_kale_kusatma.sql` ve `0044` hızlı cevap verileri kullanıldı).

**Kale Kuşatması refleks becerileri, Zombi Kaçışı panzehir/adrenalin ve Son Kalan Arenası kalkanı**
- **⚔️ Kale Kuşatması Kılıç & Savunma yenilemesi ([KaleHamlesi.tsx](src/bilesenler/KaleHamlesi.tsx), [kaleKusatma.ts](src/lib/kaleKusatma.ts)):** Yazıya tıklama ve bas-çek doldurma kaldırıldı; yerine 60 FPS gerçek zamanlama/refleks mini-oyunları geldi. Kılıçlı hücumda kale kapısında sağa sola kayan düşman kalkanı (`🛡️`) kenara açıldığı anda `⚔️ KAPIYA VUR!` ile boşluk yakalanır (`kalkanKonumu`/`kilicGucu`); savunmada tepeden düşen yanan kaya (`🪨`) mavi blok halkasına girdiği anda `🛡️ BLOKLA!` ile karşılanır (`kayaKonumu`/`blokGucu`).
- **🧟 Zombi Kaçışı adrenalin ve panzehir kurtuluşu ([zombi.ts](src/lib/zombi.ts), [ZombiPaneli.tsx](src/bilesenler/ZombiPaneli.tsx)):** Sürenin ilk üçte birinde hızlı doğru bilen oyuncu `⚡ +2 ADIM!` adrenalin sıçramasıyla anında tam bir kat yükselir; yakalanan oyuncu oyundan kopmaz, üst üste 2 doğru bilirse `💉 PANZEHİR!` bularak zombi hattının 1 kat üstüne geri döner; zombi hattına 1 kat kalan oyuncular kırmızı darbe halkası ve `⚠️ ZOMBİLER YAKLAŞTI!` uyarısıyla vurgulanır.
- **🏟️ Son Kalan Arenası kalkan ve yükselen lav gerilimi ([arena.ts](src/lib/arena.ts), [GrafikOyunlari.tsx](src/bilesenler/GrafikOyunlari.tsx)):** Üst üste 3 doğru bilen savaşçı `🛡️` kalkan kazanır (en çok 1) ve sonraki yanlışta can kaybetmek yerine çekiç darbesini `🛡️ KALKAN!` efektiyle karşılar; 8+ soruluk maçların son 2 sorusunda `🔥 SON TURLAR · LAV YÜKSELİYOR!` gerilim çerçevesi açılır.

**Kanıt**
- `vitest run`: 59/59 dosya, 290/290 test geçti; `npm run lint`: 0 hata; `npm run build` (`tsc -b && vite build`) temiz.

## v0.91.4 (5 Aralık 2026)
Yeni veritabanı değişikliği yok.

**Lobide takım seçimi görünürlüğü**
- [Katil.tsx](src/sayfalar/Katil.tsx): Lobide (soru başlamadan önce) takım seçim kutusu büyük bekleme maskotunun altına itilmek yerine en üstte gösterilir; öğrenci aşağı kaydırmadan takımını hemen seçebilir.
- [SinifDugmeleri.tsx](src/bilesenler/SinifDugmeleri.tsx): Takım seçilmemişken `🎯 Takımını seç` kartı belirgin turkuaz çerçeveyle vurgulanır; `oyun` yenileme olayını da dinleyip oyun açılır açılmaz takım listesini çeker; takım seçilince üstteki kimlik şeridi (`ENERJIM_OLAYI`) anında güncellenir.

**Kanıt**
- `npm run build` (`tsc -b && vite build`) temiz.

## v0.91.3 (5 Aralık 2026)
Yeni veritabanı değişikliği yok (mevcut `0072_kale_kusatma.sql` `p_guc` alanı kullanıldı).

**Kale Kuşatması: 3 hamlede beceri, belirgin kalkan efekti ve yanlış alarm düzeltmesi**
- **⚔️ Kılıçlı Hücum becerisi ([KaleHamlesi.tsx](src/bilesenler/KaleHamlesi.tsx), [kaleKusatma.ts](src/lib/kaleKusatma.ts)):** Kale kapısında sırayla beliren 3 zayıf noktaya hızla vurarak kapıyı yarma mini-oyunu eklendi (3/3 vuruş = `🔥 KAPI YARILDI! ×1,35`).
- **🛡️ Savunma şarjı ve belirgin perde kalkanı ([KaleHamlesi.tsx](src/bilesenler/KaleHamlesi.tsx), [KaleHaritasi.tsx](src/bilesenler/KaleHaritasi.tsx)):** Telefonda 4 hızlı dokunuşla kalkan %100'e şarj edilir; perdede savunan kalenin üstünde `efekt-kalkan.webp` + ışıklı mavi kubbe + `🛡️ KALKAN %XX` etiketi belirir, saldırı çarptığında `🛡️ KALKAN KESTİ!` patlaması oynar.
- **Geride kalan telefon uyarısı ([geride.ts](src/lib/geride.ts)):** Normal düşünme süresinde yanlış alarm vermemesi için eşik, sürenin yarısı / %60 yerine son %35 süre / %35 cevap olarak dengelendi.

**Kanıt**
- `vitest run`: 59/59 dosya, 286/286 test geçti; `npm run lint`: 0 hata; `npm run build` temiz.

## v0.91.2 (5 Aralık 2026)
Yeni veritabanı değişikliği yok (`0072_kale_kusatma.sql` v0.91.0'da eklendi).

**Kale Kuşatması: keskin komutan rolleri ve canlı taktik ipuçları**
- [kaleKusatma.ts](src/lib/kaleKusatma.ts): Mancınık, Kılıçlı Hücum ve Savunma rolleri net biçimde ayrıştırıldı:
  - **🪨 Mancınık (Sur Yıkıcı):** Sağlam dış sura `×1,5` ağır hasar (KRİTİK `×1,45`), sursuz iç kaleye `×0,6` zayıf hasar.
  - **⚔️ Kılıçlı Hücum (Fetih & Baskın):** Sağlam sura takılır (`×0,5`), sur yıkıkken iç kaleye `×1,8` bitirici hasar vurur; o tur mancınık kuran rakip kampa `×1,4` baskın atar.
  - **🛡️ Kalkan & Sur Onarımı:** Gelen hasarı `%60` keser, suru `+10` onarır.
- [KaleHamlesi.tsx](src/bilesenler/KaleHamlesi.tsx): Seçili hedef kalenin sur durumuna ve kendi kalesinin canına göre her hamle kartında canlı taktik ipucu rozeti (`⭐ Sur sağlam: ×1,5`, `🔥 Sur yıkık: İç kaleye ×1,8!`, `⚠️ Surun zayıf: +10 onar!`) gösterilir.

**Kanıt**
- `vitest run`: 59/59 dosya, 286/286 test geçti; `npm run lint`: 0 hata; `npm run build` temiz.

## v0.91.1 (5 Aralık 2026)
Yeni veritabanı değişikliği yok.

**Hafifletme ve akıcılık paketi**
- **Görsel ön yükleme ([Gorsel.tsx](src/bilesenler/Gorsel.tsx)):** `gorselOnYukle` ve `useOyunOnYukle` eklendi; oyun açıldığında o oyunun `.webp` arka plan, karakter poz ve efekt varlıkları bir kez önbelleğe alınır, ilk tur titremesi biter.
- **Depo hafifletme ([.gitignore](.gitignore)):** `denetim/**/*.png` ve `denetim/**/*.webp` hariç tutuldu; repoda yalnız denetim raporları (`.json` / `.md`) tutulur.
- **Kod tekrarı temizliği ([ZombiPaneli.tsx](src/bilesenler/ZombiPaneli.tsx), [GrafikOyunlari.tsx](src/bilesenler/GrafikOyunlari.tsx)):** `ZombiPaneli` içindeki ~120 satırlık kopya yoklama/panel kabuğu ortak `OyunKabugu` bileşenine taşındı.
- **Halat Çekme isim kuralı uyumu ([HalatSahnesi.tsx](src/bilesenler/HalatSahnesi.tsx)):** Eski `kalabalikAyari` bağımlılığı kaldırılıp doğrudan `isimKurali.ts` standardına bağlandı.

**Kanıt**
- `vitest run`: 59/59 dosya, 285/285 test geçti; `npm run lint`: 0 hata; `npm run build` (`tsc -b && vite build`) temiz.

## v0.91.0 (5 Aralık 2026)
`0072_kale_kusatma.sql` PGlite testinden geçti (`npm run sql-test`, `supabase/kurulum.sql` güncellendi); canlı Supabase'e Actions > Supabase işlemleri > `sql-dosyasi` (`supabase/migrations/0072_kale_kusatma.sql`) ile uygulanabilir (uygulanana kadar perde eski veriye yedek düşerek kırılmadan çalışır).

**Kale kuşatması 2.0: strateji + beceri + canlı savaş meydanı**
- **Telefonda komuta ve mancınık becerisi (`KaleHamlesi.tsx`):** Doğru bilen öğrenciye 10 saniyelik tam ekran komuta ekranı açılır. 3+ takımda saldırılacak rakip kaleyi kendi seçer ve 3 stratejiden birini uygular:
  - **🪨 Mancınık Atışı (Beceri):** 60 FPS salınan zamanlama barında yeşil merkezde ateşleyince **🔥 KRİTİK (×1,45)** vurur; dış sura ×1,25 etkilidir.
  - **⚔️ Hücum Emri:** Seçilen kaleye asker mangası yollar; dış suru yıkılmış iç kaleye ×1,5, mancınık kuran rakip kampa ×1,35 baskın vurur.
  - **🛡️ Kalkan & Onarım:** Gelen saldırıları %60'a kadar keser, dış suru onarır; 3+ takımda düşmüş kaleyi direnişle kurtarır.
- **Veritabanı (`0072_kale_kusatma.sql`):** `kale_hamleleri` tablosu (RLS korumalı) ve `kale_baslat`, `kale_hamle`, `kale_goster` RPC'leri eklendi; `provaBot.ts` canlı prova botları hamle ve güç atışlarıyla bağlandı.
- **Canlı perde sahnesi (`KaleHaritasi.tsx`):** Statik kesik çizgiler kaldırıldı. 3 aşamalı canlı savaş koreografisi (parlayan kalkan kubbesi + sur onarımı, kaleler arasında koşup çarpışan asker mangaları, kritik alevli mancınık kayaları, tur spiker başlığı) eklendi.

**Kanıt**
- `vitest run`: 59/59 dosya, 285/285 test geçti (`kaleKusatma.test.ts` 5 yeni test); `npm run sql-test`: `0001`-`0072` tüm migration ve SQL testleri geçti; `npm run lint`: 0 hata; `npm run build` temiz; `gorsel-denetim --durum oyun-kale`: 0 ihlal.

## v0.90.1 (5 Aralık 2026)
Yeni veritabanı değişikliği yok (`0071_nisan_zorluk.sql` v0.90.0'da eklendi).

**Keskin Nişancı `0071` istemci bağlantısı ve 60 FPS perde sahnesi**
- [zorluk.ts](src/lib/zorluk.ts) ve [Sahne.tsx](src/sayfalar/Sahne.tsx): `nisan` zorluk seçilebilen oyunlara eklendi (`kolay`: 12 sn büyük/yavaş, `orta`: 10 sn, `zor`: 8 sn küçük/hızlı); oyun başlarken seçilen zorluk `sessions.oyun_zorluk` alanına da yazılır (eski şemada ana akışı bozmaz).
- [NisanAtisi.tsx](src/bilesenler/NisanAtisi.tsx) ve [provaBot.ts](src/lib/provaBot.ts): `nisan_baslat` yanıtındaki `zorluk` ve `sure_ms` değerleri dürbün süresi, hedef hareketi, sallantı ve isabet hesabına bağlandı; tekrar isabet metni %70 olarak güncellendi.
- [NisanSahnesi.tsx](src/bilesenler/NisanSahnesi.tsx): perde sahnesi `d.zorluk` değerini kullanır; ayrıca hedefler her karede React yeniden çizimi (`setMs`) yapmak yerine doğrudan SVG `ref` transform'u ile 60 FPS taşınır.
- [oyun.ts](src/lib/oyun.ts): Keskin Nişancı açıklaması yeni süre (8-12 sn) ve %70 puan kuralıyla uyumlu hâle getirildi.

**Kanıt**
- `vitest run`: 58/58 dosya, 280/280 test geçti; `npm run lint`: 0 hata; `npm run build` (`tsc -b && vite build`) temiz.

## v0.90.0 (4 Aralık 2026)
`0071_nisan_zorluk.sql` PGlite testinden geçti (`npm run sql-test`, `supabase/kurulum.sql` güncellendi); canlı Supabase'e Actions > Supabase işlemleri > `sql-dosyasi` (`supabase/migrations/0071_nisan_zorluk.sql`) ile uygulanabilir.

**Kale kuşatması: karşılıklı kale kuşatma motoru**
- Eski tek merkez kale ve 36 dilimli düzen kaldırıldı; her takımın kendi kalesi (`50` dış sur + `50` iç kale = `100`) ve kuşatma ordusu var (`src/lib/kaleHarita.ts`).
- İki aşamalı oyun döngüsü: doğru cevap oranıyla önce rakip sur önüne yürüyüp mancınık kampı kurulur, ardından mancınıklar dış suru yıkar ve iç kaleyi kuşatır. Hesap üye başına doğru oranıyla (`dogru / uye`) yapılır; kalabalık takım avantaj sağlamaz.
- Savunma ve geri dönüş: %50 ve üzeri doğru bilen takım kalkan açarak gelen hasarı %40'a kadar azaltır, %80 ve üzeri bilirse surlarını +5 onarır. 3 ve daha fazla takımda düşen bir kale %60 doğruyla direniş başlatıp 25 iç kaleyle kurtulabilir. Sahada tek kale ayakta kalırsa oyun erken fetihle biter.
- Perde sahnesi (`src/bilesenler/KaleHaritasi.tsx`): tam ekran harita, üstte her takımın sur/iç kale HUD kartları, parabolik mancınık taşları, gedik ateşi, kale sarsıntısı ve altta takımlarına göre dizilmiş asker sırası.
- Öğrenci telefonu (`SoruCevabi.tsx`, `atisKanali.ts`, `GrafikOyunlari.tsx`): soru sonuç ekranında mevcut `atis:` Broadcast kanalı üzerinden sıfır ek veritabanı yüküyle `Kalen: 🛡️35 · 🏰50` ve son tur durumu gösterilir.
- Sesler (`ses.ts`, `efektler.ts`): dış sur yıkılışında `gedik`, kale fethinde `fetih` ses efekti eklendi; eski ölü `kale.ts`, `kale.test.ts` ve `KaleSahnesi` kaldırıldı.

**Keskin Nişancı zorluk ve denge (`0071_nisan_zorluk.sql`)**
- `sessions.oyun_zorluk` ve `nisan_haklari.zorluk` (`kolay | orta | zor`) ile hedef yarıçapı (1,5 / 1,3 / 1,0), hedef hızı (0,6 / 0,75 / 1,0) ve atış süresi (12 / 10 / 8 sn) dengelendi; altın hedef hızı 42'den 30'a indi, aynı hedefi sonradan vuranın puanı %70 oldu (`src/lib/nisan.ts`, `src/lib/nisan.test.ts`, `supabase/test/0071_nisan_zorluk_test.sql`, `scripts/nisan-simulasyon.mjs`).

**Kanıt**
- `vitest run`: 58 dosya, 280 test geçti; `npm run lint`: 0 hata; `npm run build` temiz; `npm run sql-test`: 0001-0071 tüm migration ve SQL testleri geçti; `gorsel-denetim --durum oyun-kale` ve `isim-testi --oyun kale`: 0 ihlal.

## v0.89.0 (2 Aralık 2026)
`0070_sure_ezme.sql` PGlite testinden ve canlıda geri alınan denemeden geçti (8 fonksiyonda yama uygulandı), hocanın onayıyla uygulandı.

**Toplu süre ezme (⏱ Süre)**
- Hoca bir oturumdaki bütün soruların süresini tek ayarla değiştirir (15, 20, 30, 45, 60, 90 sn); sorunun kendi süresi dokunulmaz, "Sıfırla" ya da "Soruların kendi süresi" eskisine döner. Yeni `sessions.sure_ezme` (5-300 sn) ve `public.sure_ezme_ayarla(oturum, sn, simdiki, anahtar)` (yalnız hoca ya da kumanda anahtarı).
- "Şimdiki soruya da uygula" (varsayılan açık): geçen süre korunur, kalan = yeni süre - geçen, en az 3 sn. Kapalıysa açık sorunun kalan süresi aynen sürer, ayar sonraki sorulardan başlar.
- Geçerli süre tek yerden gelir (`ozel.etkin_sure`): ders durumu (sayaç ve telefon), `cevap_ver` (cevap penceresi ve puan ölçeği), `katki_gonder` (süreli beyin fırtınası ve oylama), hızlı bonusu ve "hızlı" rozeti (`benim_enerjim`, `zombi_goster`, `rozet_hesapla`). Atış pencereleri (hedef, nişan, kavga) ve "hâlâ buradayım" (20 sn) etkilenmez. Süresiz etkinlikler süresiz kalır.
- Menüde ⋯ içinde "⏱ Süre" seçimi; araç çubuğunda ayar varken "⏱ 45 sn" etiketi, soru panelinde "Süre: 45 sn (hoca ayarı)" rozeti; oyun ve Zapoot sihirbazında "Soru süresi" satırı (oyun açılmadan uygulanır). Telefonda "Hocan süreyi 45 sn yaptı" satırı çıkar. Ayar yokken ders durumu çıktısı eskisiyle birebir aynıdır (0068 karşılaştırma testi geçti).
- Ayar değişince durum yayını telefonlara gider (`durum_yayinla` sure_ezme değişimini de dinler); perde sayacı olay yoluyla anında yenilenir.

**Kanıt**
- `supabase/test/0070_sure_ezme_test.sql`: yetki (başka hoca, anon), 4 ve 301 sn reddi, 45 sn ve şimdiki soruya uygulama (kalan ~40 sn), 45 sn ölçeğinde puan, 30. saniyede cevap kabulü, 15 sn ile en az 3 sn kuralı, uygulamayarak kalan süre aynı, sıfırlama, kapalı soruda ayar, `zombi_goster` ve `benim_enerjim` çalışıyor. 278 vitest, lint, tsc ve tüm sql-test geçti.
- `scripts/sure-ezme-testi.mjs` (canlı, 2 telefon): Zapoot ve ejderha oyununda menüden 45 sn seçilince telefon geri sayımı 0,3 sn içinde 36-37 sn gösterdi, telefonda bilgi satırı, araç çubuğu ve soru paneli rozeti göründü, soru 20. saniyede kapanmadı, Sıfırla ayarı kaldırdı, 4 sn ve girişsiz çağrı reddedildi (21/21 geçti). Eski testler: sure-uzatma 11/11, menü 4/4, atış düğmeleri 18/18, mod 19/19. Görsel denetim ihlalsiz. Kanıtlar `denetim/v0.89.0/`.
- Yapılmadı: Quiz başlatma ekranında soru süresi seçimi (quiz kendi süre ayarını kullanır); gerçek telefonda canlı ders denemesi.

## v0.88.1 (2 Aralık 2026)
Veritabanı değişikliği yok. Hocanın 5. tespiti: avatarın altında isim her zaman yazar.

**Tek isim kuralı (`src/lib/isimKurali.ts`)**
- Eski kural 40 kişiden sonra adları gizliyordu (`kalabalikAyari` / `gorunenAd`, ZombiPaneli `<= 24`, GrafikOyunlari `n <= 40`, Kale `halka === 2`, kadro şeridinde hiç isim yoktu). Hepsi kaldırıldı; her sahne artık aynı kuralı kullanır:
  - 1-40 kişi: tam ad, en çok 14 karakter, sığmazsa "Ayşe K." (şeritte tarayıcıda ölçülen genişliğe göre), 12 px.
  - 41-72 kişi: yalnız ilk ad, en çok 8 karakter, 11 px.
  - 73 ve üstü: şerit sayfalanır (sayfa başına 36 kişi, 8 sn'de bir otomatik geçiş, sayfa noktaları ve "sayfa 2/3", noktaya tıklayınca sabitlenir); sahnelerde 11 px ilk ad.
- Kadro şeridinin sırası artık sabit: takım sırasıyla, her takımda alfabetik (puan değişince yerler karışmıyordu). Sağdaki "Sıralama" kutusu aynen kalır.
- Şerit hücresi isimle birlikte: 1-40 kişide 76 px, sonrası 56 px; yükseklik 1-20 kişide 1-2 satır, 40 kişide 3 satır, 73+ kişide 2 satır ve nokta çubuğu.
- Sahneler: Zombi (41+ kişide adlar dört kademeli iner, üst üste binmesin diye), Roket, Ejderha, Arena, Orman (patikadaki, eve varan ve kurdun yakaladıkları), Halat (60+ kişide 6 karakter), Kule ve Kale askerleri (`SahneKisisi` her zaman ilk ad yazar), Bilgi Merdiveni tırmanıcıları ve ekip. Kale haritasındaki küçük kamp adı okunmadığı için kaldırıldı, adlar alttaki asker sırasındadır.
- Hızlı prova artık 5/20/40/60/100 sahte öğrenciyle ve kadro şeridiyle açılır (isim ve sayfalama gerçek öğrenci olmadan denenebilir); sahte adlar arasına uzun adlar eklendi.

**Kanıt**
- `src/lib/isimKurali.test.ts` (4) ve `siralama.test.ts`, `oyunMotoru.test.ts` güncellemeleri: toplam 278 test geçti, lint ve tsc temiz.
- `scripts/isim-testi.mjs` (yeni): Hızlı prova ile 9 oyun x 20/40/60/100 sahte öğrenci x 1920x1080 ve 1366x768: sahnedeki avatar sayısı = dolu ad sayısı, en küçük punto 11 px, hiçbir ad hücreden taşmıyor, şeritte avatar sayısı = ad sayısı, 73+ kişide 36 kişi ve 3 nokta, 8 sn'de otomatik sayfa geçişi, noktayla sabitleme. Sonuç ve ekran görüntüleri `denetim/v0.88.1/isim/`.
- `scripts/kadro-testi.mjs` (20 bot, canlı): dart, kale, kule, zombi geçti (şerit 100 px, 2 satır, adlar görünür).
- Bu sürümün sınırı: 40-100 kişilik testler Hızlı prova (sahte öğrenci) ile yapıldı; canlıda 20'den fazla bot koşulmadı (ders saati ve Free plan kuralı).

## v0.88.0 (2 Aralık 2026)
`0069_sure_ayari.sql` PGlite testinden ve canlıda geri alınan denemeden geçti, hocanın onayıyla uygulandı.

**Süre uzatma düğmesi çalışıyor (+10 sn)**
- Kök neden (Supabase'ten ve koddan doğrulandı): düğme yalnız `sessions.soru_basladi`yi ileri alıyordu, ama durum yayını (`ozel.durum_yayinla`) bu alanı dinlemiyordu. Telefonlara hiçbir şey gitmiyor, telefondaki geri sayım eski bitişe göre akıp soruyu kapatıyordu. İstemci ayrıca önce okuyup sonra yazıyordu (iki basışta yarış) ve hatayı görmüyordu.
- Çözüm: yayın artık soru açıkken `soru_basladi` değişince de gider (soru açılırken çift yayın olmaz). Yeni `soru_suresi_uzat(p_session, p_sn, p_anahtar)`: yalnız hoca (ya da kumanda anahtarı), 1-300 sn, tek UPDATE, yeni kalan süreyi döndürür. Perde dönen kalan süreyle sayacını hemen düzeltir, başarıda "+10 sn" etiketi, hatada kırmızı etiket çıkar (yeni `HocaToast`, genel kural: hoca eylemlerinde sessiz hata yok). Önbellek tetikleyicisi `soru_basladi`ye bağlı olmaktan çıkarıldı (her uzatmada boşuna çalışıyordu).
- Kanıt: sql-test (uzatma, yetki, kapalı soru, 0/301/null sn, yayının gitmesi ve çift gitmemesi, eski bitişten sonra gelen cevabın uzatılmış sürede kabulü); `scripts/sure-uzatma-testi.mjs`: Zapoot ve ejderhada 12. saniyede +10, telefon geri sayımı 0,3-0,4 sn içinde yeni süreyi gösterdi (6 sn kalmıştı, 16 sn oldu), ikinci telefon da, soru eski bitişten 2 sn sonra hâlâ açıktı. Kırmızı hata etiketi tarayıcıda denenmedi (sonuç açılınca düğme zaten gizli); hata yolu sunucu tarafında sql-test'te.

**Menü ve açılır paneller okunuyor:** yeni opak `.menu-paneli` (zemin #0f1333, blur yok, belirgin kenar ve gölge) ⋯ menüsüne, ders sayacı paneline, perde notuna, çizim çubuğuna, takım ve hocayla yarış açılır panellerine uygulandı. Kanıt (`scripts/menu-testi.mjs`): beyaz bir katmanın üstünde ⋯ menüsü ve sayaç paneli, arka plan alfası 1, en düşük metin kontrastı 12,2:1 (hedef en az 7:1). Ortada duran modal kartlara dokunulmadı.

**Dart ve oklar ekranda kalmıyor:** ok ya da dart saplandıktan sonra 5 sn tam görünür, sonraki 3 sn'de sönerek kaybolur; aynı anda en çok 12 ok çizilir; sayfa yeni açılınca ya da yeniden bağlanınca en çok son 3 atış 3 sn gösterilir (önceden 40 ok hiç silinmeden birikiyordu, en eskisi bile %25 görünüyordu). Hoca ⋯ menüsünden "Oklar tahtada" kısa (5 sn) / orta (8 sn, varsayılan) / uzun (20 sn) / hep seçer (yerel ayar). Puan, sıralama ve isim balonları etkilenmedi. Keskin Nişancı perdesi kontrol edildi: isabetler yalnız son atış olarak 2,6 sn gösteriliyor, birikmiyor; değişiklik gerekmedi. Kanıt (`scripts/ok-sonme-testi.mjs`, 20 bot): en çok 12 ok, son okun 9 sn sonrasında 0 ok, yenilemede 3 ok.

Test: `okSonmesi` birim testleri (273 test), sql-test 0069, `sure-uzatma-testi`, `menu-testi`, `ok-sonme-testi`.

## v0.87.1 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

- Ana sayfadaki "Beceri denemesi özeti" bağlantısı kaldırıldı; özet artık yalnız Etkinlikler > Oyunlar sayfasındaki Beceri denemesi kartından açılıyor (`/panel/beceri-ozeti` adresi aynı).

## v0.87.0 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

- **Beceri denemesi kartı:** Etkinlikler > Oyunlar sayfasının üstünde. Bir soru paketi seçip "Üç oyunu hazırla" denince Hedefi Vur (okçuluk), Keskin Nişancı ve Mahalle Kapışması için üç etkinlik kurulur (8'er soru); sırayla ▶ Başlat denir. Telefonlardaki otomatik atış oranı, tamamlama süresi ve cihazlar kaydedilir; kartta "Beceri denemesi özeti" bağlantısı var. İkinci basış etkinlikleri yinelemez. Önceden ana sayfada yalnız özet vardı, denemeyi başlatacak bir yer yoktu.
- **100 öğrencide düzen:** Avatar şeridi artık en çok 2 satır (100 kişide 66 px; 250 kişide 4 satır), sağdaki sıralama kutusunun içeriği 5 takımlı oyunda da sığıyor. v0.86.0'daki 3 satır, 100 öğrencili Okçuluk (5 takım) oyununda kutuyu sıkıştırıyordu.
- **100 botlu deneme:** 7 oyunda (Dart, Kule, Zombi, Halat, Nişancı, Okçuluk 5 takım, Kapışma) sıralama kutusu ve şerit doğru çizildi; takım toplamları şeritle tuttu. Sunucu günlüğünde 14.335 istekte 4xx ve 5xx yok.

Test: `scripts/beceri-deneme-testi.mjs`, `scripts/kadro-testi.mjs --n 100`, `etkinlik.test.ts` ve `siralama.test.ts`.

## v0.86.0 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

**Oyun ekranı sadeleşti** (perdede üç ayrı puan listesi yerine tek düzen)
- Sağda tek **Sıralama** kutusu: takım toplam enerjisi ve ortalaması, sınıfın **ilk 10'u ve son 5'i** (sıra, avatar, ad, puan, enerji çizgisi). 15 kişi ya da azsa hepsi görünür. Tam sıralama oyun sonu podyumunda.
- Altta tek satırlık **avatar şeridi**: her öğrencinin avatarı ve üstünde enerji çubuğu, takım rengi avatarın altında. İsim ve puan yok. En çok 3 satıra sığacak şekilde avatar boyu kişi sayısına göre 12 ile 26 px arasında seçilir (40 kişide tek satır, 38 px).
- Eski sağdaki enerji listesi ve alttaki isimli kadro şeridi kalktı; takım ve ortalama bilgisi kutuya taşındı.
- Puan sorgusu (`puan_tablosu`) kutu ve şerit arasında paylaşılıyor ve en çok 6 saniyede bir soruluyor (önceden iki ayrı döngüydü).
- Testler: kadro testi yeni düzene göre yeniden yazıldı (15 oyun, 40 öğrenci); 120 ve 250 öğrencilik koşu bu sürümde canlıda çalıştırılmadı, yerleşim birim testinde sınanıyor. Görsel denetim temiz.

**Müzik:** Yavaş, uzun akorlu ve minör "cenaze havası" veren dört tarz yeniden yazıldı: bekleme (lobi) 84'ten 104 bpm'e, majör ve ritmik; orman 80'den 98 bpm'e, halk ezgisi tadında majör; odak (nişancı, okçuluk) 76'dan 96 bpm'e, hafif vuruşlu; gerilim (zombi) 98'den 114 bpm'e ve daha hareketli davul. Sürekli uzun pad akoru kalktı. Kulakla denenmedi; `#/ses-lab` sayfasından dinlenebilir.

## v0.85.0 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

**Perdenin boştaki sorguları kesildi.** Art arda üç oyunluk tanı denemesinde (v0.84) birikme çıkmadı, ama perde hiçbir oyun oynanmıyorken bile saniyede yaklaşık 5 istek yapıyordu; çoğu oynanmayan oyunların panellerindendi.
- Bilgi merdiveni paneli artık yalnız merdiven oynanırken sorar (önceden her 4 saniyede üç sorgu: `merdiven_goster`, `joker_durumu`, `zombi_goster`; ayrıca enerji sorgusunu boşta canlı tutuyordu).
- Hocayla yarış paneli kapalıyken yalnız 15 saniyede bir durumu sorar; açılınca 3 saniyeye döner.
- Takım paneli takım modu kapalıyken 15 saniyede bir yalnız ayarı sorar; açılınca 5 saniyeye döner. Kumandadan takım sayısı değişince bildirimle hemen yenilenir.
- Ölçüm (20 telefon, Dart, Nişancı, Dart): perde istek hızı oyun sırasında 5,23'ten 3,42'ye, "derse dön"den sonra 4,3-5,0'dan 2,5-2,8'e indi (yaklaşık yüzde 35-45). Perde sorgularından `ders_durumu` 41'den 7'ye, `zombi_goster` 38'den 17'ye, `hoca_yaris_goster` 21'den 4'e, `takim_goster` 13'ten 4'e düştü; `merdiven_goster` ve `joker_durumu` hiç sorulmuyor.
- Henüz kalan: oyun panelinin 1,5 saniyelik sorgusu (`hedef_goster`, `nisan_goster`) ve perdenin gelenler listesi (`session_players`) saniyede yaklaşık 0,7-0,8 istek yapıyor.

Test: `scripts/oyun-ardarda-testi.mjs` (art arda 3 oyun; perde, kumanda ve telefon istekleri uç nokta bazında), kadro, hedef, atış düğmeleri, mod ve kumanda testleri.

## v0.84.0 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

- 100 telefonlu Dart ve Nişancı testinde (v0.84 yük testi, `denetim/v0.84.0/KONTROL.md`) oyunlar kilitlenmeden bitti, hata ve zaman aşımı olmadı. Tek sıkışma noktası sonuç anıydı: her telefon puanını aynı 2,5 saniyede sorduğu için `telefon_sonucum` p95 1,1 sn'ye çıktı. Bu sorgular artık 4 saniyeye yayılıyor.
- Atış penceresi sonuçtan sonra başladığı için perdenin atışlı oyunlarda sonraki soruya geçmeden önce beklediği süre 14 saniyeden 16 saniyeye çıktı.
- Atış oyunu yük testi betiği: `scripts/oyun-yuk-testi.mjs` (ders dışında, onayla, en çok 5 dakika).

## v0.83.0 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

**Yeni sesler oyunlarda** (ses laboratuvarında "hepsi yeni olsun" seçildi)
- Bütün efektler katmanlı yeni sürümleriyle değişti: doğru (üç notalı çan), yanlış (alçalan buzzer), zafer (fanfar ve davul rulosu), yenilgi, alkış (kalabalık), vuruş, kükreme, kurt, roket, düşüş, geri sayım ve diğerleri.
- Müzik oyuna göre tarz seçer: Zapoot ve quiz soru müziği, halat, hocayla yarış, roket ve dart yarış müziği, orman gece ambiyansı, zombi gerilim, kale, kule, arena ve kapışma marş, merdiven yükselen epik, okçuluk ve nişancı sakin odak, ejderha macera. Etkinlik lobisinde sakin bekleme müziği, finalde zafer müziği.
- Soru süresinin son 5 saniyesinde müzik yüzde 12 hızlanır ve davul yoğunlaşır. Sonuç açılınca sınıfın çoğu bildiyse majör, bilemediyse minör kısa vurgu çalar (eskiden her zaman "doğru" çanı).
- Müzik efektlerden 12 dB kısık; efekt çalarken biraz daha kısılır; aynı anda en çok 12 ses kaynağı.
- Telefona ses eklenmedi (öğrenci telefonunda eskiden de ses yoktu).
- Ses laboratuvarı (`#/ses-lab`) yalnız yeni sesleri çalar.

Test: `scripts/ses-lab-testi.mjs`, `scripts/hedef-testi.mjs`, `scripts/kadro-testi.mjs`.

## v0.82.0 (1 Aralık 2026)
Yeni veritabanı değişikliği yok. Derslerdeki ve oyunlardaki sesler **değişmedi**.

**Ses laboratuvarı** (`zapedu.app/#/ses-lab`, menüde görünmez)
- 15 efekt ve 10 müzik tarzının eskisi ile yenisi yan yana dinlenir; "Eski kalsın / Yeni olsun" işaretlenir ve "Seçimleri kopyala" ile metin alınır.
- Yeni efektler katmanlıdır (gövde, parlak üst ses, gürültü, üretilmiş oda yankısı; perde her çalışta en çok ±3 sent kayar). Dosya yok, hepsi tarayıcıda üretilir.
- Yeni müzikte her tarzda 8 ölçülük A ve B bölümü, bas, arpej ya da uzun akor, seyrek ve yinelenmeyen ezgi, davul; orman tarzında gece ambiyansı; son 5 saniyede tempo yüzde 12 hızlanır; sonuç için majör ve minör vurgu.
- Müzik efektlerden 12 dB kısık, efekt çalarken biraz daha kısılır; aynı anda en çok 12 ses kaynağı.
- Henüz yok: yeni seslerin oyunlara bağlanması (seçimden sonra), telefonda ses.

Test: `scripts/ses-lab-testi.mjs` (sesler çevrimdışı ölçülür: sessiz değil, patlamıyor, efektler en çok 3 saniye), `ses2` birim testleri.

## v0.81.0 (1 Aralık 2026)
`0067_puan_anahtari_prova_adimi.sql` PGlite testinden ve canlıda geri alınan denemeden geçti, onayla uygulandı (v0.80.0 ile birlikte ana dala alınmıştı).

**Canlı prova**
- Her oyun kartında ve oyun seçiminde **Dene**, akış önizlemesinde **Bu adımı dene**. Yeni sekmede solda gerçek perde, sağda gerçek öğrenci telefonu, istenirse kumanda açılır; dar ekranda tek çerçeve ve geçiş düğmeleri.
- Oturum gizli "TEST-BOT Prova" dersinde kurulur. Süren gerçek ders kapanmaz; yoklama, sınıf listesi, rozetler ve beceri özeti değişmez; ders koduyla katılınamaz.
- Öğrenci telefonu hocadan yalıtılmıştır (ayrı kimlik, hoca oturumunu görmez) ve çerçeve yenilenince aynı öğrenci kalır.
- Kalabalık testi: yok, 10 ya da 20 (varsayılan) sanal öğrenci; hepsi birlikte sunucuya saniyede en çok 5 istek yollar. Ses kapalı başlar, her çerçevede ayrı açılır.
- Perdede "PROVA" bandı ve Sıfırla; karekod ve ders kodu görünmez. İlk açılışta üç adımlık yardım.
- Sunucuya bağlanmayan eski "Oyun provası"nın adı **Hızlı prova** oldu.
- Puan tablosu oyuncu anahtarı verir: aynı adlı iki öğrencinin puanı kadro şeridinde karışmaz.

**Yorumlar**
- Soru adımı denenirken soru prova dersine kopyalanır; slayt, video ve tartışma adımları kendi akışından açılır, prova dersi gerçek içeriğe bağlanmaz.
- Provada rozet yazılmaz; öğrencinin bitiş ekranında rozet görünmez.
- Telefon çerçevesine ayrıca `sandbox` konmadı: aynı adresten çalışan çerçevede sandbox ya oturum yalıtımını bozuyor ya da hiçbir şey eklemiyor.
- Prova oturumu ve verisi diğer etkinlikler gibi 24 saat sonra silinir.

Test: `scripts/prova-testi.mjs`.



## v0.80.1 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

- Çevrimiçi sayacı değişti: telefonlar artık ortak "presence" kanalına katılmaz. Her telefon 25 saniyede bir yalnız sahnenin dinlediği bir "buradayım" yayını yollar; telefonlar birbirinin haberini almaz. 100 telefonluk testte katılma anında saniyede 147,7 ileti üreten trafik kişi sayısıyla doğru orantılı hâle geldi (100 telefonda saniyede yaklaşık 8 ileti; bu sayı hesaptır, yük testi yinelenmedi). Veritabanına yazılmaz.
- Ekranı kapalı telefon bir dakika sonra sayıdan düşer. Perde yeni açıldığında sayı 5 saniye 0 görünür; eksik sayıyla sonuç erken açılmaz.
- Yayında cihaz kimliği artık gönderilmez (yalnız sayım için ayrı, rastgele bir etiket).

Test: `buradaSayaci` birim testleri, `scripts/donus-testi.mjs`, `scripts/mod-testi.mjs`.

## v0.80.0 (1 Aralık 2026)
`0068_durum_onbellek.sql` PGlite testinden ve canlıda geri alınan denemeden geçti, onayla uygulandı. (Ücretsiz planda kalma kararı üzerine sunucuya giden iş azaltıldı; puan, enerji ve rozet hesapları değişmedi.)

**Sunucu yükü**
- Hoca nabzı: açık oturumda hoca ekranlarından biri 10 saniyede bir küçük bir yayın yollar. Nabzı duyan telefon ders durumunu 60 saniyede bir sorar; 25 saniye haber alamayan eski sık aralıklara döner ve kanalını yeniden kurar. Ölçüm: bekleyen telefon dakikada 5 istek (nabız kesilirse 17; v0.79.1'de 16-20, daha önce 50-75).
- Geri çekilme: art arda iki hatada telefonun bütün yoklama aralıkları iki katına çıkar (en çok dört kat, 90 saniye), üç başarıda geri döner. Cevap gönderimi 1 ve 3 saniye sonra yeniden denenir. Gizli sekme sorgu yapmaz.
- Perde artık veritabanı değişikliklerini canlı dinlemez (veritabanında en çok süre alan işti); oturum, yoklama ve cevap sayısı seyrek sorulur, telefonlara "yenile" haberi yayınla gider.
- Ders durumu önbelleği: adımın değişmeyen kısmı adım değişince bir kez hesaplanır. Canlıda 24 oturumda ders durumu ortalama 2,11 ms yerine 0,36 ms (en çok 0,81 ms); 26 oturumda eski ve yeni çıktı birebir aynı çıktı. Ölçüm EXPLAIN ANALYZE ile değil, sunucu saatiyle yapıldı.
- Sonuç açılınca telefon puanını ve enerjisini tek istekte, 0-2,5 saniyeye yayılarak sorar (`telefon_sonucum`).
- Aynı tarayıcıdaki sekmeler enerji sorgusunu paylaşır: yalnız biri sorar, gizli sekme sormaz.
- `responses` için yeni indeks gerekmedi (birincil anahtar yeterli).

**Dersten gelen düzeltmeler**
- Yoklama ekranı artık kendiliğinden kapanmaz; hoca "Yoklamayı bitir ve derse geç" ya da "Yoklama açık kalsın, derse geç" der (perde ve kumanda).
- Etkinlikte telefonda her ekranda "Etkinlik kodun" kartı durur (dokununca kopyalanır). Giriş sayfasında "Etkinliğe geri dön" çıkar; aynı telefon aynı takma adla döner. Yoklama bileti sayfa kapansa da saklanır.
- Perdede etkinlik sürerken küçük giriş karekodu ve tek dokunuşla büyük kod.
- Soru süresinin yarısında cevaplar çevrimiçi telefonların yüzde 60'ının altındaysa perdede uyarı ve "Soruyu yeniden yayınla" düğmesi çıkar (en az 5 telefon varken). Uyarı kumandada yok. Yavaş düşünen sınıfta da görünebilir.

- Kısa perdede (1280×720) yoklama ekranındaki karekod biraz küçülür; yeni düğmeler adres satırını ekran dışına itmez.
- Kadro şeridinde çok dar kalan takım sütununun başlığı taşmaz (kişi sayısı yazılmaz).

**Yük testi (yayından sonra, aynı gün):** 20, 50, 100 telefonda 15 soru geçişinin hepsinde bütün telefonlar soruyu 1 saniyede aldı; hata ve zaman aşımı 0. 100 telefonda bekleme 10,9, soru geçişleri 56 istek/sn. Varlık (presence) kanalı katılma anında 147,7 ileti/sn üretiyor; değiştirilip değiştirilmeyeceği karara bağlı. Ayrıntı `denetim/v0.80/KONTROL.md`.

Test: `scripts/donus-testi.mjs`, `scripts/yoklama-gecis-testi.mjs`, `scripts/telefon-yuku-testi.mjs`, `supabase/test/0068_durum_onbellek_test.sql`; `yukKalkani`, `nabiz`, `ortakKaynak` (önder seçimi) ve `geride` birim testleri. Görsel denetim: 52 ekran, ihlal yok (`denetim/v0.80/`).

## v0.79.1 (1 Aralık 2026)
Yeni veritabanı değişikliği yok.

**Neden:** 1 Aralık'ta iki derste (10:33 ve 12:23) oyun kilitlendi: veritabanı yaklaşık 6-14 dakika yanıt veremedi ("statement timeout", bağlantı havuzu doldu). Her telefon dakikada 50-75 istek yolluyordu ve v0.79.0 buna yenilerini eklemişti. İlk derste aynı anda canlı veritabanında koşan testler de yük bindirdi; ikincisinde yük yalnız dersindi.

- Bekleyen telefon artık dakikada yaklaşık 16 istek yollar (yoklaması yazılmamışsa 20). Ders durumu yayınla anında gelir; yedek sorgular seyreldi ve rastgele dağıtıldı; ekran kapalıyken sorulmaz.
- Soru sonucunda her telefon yalnız oynanan oyunun atış ekranını sorar (önceden üç oyunu da soruyordu).
- Kimlik şeridi puanı soru ekranından alır; enerjiyi yalnız sonuç açılınca sorar.
- Perdede panel, kadro şeridi ve sahne aynı enerji sorgusunu paylaşır; puan 6 saniyede bir sorulur.
- Sunucu yanıt vermezse istek 15 saniyede bırakılır. Perdede soru geçişi üç kez denenir; yine olmazsa uyarı çıkar (önceden perde ilerleyip telefonlar eski soruda kalabiliyordu).
- Bedeli: yoklama, quiz bandı, takım ve parmak durumu telefonda en geç 20 saniyede güncellenir (yoklaması yazılmamış telefonda yoklama bilgisi 8 saniyede).

Test: `scripts/telefon-yuku-testi.mjs` (bekleyen telefonun dakikadaki isteği), `ortakKaynak` ve `yoklamaAraligi` birim testleri.

## v0.79.0 (1 Aralık 2026)
`0065_oyuncu_anahtari_prova.sql` ve `0066_oyun_kurali.sql` PGlite testinden ve canlıda geri alınan denemeden geçti, onayla uygulandı.

**Kişi ve enerji görünürlüğü**
- Her yarışmada sahnenin altında **kadro şeridi**: her öğrencinin avatarı, adı, sırası, puanı ve enerjisi takım sütunlarında. 72 kişiye kadar herkes aynı anda görünür; üstünde liste 5 saniyede bir döner, her takımın ilk üçü ekranda kalır. Takımsız öğrenciler ayrı sütunda.
- Sağdaki enerji paneli artık "ilk 8 + son 3" diye kısaltmaz; herkes listededir ve liste kendiliğinden kayar. Sahnesiz yarışmanın alttaki eski şeridinin yerini kadro şeridi aldı.
- Telefonda üstte duran **kimlik şeridi**: avatar, ad, sıra, puan, enerji, takım toplamı ve ortalaması. İlk sorudan önce ve derste de görünür; enerji düşükse uyarır.
- Öğrencinin avatarı, hayvanı, rengi ve sahne karakteri artık tek kuraldan çıkar; sahnedeki karakterin yanında aynı rozet durur.
- Aynı görünen adlı iki öğrenci takım ve enerji eşleştirmesinde karışmaz (sunucu oyuncu anahtarı verir).
- Sahnedeki okunmayacak kadar küçük adlar kaldırıldı. Zirve'de tırmanıcılar takım grubunun altında kalmaz; Halat'ta soru açıkken katılan hemen ipe geçer; oyun önizlemesinde adsız örnek karakter yerine örnek kadro görünür.
- Bağlantı aksarsa panel son bilinen takımları korur ve uyarı gösterir; takım bekleyen telefon 3 saniyede bir sorar. Kumandada "Katılmayan N kişi".

**Bilgi ve atış anlatımı** (Okçuluk, Dart, Keskin Nişancı, Mahalle Kapışması)
- Telefonda "Soru / Atış" şeridi ve "Doğru bil, atış kazan." (Kapışma'da "hamle"); perdede soru boyunca tek satır kural.
- Doğru bilene atıştan önce kısa "Doğru bildin" bilgisi. Atışı olmayana tek kalıp yazı. Süre dolunca davranış aynı, yazı tek biçimde.
- İlk soruda cihaz başına bir kez puansız deneme; kumandadan 15 saniyelik **ısınma turu** ve **Atışları durdur** tuşu.
- Oyun seçiminde ve oyun kartında "Nasıl anlatılır?" cümlesi. Her oyunun tek kuralı `src/lib/oyun.ts` içinde.

**Yorumlar (belirsiz kalan yerlerde seçilen yol)**
- Sonuç satırı "Soru +979 · Atış +60" yazar; toplam yazılmaz, çünkü soru puanı ile atış puanı ayrı sayılır ve toplamları hiçbir sıralamada kullanılmaz.
- Durdurma kararı veritabanında tutulur (yalnız hoca ya da kumanda yazar); telefonlara haber yayınla gider. Atış yapmayanlar süre dolmuş gibi tamamlanır.
- Kadro şeridi kalabalık takımda satırı 9'a, yüksekliği 188 px'e kadar çıkarır. Dar hücrede ad 6 harften kısa yazılır; yazı boyutu 14 px'in altına inmez.
- Bireysel oyunlarda "Nasıl anlatılır?" cümlesi "Doğru cevap sizi ileri taşır." biçimindedir.
- Kısa ekranda (yükseklik 800 px altı) şerit açıkken sahnedeki uzun oyun açıklaması gizlenir.

Testler: `scripts/kadro-testi.mjs` (15 oyun; 40, 120 ve 250 sanal öğrenci), `scripts/atis-dugmeleri-testi.mjs`, genişletilen `hedef-testi.mjs` ve `enerji-testi.mjs --takimsiz`.

## v0.78.1 (30 Kasım 2026)
Yeni veritabanı değişikliği yok.
- "Beceri denemesi özeti" sayfasında **Dosya olarak indir** (.csv, Excel ile açılır; ad ve cihaz kimliği içermez).
- Perdede uzun soru ve şıklar kutusuna sığana kadar küçülür; telefondan açılan perdede ve 1024 genişlikte kesilme kalktı. Görsel denetim artık kesilen metni de ihlal sayar.
- Yüzde ekleri düzeldi ("%73'ü", "%60'ı").
- Öğrenci ekranında takım ve soru bildirimi düğmelerin üstünde görünür ve birkaç saniye sonra kalkar; tepki şeridinin altında kalmaz.

## v0.78.0 (30 Kasım 2026)
`0064_beceri_gunlugu.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`beceri_gunlugu`, `beceri_anketi`, `beceri_kaydet`, `beceri_anketi_durumu`, `beceri_anketi_yaz`, `beceri_ozeti`).
- **Faz 0, beceri denemesi kaydı:** etkinliklerde Hedefi Vur, Keskin Nişancı ve Mahalle Kapışması için cihaz ailesi, ekran genişliği ve ilk dokunma süresi kaydedilir. Oyun kuralları değişmedi.
- Etkinlik bitince telefonda atlanabilir üç soruluk anket.
- Panel: "Beceri denemesi özeti" (otomatik atış oranı, tamamlama süresi, cihazlar, anket, eşik uyarıları).
- Test: `scripts/beceri-gunlugu-testi.mjs`. Rapor ve deneme adımları: `denetim/v0.78/KONTROL.md`.

## v0.77.8 (30 Kasım 2026)
Yeni veritabanı değişikliği yok.
- Finalde takımların hiçbiri puan almadıysa (oyuncular takımsız kaldıysa) "kazanan" ya da "berabere" yazılmaz.
- Test: `scripts/kumanda-testi.mjs` (kumanda ve perde maddeleri, final rozet şeridi). Rapor: `denetim/v0.77/KONTROL.md`.

## v0.77.7 (30 Kasım 2026)
`0063_rozetler.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`rozetler`, `attendance.turlar`, `rozetlerim`, `rozetler_goster`, `rozetleri_hesapla`; `check_in` sonraki turdaki okutmayı yazar).
- **Rozetler:** İlk doğru, 5'li seri, Hızlı parmak, Takım lideri, Geri dönüş, Sessiz kahraman, Soru avcısı, Tam yoklama (yalnız ders). Sunucu hesaplar; takım ve soru rozetleri en az 3 katılımcı ve 5 soru ister; eşitlikte hepsi alır.
- Telefonda bitiş ekranında kazanılan rozetler ve nedeni; derste biriken rozetler ızgarası. Hoca finalinde ve kapanışta "Bugünün rozetleri". "Rozetler not değildir" yazısı.
- "Tam yoklama" bu sürümden sonraki derslerde işler (önceki derslerde tur kaydı yoktur).
- Test: `scripts/rozet-testi.mjs`.

## v0.77.6 (30 Kasım 2026)
Yeni veritabanı değişikliği yok.
- Etkinlikte bitirme onayı artık etkinlikten söz eder ("Etkinlik bitirilsin mi?"); ders ve yoklama sözü geçmez. Derste metin aynı.
- Etkinlikte telefonda "Karnen" yazar; ders katılım serisi yalnız derste görünür.
- Hoca bitiş ekranında ve kumandada emoji yerine bitiş çizimi.
- Test: `scripts/bitis-metni-testi.mjs`, `scripts/canli-40-testi.mjs`; yoklama testi canlı siteye de çalışır.

## v0.77.5 (30 Kasım 2026)
`0062_bitis_nedeni.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`sessions.bitis_nedeni`). Birleşik v0.77 promptundaki v0.77.2 ile v0.77.5 arasındaki işler aynı dosyalara dokunduğu için tek sürümde yayınlandı.
- **Görseller ekrana bağlandı:** panel kartları ve başlık şeridi, öğrenci düğmeleri, tepkiler, maskot (bekleme, el kaldırma; etkinlikte doğru ve yanlış), takım amblemleri (9. takım artık Gri, 10. takım Lacivert), enerji ve can simgeleri, kupa ve madalyalar, takım podyumu, oyun kapakları, lobi arka planı, bitiş ve yoklama çizimleri, boş ve bağlantı koptu durumları, etkinlikte takma ad avatarı. Görsel yüklenemezse emoji görünür.
- **Oyun görselleri:** Keskin Nişancı hedefleri, isabet patlaması ve dürbün; Mahalle Kapışması'nda sersemleme yıldızı ve "Mahalle Kahramanı"; ok ve yay.
- **Tarayıcı pencereleri kalktı:** bütün onay, uyarı ve metin soruları uygulama içi kutuda (telefonda alttan açılır, Esc kapatır, silme ve bitirme kırmızı, odak "Vazgeç"te). Kumandada "Dersi bitir" ayrı satırda.
- **Perde ve kumanda:** kumandada Önceki/Sonraki alta sabit ve gönderildi bildirimi, soruda kalan süre; ses, müzik ve emoji düğmelerinde açık/kapalı durumu; kumanda karekodu açıkken ikinci karekod gizlenir; sekme öne gelince yoklama karekodu tazelenir; akış yokken yönlendirme; takım sayısı seçenekleri süren oyuna göre daralır; oyun adları tek kaynaktan.
- **Düzeltmeler:** sonuç açıldığında hiç cevap yoksa perde boş kalıyordu (önceki sürümlerde de vardı), artık başlangıç sahnesi durur; puan alan yoksa kazanan yazılmaz, eşitlikte "Berabere"; `/index.html` ile açılan sitede katılım adresi temiz; etkinlikte lobi açıkken yoklama bileşeni kurulmaz; oturumun kapanma nedeni oturum sayfasında görünür.

## v0.77.1 (30 Kasım 2026)
Yeni veritabanı değişikliği yok.
- Yeni görseller işlendi: arayüz seti (`ui-*`: simgeler, maskot, tepkiler, takım amblemleri, kupa ve madalyalar, oyun kapakları, rozet, avatar, çerçeve, arka planlar), Keskin Nişancı hedefleri, Mahalle Kapışması pozları ve sokak zemini. Henüz ekrana bağlanmayanlar sonraki sürümlerde bağlanacak; zemin ve pozlar dosya adı beklendiği için Mahalle Kapışması sahnesinde şimdiden görünür.
- `scripts/gorsel-kes.mjs`: parça bazlı tablo kesimi, iç boşluk temizliği ve `--yalniz` (var olan görsellere dokunmadan çalışır). Kontrol sayfası `denetim/v0.77/gorsel-kontrol.html`.

## v0.76.2 (30 Kasım 2026)
`0061_mahalle_kapismasi.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`kavga_hamleleri`, `kavga_baslat`, `kavga_hamle`, `kavga_goster`).
- **Yeni oyun: 🥋 Mahalle Kapışması.** 2 ya da 3 takım, takım başına bir dövüşçü ve can çubuğu. Doğru bilen telefonundan 8 saniyede yumruk, uçan tekme ya da salto ve hedef takım seçer; salto yumruğu boşa çıkarır, yumruk tekmeyi keser, tekme saltoyu yakalar. Takımın art arda iyi bilmesi kombo verir. Kimse elenmez: yerdeki takım doğru bilen üyesiyle yarım canla kalkar. Finalde kalan cana göre kazanan.
- Kavga görselleri (`kavga-N-poz.webp`, `arka-sokak.webp`) henüz yok; öğrenci karakterleri ve sahne zemini kullanılıyor, dosyalar eklenince kendiliğinden devreye girer.
- Uçtan uca test: `scripts/kavga-testi.mjs` (2 ve 3 takım).

## v0.76.1 (30 Kasım 2026)
Yeni veritabanı değişikliği yok (0060 v0.76.0 ile uygulanmıştı).
- **Yeni oyun: 🔭 Keskin Nişancı.** Her doğru cevap bir mantar mermi (en çok 3 birikir). Telefonda dürbün: parmağını sürükle, basılı tutup nefesini tut, kaldırınca atış gider. Perdede panayır alanında yürüyen balon, teneke, drone ve nadir altın hedef; vuruşlar patlama ve adla görünür. Aynı hedefi ilk vuran tam, sonrakiler yarım puan. Bireysel ve takım; teselli mermisi seçeneği; finalde Nişancı ödülü ve takım toplamı.
- Telefon kumandası, oyun sihirbazı, prova, kart önizlemesi, test botu ve görsel denetim yeni oyunu tanır.
- Uçtan uca test: `scripts/nisan-testi.mjs` (takımlı ve bireysel).

## v0.76.0 (30 Kasım 2026)
`0060_keskin_nisanci.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`nisan_haklari`, `nisan_atislari`, `nisan_baslat/gonder/goster/benim`). Keskin Nişancı'nın ekranları sonraki sürümde; bu sürümde oyun menüde görünmez.
- **Akış şeridi:** perdede dersin adımları küçük şeritte; tıklayınca o adıma geçilir.
- **Geri al:** yanlış başlatılan oyun 5 saniye içinde geri alınır; lobisiz başlayan oyunda tek cümlelik kural görünür. Lobiden başlarken 5 saniyelik geri sayım ve kural.
- **Sessiz mod:** araç şeridinde 🔊 düğmesi. **Oyun sonu özeti:** finalde sınıfın doğru oranı, ortalama enerji ve en çok gelişen.
- **Etkinlik:** takma adın yanında simge, lobide ısınma müziği, finalde skor tablosunu görsel olarak kaydetme. Rehbere kişisel veri ve yedek yoklama notları.
- Sade Zapoot ve akış sorusunda sonuçtan sonra "Sonraki soru" düğmesi. Takım yarışmasında perdede takım enerjisi paneli.
- **Düzeltme:** oyunlar arasında geçerken perdenin hata ekranına düşmesi; oyun değişince takımı silinen telefonun yeniden yerleşmemesi; soru sırasında telefondaki yoklama bandı; dar ekranda Kule yazıları.
- Üç rollü sınıf denemesi (`scripts/sinif-denemesi.mjs`, rapor `denetim/v0.72/SINIF-DENEMESI.md`).

## v0.75.0 (30 Kasım 2026)
`0059_gec_gelen_ve_kayip.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`takim_otomatik`, `giris_denemeleri`, `giris_denemesi_yaz`).
- **Sahnede her öğrenci:** Kule'de her üye ayrı işçi (doğru bilen blok taşır, bilemeyen elini boş çevirir) ve enerji barı; Kale'de öğrenci başına takım renginde asker (doğru bilen ilerler, bilemeyen duraksar); Zirve'de herkes kendi doğru sayısındaki noktada tırmanır; Halat'ta en enerjik üye öne çıkar.
- **Takım adları** lobi, final ve sahnelerde aynı: ad ve her takıma ayrı şekil (renk körü dostu).
- **Geç gelen** oyun sürerken en az kişili takıma kendiliğinden yerleşir.
- **Kim kayıp?** Derste listede olmayan numarayla deneyenler yoklama listesinde görünür; hoca doğru öğrenciyi seçince "Var" yazılır.

## v0.74.0 (30 Kasım 2026)
`0058_ogrenci_enerjisi.sql` PGlite testinden geçti ve onayla canlıya uygulandı (`benim_enerjim`, salt okunur).
- **Her oyunda enerji:** perdede oyunun sağında panel. Takım modunda takım enerjisi üyelerin toplamı (kapasite üye x 100), yanında kişi başı ortalama; üyeler küçük karakter, ad ve barla; kalabalıkta en yüksek 8, en düşük 3 ve "+N kişi". Bireyselde karakterlerinde bar olan oyunlarda tek satır sınıf ortalaması, ötekilerde liste. Enerji yalnız göstergedir, kazananı değiştirmez.
- Derse geç katılan taban enerjiyle girer (ilk cevabından önceki boş sorular sayılmaz).
- Kumandada takım toplamları ve "yardım gereken" üç öğrenci; telefonda kendi enerjin ve takım toplamın.
- Zirve haritası dar alanda başlığın üstüne taşmıyor.

## v0.73.1 (30 Kasım 2026)
Veritabanı değişikliği yok.
- **Kodla yoklama (yedek):** perdede ⋯ menüsünden ve telefon kumandasından 2 dk, 5 dk ya da elle kapatılana kadar açılır; açıkken araç şeridinde geri sayım ve kodla yazılan sayısı görünür. Yoklama listesinde "⌨ kodla" rozeti, süzgeci ve sayısı; Excel'de "Kodla".
- **Kumanda:** derste yoklama aç/kapat tek düğme, kaçıncı tur olduğu ve yedek mod "Ders" sekmesinde; etkinlikte yoklama hiç yok. Perde ve kumandada mod rozeti.
- **Oyunlarda perdede soru ve şıklar** varsayılan olarak görünür (👁 Soru ile kapatılır; telefon genişliğinde kapalı başlar).
- Oyunda üstte ikinci sayaç yok; araç şeridinde oyun adı yazıyor; sahnelerdeki sayaç "Biten soru" diye adlandırıldı. Adres satırı yoklama ekranında bir kez yazılıyor; sınıf mevcudu ders açıkken yenileniyor.

## v0.73.0 (29 Kasım 2026)
`0057_iki_mod.sql` PGlite testinden geçti ve onayla apply_migration ile canlıya uygulandı (`sessions.tur`, `kod_yoklama_bitis`, `yoklama_turu`, `attendance.yontem = 'kod'`, `kod_yoklama_ayarla`, `yoklama_ozeti`, `oturum_bilgisi`, `etkinlik_temizle` + saat başı pg_cron).
- **Etkinlik girişi:** karekod okutulunca telefon hemen takma ad sorar; ad perdede anında görünür, "Katılanlar" sayılır, "Başlat" ancak en az bir ad yazılınca açılır. Takım oyununda takım seçmeyenler de listelenir. Takma ad 2-16 karakter, küfür engellenir, aynı ada sayı eklenir.
- **Ders girişi:** kodla gelen öğrenci tek kartta numarasını yazar; adı soyadının baş harfiyle görünür; "Ben değilim" ile düzeltir.
- Etkinlikte yoklama hiç yazılmaz; perde, menü ve bitiş ekranında yoklama sözü kaldırıldı.
- Aynı bölümde yeni etkinlik başlatmak süren etkinliği artık sormadan bitirmez (canlı denemede kendiliğinden kapanmanın nedeni buydu).
- `#/katil` doğrudan kod kutusunu açar; son oturum "Devam et" olarak önerilir.
- Oyun sorusu ekrandayken takım değiştirilemez.
- Henüz yok: "Kodla yoklama (yedek)" için hoca ve kumanda düğmesi (sunucu ve telefon tarafı hazır), mod rozeti, kodla girenler listesi, perdede soru metni (E7), nick simgeleri ve öteki ek tasarımlar.

## v0.71.2 (29 Kasım 2026)
Veritabanı değişikliği yok.
- **Perdede tek ekran:** oyun, lobi, sihirbaz, quiz paneli, final ve rehber açıkken alttaki ekran artık görünmez ve dokunulmaz; sesi susar, kendiliğinden sonraki soruya geçmez. Katman sırası `src/lib/katmanlar.ts` dosyasında. Test (`scripts/sahne-testi.mjs`): üst üste iki ekran görülen geçiş 16'da 7 iken 0.
- Orman haritası alt kontrol şeridinin altına taşmıyor.

## v0.71.1 (29 Kasım 2026)
`0055_hedef_oyunu.sql` ve `0056_hedef_duzeltme.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı (`hedef_atislari`, `oyun_turlari.teselli`, `hedef_baslat`, `hedef_at`, `hedef_goster`, `hedef_benim`; kumanda oyun listesi). 0056, 0055'teki zor soru çarpanı hatasını düzeltir.
- **Yeni oyun "Hedefi Vur" (okçuluk ve dart):** doğru cevap bir atış hakkı verir; öğrenci telefonunda 8 saniye içinde salınan nişanı durdurur. Halka sunucuda hesaplanır (10, altın nokta 11, ıska 0), zor soru 1,5 katı, süre dolunca otomatik atış yarım puan. Lobide biçim ve teselli atışı (çeyrek puan, varsayılan kapalı) seçilir. Bireysel ve takım (takım puanı atışların toplamı). Perdede büyük hedef, takım renginde oklar (son 40), puan balonu, tam isabet kutlaması, skor tablosu; finalde "Nişancı" ödülü. Telefonda titreşim kapatılabilir.
- Halat çekme sahnesi perde yenilenince artık boş kalmıyor.
- Botlar beceri aşamasını rastgele anda oynar. Yeni görseller kesildi. Test: `scripts/hedef-testi.mjs`.

## v0.71.0 (30 Kasım 2026)
Veritabanı değişikliği yok.
- **Kule yarışı:** öğrenciler kule yükselince ekrandan kaybolmuyor (işçiler kamerayla kaymayan katmanda); takımın altında üye adları; blok kazanan takımın işçileri sevinir.
- Final ekranının düğmeleri alt kontrol şeridinin altında kalmıyor.
- Görünür marka taraması: `denetim/v0.71/MARKA-TARAMASI.md` (yalnız `.amfi` dosya uzantısı eski adı taşıyor).

## v0.70.0 (29 Kasım 2026)
`0054_buradayim.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı (`sessions.burada_istek`, `attendance.ara_dogrulama`, `burada_ac`, `buradayim`).
- **"Hâlâ buradayım" (isteğe bağlı):** hoca ⋯ menüsünden isteyince yoklaması olan öğrencilerin telefonunda 20 saniyelik pencere açılır; hoca doğrulayan sayısını görür. Basmayanın yoklaması değişmez. Oturum listesinde ve Excel'de (yalnızca istek yapılmışsa) "Ders ortası doğrulama" sütunu. Ders dışı etkinliklerde yoktur. Telefon o anda kapalıysa ya da bağlantısı yoksa pencere sonradan açılmaz. Uçtan uca test: `scripts/buradayim-testi.mjs`.
- ⋯ menüsündeki uzun yazılar artık panelden taşmıyor; menü kısa ekranda kaydırılır.

## v0.69.1 (29 Kasım 2026)
Veritabanı değişikliği yok.
- **Oyun başa dönmüyor:** perdede kendi kendine oynayan örnek sahne canlı oyunda artık yok. İlk sorunun sonucu açılana kadar yalnızca gerçek katılımcıların başlangıç dizilişi durur; sonrasında tek sahne gerçek verilidir. Botlarla 6 soruluk merdiven, orman ve ejderha oynandı: her soruda sonuçlar birikti ve sonda final/sonuç açıklandı (`scripts/oyun-butunlugu-testi.mjs`).
- **Etkinlik silinince içeriği de silinir:** soru paketi ve slayt akışı, başka etkinlik (arşiv dahil) kullanmıyorsa silinir; ortak içerik korunur (`scripts/silme-testi.mjs`, geçti).
- **Hocayla yarış sahnesi** artık tam perdeye yerleşiyor (küçük kutunun içine sıkışıp yukarı kayıyordu).
- Derste sınıf düğmeleri (parmak, soru, sıkıldım) de takma ad yerine öğrenci numarası ister.

## v0.69.0 (29 Kasım 2026)
Veritabanı değişikliği yok. Aynı gün canlı Supabase API'si (PostgREST) 28 Kasım'dan beri bağlantı alamıyordu (PGRST002/003); onayla proje yeniden başlatıldı.
- **Giriş ekranı tek düzen:** solda tek karekod, sağda katılanlar (`GirisEkrani`); `oturumEtkinlikMi` lobi ve karekod kararlarının tek kaynağı. Ders içinden açılan oyun lobisinde karekod yok; etkinlik lobisinde oyuncu gelmeden Başlat kapalı; etkinlik quizinde de lobi. Kabul testi `scripts/giris-testi.mjs` (6/6 geçti).
- **Görseller:** 88 görsel; Zirve 8 öğrenci, orman (zemin, ev, kurt, gözler), kale (zemin, merkez, takım renginde çadır ve asker, mancınık), hoca pozları. `ogrenci-8-tirman` ayrılamadığı için koşu pozu kullanılır.
- Büyük oyun sahnesi perdede varsayılan açık (sayfa yenilenince boş perde kalmaz).
- Yük testi (`scripts/yuk-testi.mjs`, 200 bot): `denetim/v0.69/YUK-TESTI.md`; bağlantı kopması: `KOPMA.md`.
- Bilinen sorun: Hocayla yarış büyük sahnesi yukarı kayıyor ve üstte iki kat çiziliyor. Yapılmadı: "hâlâ buradayım", sıfırdan kurulum denemesi, marka adı kararı.

## v0.67.3 (24 Kasım 2026)
`0053_numarayla_katil.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı (`session_players.ogrenci_id`, `numarayla_katil`).
- **Slayt okları:** ileri/geri okları slaydın üstüne binmiyor; slaydın altında ayrı bir şeritte (telefonda da okunur).
- **Karekod yalnızca yoklamada:** yoklama ekranında karekod durur. Ders başladıktan sonra sağdaki şeritte yalnızca ders kodu ve adres kalır; karekod hoca ⋯ menüsünden ya da şeritten "karekodu göster" deyince çıkar.
- **Kodla girişte numara (yalnız kimlik):** derste perdedeki kodla giren öğrenci numarasını yazar; numara şube listesinden ilk adına çevrilir, oyunlarda ve puan tablosunda adıyla görünür. Yoklama YAZILMAZ (yoklama yalnızca karekodla). Aynı numara ikinci telefondan reddedilir. Ders dışı etkinliklerde numara yok, yalnızca takma ad.
- Orman: fener ve ev görselleri bağlandı.
- Yapılmadı: kale mancınık/merkez ve `arka-kule-gok` görselleri; sınıf düğmeleri (parmak kaldır vb.) ilk basışta hâlâ takma ad soruyor; telefonda orman kartı.

## v0.67.2 (24 Kasım 2026)
Veritabanı değişikliği yok. Görsel denetim (halat, ejderha, merdiven) ihlalsiz.
- Gemini'den gelen yeni görseller kesildi (83 görsel: kahraman 1-8, ejderha kükre/ateş, hoca pozları, tırmanış pozları, kale mancınık ve merkez, orman ev ve fener, orman arka planı). Kesiciye kopuk küçük artıkları silen adım eklendi (`kahraman-1-sevin` temizlendi).
- **Pozlar:** halatta kazanan takım sevinç, kaybeden düşüş pozunda; ejderha bitince kahramanlar sevinç; Zirve'de ekip tırmanış pozunda; hoca emojisi yerine hoca görseli (normal, mutlu, zıplar).
- **Takım sıralama kartı** artık halat/kule sahnesinin üstüne kendiliğinden binmiyor; "takım" düğmesiyle açılıyor.
- Yapılmadı: kale mancınık/merkez, orman ev/fener/arka plan ve `arka-kule-gok` görsellerinin sahnelere bağlanması; telefonda orman kartının sahneyi örtmesi; 15'in üstündeki canlı senaryolar.

## v0.67.1 (24 Kasım 2026)
Veritabanı değişikliği yok. Tam görsel denetim ve lazer/kalem testi ihlalsiz; ayrıntı `denetim/v0.67/KONTROL.md`.
- **Zirveye Tırmanış:** `arka-dag` zemin; 15 kamp resimdeki gerçek patikanın üzerinde (`src/lib/dagYolu.ts`), `dag-kamp`, `dag-guvenli-kamp`, `dag-cig`, `dag-zirve-bayrak` görselleri; ekip kazanınca sevinç, çığda düşüş pozu.
- **Kule yarışı:** `kule-tugla` blok (takım renginde parıltı), `kule-vinc`, takım rengine boyanan `kule-bayrak`.
- **Poz geçişi** 150 ms; lazer/kalem otomatik testi (lazer çizmez ve tıklamayı geçirir, kalem çizer) görsel denetim koşusuna eklendi.
- Yapılmadı: halat ve ejderhada duruma bağlı pozlar, `arka-kule-gok`, v0.67 canlı senaryoları.

## v0.67.0 (24 Kasım 2026) (kısmi: görsel kesici ve poz bağlama)
Veritabanı değişikliği yok.
- **Görsel kesici:** `npm run gorsel-kes` (`scripts/gorsel-kes.mjs`, sharp): `gorsel-ham/` her seferinde baştan taranır; `ogrenci-N-tablo` (koşu, halat, düşüş, sevinç), `kahraman-N-tablo` (vur, düş, sevin), `ejderha-tablo`, `hoca-tablo` hücrelere bölünür, ince siyah ayırıcı çizgi kırpılır, arka plan kenardan flood fill ile şeffaf yapılır, 512x512 kareye ayaklar aynı taban çizgisinde olacak biçimde ortalanır (WebP). `arka-*` dosyaları 1920x1080 (kule gökyüzü 1080x1920) WebP olur; dağ ve kule nesneleri şeffaf kırpılır. Çıktı `public/gorseller` (44 görsel); kontrol sayfası `denetim/v0.67/gorsel-kontrol.html` ve `.png`.
- **Poz bağlama:** `Gorsel` bileşeni `poz` alır (`ogrenci-3-kos.webp` denenir, yoksa `ogrenci-3.webp`, o da yoksa emoji). Koşu: orman, kule, hocayla yarış, Zirve, zombi; halatta çekme; ormanda yakalananlar düşüş; ejderha ve arena kahramanları vuruş.
- Henüz yapılmadı: Zirve'de `arka-dag` üstüne 15 kampın yerleşimi ve kamp/çığ/bayrak görselleri; kule blok, vinç ve bayrak görselleri; 150 ms poz geçişi; yanlış cevap, hasar, sevinç gibi duruma bağlı pozlar; v0.67 canlı doğrulama senaryoları.

## v0.66.7 (24 Kasım 2026)
`0052_etkinlik_arsiv_akis.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı (`etkinlikler.arsiv`, `etkinlikler.akis_id`).
- **Etkinlikte oyun görünür:** katılımcı adı olmayan (yoklamasız) etkinlikte oyun sahnesi örnek oyuncularla çizilir; gerçek cevaplar gelince gerçek sahne üstüne açılır. Önceden perde boş kalıyordu.
- **Kod şeridinde karekod yok:** soru ve oyun başladıktan sonra yalnızca kod ve adres kalır (alan daralmaz); büyük giriş karekodu lobide ve giriş ekranında.
- **Dışa aktarma:** her soru paketi ve etkinlik satırı .txt olarak indirilir (ZOMR, sekmeli ya da şıklı; biçim yükleme biçimiyle aynı, geri yüklenir).
- **Etkinlik kopyalama:** bir etkinlik, soru paketiyle birlikte başka bölüme (Zapoot, Oyunlar, Quiz) kopyalanır.
- **Slaytlı etkinlik:** ders dışı bölümlerde de akış (slayt, video, soru adımları) kurulur ve ders gibi işlenir; yoklama aranmaz, kod ve karekodla girilir.
- **Arşiv:** etkinlikler silmeden arşive kaldırılır, arşivden geri alınır.

## v0.66.6 (23 Kasım 2026)
Veritabanı değişikliği yok.
- **Ders dışı etkinlikte giriş karekodu büyütüldü:** lobide ekran yüksekliğinin %46'sı kadar (en çok 420 px), sağ kod şeridinde 288 px; arka sıradaki telefonlar okuyabilsin. Ders içi döner yoklama karekodu eskisi gibi küçük şeritte.

## v0.66.5 (23 Kasım 2026)
Veritabanı değişikliği yok. Görsel denetim (alt küme) ihlalsiz; ayrıntı `denetim/v0.66/KONTROL.md`.
- **Lazer ve kalem ayrıldı (madde 5):** lazer yalnızca kırmızı nokta, çizmez, tıklamalar alttaki videoya ve düğmelere geçer; ✏️ Kalem ayrı araç; kumandada "Kalem: açık/kapalı" anahtarı.
- **Etkinlik lobisi (madde 8):** ders dışı etkinlikte "Başlat" oyunu kendiliğinden açmaz; lobi büyük kod, adres, giriş karekodu ve ▶ Başlat (boşluk tuşu) gösterir. Katılımcı yokken otomatik sonraki soru geçişi yok. Telefonlar bitişi 5 sn içinde alır ("Etkinlik bitti, teşekkürler").
- **Giriş karekodu:** yoklama kapalıyken kod şeridinde ve lobide `#/katil?kod=` karekodu çıkar; yoklama yazmaz, yalnızca girişi sağlar.
- **Renkler tek kaynak (madde 9):** şık ve takım renkleri `renkler.ts`/`takim.ts` üzerinden hem perdede hem telefonda aynı; lobide 3. ve 4. takım renkleri yer değiştirmişti, düzeldi.
- **Zirveye Tırmanış (madde 7c):** tam ekran, yan kural paneli kalktı, joker hakkı 3 (tek sabit `JOKER_HAKKI`; eski değer 2).
- **Etkinlikte mod (madde 7b):** Oyunlar bölümünde mod listesi doğrudan oyunlar; Zapoot satırında "Önerilen: …" gösterilir.
- **Prova (madde 7a):** her zaman görünen 44 px ✕, Esc ve geri tuşu provayı kapatır.
- Telefonda kod şeridi kapalı başlar; tüm düğmeler dar ekranda en az 40 px.
- Yapılmadı: görsel kesici (`gorsel-kes.mjs`), madde 3'ün öğrenci telefonu tarafı.

## v0.66.0 (22 Kasım 2026) (kısmi: görsel denetim kapısı ve perde kabuğu)
Veritabanı değişikliği yok.
- **Görsel denetim kapısı:** `scripts/gorsel-denetim.mjs` (`npm run gorsel-denetim`): Playwright, gerçek bir TEST-BOT oturumu kurar, sahneyi yoklama, slayt, uzun Zapoot sorusu ve oyunlarda 8 ekran boyutunda açar, ekran görüntüsü alır (`denetim/<sürüm>/`) ve taşma, araç çubuğu, çakışma, şık görünürlüğü ve 40 px düğme ölçümlerini yapar; ihlalde 1 koduyla çıkar. Önceki sürümün görüntüleri `denetim/v0.65.23/`.
- **Perde kabuğu (madde 1, 2, 4, 6 ve 3'ün büyük kısmı):** üstte sabit tek satırlık 44 px araç şeridi (genişliğe göre sadeleşir, sarmaz, 3 sn sonra yer değiştirmeden soluklaşır); sağda dikey kod şeridi (kod ve adres 90° dönük, yoklama açıksa 128 px karekod, gizlenebilir); altta kontrol şeridi. Sahneler `.perde-alan` ile bu şeritlerin arasında kalır. Zapoot sorusu ve 4 şık ekrana sığar. Enerji çubuğu ve isimler şıkların üstünden alt şeride alındı.
- Henüz yapılmadı: madde 5 (lazer/kalem ayrımı), 8 (etkinlik lobisi, ▶ Başlat, Bitir ile telefonların bitmesi), 7a-7c, 9 (tek renk kaynağı), görsel kesici. Ölçümde kalan: dar ekranda araç şeridi düğmeleri 40 px altı, oyun ekranlarında araç şeridi "ikinci satır" ölçümü.

## v0.65.23 (17 Kasım 2026)
Veritabanı değişikliği yok.
- **Soru yüklemede biçim seçimi:** "Yeni paket yükle" alanında Otomatik tanı, ZOMR (etiketli), Sekmeli tablo (soru, doğru, yanlışlar; Excel ya da Word tablosundan yapıştırılır) ve Şıklı metin (A B C D ve "Cevap: C") seçilebilir. Seçilen biçim için "Yapay zeka talimatını kopyala" düğmesi, soruları o biçime çevirtmek için yapay zekaya verilecek hazır metni panoya alır. Dosya seçmeden doğrudan yapıştırma da aynı yolu kullanır.
- **Etkinlik alanında yapıştır ve etkinlik oluştur:** Zapoot/Oyunlar/Quiz bölümünde yeni paket yüklenince, o paketi kullanan etkinlik yoksa paketin adıyla etkinlik satırı kendiliğinden açılır.
- Zapoot ve Oyunlar bölümlerine "Özel ilgi turizmi" etkinliği (Geocaching, 20 soru) eklendi.

## v0.65.22 (16 Kasım 2026)
`0051_etkinlikler.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı (yeni `etkinlikler` tablosu).
- **Anasayfada Zapoot / Oyunlar / Quiz bölümleri:** hoca paneli ana sayfasının üstünde üç büyük buton. Her bölüm derse bağlı olmayan, yoklamasız, yalnızca kodla girilen bir etkinlik alanıdır (`/panel/etkinlik/zapoot|oyun|quiz`).
- **Etkinlik satırları:** her bölümde hocanın adlandırdığı etkinlikler; satırda soru paketi, oyun modu, soru sayısı ve zorluk seçilir, "Başlat" yoklamasız oturumu açar ve perdede etkinlik kendiliğinden başlar (öğrenci perdedeki kodla takma adla girer). Her bölümün kendi soru bankası aynı sayfadadır (ZOMR içe aktarma dahil).
- Bölümlerin soru bankası gizli bir derse (`__etkinlik_*`) bağlıdır; bu gizli ders ve dönemi Derslerim listelerinde görünmez, sonuçlar şube yoklamasına yazılmaz.

## v0.65.21 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Site artık https://zapedu.app/ adresinde:** Cloudflare DNS (4 A kaydı + www CNAME, yalnızca-DNS), GitHub Pages özel alan adı ve HTTPS kuruldu; eski github.io adresi 301 ile yeni adrese yönlenir. `SITE_ADRESI` değişkeni tanımlandı ve Supabase giriş adresi güncellendi. Perdedeki adres satırı ve karekod bağlantısı kendiliğinden yeni adresi gösterir. Hocalar yeni adreste bir kez yeniden giriş yapar.
- **Masaüstü uygulaması:** varsayılan adres https://zapedu.app/; uygulama simgesi yeni ZAPEDU rozeti (`public/gorseller/logo-zapedu.svg`, şeffaf altıgen rozet) oldu. Yeni kurulum dosyası için `npm run derle` gerekir (yerelde üretilir).

## v0.65.20 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Kısa alan adına hazırlık (zapedu.app):** kod zaten adresten bağımsız (göreli yol, perdedeki adres `window.location` ile yazılır), kodda değişiklik gerekmedi. `docs/ALAN-ADI.md`: satın alma, DNS kayıtları, GitHub Pages ve Supabase giriş adresi adımları. "Supabase işlemleri" iş akışı `SITE_ADRESI` deposu değişkenini okur: tanımlıysa giriş adresi o olur, github.io adresi izinli listede kalır (değişken yokken davranış aynıdır).
- Alan adı henüz alınmadı.

## v0.65.19 (16 Kasım 2026)
`0050_kumanda_zorluk.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı.
- **Kumandadan zorluk:** telefon kumandasında oyun başlatırken 🌱 Kolay / ⚖ Orta / 🔥 Zor satırı (zorluk seçilebilen oyunlarda). `kumanda_istek` zorluğu taşır ve doğrular; perde isteği alınca zorluğu oyunun başında uygular.
- **Kule vinç halatı:** düşen blok artık vinç halatına bağlı iner (halat ve kanca blokla birlikte uzar, oturunca kalkar).
- **Zirveye Tırmanış ekibi gerçek öğrencilerle:** ekipte en çok doğrusu olan 5 öğrenci adıyla görünür; son soruda doğru bilen "+1" ile ipi çeker, bilemeyen 😵 ile ipte sallanır.
- Bu üçü canlıda botla denenmedi.

## v0.65.18 (16 Kasım 2026)
`0049_final_turu.sql` PGlite testinden geçti ve apply_migration ile canlıya uygulandı.
- **Final turu ×2:** Zapoot ve oyun turlarında (en az 6 soruluk tur) son 3 soruda doğru cevabın puanı iki katı olur; geride kalanın geri dönmesi için. `responses.puan` üst sınırı 2000'e çıkar, `ozel.final_turu`, `cevap_ver` ve `ders_durumu.adim.final_turu` güncellenir. Normal ders soruları ve kısa turlar etkilenmez.
- Perdede soru açılırken "🔥 FİNAL TURU: puanlar ×2 🔥" duyurusu, öğrenci telefonunda "FİNAL TURU ×2 puan" etiketi. Canlıda yeni bir derste son 3 soruda denenmedi.

## v0.65.17 (16 Kasım 2026)
Veritabanı değişikliği yok (iki veri güncellemesi SQL ile yapıldı). v0.65 görevinin kalan maddeleri.
- **Soru deposu:** yeni Zapoot sorularının zorluğu paket içinde bloom düzeyi ve metin uzunluğuna göre %40 kolay, %40 orta, %20 zor olarak yeniden atandı (216 / 216 / 108). Yeni sorulardaki çeldirici dolgu kuyrukları ("ve ... maz/mez" ile biten uzatmalar, 104 soruda) kaldırıldı; cümleler tam kalıyor, doğru şıkkın en uzun olma oranı %25,9'dan %26,9'a çıktı (şansa yakın).
- **Görsel listesi:** `docs/GORSEL-LISTESI.md` (Gemini üretim listesi, adlandırma, kodda bağlantı durumu).
- **Prova:** oyuncu sayısı düğmeleri "Sahte öğrenci: 5 / 30 / 80" oldu, açıklamasında gerçek derste herkesin oynadığı yazar. 250 oyuncu sınırına ulaşılınca perdede uyarı çıkar.
- **Gerilim ve sarsıntı:** soru süresinin son 5 saniyesinde ekran kenarı kırmızı nabız atar; ejderhaya vuruş ve düşüş (elenme, yakalanma) olaylarında sahne kısa süre sarsılır (hareketi azalt ayarına uyar).
- **Küçük düzeltmeler:** final başlığı araç çubuğunun altında kalmıyor; takım puan tablosu ders kodunun üstüne çıkarıldı; "Paket geçişi" ekranında da zorluk seçilir.
- Yapılmayanlar (neden): "Final turu ×2" puanlama değişikliği ister (veritabanı), kumandadan zorluk seçimi kumanda isteği şeması ister, 80+ kişide bölük gruplaması, vinç kancasının blok taşıması, kişi başına "ipi çekme", oyun kayıtları (araç yalnızca 3 sn'de bir kare alıyor, dosya 10 MB).

## v0.65.16 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Akış düzenleyicide seçimden vazgeçilebiliyor:** "Hepsini seç" artık anahtar gibi çalışır (hepsi seçiliyse "Seçimi kaldır"); seçim çubuğundaki küçük "Seçimi temizle" yazısı belirgin "✕ Vazgeç" düğmesine döndü ve Esc tuşu da seçimi kaldırır.
- **Oyun erken bitince final (ejderha kaydında görüldü):** ejderha 8. soruda ölünce oyun 10. soruya kadar sürüyor, "Ejderha yenildi!" kutusu sahnenin üstünde bekliyordu. Sahne oyun bittiğini duyurur (ejderha öldü, herkes zirvede), 9 saniye sonra ortak final açılır.
- `docs/oyun-kayitlari/` git dışında tutuldu (kayıtlar büyük).

## v0.65.15 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Ses düzeyi:** perdedeki "⋯" menüsünde ses düzeyi kaydırıcısı (0-100, varsayılan 80; hem efektleri hem müziği etkiler). Telefon kumandasının Ayarlar sekmesinde "Ses (perde)": düzey kaydırıcısı, efektleri ve müziği ayrı ayrı aç/kapat; komutlar perdeye lazer kanalından gider.
- **Oyun başına müzik:** altı tarz (zombi gergin ve yavaş, ejderha ağır tomlu macera, roket ve halat hızlı, orman davulsuz ve gizemli, arena/kale/kule marş davulu, merdiven orman tarzı); oyun değişince müzik tarzı da değişir.
- **Yeni olay sesleri:** vuruş (ejderhaya hasar), ejderha kükremesi, kurt uluması (orman: kalp 1'e düşünce ve her yakalanışta), roket fırlatma, düşüş (arena elenme, zombi yakalanma, zirve çığı). Hepsi Web Audio ile üretilir.
- Tarayıcıda 15 efektin tamamı hatasız çalıştı, düzey saklandı; kulakla dinlenmedi ve gerçek derste denenmedi.

## v0.65.14 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Oyuna özel final efektleri (GSAP, `FinalEfekti.tsx`):** zombi kurtulunca havai fişek ve zirvedekileri alan helikopter; ejderha yenilince yere düşer (kazanırsa kükreyip büyür) ve havai fişek; arenada kupa ve havai fişek; kalede kazanan için bayrak ve havai fişek; halatta havai fişek ve kaybeden tarafa çamur sıçraması; ormanda havai fişek ve evin sıcak ışığı; kule ve zirve tırmanışında havai fişek. Roket finali (gezegenler) eskisi gibi. Efektlerden sonra ortak podyum açılır.
- Tarayıcıda sahte oyuncularla zombi, halat ve ejderha finali görüldü; arena, kale ve orman gerçek derste görülmedi.

## v0.65.13 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Final yeni oyunun üstünde kalıyordu (botla canlıda görüldü):** oyun bitip final açıldıktan sonra yeni oyun başlayınca eski final ekranı açık kalıyordu; yeni oyun başlarken ve "Derse dön" denince final kapanır.
- **Doğrulandı (canlı):** sihirbazda Zor seçilince "Zombiler her 2 soruda bir kat çıkar"; oyun sonunda final kendiliğinden açıldı (Mehmet, Ayşe, Hatice podyumu, "Tümünü göster", "Tamam").

## v0.65.12 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Oyun zorluğu (hoca seçer):** Oyunlar sihirbazında 🌱 Kolay / ⚖ Orta / 🔥 Zor satırı (zombi, roket, arena, ejderha, orman, bilgi merdiveni). Zorlaştıkça sınıf zayıflar: ejderhanın canı (%35 / %45 / %60), zombiler her 4 / 3 / 2 soruda bir kat çıkar, roket bitişi soruların %55 / %70 / %85'i, arena yanlış hakkı %50 / %40 / %30, orman patikası %50 / %60 / %75, merdiven kamp eşiği %50 / %60 / %70. Orta eski değerlerin aynısıdır. Seçim oturumda saklanır, veritabanına yazılmaz; akıştaki oyun kartı ve kumanda orta başlatır. Kurallar testli (`zorluk.test.ts`).
- **Her oyunda aynı final:** oyunun son sorusunun sonucu 9 saniye göründükten sonra ortak final (3., 2., 1. podyum, takım oyunlarında kazanan takım, "Tümünü göster" ile tam sıralama) kendiliğinden açılır. Eskiden yalnızca bazı oyunlarda ya da elle açılıyordu.
- **Ses her oyunda:** halat, kale, hocayla yarış ve zirve tırmanışına müzik, yeni soru, zafer ve alkış sesleri eklendi; zirve tırmanışında kamp çıkınca doğru, çığda yanlış sesi. Ses kapatma ayarı eskisi gibi. Kulakla denenmedi.

## v0.65.11 (16 Kasım 2026)
Veritabanı değişikliği yok. Yorumcu bandı botla canlıda denendi (Zombi kaçışı, 30 bot).
- **Bulgu 1:** sınıf yorumu çalıştı ("Sınıfın %63'i bildi...") ama aynı aralıkta aynı cümle tekrarlandı; her aralığa iki söyleyiş eklendi, soru sırasına göre dönüşümlü kullanılır.
- **Bulgu 2:** zombi paneli ayrı kodla çalışıyor; yorumcuya bağlı değildi ve 3,5 saniyelik yoklamayla güncelleniyordu. Artık oturum satırı değişince hemen veri çeker (yedek yoklama 6 saniye) ve doğru serisi lideri anılır.

## v0.65.10 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Yorumcu bandı:** oyunlarda her sonuç açılınca perdenin üstünde tek satırlık yorum çıkar (6 saniye). Sınıf yorumu doğru oranından ("Sınıfın %82'si bildi, bu soru kolay geldi 👏", "Sınıf ikiye bölündü: %48 bildi", "Bir soru kaldı, herkes yerinde! 🏁", üç soru üst üste %60 üstünde ise 🔥); zombi, roket, ejderha, arena ve orman oyunlarında ayrıca doğru serisi lideri adıyla anılır ("Mehmet 3 sorudur durdurulamıyor! 🔥"). Yalnızca gerçek veriye dayanır, aynı tür yorum üst üste gelmez, kimseyle alay etmez. Kural ve testler `src/lib/yorum.ts`.
- **Telefon titreşimi:** sonuç açılınca doğru cevapta kısa çift, yanlışta tek uzun titreşim (destekleyen telefonlarda). Gerçek telefonla denenmedi.
- Yapılmayanlar: oyun başına ayrı müzik ve ses düzeyi ayarı, ekran sarsıntısı ve ağır çekim, "Final turu ×2", takım oyunlarında oyuncu bazlı yorum ve "en hızlı" rozeti (veri gerekir).

## v0.65.9 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Hocayla yarış (canlıda görüldü):** büyük sahne artık açılıyor; skor kutusu ve hocanın gizli cevap düğmeleri üst orta alana alındı (karakterlerin üstüne binmiyor).
- **Önizleme:** katılımcı adı yokken "Öğrenciler derse katıldıkça…" notu çıkmaz; gerçek sahnenin arkasında sönük yazı kalıyordu.
- **Doğrulandı (canlı, 30 bot):** Ejderha savaşı takım modunda (3 takım): oyun sırasında sahne aynı, final "Kazanan takım: Takım 3 · üye başı 1139 puan", ilk 3 oyuncu podyumu ve takım sıralaması.
- Görülen küçük sorunlar (düzeltilmedi): final başlığı üstteki araç çubuğunun altında kalıyor; Takım yarışmasında sağ alttaki ders kodu ile takım tablosu birbirine yakın.

## v0.65.8 (16 Kasım 2026)
Veritabanı değişikliği yok. Botla canlı deneme: Kale (3 takım, hücre haritası), Takım yarışması, Hocayla yarış.
- **Hocayla yarış büyük sahnesi oyun açılır açılmaz çizilir:** eskiden yalnızca yarış bitince ya da ⛶ ile açılıyor, o zamana kadar perdede küçük bir skor kutusu görünüyordu. Hoca kapatabilir.
- **Hocanın gizli cevap düğmeleri büyük sahnenin altında kalmıyor:** skor, son sonuç ve cevap seçici z-50 katmanına alındı ve kontrol çubuğunun üstüne yerleşti.
- **Doğrulandı (canlı, 30 bot):** Kale kuşatması (halka haritası, çadırlar ve takım durumu), Takım yarışması (soru ekranı, enerji şeridi, takım puanları).

## v0.65.7 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Bireysel / takım seçimi artık her "bireysel / takım" oyunda:** Ejderha savaşı, Bilgi merdiveni ve Hocayla yarışta sihirbaz "Sınıf birlikte oynar" yazıp seçim vermiyordu. Şimdi 🧑 Bireysel ya da 👥 Takım seçilir; takımda 2-10 takım sayısı sorulur, öğrenciler lobide takımını seçer, final takım sıralamasını da gösterir. Oyunun sahnesi aynı kalır (sınıf birlikte ejderhaya vurur); takım yalnızca öğrenci gruplaması ve final içindir. Halat 2, Kule ve Kale takım zorunlu, Roket/Arena/Zombi/Orman bireysel zorunlu.
- Akıştaki oyun kartı ve kumanda başlatma bu oyunlarda bireysel başlatır (takım için perdedeki sihirbazı kullan).

## v0.65.6 (16 Kasım 2026)
Veritabanı değişikliği yok. Botla gerçek yoldan ikinci tur (Ejderha, Roket, Arena, Orman, Kule, Halat).
- **Halat sahnesinde karakterler görünmüyordu (gerçek derste bulundu):** önizleme sahnesi (z-40), takım panelinin z-30 sarmalayıcısı içindeki gerçek halat sahnesinin üstünde kalıyor ve boş halatı çiziyordu. Önizleme kendi z-20 katmanına alındı; katılımcı yokken yalnızca "Öğrenciler derse katıldıkça…" notu çıkar.
- **Kule yarışı:** alttaki kontrol çubuğu ortadaki takımın etiketini kapatıyordu; sahne çubuğun üstünde bitiyor.
- **Bot:** `--takim N` ile botlar takım seçer ve hoca oyunu değiştirip takım üyelikleri silinince 6 saniyede bir yeniden seçer.
- **Doğrulandı (canlı, 30 bot):** Ejderha (ejderha canı düşer, kahramanlar saldırır), Roket, Arena, Orman, Kule (3 takım, bloklar düşer). Soru sırası artık turun kendi sayısı (3 / 10).

## v0.65.5 (16 Kasım 2026)
Botla gerçek ders yolundan deneme (canlı site, 30 bot, Zombi kaçışı ve Zirveye Tırmanış).
- **Doğrulandı (canlı, gerçek yol):** oyun başlar başlamaz sahne ve bot adları görünür (eski "ilk sorunun sonucu açılınca başlar" kutusu yok); zombi katlara çıkar ("Zirvede 7, Yakalanan 4"); otomatik geçiş sayacı ("⏸ 9 sn") çalışır ve sonraki soruya kendiliğinden geçer; Zirveye Tırmanış ekibi patikada kamp kamp yürür ("Sınıfın %70'i bildi"); sihirbazda her oyunda aynı "Nasıl oynansın?" satırı.
- **Zirve sahnesi yerleşimi:** sahne sabit en-boy oranıyla sağdaki "Nasıl oynanır" kutusunun üstüne taşıyordu; genişlik artık sütuna sığıyor.
- **Bulunan hata (0048_tur_sirasi.sql, apply_migration ile uygulandı):** ikinci oyunda soru sırası "11 / 20" gösteriyor (eski turların adımları da sayılıyor); düzeltme sıra ve toplamı yalnızca etkin turdan hesaplar. PGlite testi geçti.
- Denenmeyenler: takım oyunları (Kule, Halat, Kale: botlar takım seçmiyor), ejderha, roket, arena, orman, hocayla yarış. Deneme verisi silindi.

## v0.65.4 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Kule şantiyesi (GSAP):** her takımın kendi şantiyesi: sabit boyutlu gerçek blok görselleri (en-boy oranı bozulmaz), vinç direği, işçi karakterler. Kule yükseldikçe kamera yukarı kayar, bloklar küçülmez. Yeni bloklar gökten düşüp zıplayarak oturur (toz ve ses), rüzgâr kuralı işleyince üst blok sallanıp uçar. Altta kameradan bağımsız yükseklik çubuğu ve takım etiketi. Final: kazanan kulenin tepesine bayrak, konfeti, kaybedenlerin işçileri alkışlar; başlık yeni kurala uydu ("Hedef: 18 blok").
- Sınırlar: işçiler adsız ve enerji barsız (kule verisi öğrenci bazlı değil), vinç kancası blokları taşımıyor, bloklar kendi başlarına düşüyor. Tarayıcıda 30 sahte öğrenciyle çizim denendi; düşüş animasyonu ve final gerçek akışta görülmedi.

## v0.65.3 (16 Kasım 2026)
0047_test_botu.sql (Supabase MCP ile uygulandı).
- **Gerçek ders test botu:** `scripts/bot.mjs` açık bir TEST-BOT dersine N sanal öğrenci katar (`takma_ad_al`), sorular açıldıkça rastgele gecikmeyle `cevap_ver` çağırır; başarı oranı ayarlanır. Doğru şıkkı yalnızca adı TEST-BOT ile başlayan derslerde veren `test_dogru_index` işlevi eklendi (gerçek derste hata döner). Kullanım ve temizlik: `docs/BOT.md`, `scripts/bot-temizle.sql`.
- Canlı projede 30 botla denendi: 30/30 katıldı, 1. soruya 30 cevap, %70 hedefle 20 doğru. Deneme verisi silindi. Botla her oyunun tam akışı henüz oynanmadı.

## v0.65.2 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Lazer ve tahta katmanı artık her şeyin üstünde:** oyun sahnelerinin ve kontrol çubuklarının altında kalıyordu; çizim ve lazer katmanı üste alındı.
- **Kumandada çizim denetimi:** dokunmatik yüzeyin altında kalem renkleri, silgi, geri al, temizle, "Karekodu gizle / göster" ve "Lazeri kapat" düğmeleri. Komutlar perdeye lazer kanalından gider (veritabanına yazılmaz). Gerçek telefonla denenmedi.

## v0.65.1 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Zirveye Tırmanış (bilgi merdiveninin yeni hâli, GSAP ile):** karlı dağ, zirveye kıvrılan patika, patikada kamplar (5, 10, ... bayraklı güvenli çadır). Sınıf bir tırmanış ekibi: doğru bilince patika boyunca yürüyerek bir kamp çıkar, bilemeyince çığ düşer ve ekip son güvenli kampa kayar. Yükseldikçe hava kararır, kar artar; ekip boşta nefes alır. Her sonuçta "Sınıfın %72'si bildi" etiketi. Zirvede bayrak ve konfeti. İlk 10 saniye "Nasıl oynanır" ekranı.
- **Jokerler tırmanış eşyası:** ✂ Kestirme yol (yarı yarıya), 📻 Şerpaya sor (seyirci), 🫁 Oksijen +15 sn; kullanılınca sahnede kısa bir bildirim animasyonu çıkar.
- **Geçme eşiği %50'den %60'a** çıktı (soru sayısı kadar kamp). `gsap` bağımlılığı eklendi.
- Tarayıcıda yürüme ve çığ denendi; gerçek derste ve bot ile denenmedi. Kişi başına katkı ("ipi çeken") gösterimi yok, sunucudan öğrenci bazlı veri gerekir.

## v0.65.0 (16 Kasım 2026)
Veritabanı değişikliği yok. v0.65 oyun görevinin ilk parçası.
- **Olay odaklı güncelleme:** oyun sahnesi, oturum satırı değişince (soru açıldı, sonuç açıldı, adım değişti) veriyi hemen çeker ve 0,9 saniye sonra bir kez daha çeker; 3,5 saniyelik yoklama yedek olarak 6 saniyeye indi.
- **4,5 saniyelik geçişler geri alındı:** konum geçişleri 1,4 saniye ease-out (merdiven 1,8, halat 1,5, orman 1,6). Yeni hedef gelince önceki geçiş bitmiş oluyor.
- **"İlk sorunun sonucu açılınca başlar" kutusu kalktı:** veri gelene kadar perdede oyunun başlangıç sahnesi (derse katılanların karakterleri) durur.
- **Boşta yaşam:** öğrenci, kahraman, zombi ve roket görselleri her biri kendi hızında nefes alıp sallanır (hareketi azalt ayarına uyar).
- **Akış önizlemesi:** oyun kartı adımı artık oyunun sahnesini örnek oyuncularla oynatır (kutunun içinde).
- **Metinler:** kule başlığı "Hedef: N blok", merdiven kutusu 3 jokeri doğru anlatır.
- **Otomatik geçiş:** oyunlarda sayaç 10 saniye (sonuç koreografisi bitince başlasın diye).
- Bu parça canlı derste ve bot ile denenmedi; GSAP, bot aracı, Zirveye Tırmanış, kule şantiyesi ve yeni görseller sonraki parçalarda.

## v0.64.31 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Sonraki soruya kendiliğinden geçiş:** Zapoot ve oyunlarda süre bitip sonuç açılınca 6 saniye (ilk 5 tablosu varsa 10 saniye) sonra sonraki soruya geçilir; çubukta geri sayım ve "Durdur" düğmesi var. Son sorudan sonra geçilmez, hoca "Bitir" ile podyumu açar. "⋯" menüsünde "Sonraki soruya kendiliğinden geç" anahtarı (varsayılan açık). Normal ders akışındaki sorular kendiliğinden ilerlemez.
- **İlk 5 ara tablosu** her soruda değil, 3 soruda bir (3., 6., 9. ...) gösterilir; son soruda finalin podyumu vardır, tam sıralama "Tümünü göster" ile.
- Bu sürüm canlı derste denenmedi (süreler gerçek derste ayarlanacak).

## v0.64.30 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Kule yarışı grafiği:** bloklar eskiden esneyip ince çizgilere ezilirdi; artık kule alanı sabit yükseklikte ve her blok hedef kata göre hesaplanan sabit bir dilimde durur (1 ya da 18 kat fark etmez). Takım adı etiketi koyu bir hapın içinde, zemin resminin üstünde okunur; taç kulenin tepesinde durur. 30 oyuncu ve 4 takımla tarayıcıda 1280x720 denendi.

## v0.64.29 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Oyuna girince gerçek sahne:** akıştaki oyun kartı ve oyun başladıktan sonra ilk soru açılana kadar perdede artık oyunun kendi sahnesi görünür (ejderha, oyuncular, halat, orman vb.). Kartta örnek oyuncularla (derse katılanların adlarıyla) kendi kendine oynar; başladıktan sonra gerçek katılımcılar başlangıç konumunda durur. Eskiden tek bir emoji görünüyordu. Halat, merdiven ve hocayla yarış da artık oyun sırasında kilitli sahnede.
- **Bilgi merdiveni:** rakam dizisi yerine dikey merdiven: direkler, basamaklar, altın renkli güvenli basamaklar (🛡), sınıfın tırmanıcısı ve "Nasıl oynanır?" kutusu.
- **Oyunlar sihirbazı:** her oyunda aynı "Nasıl oynansın?" satırı (Bireysel / Takım; oyunun desteklemediği seçenek soluk, takımsa takım sayısı, halat 2 takım, ejderha/merdiven/hocayla yarış "sınıf birlikte").
- **Hareket:** zombi, roket, kule, kale, halat, orman ve merdiven konum geçişleri 4,5 saniyeye ve daha yumuşak bir eğriye çıkarıldı; adım adım zıplama azaldı. Tarayıcıda gerçek derste ayarlanacak.

## v0.64.28 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 13. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-13-yeni.sql`, SQL ile uygulandı). Bahar dönemi 1-13. haftaların yeni soruları tamamlandı.
- **Bahar 13. hafta soruları:** "Dinî Çoğulculuk, Kapsayıcılık ve Dışlayıcılık" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-13.txt`.
- Eski paketler ("Hızlı Zapoot", "Ciddi Quiz", 14. hafta dahil) silinmedi; yeni paketler "(yeni, ...)" adıyla yanlarında durur.

## v0.64.27 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 12. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-12-yeni.sql`, SQL ile uygulandı).
- **Bahar 12. hafta soruları:** "Din, Bilim, Ahlak ve Sanat İlişkisi" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-12.txt`.

## v0.64.26 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 11. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-11-yeni.sql`, SQL ile uygulandı).
- **Bahar 11. hafta soruları:** "Ölüm ve Sonrası" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-11.txt`.

## v0.64.25 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 10. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-10-yeni.sql`, SQL ile uygulandı).
- **Bahar 10. hafta soruları:** "Ateizm" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-10.txt`.

## v0.64.24 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 9. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-09-yeni.sql`, SQL ile uygulandı).
- **Bahar 9. hafta soruları:** "Tanrı Tasavvurları" (deizm, panteizm, pan-enteizm) sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-09.txt`.

## v0.64.23 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 8. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-08-yeni.sql`, SQL ile uygulandı).
- **Bahar 8. hafta soruları:** "Kötülük Problemi ve İnsan Hürriyeti" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-08.txt`.

## v0.64.22 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 7. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-07-yeni.sql`, SQL ile uygulandı).
- **Bahar 7. hafta soruları:** "Konatif, Eskatolojik ve Analitik Tahliller" (din dili) sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-07.txt`.

## v0.64.21 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 6. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-06-yeni.sql`, SQL ile uygulandı).
- **Bahar 6. hafta soruları:** "Doğrulamacı ve Yanlışlamacı Tahliller" (Tanrı'nın sıfatları, din dili) sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-06.txt`.

## v0.64.20 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 5. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-05-yeni.sql`, SQL ile uygulandı).
- **Bahar 5. hafta soruları:** "Dinî Tecrübe ve Ahlak Delilleri" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-05.txt`.

## v0.64.19 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 4. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-04-yeni.sql`, SQL ile uygulandı).
- **Bahar 4. hafta soruları:** "Nizam ve Gaye Delili" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-04.txt`.

## v0.64.18 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 3. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-03-yeni.sql`, SQL ile uygulandı).
- **Bahar 3. hafta soruları:** "Tanrı'nın Varlığı ile İlgili Deliller" (ontolojik ve kozmolojik delil) sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-03.txt`.

## v0.64.17 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 2. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-02-yeni.sql`, SQL ile uygulandı).
- **Bahar 2. hafta soruları:** "Akıl ve İnanç İlişkisi" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-02.txt`.

## v0.64.16 (16 Kasım 2026)
Şema değişikliği yok. Bahar dönemi (Din Felsefesi 2) 1. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-2-hafta-01-yeni.sql`, SQL ile uygulandı).
- **Bahar 1. hafta soruları:** "Din Felsefesi ve İlgili Alanlar" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti. Kaynak: `docs/soru-onerileri/yeni/bahar-01.txt`.

## v0.64.15 (16 Kasım 2026)
Şema değişikliği yok. 13 ve 14. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-1-hafta-13-14-yeni.sql`, SQL ile uygulandı). Din Felsefesi I'in 14 haftası tamamlandı.
- **13-14. hafta soruları:** "Din ile Felsefenin Diğer Münasebetleri" sunumundan gayeler, ortak sorular, ayrılan yönler, meşruiyet (13. hafta) ile Kindi, Farabi, İbn Rüşd ve karşı çıkanlar (14. hafta); Zapoot 20+20, Quiz 15+15; denetimden 0 hata ile geçti.

## v0.64.14 (16 Kasım 2026)
Şema değişikliği yok. 11 ve 12. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-1-hafta-11-12-yeni.sql`, SQL ile uygulandı).
- **11-12. hafta soruları:** "Bilgi Meselesi" sunumundan kavramlar, bilgi teorileri ve bilginin kaynakları (11. hafta) ile bilginin değeri (12. hafta); Zapoot 20+20, Quiz 15+15; denetimden 0 hata ile geçti.

## v0.64.13 (16 Kasım 2026)
Şema değişikliği yok. 9 ve 10. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-1-hafta-9-10-yeni.sql`, SQL ile uygulandı).
- **9-10. hafta soruları:** "Değer Meselesi" sunumundan ahlâk (9. hafta) ve estetik ile din-sanat (10. hafta); Zapoot 20+20, Quiz 15+15, denetimden 0 hata ile geçti. Eski bankada birebir aynı metni olan iki soru, metni değiştirilerek eklendi.

## v0.64.12 (16 Kasım 2026)
Şema değişikliği yok. 8. hafta yeni soruları eklendi (`supabase/data/din-felsefesi-1-hafta-8-yeni.sql`, SQL ile uygulandı).
- **8. hafta soruları:** "Ruhun Varlığı Meselesi" sunumundan Zapoot 20, Quiz 15; denetimden 0 hata ile geçti.

## v0.64.11 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Akışkan hareket:** oyunlarda adımlar "tak tak" sıçramak yerine iki soru arasını dolduracak biçimde akar. Orman'da karakterler patikanın eğrilerini izleyerek kare kare yürür (yürüme sallanmasıyla); zombi, roket, kule ve kale geçişleri 1 sn yerine yaklaşık 3 sn ve yumuşak başlayıp biten eğriyle sürer; halat kayması ve kale askerlerinin yürüyüşü uzatıldı. Ortak yardımcı: `src/lib/akiskan.ts`.

## v0.64.10 (16 Kasım 2026)
Şema değişikliği yok. 6 ve 7. hafta yeni soruları eklendi (SQL ile uygulandı: `supabase/data/din-felsefesi-1-hafta-6-7-yeni.sql`).
- **6-7. hafta soruları:** "Âlem ve Felsefe" sunumundan Zapoot 20+20, Quiz 15+15; `soru-kontrol.py --yeni` denetiminden 0 hata ile geçti.

## v0.64.9 (16 Kasım 2026)
Şema değişikliği yok. 3, 4 ve 5. hafta yeni soruları `supabase/data/din-felsefesi-1-hafta-*-yeni.sql` ile eklendi (SQL ile uygulandı).
- **4-5. hafta soruları:** "Tanrı ve Felsefe" sunumundan Zapoot 20+20, Quiz 15+15; `soru-kontrol.py --yeni` denetiminden 0 hata ile geçti. 3. hafta (35 soru) veritabanına eklendi.

## v0.64.8 (16 Kasım 2026)
Veritabanı değişikliği yok (3. hafta soruları onay bekler).
- **3. hafta soru taslağı:** Zapoot 20 + Quiz 15, kaynak 1-3. hafta sunumunun son bölümü ve Din-Felsefe Münasebeti kitabı (kavramlar, gayeler, sorular, realitelere yöneliş). `docs/soru-onerileri/yeni/h03.txt`, döküm `h03-dokum.md`; `soru-kontrol.py --yeni` denetiminden 0 hata, 0 uyarı ile geçti.

## v0.64.7 (16 Kasım 2026)
Şema değişikliği yok. 1. ve 2. hafta yeni soruları kullanıcı onayıyla `supabase/data/din-felsefesi-1-hafta-1-2-yeni.sql` ile eklendi (SQL ile uygulandı).
- **Soru deposu (3):** eski 560 soruluk dosya uygulanmadı, uyarı notu eklendi. 1. ve 2. hafta Zapoot (20+20) ve Quiz (15+15) soruları yeniden yazıldı: `docs/soru-onerileri/yeni/h01-h02.txt`, okunaklı döküm `docs/soru-onerileri/yeni/h01-h02-dokum.md`. Ayrı paketler olarak eklendi ("N. hafta: Zapoot (yeni, 20 soru)" ve "N. hafta: Quiz (yeni, 15 soru)"); eski paketlere dokunulmadı, istenirse eskileri Soru bankasından silinebilir.
- `scripts/soru-kontrol.py --yeni`: soru sayısı, doğru şık konumu dengesi, doğru şıkkın en uzun/en kısa oranı, mutlak ya da ele veren çeldirici, boşluk doldurma kalıbı, slayt cümlesini kopyalama (`--slayt`) ve tekrar denetimi; `--yaz` okunaklı döküm üretir.

## v0.64.6 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Hocayla yarış büyük sahne ve final (2e):** iki rakip, büyük skor, sonuç açılınca yumruk animasyonu; yarış bitince "Sınıf hocayı yendi!" / "Hoca bu sefer kazandı" / "Berabere" ve sınıfa en çok katkı veren 5 öğrenci. Perdedeki küçük skor kutusuna ⛶ düğmesi eklendi. Daha önce final ekranı yalnızca provada taslak olarak vardı, gerçek bileşende yoktu; şimdi ikisi aynı bileşeni kullanır. Provada 30 ve 80 oyuncuyla denendi.

## v0.64.5 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Kale haritası görünümü (2d):** toprak dokulu üç halka (çim, toprak, kaya), her dolu hücrede takım renginde çadır, dalgalanan bayrak ve asker, hücre sahibinin adı; ortada hendekli, surlu, dört kuleli ayrıntılı kale (kuşatan takımın bayrağı çekilir). Durum paneli küçüldü, harita genişledi. Kale görseli dosyası olmadığı için kale SVG ile çizildi.
- **Oyun provası telefonda:** denetim çubuğu telefonda kapalı başlar (sağ altta küçük düğme), açılınca ekranın en çok %38'ini kaplar ve kaydırılır; sahne her zaman görünür kalır.

## v0.64.4 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Orman'dan eve dönüş yeniden çizildi (2b):** katmanlı gece ormanı (ay, yıldız, üç derinlikte çam, sis, dere ve köprü, toprak patika, pencereleri yanan ev); karakterler öteki oyunlardaki öğrenci çizimleri; aynı adımdaki oyuncular patikanın iki yanına yelpaze gibi açılır, 4'ten fazlası "+N" rozetinde toplanır; yakalanan öğrenci kurt atlayınca sarsılıp sağ alttaki "Kurdun yakaladıkları" alanına çekilir; eve varanlar evin önünde toplanır; her karakterin tepesinde enerji barı. 30 ve 80 oyuncuyla provada denendi.

## v0.64.3 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Enerji barı karakterin tepesinde (2a):** zombi, roket, ejderha ve arenada her karakterin üstünde ince enerji barı; sonuç açılınca +1/−1 ve seri 🔥'u karakterin üstünden çıkar. 40+ oyuncuda bar incelir ama kaybolmaz. Eski ayrı "⚡ Enerji" listesi kaldırıldı. (Halat v0.64.1'de, orman bir sonraki sürümde.)
- 80 oyuncuda ejderha ve arena karakterleri kaydırmasız tek ekrana sığar (boyut ve boşluk küçüldü, arenada kalpler sayıya döner).

## v0.64.2 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Bankadan tek tek soru seçimi:** Zapoot/Oyun sihirbazında, hoca panelindeki "Yeni quiz" formunda ve sahnedeki quiz seçicide "✋ Soruları tek tek seç" eklendi: paket paket listelenir, aramayla bulunur, işaretlenen sorular (bankadaki sırasıyla) kullanılır. Elle seçim yapılmazsa eski otomatik çekim aynen sürer.

## v0.64.1 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Halat çekme tam ekran sahne (2c):** perdede yalnızca halat ve iki takım; her öğrenci adı ve enerji barıyla halatın üstünde. Cevap beklenirken karakterler zorlanır, halat titrer; sonuç açılınca halat yay gibi kayar, toz kalkar, yanlış yapan öne tökezler, kaybeden takım çamura düşer. +1/−1 ve 🔥 karakterin üstünden çıkar. Soru perdede görünmez. Prova 30 ve 80 oyuncuyla ve final ekranıyla denendi.

## v0.64.0 (16 Kasım 2026)
- **Slayt başlıkları (1a):** PDF'ten gelen "preencoded.png", "image.png", "Resim 3" gibi görsel adı satırları ayıklanır; başlık ilk anlamlı satırdır, yoksa "Slayt N". Akış düzenleyici, perde, telefon metni, ekran görüntüsü kartı ve önizlemeler aynı temizleyiciyi kullanır. Var olan sunumlar tek seferlik SQL ile düzeltildi (28 sunum, 333 sayfa).
- **Zombi kaçışı kuralı (1b):** oyun sonunda sınıfın %60'ı yakalanmadan kalırsa sınıf kurtulur; perdedeki bütün yazılar ve ilerleme çubuğu bu kurala uydu.
- **Takım sayısı 10'a çıktı (1c, 0046_takim_on.sql, SQL ile uygulandı):** 10 renk, sihirbaz ve takım ayarında 2-10 seçeneği, lobi ve kale haritası 10 takımla.
- **Prova çubuğu (1d):** "▾ Küçült" ile tek tıkla küçük bir düğmeye iner, sahne tamamen görünür.

## v0.63.0 (16 Kasım 2026)
- **Ekran görüntüsü düğmesi hocanın elinde (0045_ekran_goruntusu_kumanda_notu.sql, SQL ile uygulandı):** perdedeki "⋯" menüsünde "Ekran görüntüsü: açık/kapalı"; kapalıyken öğrenci telefonunda düğme görünmez (varsayılan açık).
- **Kumandadan hızlı not:** telefon kumandasının Ders sekmesinde "Hızlı not" kutusu; not şubenin not defterine yeni kart olarak eklenir (kumanda anahtarıyla, hoca girişi gerekmeden; `kumanda_not_ekle`).
- Prompt'tan açıkta kalan madde kalmadı.

## v0.62.1 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Kale kuşatması animasyonları:** her soruda yeni alınan hücreye asker evinden koşar, bayrak diker; ele geçirmede 💥 çarpışma; mancınık taşları 🪨 kaleye düşer. Tarayıcıda çalıştığı görüldü.
- **Hocayla yarış:** skor sayıları sonuç açılınca döner, hoca ya da sınıf puan alınca 🥊 darbesi vurur. (Boks animasyonu tarayıcıda denenmedi.)
- Prompt'taki iş listesi bununla tamamlandı; açık kalanlar: enerji ve hızlı bonus gerçek derste ayarlanacak, kumandadan not yazma, hoca ayarından ekran görüntüsü düğmesini kapatma.

## v0.62.0 (16 Kasım 2026)
- **Hızlı doğru ve "cevap verdi" (0044_hizli_cevap.sql, SQL ile uygulandı):** `zombi_goster` her oyuncu için `hizli` (doğru ve sürenin ilk üçte birinde cevaplandı) ve `cevapladi` (açık soruda cevap verdi, doğruluğu sızdırmaz) alanlarını da döndürür; eski alanlar aynen durur.
- **Roket:** hızlı doğru +1 ek itki (soru başına en çok 1).
- **Enerji:** hızlı doğru +5 ek enerji; enerji şeridinde cevap veren oyuncunun karakteri parlar ve ✋ rozeti çıkar (doğruluk sızmaz). Birim testli.

## v0.61.2 (16 Kasım 2026)
Veritabanı değişikliği yok.
- **Enerji barı büyük oyun sahnelerinde:** zombi, roket, ejderha, arena ve orman sahnesi açıkken sol altta "⚡ Enerji" düğmesi; açılınca her oyuncunun 0-100 enerji barı (düşük enerjili soluk ve kırmızımsı, sonuç açılınca +1/−1 ve 🔥) görünür. Sahnelerin kendi düzenine dokunulmaz.
- Henüz yok: "cevap verdi" hareketi ve hızlı doğruya itki/enerji bonusu (sunucudan cevap süresi ve soru başına kimin cevapladığı bilgisi gerekir).

## v0.61.1 (15 Kasım 2026)
- **Kumandadan Orman:** telefon kumandasındaki oyun listesinde "Orman'dan eve dönüş" seçilip başlatılabilir (0043_kumanda_orman.sql, SQL ile uygulandı; yalnızca kumanda isteğinin mod listesi genişledi).

## v0.61.0 (15 Kasım 2026)
- **Bilgi merdiveni jokerleri (0042_soru_jokerleri.sql, SQL ile uygulandı):** hoca açık soruda, perdeden ya da kumandadan, turda birer kez kullanır: **✂ Yarı yarıya** (telefonlarda 2 yanlış şık silinir, doğru şık asla), **👥 Seyirci** (ilk 10 saniyedeki cevapların şık dağılımı perdede çubuk grafik), **⏱ +15 sn** (soru başlangıcı 15 saniye ileri alınır; telefon, perde ve cevap kabulü aynı süreyi kullanır). `ozel.durum` telefonlara `elenen` alanını verir.
- Not: mevcut "kurtarma" jokeri (yanlışta basamağı koruma) olduğu gibi duruyor.

## v0.60.0 (15 Kasım 2026)
Veritabanı değişikliği yok.
- **Orman'dan eve dönüş (yeni oyun):** Oyunlar sihirbazında bireysel oyun olarak seçilir. Sol alttan sağ üstteki eve kıvrılan patika (köprü, dere, ağaçlar); her öğrenci adıyla patikada yürür, her doğru 1 adım, yanlış ya da cevapsız 1 kalp götürür (3 kalp). Kalbi biten kurda yakalanır (pati izi ve toz bulutu, korkutucu görüntü yok); üst üste 3 doğru fener bulup kalp kazandırır; kalbi 1'e düşen olunca çalıların arasında kurt gözleri parlar; sorular ilerledikçe gökyüzü kararır. Eve varanlar evin yanında toplanır, ev ışıklarını yakar; final podyumu varış sırasına göredir. Oyun provasında da var. Çizim tarayıcıda denendi.
- Kale kuşatması açıklaması hücre haritası kuralına göre güncellendi.
- Sınır: telefon kumandasındaki "oyun başlat" listesi henüz Orman'ı içermiyor (kumanda isteği veritabanında oyun adlarını denetliyor, yeni migration gerekir); perdeden başlatılır.

## v0.59.1 (15 Kasım 2026)
Veritabanı değişikliği yok.
- **Telefonda final ekranı:** perdede final açılınca öğrencinin telefonunda kendi sırası, puanı, doğru sayısı ve en iyi serisi görünür (herkese açık Broadcast kanalı, HTTP ile; telefon sonucunu `benim_sonucum` RPC'siyle kendisi çeker). Perdede final kapanınca telefonda da kapanır.
- **Kumandadan emoji tepkileri:** kumandanın Ayarlar sekmesinde "Emoji tepkileri: Aç / Kapat"; perde bu komutu her zaman dinler, kapalıyken gelen emojiler yok sayılır.

## v0.59.0 (15 Kasım 2026)
- **Lobi:** bireysel modda yoklamadan gelen katılımcıların adları balonlarda görünür (adı henüz görünmeyen bağlı telefonlar silik balon olarak kalır).
- **Oyun provası** artık kale, halat, merdiven ve hocayla yarışı da içerir (kule yeni blok kuralıyla); 5/30/80 oyuncu ve %30/60/90 başarı seçenekleri bunlarda da çalışır.
- **Roket finali:** bitişe varanlar uzaya fırlar, podyumdakiler gezegenlere iner, "Tümünü göster" tam sıralamayı açar. Motor arızalı roketin yanında 💨 görünür.
- **Kale kuşatması hücre haritası (0041_takim_oyuncu_sonuclari.sql, SQL ile uygulandı):** ortada kale, 3 halkada 12'şer hücre; her öğrenci 2 doğruda 1 hücre alır (önce boş, dıştan içe, kendi toprağına komşu), boş komşu kalmayınca rakip hücresi ele geçirilir (sahibi o soruda doğru bildiyse alınamaz). İç halkayı tamamen tutan kaleyi kuşatır; soru bitince iç halkada en çok hücresi olan kazanır. Kurallar birim testli, harita tarayıcıda çizildi.
- Henüz yok: kale hücresine asker koşusu ve mancınık animasyonu.

## v0.58.2 (15 Kasım 2026)
- **Kumandadan soru sayısı (0040_kumanda_soru_sayisi.sql, SQL ile uygulandı):** telefondan Zapoot ya da quiz başlatırken "Kaç soru?" seçilir (10/20/30/40, varsayılan 20); perde pakette bu kadar soruyu karışık çeker, quiz süresi soru başına 1 dakika önerilir.
- Mevcut bütün Zapoot sorularının süresi 20 saniyeye çekildi (veri güncellemesi; soru bazında değiştirilebilir).

## v0.58.1 (15 Kasım 2026)
Geri bildirim düzeltmeleri ve soru deposu.
- **Soru sayısı sorulur:** Zapoot, Oyunlar ve Quiz başlarken kaç soru oynanacağı seçilir (varsayılan 20; 10/20/30/40/hepsi). Seçilen paketlerden karışık çekilir, ama oynanma sırası paketin özgün sırasıdır; her turda havuzdan farklı sorular gelir, son iki turda sorulanlar sona kalır. Quizde de soru sayısı seçilir; süre soru başına 1 dakika olarak önerilir (değiştirilebilir).
- **Akıştaki oyun kartı (merdiven, halat vb.):** "Oyunu başlat" artık paket ve soru sayısı seçtirip lobiyi açar, sorular oyunla birlikte gelir (eskiden yalnızca modu açıyor, sorulara geçmiyordu).
- **Hoca karakteri** adres çubuğunun üstünü kapatmıyor: sağ altta yukarı alındı, kalpler oraya uçuyor.
- **Soru deposu:** Din Felsefesi I'in 14 haftalık her Zapoot ve Quiz paketine 20'şer yeni soru (toplam 560) hazırlandı: `supabase/data/din-felsefesi-1-ek-sorular.sql` (aynı soru metni varsa atlar). Her soruda konu, zorluk (yaklaşık %40 kolay, %40 orta, %20 zor; Bloom düzeyi ve metin uzunluğuna göre atanmıştır) ve Bloom etiketi var. Zapoot soruları 20, quiz soruları 60 saniye. ZOMR dosyaları `docs/soru-onerileri/zomr/`, kaynak taslaklar `docs/soru-onerileri/kaynak/`, denetim `scripts/soru-kontrol.py`.

## v0.58.0 (15 Kasım 2026)
Faz 8 (kısmi): soru deposu hazırlığı. Veritabanına soru EKLENMEDİ.
- **Soru dosyası hazırlandı, onay bekliyor:** `docs/soru-onerileri/din-felsefesi-1-ek-zapoot-sorulari.txt` (ZOMR biçimi). Din Felsefesi I içindeki 14 haftanın her Zapoot paketi için 6-7 yeni soru (toplam 86), kaynak olarak yalnızca o haftanın slayt metinleri; her soruda `#KONU`, `#ZORLUK` (kolay/orta/zor), `#BLOOM` ve `#PAKET` etiketi var. Paket adları mevcut paketlerle aynı olduğundan içe aktarılınca onlara eklenir (adlardaki "20 kısa soru" ifadesi bu durumda eski sayıyı gösterir).
- **Soru seçim ekranı:** Zapoot ve Oyunlar sihirbazında "Karışık / Kolaydan zora" seçeneği (zorluk etiketine göre; etiketsiz sorular ortada kalır).

## v0.57.0 (15 Kasım 2026)
Faz 7: öğrenci ekran görüntüsü ve perde notu. Veritabanı değişikliği yok.
- **📸 Ekran görüntüsü (telefon):** slayt ekranında düğme; kart tamamen telefonda bir canvas üzerinde çizilir (ders adı, hafta, slayt numarası, slaytın bütün metni, telefon modunda zaten inmiş görsel), metin uzadıkça kart aşağı uzar, hiçbir satır kesilmez. Sunucuya hiçbir istek gitmez. Paylaşım menüsü (Web Share) destekleniyorsa o açılır, yoksa PNG iner; dosya adı `DersAdi_Hafta3_Slayt12.png`. Satır bölme birim testli.
- **📓 Not (perde):** araç çubuğunda düğme; yazdıkça şubenin not defterine yeni bir kart olarak kendiliğinden kaydedilir (tarih, ders ve hafta başlığıyla). "Perdeyi karart" seçeneği projeksiyonu karartır, not kutusu görünür kalır; telefonlardaki ders görüntüsü değişmez.
- Yapılmayanlar: hoca ders ayarından ekran görüntüsü düğmesini kapatma; kumandadan not yazma (kumanda hoca girişi olmadan anahtarla çalışıyor, not tablosu hoca oturumu istiyor); projeksiyon modunda slayt görselini bu düğme için indirme (veri tasarrufu kararına uyularak yalnızca metin kartı çiziliyor).

## v0.56.0 (15 Kasım 2026)
Faz 6: tahta, lazer ve kalem. Veritabanı değişikliği yok.
- **🖍️ Tahta:** perdede boş kara ya da beyaz tahta; kalem renkleri (beyaz, sarı, kırmızı, mavi, yeşil), 3 kalınlık, silgi, geri al, temizle. Fare, dokunmatik ve kalem (pointer events). Tarayıcıda çizim denendi.
- **🔴 Lazer** (düğme ya da `L` tuşu): slaytın üstünde kırmızı parlayan nokta; basılı tutunca seçili kalemle çizer. Çizimler slayta bağlıdır (slayt değişip geri gelince görünür), ders bitince silinir; veritabanına yazılmaz, bellekte ve sekmenin sessionStorage'ında durur.
- **Kumanda:** telefon kumandasının Ders sekmesinde dokunmatik yüzey; parmak hareketi perdedeki lazeri oynatır, basılı tutunca çizer (Broadcast, HTTP ile, saniyede en çok 20 mesaj). Kullanılınca perdede lazer kendiliğinden açılır.
- Bilinen sınır: lazer kanalı oturum numarasıyla adlandırılır, kumanda anahtarı denetlenmez (kanalı bilen biri lazer oynatabilir; veri sızmaz). Çizim tüm ekrana normalleştirilir, perde farklı boyuta gelirse konumlar orantılı kalır.

## v0.55.0 (15 Kasım 2026)
Faz 5: emoji tepkileri. Veritabanı değişikliği yok.
- Öğrenci telefonunda ders sırasında 👍 😂 😮 🤔 👏 ❤️ şeridi (soru açıkken görünmez). 3 saniyede en çok 1 emoji (telefonda ve perdede ayrı ayrı uygulanır).
- Emojiler Realtime Broadcast ile HTTP üzerinden gönderilir (öğrenci kanala abone olmaz, mesaj öğrencilere yayılmaz); kanalı yalnızca perde dinler, veritabanına bir şey yazılmaz. Canlı projede HTTP gönderimi denendi (202).
- Perdede emojiler alttan yukarı kıvrımlı yolda yükselip solar; aynı anda en çok 25 uçar, fazlası "×N" olarak birleşir. ❤️ sağ alttaki hoca karakterine uçar; hoca gülümser, 4 saniyede 3 kalp gelirse zıplar.
- Perde "⋯" menüsünde "Emoji tepkilerini kapat/aç" anahtarı; quiz paneli açıkken, lobide ve finalde kendiliğinden kapalı.
- Yapılmayan: kumandadan (telefondan) kapatma anahtarı; telefon şeridi tepkilerin kapalı olduğunu bilmez, kapalıyken gönderilenler perdede yok sayılır.

## v0.54.1 (15 Kasım 2026)
Faz 4'ün takım ve yarış kuralları.
- **0039_takim_soru_ozeti.sql (SQL ile uygulandı):** perdedeki turun her sorusu için takım başına doğru ve yanlış sayısı (halat ve kule için).
- **Halat:** konum P (−100..+100), her soruda ΔP = 35 × (G₂ − G₁), G = (doğru − 0,5 yanlış − 0,25 cevapsız) / üye; |P| ≥ 100 kazanır, sorular bitince halatı tutan kazanır. %80'e karşı %50 bilen 6-7 soruda kazanır (testli).
- **Kule:** her soruda doğru oranına göre 0-3 blok (%0-24: 0, %25-49: 1, %50-74: 2, %75+: 3), takımın yarısından fazlası bilmezse rüzgâr üst bloğu düşürür, hedef soru × 1,5 blok.
- **Roket:** bitiş soru × 0,7 doğru; yanlıştan sonraki ilk soruda motor arızası (ilerlemez, geri gitmez).
- **Hocayla yarış:** hoca cevap vermediği soruyu kaybeder; sınıf puanı için doğru oranı en az %60.
- Oyun açıklama metinleri yeni kurallara uyduruldu.
- Yapılmayanlar: kale hücre haritası, orman sahnesi ve oyun listesine eklenmesi, roket finali ve hızlı doğru itkisi, hocayla yarış animasyonları, merdiven kartının kendi soru seti ve jokerleri.

## v0.54.0 (15 Kasım 2026)
Faz 4 (kısmi): oyun kuralları ve sayısal hedefler. Veritabanı değişikliği yok.
- **Zombi kaçışı:** zirve = soru × %40 (3-12); öğrenci her 2 doğruda 1 kat çıkar, üst üste 3 yanlışta 1 kat kayar; zombiler zeminin 2 kat altından başlar, her 3 soruda 1 kat çıkar. Testle doğrulandı: 15, 20 ve 30 soruda %40 bilen yakalanır, %60 bilen kurtulur, %80 bilen zirveye çıkar. Not: istekteki "yarıdan sonra 2 soruda 1 kat" bu hedefleri bozuyordu (20 soruda %60 bilen de yakalanıyordu), bu yüzden hız sabit 3 soruda 1 kat tutuldu.
- **Son kalan arenası:** can soru sayısına bağlı (soru × %40, en az 2; 10 soruda 4 yanlışla elenilir). Herkes aynı soruda elenirse kimse diriltilmez, "Arenada kimse kalamadı" ve "Son düşen" yazar, kazanan ilan edilmez. Doğru oranı %50'nin altındaki oyuncu ayakta kalsa da kazanan sayılmaz.
- **Orman'dan eve dönüş:** kural kütüphanesi ve testleri (patika = soru × %0,6, 3 kalp, 3'lü seride fener, kurt, kararan gökyüzü). Sahne ve oyun listesine eklenmesi henüz yok.
- Yapılmayanlar: halat çekme yeni formülü, kule blok kuralı, kale hücre haritası, roket bitiş ve final, hocayla yarış animasyonları, merdiven kartının kendi soru seti ve jokerleri. Bunların çoğu takım başına soru bazında sayım gerektiriyor (yeni bir RPC).

## v0.53.0 (15 Kasım 2026)
Faz 3: ortak oyun motoru (kısmi). Veritabanı değişikliği yok.
- **`oyunMotoru.ts`:** enerji kuralları (başlangıç 50; doğru +15, yanlış −15, cevapsız −10, her 3'lü doğru seride +10; 0-100), kalabalık ayarı (karakter ölçeği küçülür, adlar ilk ada iner, 40'ın üstünde yalnızca lider ve son durumdakilerde ad görünür), prova oyuncu üretici. Birim testli.
- **Enerji şeridi:** grafik oyun dışındaki Zapoot turlarında (takım, hocayla yarış, bireysel vb.) perdenin sol altında her oyuncunun enerji barı; düşük enerjili soluk ve kırmızımsı, sonuç açılınca "+1" ya da "−1" yükselir, seri yapanda 🔥.
- **Prova:** 5, 30 ve 80 sahte oyuncu, %30, %60 ve %90 başarı oranı seçilebilir.
- Henüz yapılmayanlar: enerji barının grafik oyun sahnelerinin içine taşınması, "cevap verdi" hareketi (cevap veren karakter, doğruluk sızdırmadan) ve "hızlı doğruya +5" (sunucudan süre bilgisi gerekir), halat/orman/kale provaları (Faz 4 ile).

## v0.52.0 (15 Kasım 2026)
Faz 2: Zapoot, Oyunlar ve Quiz ayrıldı; lobi; puanlama; final töreni.
- **Araç çubuğu:** 🎮 Zapoot, 🕹️ Oyunlar, 📝 Quiz ayrı düğmeler. Zapoot sihirbazı: bireysel/takım (2-6 takım), paket(ler), soru sayısı. Oyunlar sihirbazı: oyun kartları (kısa kural, bireysel/takım etiketi), paket(ler), soru sayısı ya da süre (süre dolunca o anki soru bitince final açılır).
- **Soru seçimi:** birden çok paket işaretlenebilir; istenen sayı paketlere orantılı dağıtılır, karışık çekilir, aynı turda tekrar olmaz, son iki turda sorulmamış sorular önce gelir (`soruSec.ts`, birim testli).
- **Lobi:** başlatınca perdede lobi; takım modunda sütun sütun canlı adlar, "Takımları dengele" ve "Rastgele dağıt", ardından 3-2-1 ve oyunun kısa kuralı; ilk soru ancak "Başlat"tan sonra açılır.
- **Puanlama (0038_puan_turu_lobi.sql, SQL ile uygulandı):** puan tablosu ve öğrencinin sırası perdedeki oyun turuna göre hesaplanır; 3'lü doğru seride +100, 5'li seride toplam +300 bonus. Doğru cevap 500-1000 (hıza bağlı) zaten böyleydi.
- **Final:** 🏁 Bitir ile 3. sonra 2. sonra 1. podyuma çıkar (ses, konfeti), takım modunda önce kazanan takım, "Tümünü göster" tam sıralama.
- Bilinen eksikler: takım üst sınırı 6 (veritabanı kısıtı), her sorudan sonra "ilk 5" ara tablosu ve öğrenci telefonunda final ekranı sonraki sürüme kaldı.

## v0.51.0 (15 Kasım 2026)
Faz 1: hatalar ve hızlı düzeltmeler (tamamlandı).
- Oyun turu (0036, v0.50.2) ile takım, zombi, hocayla yarış ve merdiven sayımları yalnızca perdedeki turu sayar; tekrar oynanan paket temiz başlar.
- **Fikir silme (0037_katki_sil_hoca_yaris.sql, SQL ile uygulandı):** öğrenci beyin fırtınasında gönderdiği fikri, toplama açıkken ✕ ile silebilir; yalnızca kendi cihazının fikri silinir, hakkı geri gelir.
- **Hocayla yarış skoru:** hocanın cevabı verilmiş ve geçilmiş her soru sayılır; sınıfın hiç cevap vermediği soruda da skor işler. Kök neden: sınıf cevabı yoksa soru hiç sayılmıyordu.
- Kumandada "Derse dön" zaten vardı; "Bitir" podyumu Faz 2'de.

## v0.50.2 (15 Kasım 2026)
Faz 1 (v0.51.0) hazırlığı: oyun turu.
- **Oyun turu (0036_oyun_turlari.sql, SQL ile uygulandı):** Zapoot her başlatıldığında yeni bir tur açılır, tur kendi adım satırlarını taşır. İkinci oyun öncekinin cevaplarını, takım puanlarını ve zombi sonuçlarını devralmaz; takım, zombi, hocayla yarış ve merdiven sayımları yalnızca perdedeki turu sayar. "Derse dön" turu kapatır. Eski kayıtlar etkilenmez.

## v0.50.1 (15 Kasım 2026)
Faz 1'in veritabanı gerektirmeyen bölümü (v0.51.0'a hazırlık).
- **Perde yerleşim haritası:** el kaldırma ve soru zarfları sağ sütunda alt alta (en çok 5 el, 4 soru, fazlası "+N daha"); sıkıldım göstergesi sol alta, oyun kontrol çubuğu alt ortaya, ders kodu sağ alta taşındı; birbirinin üstüne binmez.
- **Herkes cevaplayınca geç:** derse bağlı telefon sayısı (Realtime presence; veritabanına yazılmaz) kadar cevap gelince soru 1,5 saniye sonra kapanır ve sonuç açılır. "⋯ > Herkes cevaplayınca geç" anahtarı, varsayılan açık.
- **Öğrenci geri dönüşü:** ders kodu telefonda sağ altta küçük rozet olarak görünür; sayfa yenilenince ya da bağlantı kopup gelince son 12 saatte katıldığı açık derse kod sorulmadan dönülür.
- **Beyin fırtınası ve oylama kayıtları** artık oturum kimliğiyle tutulur (başka hafta ya da şubede eski fikirler ve "hakkın doldu" durumu gelmez); eski kayıtlar bir kez temizlenir.
- **Görsel kaydetme adı:** slayt görseli "DersAdi_Hafta3_Slayt12.png" biçiminde adlandırılır (Görseli kaydet bağlantısı). "preencoded.png" adı depoda geçmiyor; tarayıcının blob görsele verdiği ad olduğu için görsel artık adlandırılmış bağlantıyla kaydedilir.

## v0.50.0 (15 Kasım 2026)
Öğrenci ekranları zapedu2 tasarımına birebir taşındı. Veritabanı değişikliği yok.
- **Stil sistemi:** zapedu2'deki renk adları (`ze-pink`, `ze-cyan`...) ve bileşenler (`glass-panel`, `btn-primary`, `btn-secondary`, `btn-danger`, `pressable`, `animate-pop`, `animate-breathe`) `index.css` içine alındı.
- **Derse katıl:** ZE logo, büyük "Derse katıl" başlığı, "6 haneli ders kodu" kartı (sarı geniş aralıklı kod), kırmızı "Bu kod tutmadı." bandı. **Yoklama formu:** "Canlı yoklama" kartı, "Öğrenci numaranı gir", "✓ Yoklamamı ver".
- **Soru cevaplama:** başlıkta geri sayım halkası (son 5 sn kırmızı) ve "Soru 3 / 5" etiketi; şıklar renkli harf/şekil rozetli dokunma kartları; cevap alınınca "Cevabın alındı" mor bandı; sonuçta puan şeridi (yeşil/kırmızı), şık başına yüzde çubukları, "İlk 5 sıralama" ve "(Sen)" vurgusu.
- **Etkinlikler:** kelime bulutu, beyin fırtınası, açık uçlu soru ve şeytanın avukatı formları aynı cam kart düzenine geçti (fikir hakkı sayacı, kalan süre, gönderdiğin fikirler listesi, yeşil/pembe taraf düğmeleri).
- **Quiz bandı** gradyanlı, **ders bitti ekranı** konfeti, karne ve devam serisi kartlarıyla.

## v0.49.0 (15 Kasım 2026)
Oyunlarda akan sahneler (sinema motoru). Veritabanı değişikliği yok.
- **Yeni sinema motoru** (`Sinema.ts`): ekranın üstünde yay çizerek uçan nesneler (iz bırakır), patlamalar, yüzen sayılar, sarsılma, devrilme. Her yeni soruda bir sahne baştan sona oynar.
- **Ejderha savaşı:** doğru bilen kahramanlar silahlarıyla ejderhaya koşup vurur (patlama, sarsılma), "−7" hasar yazısı çıkar, kahramanlar yerine döner; ejderha kükrer ve **ağzından ateş topları fırlatır**; ateş topları yanlış bilen kahramanın üstüne yay çizerek gider, patlar, kahraman geriye devrilir ve kalkar ("−1 ❤"); canı bitenler yerde kalır.
- **Roket yarışı:** doğru bilenler turbo patlamasıyla fırlar; yanlış bilenlerin üstüne gökten ateş izli meteor düşer, roket sarsılır.
- **Son kalan arenası:** doğru bilenler zıplar; yanlış bilenin üstüne dev çekiç düşer, devrilir; canı biten arenadan lavın içine fırlatılır.
- **Zombi kaçışı:** yakalanan oyuncunun üstüne sürüden zombiler atlar (yakalama patlaması); zirveye çıkanlar parıltıyla kutlanır.
- **Kale kuşatması:** ilerleyen her takım karşı kaleye mancınık taşları atar; taş düşünce hedef kale sarsılır ve patlama çıkar.

## v0.48.0 (15 Kasım 2026)
Hoca paneli yeni tasarım (zapedu2). Veritabanı değişikliği yok.
- **Derslerim:** şubeler artık ders kartının içinde ayrı kutular (şube adı ve öğrenci sayısı üstte, altında tam genişlik "▶ Devam" ya da "▶ Başlat" düğmesi). Devam parlak, başlat turkuaz çerçeveli.
- **Ders sayfası:** sekmeler gradyan etkin pill biçimine geçti.
- **Dönem özeti:** üç basamaklı şampiyonlar podyumu (1. ortada ve yüksek); 4. ile 10. aşağıda listelenir.
- **Akış düzenleme:** kart türleri renklendi (SLAYT turkuaz, SORU pembe, KELİME BULUTU ve BEYİN FIRTINASI lime, AÇIK UÇLU sarı, OYLAMA ve OYUN mor, METİN ve FOTOĞRAF turkuaz); toplu seçim çubuğu mor.

## v0.47.0 (15 Kasım 2026)
Yeni arayüz tasarımı (zapedu2): öğrenci, perde, kumanda. Veritabanı değişikliği yok.
- **Kumanda üç sekmeli:** "🎬 Ders" (adım kartı, hoca notu, sınıf paneli, puanlar), "🎮 Zapoot ve Quiz" (oyun seçimi, paket, Derse dön, Quizi bitir) ve "⚙️ Ayarlar" (yoklama, telefon modu, ana sayfa/dersi bitir, bütün adımlar). Önceki/Sonraki düğmeleri her sekmede üstte durur. Başlıkta ders ve oturum adı, dokununca kopyalanan ders kodu. Uzun tek sayfa dağınıklığı bitti.
- **Öğrenci telefonu:** alt çizgili üst şerit (ders adı mono, yeşil "yoklama alındı" ve sarı "ders üst üste" rozetleri), nefes alan ZE logolu bekleme kartı, "Perdeye bak, QR'ı okut" yoklama kartı, veri tasarrufu için anahtar, yükleniyor iskeleti, sarı yoklama uyarısı kartı.
- **Perde:** ders kodu altın rengi büyük rozet (QR altında ve yoklama kapalıyken), soru sonucunda şık başına yüzde ve kişi sayısı, son 5 saniyede kırmızı atan geri sayım halkası.

## v0.46.0 (15 Kasım 2026)
Oyunlarda hareket. Veritabanı değişikliği yok.
- **Ejderha savaşı:** her yeni soruda doğru bilen kahramanlar silahlarıyla (kılıç, yay, asa, balta...) ejderhaya doğru koşup vurur; ejderha sarsılır, patlama ve "−7" gibi hasar sayısı çıkar; ejderha ateş püskürür, yanlış bilen kahraman sarsılıp yanar. Her kahramanın elinde ayrı bir silah vardır.
- **Roket yarışı:** doğru bilen roket turbo patlamasıyla hızlanıp büyür, yanlış bilen sarsılır.
- **Zombi kaçışı:** doğru bilen karakter zıplar, yakalanan patlamayla yok olur, zirveye çıkan parıltı efekti alır.
- **Son kalan arenası:** doğru bilen savaşçı atılıp vurur, yanlış bilen darbe alıp kızarır.
- Hareketler yalnızca yeni bir sorunun sonucu açılınca çalışır (sahne açılırken eski sorular tekrar oynatılmaz); "hareketi azalt" ayarı olan cihazlarda kapalıdır.

## v0.45.0 (15 Kasım 2026)
Antigravity görselleri, Kale kuşatması, not defteri, yoklama güvenliği. Veritabanı: `0034_not_defteri.sql`, `0035_kumanda_kale.sql`.
- **Görseller:** `canli-ders-oyunu2` klasöründeki üç boyutlu görseller sisteme girdi (`public/gorseller`, 16 MB'lık PNG'ler WebP'ye çevrilip 5 MB'a indi). Zombi, roket, ejderha (sağlığa göre sağlam/yaralı/ölü), arena, kule ve halat sahnelerinde arka planlar ve karakterler; hocayla yarışta hoca ve sınıf resmi; birinciye kupa; devam serisi rozetleri; sahne ve telefon arka planları. Görsel bulunamazsa eski emoji görünümü kalır. Yeni logo dosyaları (`logo-zapedu*.svg`) klasörde durur ama mevcut ZE logosu değiştirilmedi.
- **Cevap şıklarına şekil:** A/B/C/D harflerinin üstünde ▲ ◆ ● ■ simgeleri (renk körlüğü ve uzaktan okuma için); perdede, telefonda ve önizlemede.
- **🏰 Kale kuşatması (takımlı oyun):** her takımın bir kalesi var; doğru cevaplar ordusunu bir sonraki takımın kalesine yürütür, sonra kalenin etrafını sarar. Hedef kaleyi önce tamamen kuşatan kazanır (kişi başına doğruya göre, kalabalık takım avantajlı olmaz). 2 ile 6 grup; sahnede ve kumandada seçilir.
- **Site adresi:** ders kodunun hemen altında ve yoklama ekranının altında "🌐 Adres: ..." satırı.
- **📓 Not defteri:** Panel'de "Genel notlarım", her şubede "📓 Notlar" sekmesi; yazdıkça kaydedilir.
- **Yoklama güvenliği:** cihaz kimliği çerezde de saklanır (yalnızca site verisini temizleyen öğrenci yeni kimlik alamaz). Yoklama listesinde aynı telefondan birden çok öğrenci adına yoklama verilmişse "⚠ ortak telefon" işareti çıkar. Aynı oturumda tek telefon tek numara kuralı zaten sunucuda vardı.

## v0.44.0 (14 Kasım 2026)
(15 Kasım 2026: veritabanındaki 14 paket adı ve 4 gizli akış adı "Kahoot" yerine "Zapoot" olarak güncellendi; SQL Editor'den, şema değişikliği değil veri güncellemesi.)
Zapoot oyun akışı sadeleşti, metin kartı eklendi. Veritabanı değişikliği yok.
- **Perdede yalnızca seçilen oyun:** Zapoot'ta oyun seçilince perde o oyunda kalır (roket, zombi, ejderha, arena, kule); "Küçült" ile soru ekranına dönülmez. Sorular öğrencilerin telefonlarındadır. Alt ortada küçük bir kontrol çubuğu vardır (soru sırası, kalan süre, cevap sayısı, Cevabı göster, +10 sn, Önceki/Sonraki soru, 👁 Soru: soruyu ve şıkları istenirse perdede gösterir). Araç çubuğu oyunun üstünde kalır.
- **Karışıklık giderildi:** yeni bir oyun seçilince öteki oyunların panelleri, takım ve hocayla yarış kapanır; "Hocayla yarış / Takım modu / Bilgi merdiveni" köşe düğmeleri hiç çıkmaz. Zapoot'tan "Derse dön" deyince oyun panelleri de kapanır.
- **Grup seçimi:** takımlı oyunlarda (Takım yarışması, Kule yarışı) 2 ile 6 arasında grup sayısı ya da "Herkes bireysel" seçilir; halat çekme her zaman 2 takımdır. Hem sahnedeki seçicide hem telefon kumandasında. Öteki oyunlar (roket, zombi, ejderha, arena, bilgi merdiveni, hocayla yarış) bireysel ya da bütün sınıf oynar.
- **📝 Metin kartı:** akışa istediğini yazabileceğin kart eklenir (not, tanım, metin, ödev). Perdede büyük, telefonda okunur görünür; "✏️ Düzenle" ile değiştirilir, diğer kartlar gibi haftalar arası gönderilebilir.

## v0.43.1 (14 Kasım 2026)
- Arayüzde ve belgelerde "Kahoot" adı **Zapoot** oldu (🎮 Zapoot, "Zapoot'a git", "Oyun / Zapoot başlat"). Kod içi adlar ve eski sürüm notları değişmedi.

## v0.43.0 (14 Kasım 2026)
Yarışma müziği, daha efektli sesler, kartları toptan silme. Veritabanı değişikliği yok.
- **Yarışma müziği:** soru açıkken ve grafik oyunlar (zombi, roket, ejderha, arena, kule) sürerken tempolu bir döngü (bas, arpej, davul) çalar; sorular arasında kesilmez, sonuç açılınca ve oyun bitince yumuşakça söner. Hepsi tarayıcıda üretilir (dosya, telif ve ek trafik yok). "⋯ > 🎵 Yarışma müziğini kapat" ayrı bir anahtardır.
- **Yeni sesler:** ışıltılı doğru çanı, düşen testere "yanlış", fanfar ve alkışlı zafer, üzgün trombon, son 5 saniyede geri sayım tıkı, süre bitince zil, "yarışma başlıyor" süpürmesi.
- **Kartları toptan silme:** akış düzenlemede kartların kutusunu işaretle (Shift ile aralık, "Hepsini seç"), çubuktan "🗑 Seçilenleri sil". Slayt dosyaları ve soru bankası etkilenmez; kartlar yalnızca akıştan çıkar.

## v0.42.0 (14 Kasım 2026)
Şube yedeği ve silinenleri geri alma. Veritabanı değişikliği yok.
- **💾 Şubeyi yedekle:** ders sayfasından bir şubenin sınıf listesi, oturumları ve yoklamaları tek dosyaya (`.amfi-yedek`) indirilir.
- **Silmeden önce otomatik yedek:** "Bu şubeyi sil" şube yedeğini, "Dersi tamamen sil" bütün şubelerin yedeğini ve içerik paketini (`.amfi`) kendiliğinden indirir; yedek alınamazsa silme yapılmaz.
- **📥 Şube yedeğini geri yükle (Panel):** yedek dosyasını seçilen döneme ve içeriğe yeni şube olarak yükler; var olan veriye dokunmaz. Yoklamalar "elle" olarak yazılır (QR bilgisi taşınmaz); quiz ve oyun puanları ile misafir bağları yedeğe girmez. Ders içeriği için mevcut .amfi içe aktarma kullanılır.

## v0.41.1 (14 Kasım 2026)
- **Slayt görseli yeniden yalnızca telefon modunda.** v0.41.0'daki "projeksiyonlu derste de öğrenci telefonuna slayt görseli" depo trafiğini (Supabase ücretsiz plan, ayda 5 GB) şişirebileceği için geri alındı. Öğrenci istemcisi telefon modu kapalıyken görseli indirmiyor (trafik hemen durur); `0033_slayt_gorseli_telefon_modu.sql` sunucu tarafını da eski hâline döndürür. Telefon modunda "📶 Veri tasarrufu" anahtarı durur.

## v0.41.0 (14 Kasım 2026)
Kumandadan oyun/Kahoot/quiz başlatma, slaytın herkese telefonda görünmesi, çökme koruması. Veritabanı: `0031_kumanda_istegi.sql`, `0032_slayt_gorseli_herkese.sql`.
- **Telefon kumandası:** gereksiz "Hocayla yarış / Takım modu" yazıları kalktı. Yerine "🎮 Oyun / Kahoot başlat" (oyun modu + paket seç), "📝 Quiz başlat" (paket seç, süre önerilir), "↩ Derse dön" ve "⏹ Quizi bitir" geldi. Kumandanın hoca girişi olmadığı için istek veritabanına bırakılır; perdedeki sahne ekranı (hoca girişli) isteği alıp uygular, bu yüzden sahne ekranı açık olmalıdır.
- **Slayt öğrencinin telefonunda:** projeksiyonlu derste de perdedeki slaytın görseli öğrenci telefonunda görünür (yalnızca o anki slayt). Telefonda "📶 Veri tasarrufu" anahtarı görseli kapatır. Ücretsiz plandaki depo trafiği (ayda 5 GB) kalabalık derslerde hızlı dolabilir; Supabase panelinden "Egress" izlenmeli.
- **Çökme koruması:** bir sayfa hata verirse boş (mavi) ekran yerine hata ve "🏠 Ana sayfaya dön" düğmesi çıkar. Yeni sürüm yayınlandıktan sonra eski açık sekmede sayfa dosyası bulunamazsa sayfa kendiliğinden bir kez yenilenir (ders sonunda "Yoklama listesi"ne basınca boş ekran çıkmasının olası nedeni buydu).

## v0.40.0 (14 Kasım 2026)
Ders kodu sabit. Veritabanı: `0030_sabit_ders_kodu.sql`.
- Ders giriş kodu yoklama yazdırmadığı için projeksiyonlu derste oturum boyunca değişmez; geç gelen öğrenci perdedeki aynı kodu yazar. Karekod (yoklama) 6 saniyede bir değişmeye devam eder.
- Projeksiyonsuz derste (kod yoklamayı da yazdırır) kod 60 saniyede bir değişir; hoca sesli okuyabilir. Güncel ve önceki iki dakikanın kodu kabul edilir.

## v0.39.1 (14 Kasım 2026)
- **Yoklamayı açınca karekod her ekranda görünür:** slayt, soru ya da etkinlik ekranındayken "⋯ > Yoklamayı aç" dersen perdenin ortasında karekod, ders kodu ve katılan sayısı çıkar; "Yoklamayı kapat" ve "Karekodu gizle" düğmeleri vardır. Önceden karekod yalnızca yoklama ekranında görünüyordu.
- **Paneller üst üste binmiyor:** Kahoot seçici, Quiz, puan tablosu, kumanda karekodu, oyun provası ve rehberden biri açılınca öbürleri kapanır. Araç çubuğu ve "⋯" menüsü etkinlik sahnelerinin üstünde kalır.
- **Yoklama ekranından çıkış:** yoklama ekranına büyük "▶ Derse geç: <akış adı>" düğmesi eklendi (en son kalınan akış, yoksa yoklama haftasına ait akış, yoksa ilk akış). Yoklama açık kalır.

## v0.39.0 (14 Kasım 2026)
Yoklama yalnızca karekodla. Veritabanı: `0029_kod_yoklama_vermez.sql`.
- Perdedeki 6 haneli ders kodu artık yoklama yazdırmaz; öğrenciyi yalnızca derse (etkinlik, quiz, oyun) dahil eder. Yoklama bileti yalnızca karekodu okutan öğrenciye verilir.
- İstisna: "Projeksiyon yok" (telefon modu) seçili derste perde ve karekod olmadığı için kod yoklamayı da yazdırır; yoklama açıkken kodu giren öğrenci numarasını girer.
- Hoca yoklamayı kapatınca yoklama durur, kod geç gelenler için kalır. Hoca isterse "⋯ > Yoklamayı aç" ile karekodu yeniden açıp geç gelenlerin yoklamasını da aynı haftaya yazdırır.
- Yoklama açıkken kodla giren öğrencinin telefonunda "yoklama için QR'ı okut" uyarısı çıkar.
- Yoklama haftası, şubede "▶ Başlat: N. hafta" ile açılan oturumdan gelir; derste seçilen akıştan etkilenmez (kodda zaten böyleydi).

## v0.38.2 (14 Kasım 2026)
- Sunum sırasındaki üst araç çubuğu kısaldı (Kahoot, Quiz, 🏆, 📱, ⋯, Bitir) ve "⋯" menüsü artık kesilmiyor; önceden çubuk ekrana sığmayınca menü kaydırma alanının içinde kalıyordu.

## v0.38.1 (14 Kasım 2026)
- Akış düzenleme listesinde "oyun" adımı artık oyunun adı ve simgesiyle görünür; daha önce yanlışlıkla "Yoklama" gibi görünüyordu (adım doğru ekleniyordu, yalnızca satır yanlış çiziliyordu).

## v0.38.0 (14 Kasım 2026)
Akış kartlarını düzenleme, fotoğraf ve haftalar arası gönderme. Veritabanı: `0028_etkinlik_fotograflari.sql` (fotoğraf deposu).
- **✏️ Düzenle:** akıştaki soru kartında soru metni, doğru ve yanlış şıklar, süre; kelime bulutu, beyin fırtınası ve açık uçlu kartta soru, tür ve süre; oylamada önerme ve iki etiket; videoda adres ve başlık yerinde değiştirilir. Bilgi yarışması sorusu soru bankasında durduğu için aynı soruyu kullanan yerlerde de değişir (ekranda uyarı yazar).
- **🖼️ Fotoğraf etkinliği:** bilgisayardan ya da telefondan fotoğraf yüklenir (en uzun kenarı 1600 pikselde küçültülür), perdede büyük, telefon modunda öğrencide görünür.
- **Başka haftaya gönder:** kartların başındaki kutuyla bir ya da birden çok kart (slayt parçaları dahil) seçilir; "Hangi haftanın akışına?" listesinden hedef seçilip kopyalanır ya da taşınır (hedef akışın sonuna, sırayı koruyarak).

## v0.37.1 (14 Kasım 2026)
- Sunum ekranındaki "🥊 Hocayla yarış", "🪢 Halat çekme", "👥 Takım modu" ve "🪜 Bilgi merdiveni" köşe düğmeleri artık yalnızca Kahoot oturumunda görünür. Normal ders akışında perdeyi kalabalıklaştırıyorlardı; oyun modu "Kahoot'a git" seçicisinden seçilir. Açık olan bir oyun paneli her zaman görünür.

## v0.37.0 (14 Kasım 2026)
Devam serisi, dönem şampiyonları, davetle hoca katılımı. Veritabanı: `0026_devam_serisi.sql`, `0027_hoca_davetleri.sql`.
- **Öğrenci telefonunda devam serisi:** üst üste en az 2 derse katılan öğrenci "🔥 N ders üst üste" rozetini görür (5 ve üzerinde ⭐). Yalnızca en az bir öğrencinin katıldığı oturumlar sayılır; rozet yalnızca öğrencinin kendi serisini gösterir.
- **Dönem özetinde "🏆 Dönemin şampiyonları":** dönem boyunca en çok puan toplayan on öğrenci ve hafta hafta birinciler.
- **Hocalar sayfası (`/panel/hocalar`, yalnızca kurulumun sahibi):** e-posta adresiyle hoca ekleme, listeleme, erişimi kaldırma ve kopyalanabilir davet metni. Her hocanın dersleri, öğrencileri ve yoklamaları kendisine özel kalır. Sahip (en eski hoca) çıkarılamaz.

## v0.36.2 (14 Kasım 2026)
Ders kapanışı.
- **Perdede "⭐ Bugünün yıldızları":** ders bitince, derste bilgi yarışması oynandıysa ilk üç öğrenci podyumda görünür.
- **Öğrenci telefonunda karne:** ders bitince "Bugünkü yarışmada N kişi arasında K. oldun (puan)" yazar (yalnızca yarışmaya katılmışsa).
- Her ikisi de mevcut verileri kullanır; veritabanı değişikliği yoktur.

## v0.36.1 (14 Kasım 2026)
Ders günü sadeleştirme ve yük azaltma.
- Akış düzenleme sayfasında "Adım ekle" bölümü (slayt yükleme, soru paketi, etkinlik) akış doluyken kapalı geliyor: önce akışın adım listesi görünür, "+ Adım ekle" ile açılır. Boş akışta açık gelir; satırdaki "+ Ekle" bölümü kendiliğinden açar.
- Oyun panelleri (zombi, roket, ejderha, arena, kule) oyun açık değilken sunucuya sormuyor; sahnede boşuna her 3,5 saniyede beş istek atılıyordu.

## v0.36.0 (14 Kasım 2026)
Ders gibi deneme ve açık uçlu soruda süre ile "cevapları yansıt".
- **Önizleme artık ders gibi denenir:** soru, açık uçlu soru, beyin fırtınası, kelime bulutu ve oylama adımlarında hoca "Etkinliği aç" der, sağdaki öğrenci telefonundan cevap verirsin (süre işler), süre bitince hoca "Cevapları yansıt" / "Cevabı göster" der ve perdeye düşer. Slayt ve diğer adımlar eskisi gibi. "Ders gibi dene" kutusundan kapatılır.
- **Açık uçlu soruya süre:** akış düzenlemede etkinlik eklerken cevap süresi seçilir (açık uçlu soruda varsayılan 90 sn). Sahnede geri sayım halkası, telefonda kalan süre; süre dolunca sunucu cevap almaz. Açık uçlu soruda cevaplar "📣 Cevapları yansıt" denene kadar perdede görünmez (kumandada görünür).
- **0024_kumanda_notu.sql ve 0025_acik_uclu_sure.sql Supabase'e uygulandı** (14 Kasım 2026, SQL Editor'den, kullanıcı onayıyla ve doğrulanarak): slayt notu kumandada görünür; açık uçlu soruda süre sunucuda işler ve cevaplar yansıtılana kadar perdeye gitmez.

## v0.35.1 (14 Kasım 2026)
Canlı denemede bulunanlar.
- Dönem özeti: kimsenin katılmadığı oturum (deneme ya da yanlışlıkla açılmış) yapılmış ders sayılmıyor; katılım oranı ve risk bozulmuyordu.
- Tek öğrenci eklerken hata mesajı doğru söylüyor: numara en az 3 rakam olmalı (harfli numara kabul edilmez).
- Canlıda gerçek bir öğrenci akışı denendi: yoklama, kodsuz quiz bandı, quiz çözme ve bitirme, Kahoot cevabı, roket sahnesinde adıyla görünme.

## v0.35.0 (14 Kasım 2026)
Otomatik doğrulama.
- **Yayın öncesi kapı:** her push'ta GitHub Actions lint, birim testleri ve SQL testlerini (PGlite) çalıştırır; biri kırılırsa site yayınlanmaz.
- **Öğrenci yolculuğu testi:** supabase/test/ogrenci_yolculugu_test.sql, bir öğrencinin yoklama, takım seçimi, açık uçlu cevap, bilgi yarışması cevabı, sonuç, zombi verisi ve kodsuz quiz zincirini telefonun çağırdığı RPC'lerle uçtan uca sınar.
- **Yayın sonrası doğrulama:** yayın bitince scripts/yayin-dogrula.mjs siteden surum.json'u okuyup beklenen sürümle eşleşmesini bekler, Supabase saglik() fonksiyonunu ve açılış sayfasını denetler; kırılırsa iş akışı kırmızı olur ve bildirim gider. Site artık surum.json de yayınlar.

## v0.34.1 (14 Kasım 2026)
- Önizlemede "ikisi" görünümünde perde tam genişlikte, telefon altında; perde artık okunaklı büyüklükte.

## v0.34.0 (14 Kasım 2026)
Ders günü güvencesi: prova, ses, bağlantı uyarısı ve rehber.
- **🧪 Oyun provası:** sahne "⋯ Diğer" menüsünden ve akış önizlemesinden açılır. Sahte öğrencilerle zombi kaçışı, roket yarışı, ejderha savaşı, son kalan arenası ve kule yarışını baştan sona, gerçek derste görecek olduğun perde görünümüyle izlersin (3,5 saniyede bir soru oynanır; duraklat, sonraki soru, baştan). Hiçbir şey kaydedilmez.
- **Oyun sesleri:** oyun sahnelerinde yeni soru, zafer ve yenilgi için küçük ses efektleri (dosyasız, tarayıcıda üretilir). "⋯ Diğer" menüsünden kapatılır.
- **Bağlantı uyarısı:** sahnede ve kumandada internet kopunca ekranın üstünde uyarı çıkar; ders durumu sunucuda durduğu için bağlantı gelince devam eder.
- **❓ Ders günü rehberi:** panel başlığında ve sahne menüsünde; ders öncesi, derste, sorun olursa (öğrenci giremiyor, sayfa kapandı, dersi yanlışlıkla bitirdim, yoklama yanlış) ve kısayollar.

## v0.33.1 (14 Kasım 2026)
- Derslerim sayfasında "Yeni ders ekle" formu, dönemde dersi varsa kapalı geliyor (ders günü ekranı sade kalsın). "Derse başla" düğmesinin yazısı düzeltildi ("▶ Başlat: 1. hafta").
- Çalışma kuralı: her teslimin sonunda sistem hoca ve öğrenci gözüyle gözlemlenir, eksikler listelenip onay istenir.

## v0.33.0 (14 Kasım 2026)
Hoca notu kumandada ve dönem sonu özeti.
- **Dönem özeti:** şube sayfasında yeni "📊 Dönem özeti" sekmesi. Hafta hafta katılım çubukları, öğrenci bazında devam oranı (yarının altındakiler "risk", son iki derse gelmeyenler ayrıca işaretli; yalnızca dikkat gerekenleri süzme), quizlerin katılım ve sınıf ortalaması. Üç sayfalık Excel dosyası olarak indirilir (haftalık katılım, öğrenci devamı, quizler).
- **Hoca notu kumandada:** akış düzenlemede slayda yazılan not, telefondaki kumanda ekranında o adım açıkken "📝 Bu adımın notu" kutusunda görünür; perdede ve öğrenci telefonlarında görünmez. **0024_kumanda_notu.sql** henüz Supabase'e uygulanmadı; uygulanana kadar not kumandada çıkmaz, başka hiçbir şey etkilenmez.

## v0.32.1 (14 Kasım 2026)
- Önizlemede perde, gerçek projeksiyon gibi 1280x720 üzerinde çizilip kutuya sığdırılıyor (dar kutuda içerik taşmıyor).

## v0.32.0 (14 Kasım 2026)
Ders günü için sadeleştirme.
- **Derslerim sayfasında şube başına "▶ Derse başla":** açık bir ders varsa sahneye döner ("▶ Devam"), yoksa şubenin sıradaki yoklama haftasını açar ("▶ 3. haftayı başlat"). Şube sayfasına girmeden ders başlar.
- **Sahnede "Kaldığın yerden devam":** yoklama ekranındayken bu şubede en son kalınan akış önerilir (ör. "2. hafta … (14/28)"); tek dokunuşla o adımdan açılır.
- **Sahne araç çubuğu sadeleşti:** sık kullanılanlar (akış, geri/ileri, Kahoot, Quiz, puan tablosu, kumanda, sayaç, dersi bitir) görünür; yoklamayı aç/kapat, kodu göster/gizle, tam ekran, yoklama listesi ve ana sayfa "⋯ Diğer" menüsüne alındı.

## v0.31.0 (14 Kasım 2026)
İki yeni oyun: biri takım, biri bireysel.
- **Kule yarışı (takım):** sınıf 3 takıma ayrılır, her takım blok blok bir kule yapar. Her doğru cevap bir kat ekler; sıralama kişi başına doğruya göredir (kalabalık takım avantajlı olmaz). Hedef yüksekliğe ilk çıkan takım kazanır, önde olan taç takar.
- **Son kalan arenası (bireysel):** her öğrencinin 2 canı var; yanlış ya da cevapsız bir can götürür, canı bitenler arenadan lava düşer. Sonunda ayakta kalanlar podyuma çıkar.
- İkisi de Kahoot geçişinde ve akıştaki oyun kartlarında seçilir; veritabanı değişikliği yoktur.

## v0.30.0 (14 Kasım 2026)
Akış önizlemesi.
- **Dersi başlatmadan önizleme:** akış düzenleme sayfasındaki "👁 Önizle" düğmesi, akışı adım adım perde (hoca), öğrenci telefonu ya da ikisi yan yana gösterir. Slayt, soru (isteğe bağlı doğru cevap), açık uçlu soru, kelime bulutu, oylama, video ve oyun adımları iki tarafın görünümüyle denenir; ok tuşları ve boşlukla ilerlenir, adım listesinden atlanır. Hiçbir şey kaydedilmez, oturum açılmaz.
- Logodaki "E" harfinin orta çizgisi uzatıldı (küçük boyutta "C" gibi okunuyordu); sekme simgesi yenilenmezse tarayıcı önbelleği için sayfayı sert yenile.

## v0.29.1 (14 Kasım 2026)
- Aynı Kahoot paketi derste yeniden açılınca adımlar silinip yeniden kurulmuyor; o oturumdaki cevaplar ve puanlar korunuyor.
- Ejderha savaşı sahnesi büyütüldü, roket simgeleri sadeleştirildi. Din Felsefesi paketlerinin önerilen oyun modları haftaya göre dönüşümlü (zombi, roket, ejderha, takım, halat, hocayla yarış).

## v0.29.0 (14 Kasım 2026)
İki yeni grafik oyun.
- **Roket yarışı:** her öğrenci perdede ilk adıyla bir roket; doğru cevap roketi ileri iter, uzay sahnesinde iz bırakır, bitiş çizgisine ilk varanlar podyuma çıkar. Bireysel hız ve bilgi yarışı.
- **Ejderha savaşı:** bütün sınıf birlikte bir ejderhaya karşı savaşır. Doğru cevap ejderhaya vurur (can çubuğu azalır), yanlış ya da cevapsız kalan kahraman üç canından birini kaybeder, canı bitenler uyur. Sınıf ejderhayı yenerse kazanır. Ortak çaba oyunu.
- İkisi de Kahoot geçişinde mod olarak seçilir ve akıştaki oyun kartlarında bulunur. Veritabanı değişikliği yoktur (zombi_goster verisini kullanır).

## v0.28.1 (14 Kasım 2026)
ZAPEDU logosu.
- Yeni logo: koyu zeminde gümüş "ZE" monogramı ve altın çizgi. Sekme simgesi, panel başlığı ve masaüstü uygulaması simgesi aynı logoyu kullanır.

## v0.28.0 (14 Kasım 2026)
Etkinlik menüsü, açık uçlu soru ve Zombi Kaçışı.
- **Akış düzenlemede "Etkinlik ekle" menüsü:** açık uçlu soru, kelime bulutu, beyin fırtınası, şeytanın avukatı, video ve oyun kartları (zombi kaçışı, takım, halat, hocayla yarış, bilgi merdiveni). Satırdaki "+ Ekle" ile etkinlik ya da soru paketi o adımın arkasına eklenir.
- **Açık uçlu soru:** hoca sorar, öğrenciler telefondan (300 harfe kadar) yazar, bütün cevaplar perdede kart olarak görünür; hoca uygunsuz olanı gizleyebilir. Beyin fırtınası kısa cümleler (120 harf, 3 hak) alır; kelime bulutu eskisi gibi çalışır.
- **Zombi Kaçışı:** bilgi merdiveninin yerini alan oyun. Her öğrenci ilk adıyla ayrı bir karakter olarak piramitte görünür; doğru cevap bir kat yükseltir, zombi sürüsü her soruda yaklaşır, altında kalan yakalanıp zombi olur. Oyun sonunda sınıfın %70'i zirvedeyse sınıf kurtulur. Kahoot geçişinde "Zombi kaçışı" modu seçilir.
- **0023_acik_uclu_zombi.sql** (katkı kipleri ve zombi_goster) 14 Kasım 2026'da Supabase'e uygulandı ve doğrulandı. Din Felsefesi I ve 2 paketlerinin önerilen oyun modu bilgi merdiveninden zombi kaçışına çevrildi.

## v0.27.1 (14 Kasım 2026)
Akışta slayt önizlemesi.
- Akış düzenlemede bir slaydın küçük resmine tıklayınca büyük önizleme açılır: slayt, sayfanın metni ve yalnızca hocanın gördüğü not kutusu. Ok tuşlarıyla akıştaki öteki slaytlara geçilir, Esc kapatır. Notu olan slaytta 📝 işareti görünür. Not öğrenciye ve perdeye gitmez.
- Ek slayt sunumlarının adları "9. hafta: Ek slaytlar" biçimine getirildi.

## v0.27.0 (14 Kasım 2026)
Kaldığın yerden devam ve ek slaytlar.
- **Kaldığın yerden devam:** bir şubede akış yarım kalırsa (ör. A sınıfında 2. haftanın ortasında), o şubede aynı akış sonraki oturumda seçildiğinde ya da başlatıldığında kaldığı adımdan açılır; "nerede kalmıştık" diye aranmaz. Sahnede "N / M. adımdan devam ediliyor" bilgisi ve "Baştan başla" bağlantısı çıkar. Her şubenin ilerlemesi ayrı tutulur.
- Panel başlığındaki "Panel" yazısı gökkuşağı yerine gümüş.
- Din Felsefesi I 9-14. haftalar ve Din Felsefesi 2 13-14. haftalar için kaynak kitaplardan hazırlanan özgün ek slaytlar (hafta başına 11-13 slayt, tartışma sorusu ve özet dahil) akışlara eklendi.

## v0.26.1 (14 Kasım 2026)
Kahoot geçişi düzeltmeleri.
- Ders yoklama ekranından açılmışsa "Derse dön" Kahoot akışından çıkıp yoklama ekranına döner (önceden Kahoot ekranında kalıyordu). Önerilen paket, akış seçilmemişse oturumun hafta numarasından bulunur.
- Din Felsefesi I ve 2 içerikleri yeni düzene göre yeniden yüklendi: akışlarda ısınma, slayt, video, şeytanın avukatı ve çıkış bileti; her hafta ayrı Hızlı Kahoot ve Ciddi Quiz paketi.

## v0.26.0 (14 Kasım 2026)
Kahoot ve quizler akıştan ayrıldı: hoca konu bitince sahneden açar, bitirir, derse kaldığı yerden döner.
- **Sahnede iki yeni düğme:** "🎮 Kahoot'a git" ve "📝 Quize git". Kahoot'ta hazır bir soru paketi seçilir (bu haftanın paketi başta, önerilen), nasıl oynanacağı seçilir (bireysel, takım, halat çekme, hocayla yarış, bilgi merdiveni; her paket için önerilen mod hazırdır) ve sorular perdeye tek tek gelir. Bitince "↩ Derse dön" kaldığın akışa ve slayta geri götürür; puan tablosu aynı çubuktadır. Perde arkasında paket adıyla (⚡) gizli bir akış kurulur; akış listelerinde görünmez.
- **Quiz:** paket ve süre seçilir, derse girmiş öğrencilerin telefonunda "Quiz başladı" bandı çıkar. Perdede kalan süre, başlayan ve bitiren sayısı görünür; hoca bitirince sınıf ortalaması, katılım ve en çok zorlanılan sorular açıklanır (isim gösterilmez), sonra derse devam edilir. Öğrenci bazında sonuçlar Quiz sekmesinde durur.
- Akışlar artık yalnızca ısınma beyin fırtınası, slaytlar, videolar, şeytanın avukatı (oylama) ve çıkış bileti (açık uçlu, telefondan yazılır) gibi etkinliklerden oluşur; 20'li seri sorular Kahoot paketlerinde durur.

## v0.25.0 (14 Kasım 2026)
Derse girmiş öğrenci quize kod girmeden katılır.
- Hoca şubede bir quiz açınca, o şubenin açık dersinde yoklaması alınmış öğrencinin telefonunda "Quiz başladı" bandı çıkar; dokununca quiz başlar. Kimlik yoklama kaydından alınır, kod ve numara sorulmaz. Quiz sayfası `?o=<oturum>` ile de açılır; yarıda kalan quiz aynı telefondan kaldığı yerden devam eder. Kod ve numara ile girme yolu yoklamasız öğrenciler için aynen duruyor.
- Hata ekranı artık gerçek nedeni gösterir (yoklama yok, quiz kapalı, ders bitmiş).
- **0022_oturum_quizi.sql** (`oturum_quizi`, `oturum_quizi_baslat`) 14 Kasım 2026'da Supabase'e uygulandı ve doğrulandı.

## v0.24.0 (14 Kasım 2026)
Soru yönetimi ve soru süreleri.
- **Soruyu düzenle:** Ders düzenleme sayfasındaki soru paketlerinde her sorunun yanında "Düzenle": soru metni, doğru cevap, yanlış şıklar (her satıra bir şık, en fazla 5), cevap süresi ve paket tek formda değiştirilir; kayıttan önce denetlenir (boş metin, çift şık, doğruyla aynı şık, süre sınırı). Sorunun öbür ek bilgileri (kazanım vb.) korunur.
- **Süre soru bazında ayarlanır:** her soru kendi süresine sahip olabilir (10-120 sn). Akış düzenleme sayfasında her soru adımının yanında süre seçici vardır; soru paketinde "⏱ Süreleri ayarla" ile paketin hepsine aynı süre ya da "Otomatik" (soru ve şık uzunluğuna göre 15-60 sn) verilir.
- **Derste süre uzat:** soru perdedeyken "⏱ +10 sn" düğmesi o sorunun süresini 10 saniye uzatır (öğrenci telefonları yeni kalan süreyi alır).

## v0.23.0 (13 Kasım 2026)
Programın adı ZAPEDU oldu.
- Programın adı "AmfiOS" yerine **ZAPEDU**: panel başlığı, giriş ekranı, sekme başlığı, masaüstü uygulaması (pencere ve kurulum adı) ve belgeler. Depo adı ve canlı adres aynı kaldı. İçerik paketlerinin iç türü (`amfios-icerik`) ve uygulama kimliği, eski paketler ve kurulu masaüstü uygulaması çalışmaya devam etsin diye değişmedi; önceki sürüm notları tarihî adıyla durur.
- Marka: ekranın sol altında, her sayfada, tıklanmayan ve içeriği kapatmayan altın sarısı parıltılı "ZAPHYROS" yazısı (hareketi azalt ayarında parıltı durur, yazdırmada görünmez).

## v0.22.2 (13 Kasım 2026)
Telefonda slayt geçişi.
- Sahne sayfasını telefondan açınca slayt ekranında geçiş okları yoktu: araç çubuğu yalnızca fareyle üzerine gelince göründüğü için dokunmatik ekranda hiç çıkmıyordu. Artık slayt ekranında ekranın iki yanında her zaman görünen büyük ‹ › okları, sol altta "3 / 28" sayacı var; sola/sağa kaydırarak (swipe) de geçilir. Dokunmatik ekranlarda araç çubuğu da her zaman görünür.

## v0.22.1 (13 Kasım 2026)
Karekod ve giriş kodu 6 saniyede bir değişir.
- Karekod ve yoklama (ders) kodu süresi uzun bulunduğu için ikisi de **6 saniyede** bir değişir (önceden karekod 10 saniye, kod 10 saniyeydi; v0.22.0'daki 10 saniyelik kod değişikliği 6 saniyeye çekildi). Sahnedeki karekodun geri sayım çubuğu, perdedeki ve kumandadaki 6 haneli kod aynı süreyle yenilenir. Karekod ve kodda içinde bulunulan ve önceki iki pencere (en fazla 18 saniye) kabul edilir; yavaş okutan ya da yazan öğrenci de girebilir. Öğrenciye verilen bilet, numarasını yazması için yaklaşık 108 saniye geçerlidir.
- Veritabanı: `0021_pencere_6sn.sql` (adı `0021_kod_10sn.sql` iken değiştirildi; `ozel.pencere`, `qr_token`, `kod_bilgisi`, `kodla_katil`). `npm run sql-test` ile yerelde denendi; Supabase'e 13 Kasım 2026'da uygulandı (dört fonksiyonun 6 saniyeli yeni sürümü, anonim yetkiler ve sahte kodun reddi sorguyla doğrulandı).

## v0.22.0 (13 Kasım 2026)
Yoklama iptali ve 10 saniyelik giriş kodu.
- **Yoklamayı iptal et:** Yoklama haftaları kartlarında "İptal et" düğmesi. O haftanın oturumu ve bütün katılım kayıtları (onayla) tamamen silinir; hafta "Yoklama alınmadı" durumuna döner ve sıfırdan başlatılabilir.
- **Ders kodu 10 saniyede bir değişir:** Perdedeki ve kumandadaki 6 haneli giriş kodu artık karekodla aynı sürede (10 saniye) değişir; kod dışarıdaki birine verilip derse girilemez. Karekoddaki gibi içinde bulunulan ve önceki iki pencerenin kodu kabul edilir (en fazla 30 saniye), yavaş yazan öğrenci de girebilir. Eski dakikalık kodlar artık geçmez.
- Veritabanı: ilk sürümü `0021_kod_10sn.sql`ydı, v0.22.1'de `0021_pencere_6sn.sql` oldu (aşağıya bak).

## v0.21.1 (13 Kasım 2026)
İçerik paketi içe aktarma düzeltmeleri (gerçek paketle denemede çıktı).
- Karışık türde adımlar (slayt, video, etkinlik, soru) tek seferde eklenirken eksik alanlar boş değerle yazılıyor ve akışa hiç adım eklenmiyordu; bütün adımlar artık aynı alanlarla gönderiliyor.
- İçe aktarma tekrarlanabilir: aynı ad ve sayfa sayısıyla kayıtlı sunum yeniden yüklenmez, aynı paket adı ve metinle bankada olan soru yeniden eklenmez. Yarım kalan bir içe aktarma, aynı dosya yeniden seçilerek eksik kalan yerden tamamlanır.
- Hata olduğunda sunucunun iletisi gösterilir ("İçe aktarılamadı: ...").

## v0.21.0 (13 Kasım 2026)
Yoklama sınıfın içinde: yoklama haftaları.
- Yoklama artık haftalık akışların içinde değil, şubenin (sınıfın) içindedir. Şube sayfasındaki "Oturumlar" sekmesinin en üstünde "Yoklama haftaları" bölümü: hoca şubede kaç yoklama alacağını (ör. 15 hafta ya da 30 ders; 1-60) "⚙ Sayıyı ayarla" ile belirler. Her hafta ayrı bir kart: "Yoklamayı aç" (sıradaki hafta vurgulanır), açıksa "AÇIK" etiketi, alınmışsa "n / N katıldı", "Yeniden aç" ve yoklama listesine "Liste" bağlantısı.
- Akış sonradan seçilir: yoklama açılınca sahne karekodu gösterir, öğrenciler katılır; hoca sahnenin araç çubuğundaki "Akış seç" listesinden "📋 Yoklama ekranı" ile bir akış arasında geçiş yapar (akış seçilince ilk adımı açılır). Yoklama akıştan bağımsız olduğu için 2. haftanın yoklaması 1. haftanın akışından verilebilir; bir akış iki hafta sürebilir. Akışların içine artık yoklama adımı konmaz.
- Aynı gün (ya da sonra) o haftanın yoklaması yeniden açılırsa aynı oturum kullanılır: önceki kayıtlar korunur, yeni gelenler de var yazılır (karekod, ders kodu ya da elle). Bir şubede bir hafta numarası tek oturumda bulunur.
- Eski "Ders başlat" formu "Ek ders başlat" adıyla duruyor (yoklama haftasından bağımsız, akışlı ya da yoklamasız oturumlar için).
- Veritabanı: `0020_yoklama_haftalari.sql` (`courses.yoklama_sayisi`, `courses.yoklama_birimi`, `sessions.hafta_no` ve şube başına tekil hafta numarası). `npm run sql-test` ile yerelde denendi; Supabase'e 13 Kasım 2026'da uygulandı (sütunlar, tekil indeks ve kısıtlar sorguyla doğrulandı).

## v0.20.0 (13 Kasım 2026)
Akışta "oyun" adımı.
- Haftalık akışa "🎮 Bugünün oyunu" kartı konabilir (akış düzenleyicide Tartışma etkinliği > Oyun kartı): takım yarışması, halat çekme, hocayla yarış ya da bilgi merdiveni. Adım perdede oyunun adını, nasıl oynandığını ve "🚀 Oyunu başlat" düğmesini gösterir; düğme ilgili modu açar (takım sayısını ayarlar, hocayla yarışı açar, halat ya da merdiven panelini gösterir). Öğrenci telefonunda "hocanın ekranını izle" görünür.
- İçerik paketini içe aktarırken, aynı adlı ve içi boş bir akış zaten varsa (örneğin hafta planıyla önceden açılmış) yenisi açılmaz, o akış doldurulur.
- Veritabanı: `0019_oyun_adimi.sql` (`lesson_steps.tur` içine `oyun`; `ayar.oyun` zorunlu ve dört değerden biri). `npm run sql-test` ile yerelde denendi; Supabase'e 13 Kasım 2026'da uygulandı (`oyun` türü kısıtta doğrulandı).

## v0.19.2 (13 Kasım 2026)
Yoklama raporunda elle var yazma.
- Şube sayfasındaki "Yoklama raporu" artık öğrenci x oturum tablosudur: her oturumun tarihi bir sütundur ve hücreye tıklayınca öğrenci o oturumda elle "var" yazılır ya da kaldırılır (✓ var, ✋ elle yazılmış, ↗ başka şubede misafir olarak katılmış, boş yok). Katılım sayısı ve oran anında güncellenir; oturum başlığına tıklayınca o oturumun yoklama listesi açılır (orada da elle ekleme vardır). Veritabanı değişikliği yok (hocanın elle yoklama izni 0002'den beri var).

## v0.19.1 (13 Kasım 2026)
Oyunlarda öğrencinin ilk adı.
- Derse herkes kayıtlı numarasıyla girdiği için oyunlarda takma ad yerine öğrencinin ilk adı görünür: puan tablosu, podyum, takım tablosu, perdedeki parmak ve soru zarfları, sıkıldım çekilişi. "Ahmet Can Yılmaz" ilk adıyla "Ahmet Can", "Ayşe Kaya" "Ayşe" görünür. Aynı oturumda aynı ilk adı taşıyan başka bir yoklamalı öğrenci varsa soyadın baş harfi eklenir ("Ali V.", "Ali Y."). Yoklaması olmayıp takma ad almış cihazın adı olduğu gibi kalır.
- Veritabanı: `0018_ilk_ad.sql` (`ozel.ilk_ad`, `ozel.oyuncu_adi` ve `ozel.sinif_adi` güncellendi). `npm run sql-test` ile yerelde denendi (çok adlı isim, çakışma, takma ad); Supabase'e 13 Kasım 2026'da uygulandı; fonksiyonların anonim role kapalı olduğu ve `sinif_adi`nin yeni sürümü kullandığı sorguyla doğrulandı.

## v0.19.0 (13 Kasım 2026)
Ders sayacı, sürükle-bırak sunum yükleme, ders düzenleme merkezi.
- **Ders sayacı:** Sahnenin araç çubuğunda "⏱ 50:00" düğmesi. Hoca süreyi hazır değerlerden (10-60 dk), dakika yazarak ya da bitiş saati (10:40) vererek ayarlar; Başlat, Durdur, +5 dk, Sıfırla. Son 5 dakika sarı, son dakika kırmızı yanıp söner; süre bitince perdede tam ekran "Süre doldu!" uyarısı çıkar ve üç kısa ses çalar (+5 dakika ya da Tamam). Durum tarayıcıda saklanır, sayfa yenilense de sayaç sürer.
- **Sunum yükleme:** Akış düzenleme sayfasında "Sunumları buraya sürükleyip bırak" alanı; birden fazla PDF aynı anda bırakılabilir, ada göre sıralanıp sırayla yüklenir ve slaytları akışa eklenir.
- **Toplu hafta ekleme her yerde:** "Haftalık planı topluca ekle" kutusu ortak bileşen oldu; ders içerik sayfasında ve hafta planı sayfasında var.
- **Ders düzenleme merkezi:** Ders adının yanındaki "✏️ Düzenle" düğmesi akışları, sunum kitaplığını, soru paketlerini ve içerik paylaşımını tek sayfada toplar. Şube sayfasında yalnızca sınıfa özel işler kalır (oturumlar, sınıf listesi, yoklama, quiz sonuçları, gelişim); "Ders akışları" sekmesi buraya taşındı.
- Veritabanı değişikliği yok. Sayaç kuralları 6 birim testle denendi.

## v0.18.0 (13 Kasım 2026)
Bilgi merdiveni.
- Sınıfın tek bir yarışmacı gibi basamak basamak çıktığı, güvenli basamaklı ve jokerli yeni oyun (özgün; bilinen bir televizyon yarışmasının adını ya da görünümünü kullanmaz). Perdede (ve kumandada) "🪜 Bilgi merdiveni" düğmesi açılır; soru akışındaki her soru bir basamaktır (15 soru = 15 basamak).
- Kural: bir sorunun sonucu açılınca cevap verenlerin en az yarısı doğru bildiyse sınıf bir basamak çıkar; bilemezse son güvenli basamağa (her 5. basamak) iner. Hoca yanlış bilinen son soruyu en fazla 2 kez "🛟 Joker" ile yok sayabilir (basamak korunur). Tüm basamaklar çıkılınca "Sınıf merdiveni tamamladı!" yazar.
- Soru çözülürken merdiven kıpırdamaz; sonuç açılınca ya da soru geçilince güncellenir (cevabı önceden belli etmesin). Joker ve merdiveni açık tutma bu tarayıcıda saklanır. Bilgi yarışmasının puanlaması, takım modu ve hocayla yarış aynen çalışır; öğrenci telefonunda değişiklik yok.
- Veritabanı: `0017_bilgi_merdiveni.sql` (yalnızca okuyan `merdiven_goster` RPC'si; kurallar `src/lib/merdiven.ts` içinde, 8 birim testle). `npm run sql-test` ile yerelde denendi; Supabase'e 13 Kasım 2026'da uygulandı; anonim çalıştırma ve yanlış anahtarın reddi sorguyla doğrulandı. Arayüz gerçek derste denenmedi.

## v0.17.0 (13 Kasım 2026)
Halat çekme.
- Takım modunda tam 2 takım seçiliyse takım düğmelerinin yanında "🪢 Halat çekme" çıkar. Halat perdede iki takımın renkleri arasında durur; bilgi yarışmasında bir takımın üye başına doğru cevabı diğerinden fazlaysa halat o takıma doğru kayar, fark 3 doğru cevaba ulaşınca "takım halatı çekti!" yazar. Takımların üye sayısı eşit olmayabildiği için doğru sayısı üyeye bölünür.
- Halat, soru açıkken kıpırdamaz; soru kapanıp cevap açıklanınca kayar (doğru cevabı önceden belli etmesin diye). Perdede ve kumandada çalışır; öğrenci telefonunda değişiklik yok.
- Veritabanı değişikliği yok: halat, takım puan tablosundan (`takim_goster`) tarayıcıda hesaplanır (`halatHesapla`, 5 birim testle). Görünüm sahte verilerle tarayıcıda denendi; gerçek derste denenmedi.

## v0.16.1 (13 Kasım 2026)
Canlı denemede çıkan düzeltmeler.
- Takma adı olmayan öğrenci (yoklamasız derste) parmak, soru ya da sıkıldım düğmesine basınca hata görüyordu; artık önce "Takma ad seç" kutusu çıkar, ad alınır ve basılan düğme kendiliğinden gönderilir. Ad, soru cevaplarında kullanılanla aynıdır.
- "Hocayla yarış" skoru ve gizli cevap seçimi perdenin sol üstünde soru başlığının üstüne biniyordu; alt ortaya taşındı.
- İçerik paketi içe aktarılınca soru paketleri listesi yenilenmiyordu (veri doğru kaydediliyordu); düzeltildi.
- Canlıda gerçek hoca girişiyle denendi (deneme dersi sonunda silindi, gerçek derslere dokunulmadı): toplu hafta planı, misafir öğrenci, "Dersi tamamen sil", parmak, soru zarfı, sıkıldım uyarısı ve çekiliş, takım tablosu, hocayla yarış skoru, .amfi dışa ve içe aktarma. Öğrenci telefonu ekranı gerçek arayüzden açıldı; düğmeler göründü. Not: hocanın gizli cevabı soru süresi (varsayılan 20 sn) dolmadan verilmelidir.

## v0.16.0 (13 Kasım 2026)
Hocayla yarış.
- Perdede (ve kumandada) "🥊 Hocayla yarış" düğmesi bilgi yarışmasını sınıf-hoca düellosuna çevirir. Soru açıkken hoca kendi cevabını gizlice verir: sahnede şıklar yalnızca harfle (A, B, C…) gösterilir, kumandada metinleriyle; perdede yalnızca "✓ Hoca cevabını verdi" görünür. Cevap, sonuç açılana kadar değiştirilebilir.
- Sonuç açılınca hocanın doğru bilip bilmediği ve sınıfın doğru oranı gösterilir. Skor: hoca soruyu doğru bilirse hoca 1 puan, cevap verenlerin en az yarısı doğru bilirse sınıf 1 puan (ikisi birden puan alabilir). Skor "Hoca 3 – 5 Sınıf" olarak perdenin solunda durur; yalnızca sonucu açılmış ya da geçilmiş sorular sayılır, böylece skor hocanın cevabını önceden belli etmez.
- Öğrencilerin telefonunda değişiklik yok; mevcut puan tablosu, podyum ve takım modu aynen çalışır.
- Veritabanı: `0016_hocayla_yaris.sql` (tablolar `hoca_yaris`, `hoca_cevaplari`; RPC'ler `hoca_yaris_ayarla`, `hoca_cevapla`, `hoca_yaris_goster`; hoca yetkisi sahnede giriş, kumandada anahtar). Hocanın cevabı şık sırası oturuma göre karıştığı için metin olarak saklanır. `npm run sql-test` ile yerelde denendi (gizlilik, skor kuralları, yetki); Supabase'e 13 Kasım 2026'da uygulandı; RLS, anonim yetkiler (tabloları okuyamaz) ve yanlış anahtarın reddi sorguyla doğrulandı. Arayüz gerçek derste denenmedi.

## v0.15.0 (13 Kasım 2026)
Takım yarışması.
- Perdede (ve kumandada) "👥 Takım modu" düğmesi: hoca takım sayısını seçer (2 ile 6 arası, 🔴 Kırmızı, 🔵 Mavi, 🟢 Yeşil, 🟡 Sarı, 🟣 Mor, 🟠 Turuncu) ya da kapatır. Mod açılınca öğrenci telefonunda "Takımını seç" düğmeleri çıkar; yoklaması ya da takma adı olan her cihaz seçebilir.
- Bilgi yarışmasındaki puanlar takım bazında toplanır. Perdenin sağ altındaki tabloda her takımın üye başına ortalama puanı, toplam puanı ve üye sayısı canlı görünür; sıralama ortalamaya göredir (takımların üye sayısı eşit olmayabilir). Öğrenci ilk cevabını verince takımını değiştiremez (kazanan takıma geçip puan toplanamasın). Takım sayısı azalırsa dışarıda kalan üyeler yeniden seçer.
- Takım modu bilgi yarışmasının mevcut puanlamasını değiştirmez; bireysel puan tablosu ve podyum aynen çalışır.
- Veritabanı: `0015_takim_yarismasi.sql` (tablolar `takim_ayar`, `takim_uyeleri`; RPC'ler `takim_durumum`, `takim_sec` öğrenci için, `takim_goster`, `takim_ayarla` hoca ve kumanda için). `npm run sql-test` ile yerelde denendi (seçim kuralları, kilit, ortalama sıralaması, yetki); Supabase'e 13 Kasım 2026'da uygulandı; RLS, anonim yetkiler (tabloları okuyamaz) ve yanlış anahtarın reddi sorguyla doğrulandı. Arayüz gerçek derste denenmedi.

## v0.14.0 (13 Kasım 2026)
Sınıf etkileşimi: parmak kaldır, soru sor, sıkıldım ve çekiliş.
- **Öğrenci telefonunda üç düğme** (derse katılınca, ders bitene kadar): ✋ Parmak kaldır (basınca "Elini indir" olur), ❓ Soru sor (3-280 harflik yazılı soru) ve 😮‍💨 Sıkıldım ("Vazgeçtim" ile geri alınır). Düğmeleri yoklaması alınmış ya da takma ad almış cihaz kullanabilir; öğrencinin gördüğü adı kısadır ("Ahmet Y."). Öğrenci kendi son sorularını ve cevaplanıp cevaplanmadığını görür. Bekleyen en fazla 3 soru.
- **Perdede (sahne):** kaldırılan parmaklar sağ kenarda sırayla (ad ve sıra numarası; adına basınca söz verilmiş sayılıp iner, "Hepsini indir"), sorular sol altta soran kişinin adıyla zarf olarak (zarfa basınca soru büyük açılır, "Cevaplandı" ya da "Sonra bakarım"), altta "😮‍💨 3 / 40 sıkıldı" göstergesi.
- **Sıkıldım uyarısı:** sıkıldım diyenler katılanların yüzde 25'ine (en az 2 kişi) ulaşınca perdede tam ekran 😵 "Sınıf sıkıldı!" çıkar. "Dersi durdur, çekiliş yap" molayı açar ve sıkıldım diyenler arasından rastgele birini seçer; seçilen kişinin telefonunda "Sıra sende!", diğerlerinde "Ders kısa bir mola verdi" yazar. Kabul etmezse "yeniden çek" (en fazla 3 çekiliş, aynı kişi tekrar çıkmaz); "Anlattı, derse dön" ya da "Derse dön" molayı kapatır ve sıkıldım kayıtlarını sıfırlar. "Devam et" uyarıyı kapatır.
- **Kumanda (projeksiyonsuz ders):** aynı bilgiler hocanın telefonundaki kumandada "Sınıf" kartı olarak çıkar; parmaklar, sorular, sıkıldım sayısı, çekiliş ve mola oradan da yönetilir.
- Veritabanı: `0014_sinif_etkilesimi.sql` (tablolar `sinif_olaylari`, `sinif_durum`; RPC'ler `sinif_gonder`, `sinif_durumum` öğrenci için, `sinif_goster`, `sinif_komut` hoca ve kumanda için). Öğrenci tabloları okuyamaz. `npm run sql-test` ile yerelde denendi (cihaz doğrulama, sınırlar, çekiliş kuralları, yetki); Supabase'e 13 Kasım 2026'da uygulandı; RLS, anonim yetkiler (tabloyu okuyamaz, yalnızca öğrenci RPC'leri çalışır), Realtime ve yanlış anahtarın reddi sorguyla doğrulandı. Perde görünümü sahte verilerle tarayıcıda denendi; öğrenci telefonu ve gerçek derste uçtan uca denenmedi.

## v0.13.0 (13 Kasım 2026)
Hoca araçları: içerik paylaşma, toplu hafta planı, esnek sınıf listesi.
- **İçeriği paylaş:** Ders akışları sekmesinde "Dışa aktar" dersin akışlarını, sunum PDF'lerini ve soru bankasını tek bir `.amfi` dosyasına (ZIP) toplar; "İçe aktar" başka bir hocanın paketini kendi dersine ekler. Var olan içerik silinmez; sunumlar kendi kurulumunda yeniden işlenir (sayfa metinleri, telefon görselleri). Öğrenci listesi, şube ve yoklama pakete girmez. Paket doğrulanır (yabancı dosya, yeni sürüm, bozuk bağlantı reddedilir).
- **Haftalık planı topluca ekle:** Ders akışları sekmesine konu satırlarını yapıştırınca her satır bir akış olur (14 satır = 14 hafta). Satır başındaki "1.", "Hafta 1:" gibi numaralar atılır, akış "N. hafta: konu" adıyla açılır, mevcut akışların arkasına sıralanır.
- **Sınıf listesi:** Seçilenleri sil, görünenlerin hepsini seç ve "Listeyi tamamen sil". "Dersi sil" ikiye ayrıldı: "Bu şubeyi sil" yalnızca bu şubenin listesini ve yoklamasını siler; "Dersi tamamen sil" bütün şubeleri, dönemleri ve içeriği kaldırır (dersin adı yazılarak onaylanır).
- **Misafir öğrenci:** Başka şubede kayıtlı bir öğrenci bu şubenin listesine "misafir" olarak eklenir (asıl şubesi ve kendisi seçilir). Bu şubede yoklamaya ve etkinliklere katılır; yoklaması kendi şubesinin aynı akışla yapılmış (aynı hafta) oturumunda da var sayılır. Gelişim raporunda misafir öğrencinin cevapları henüz asıl şubeye taşınmıyor.
- Veritabanı: `0013_misafir_ogrenci.sql` (`students.asil_id`; asıl öğrenci başka şubede, aynı hocanın ve kendisi misafir olmayan bir kayıt olmalı). `npm run sql-test` ile yerelde denendi; Supabase'e 13 Kasım 2026'da uygulandı; sütun, iki tetikleyici ve anonim erişimin kapalı olduğu sorguyla doğrulandı.

## v0.12.0 (12 Kasım 2026)
Habersiz quiz.
- Kahoot'tan ayrı, sessiz bir ölçme modu. Ders (şube) sayfasındaki yeni "📝 Quiz" sekmesinden hoca bir soru paketinden (ya da bütün sorulardan) quiz açar: başlık, soru sayısı, süre (dakika), rastgele seçim ve "bitirince öğrenci kendi puanını görsün" seçenekleri vardır. Quiz 6 haneli bir kod alır; kod ekranda büyük gösterilir ve "Kodu perdede göster" ile tam ekran açılır.
- Öğrenci sitenin adresine girip aynı kod kutusuna quiz kodunu yazar (ders kodu değilse otomatik quiz ekranına geçilir), öğrenci numarasını girer ve soruları kendi hızında çözer. Soru sırası ve şıkların sırası her öğrencide farklıdır. Soruya numara kutucuklarıyla geçilir, süre içinde cevap değiştirilebilir, boş soru olursa bitirmeden önce uyarılır, süre dolunca quiz kendiliğinden biter. Bağlantı zayıfsa cevap telefonda tutulup sonra gönderilir; sayfa yenilenirse kaldığı yerden devam eder.
- Canlı sıralama yoktur. Hoca açık quizde kaç öğrencinin başladığını ve bitirdiğini canlı görür, "Quizi bitir" ile kapatır (bitirmeyenler o ana kadarki cevaplarla biter).
- Sonuçlar öğrenciye bağlı kaydedilir: öğrenci başına doğru sayısı, başarı, çözme süresi; soru bazında başarı (en zor soru üstte); Excel çıktısı (öğrenci sonuçları ve soru analizi iki sayfada); öğrenciye "yeniden hak ver" (denemesini silme).
- Gelişim raporu quiz cevaplarını da kullanır: "Kaynak" filtresiyle yarışma, quiz ya da ikisi birden. Quiz öğrenci numarasıyla girildiği için her cevap öğrenciye bağlanır; yarışmadaki "takma adla oynayan izlenemez" sınırı quiz için yoktur.
- Güvenlik: doğru cevap öğrenciye hiç gönderilmez, doğruluk sunucuda hesaplanır; numara şubenin listesinde olmalı; bir numara tek cihazdan, bir cihaz tek numarayla girer; süre ve kapanış sunucuda uygulanır; öğrenci tabloları okuyamaz, hoca yalnızca kendi şubesinin quizlerini görür.
- Veritabanı: `0012_quiz.sql` uygulandı (Supabase, 12 Kasım 2026; tablolar `quizzes`, `quiz_questions`, `quiz_attempts`, `quiz_answers`). Önce `npm run sql-test` ile yerelde denendi; uygulamadan sonra RLS, politikalar ve izinler sorguyla doğrulandı (anonim kullanıcı cevap ve denemeleri okuyamaz, quiz oluşturma ve kapatma yalnızca hocaya açık). Geri alınan işlemle ikinci deneme yapılmadı.
- Denendi: öğrenci akışı tarayıcıda sahte sunucu yanıtlarıyla uçtan uca (kod, numara, üç soru, bitirme, puan). Hoca ekranları giriş gerektirdiği için canlı denenmedi; sonuç hesabı 4, gelişim hesabı 10 birim testle denendi.

## v0.11.0 (12 Kasım 2026)
Öğrenci gelişim raporu.
- Ders (şube) sayfasında yeni "📈 Gelişim" sekmesi: bilgi yarışması cevaplarından öğrenci x konu başarısı. Üstte cevap sayısı, izlenen öğrenci, sınıf başarısı ve desteğe ihtiyacı olan öğrenci sayısı; "Sınıfın konuları" bölümünde en zayıf konu üstte olacak biçimde konu başarı çubukları ve o konuda zayıf kalan öğrenci sayısı.
- Öğrenci tablosu: cevap sayısı, başarı, eğilim (ilk yarı oturumlara göre son yarının farkı, yüzde puan), güçlü ve zayıf konu. Önce zayıflar, önce başarılılar, önce gerileyenler, numara ya da ada göre sıralanır; ad ya da numarayla aranır. Satır açılınca oturum oturum başarı çizgisi, ortalama süre, puan ve her konudaki başarı görünür. Hiç cevap vermemiş öğrenciler her sıralamada sonda durur.
- Konu ölçütü seçilebilir: Otomatik (sorudaki kazanım `#OUTCOME`, yoksa paket adı), Soru paketi, Kazanım ya da Bloom düzeyi (`#BLOOM`). Bir konuda yorum için en az 3 cevap gerekir; daha azında doğru/toplam gösterilir.
- Excel çıktısı: öğrenci özeti ve her konu için başarı yüzdesi (yetersiz veride boş).
- Cevaplar, o oturumda aynı cihazdan yoklama veren öğrenciye bağlanır. Takma adla oynayanlar ve yoklaması elle girilenler izlenemez; sayıları raporda uyarı olarak gösterilir.
- Veritabanı değişikliği yok: rapor mevcut `responses`, `attendance` ve `questions` kayıtlarından tarayıcıda hesaplanır. Hesaplama `src/lib/gelisim.ts` içinde, 8 birim testle denendi. Görünüm sahte verilerle tarayıcıda denendi; gerçek ders verisiyle henüz denenmedi (veritabanında yarışma cevabı yok).

## v0.10.0 (12 Kasım 2026)
Masaüstü uygulaması ve şifreyle giriş.
- Şifreyle giriş: giriş ekranında "Şifreyle" ve "E-posta bağlantısı" sekmeleri. Panelin üstündeki "🔑 Şifre" düğmesinden şifre belirlenir (en az 8 karakter); sonraki girişlerde e-posta beklenmez, ücretsiz planın saatte 2 e-posta sınırına da takılınmaz. Seçilen yöntem hatırlanır. Supabase tarafında ek ayar ya da migration gerekmedi.
- Masaüstü uygulaması (Windows): `masaustu/` klasöründeki Electron kabuğu, canlı siteyi kendi penceresinde açar. Pencere konumu hatırlanır, `F11` tam ekran, dış bağlantılar tarayıcıda açılır, bağlantı koparsa yeniden dener, kurulum adresi menüden değiştirilebilir. Web tarafı her yayında kendiliğinden güncellenir. Kurulum, ilk giriş ve derleme: `docs/MASAUSTU.md`.
- Uygulama imzalı değildir; Windows ilk kurulumda "Bilinmeyen yayıncı" uyarısı gösterir.
- Denendi: uygulama (hem `npm start` hem paketlenmiş `AmfiOS.exe`) `--sinama` kipiyle canlı siteyi yükledi. Kurulum dosyasının kendisi bu bilgisayarda kurulup çalıştırılmadı; şifreyle giriş ekranı tarayıcıda görsel olarak denendi, gerçek bir giriş denenmedi.

## v0.9.0 (12 Kasım 2026)
Soru paketleri: ders ve haftaya göre soru setleri, akışa topluca ekleme, seri yarışma.
- Soru paketi: ders içeriğinin soru bankasındaki sorular artık paketlere ayrılır (ör. "3. hafta: Kötülük problemi"). ZOMR dosyası yüklerken paket adı verilir (dosya adından önerilir); dosyada `#PAKET:ad` satırı varsa soru kendi paketine girer. Soru bankası paketlere göre gruplanır; paket yeniden adlandırılır, silinir, tek tek soru başka pakete taşınır.
- Akışa topluca ekleme: akış düzenleyicide "Soru paketi ekle" paneli. Paket, akışın sonuna, başına ya da seçilen bir adımın (ör. bir slaytın) arkasına tek seferde eklenir; sırayı karıştırma ve "ilk N soru" sınırı vardır. Adı akışın adıyla aynı olan paket (bu haftanın paketi) listenin başında çıkar. Her adım satırında "+ Soru" düğmesi konumu o adımın arkasına alır.
- Doğrudan yükleme: aynı panelden yeni bir ZOMR dosyası yüklenip tek adımda akışa eklenebilir.
- Seri yarışma: paketin yanındaki "Yarışma akışı oluştur" yalnızca o paketin sorularından oluşan yeni bir akış açar (slaytsız Kahoot tarzı yarışma).
- Panelde ve soru bankasında "nasıl çalışır" açıklaması eklendi.
- Düzeltme: akışa adım eklerken sıra numarası artık mevcut en büyük sıradan başlıyor. Eskiden ortadan bir adım silindikten sonra eklenen adım, sondakiyle aynı sıra numarasını alıp yanlış yere düşebiliyordu.
- Paket adı sorunun `ek` alanında (`ek.paket`) tutulur; yeni tablo ya da migration gerekmedi.
- Tarayıcıda denenmedi: hoca ekranları giriş gerektirir; saf mantık (gruplama, araya yerleştirme, karıştırma) 7 birim testle denendi.

## v0.8.0 (12 Kasım 2026)
Gençlere yönelik yeni görünüm ve ders sırasında bitirme düğmeleri.
- Dersi bitir: sahnede, kumandada, ders sayfasındaki oturum listesinde ve yoklama listesinde "Dersi bitir" düğmesi var. Bitince yoklama kapanır, perdede kapanış ekranı çıkar (katılan sayısı, yoklama listesi ve ana sayfa bağlantısı), öğrencilerin telefonunda "Ders bitti" görünür. Bitmiş ders yeniden açılabilir. Daha önce ders yalnızca yeni ders başlatılınca kapanıyordu.
- Ana sayfa: sahnede ve kumandada panele dönen düğme (ders açık kalır). Canlı dersler oturum listesinde "● canlı" etiketi taşır.
- Yeni tasarım dili: hareketli aurora arka plan, canlı pembe-mor-turkuaz paleti, başlıklar için Bricolage Grotesque yazı tipi, daha yuvarlak ve basınca tepki veren düğmeler, hareketli girişler. Hareketi azaltma tercihi olan cihazlarda animasyonlar durur.
- Perde: dönen QR için parlayan çerçeve, renkli katılım sayacı, geri sayım halkası (son çeyrekte kırmızı), gradyanlı ve gölgeli şıklar, doğru şıkta vurgu ve konfeti, ilk üçlü podyum ve madalyalı puan tablosu.
- Öğrenci telefonu: daha canlı karşılama ekranı, geri sayım halkası, büyük renkli şıklar, doğru cevapta konfeti, "Ders bitti" ekranı.
- Panel: yapışkan üst çubuk, derse göre renkli şeritli kartlar.
- Veritabanı: `0011_kumanda_dersi_bitir.sql` uygulandı (Supabase, 12 Kasım 2026; kumandaya `ders_bitir` ve `ders_ac` komutları). Önce `npm run sql-test` ile yerelde denendi, uygulamadan sonra fonksiyon tanımı ve izinleri sorguyla doğrulandı.
- Tarayıcıda yalnızca öğrenci giriş ekranı (masaüstü ve telefon boyutu) görsel olarak denendi; hoca ekranları giriş gerektirdiği için henüz canlı denenmedi.

## v0.7.0 (12 Kasım 2026)
Faz 4: tartışma araçları.
- Beyin fırtınası: hoca bir soru yazar, öğrenciler telefonlarından en çok 3 kısa fikir (2-40 harf) gönderir, perdede kelime bulutu oluşur; aynı fikri yazanlar birleşir ve yazı büyür. Uygunsuz fikir perdede ya da kumandada ✕ ile gizlenir.
- Şeytanın avukatı: iki taraflı oylama (varsayılan "Katılıyorum / Katılmıyorum", istenirse özel etiketler). Öğrenci taraf seçer, isterse 200 harfe kadar gerekçe yazar ve sonuç açılana kadar fikrini değiştirebilir. Oy sayıları ve gerekçeler hoca "Sonucu göster" diyene kadar öğrencilere ve perdeye gitmez; hoca kumandada her zaman görür. Oylama yeniden açılabilir.
- Video adımı: https adresi (YouTube bağlantıları çerezsiz gömülü oynatılır, diğerleri "Videoyu aç" bağlantısı olur). Telefon modunda öğrencinin telefonunda da oynar.
- Akış düzenleyicide "Tartışma etkinliği" formu. Kumanda yeni adımları gösterir, sonucu açar/kapatır.
- Gizlilik: katkılar öğrenci kimliğine ya da cihaz kimliğine bağlanmaz; yalnızca "aynı kişi mi" denetimi için oturum anahtarıyla karılmış bir özet tutulur. Öğrenci katkı tablosunu okuyamaz.
- Windows'ta `kurulum.sql` güncellik testi satır sonu (CRLF) farkından yanlışlıkla kırılıyordu; düzeltildi.
- Güvenlik danışmanı uyarısı: `rls_auto_enable()` fonksiyonunun Data API'den çağrılabilirliği 0010 ile kapatılır.
- Veritabanı: `0010_tartisma.sql` uygulandı (Supabase, 12 Kasım 2026; önce `npm run sql-test` ile yerelde denendi, uygulamadan sonra tablo, RLS, kısıtlar ve izinler sorguyla doğrulandı). Geri alınan işlemle ikinci deneme yapılmadı. Tarayıcıda uçtan uca deneme henüz yapılmadı.

## v0.6.2 (9 Kasım 2026)
Supabase duraklatma uyarısı düzeltildi.
- Sorun: Supabase, iki günde bir başarıyla çalışan "Supabase uyandırma" iş akışına rağmen projeyi "7 günden uzun süredir yeterli hareket görmedi" diye duraklatma listesine aldı ve 7 Kasım'da uyarı e-postası gönderdi (proje o gün duraklatılmamıştı). Eski iş akışı yalnızca `saglik()` çağırıyordu; bu fonksiyon `select true` döndürür ve hiçbir tabloya dokunmaz, Supabase bunu hareket saymadı. Hareketin tanımı Supabase belgelerinde yok.
- Yeni `uyandir()` fonksiyonu gerçek bir tabloya yazar (`ozel.nabiz`, en fazla saatte bir) ve dersler ile öğrenciler tablolarını okur. İş akışı artık bunu çağırır. `saglik()` panelin bağlantı göstergesi için aynen kalır.
- Veritabanı: `0009_uyandir.sql` uygulandı (Supabase SQL Editor, 9 Kasım 2026; önce geri alınan bir işlemle denendi). Uyarının geçtiğini sonraki hafta Supabase panelinden izlemek gerekir.

## v0.6.1 (26 Ekim 2026)
Çok şubeli düzende karışıklığı önleyen düzeltmeler (6 7 şubeli bir derste hangi şubenin açık olduğu ve hangi çıktının hangi şubeye ait olduğu belli olsun).
- Şube adı perdede, kumandada ve öğrenci telefonunda görünür: "Din Felsefesi I · B". Şubesiz derslerde değişen bir şey olmaz.
- Excel çıktılarının dosya adı dersin kodunu ya da adını, şubeyi ve dönemi taşır (ör. `Yoklama Din Felsefesi I B 2026 Güz 26.10.2026.xlsx`); yedi şubenin dosyaları artık aynı ada sahip olmaz.
- Yanlış şubenin öğrencisi giremez; uyarı metni artık "bu şubenin listesinde yok, kendi şubenin kodunu ya da QR kodunu kullan" der.
- Şube çubuğundaki öğrenci sayıları liste kaydedilince hemen güncellenir.
- Oturum sayfasında dönem de görünür.
- Tarayıcıda denendi: 3 şubeli ders açma, her şubeye ayrı liste, bir şubenin oturumuna başka şubenin öğrencisinin girememesi, hafta planı, önceki dönemin yapısıyla yeni dönem planlama (içerik ve haftalar ortak, listeler boş).
- Veritabanı: `0008_sube_gorunur.sql` uygulandı (Supabase SQL Editor, 26 Ekim 2026; önce geri alınan bir işlemle denendi). Yalnızca üç fonksiyonun döndürdüğü ders adı metni değişti.

## v0.6.0 (26 Ekim 2026)
Dönemler, şubeler ve hafta planı: sistem bir seferlik ders gibi değil, yıllarca süren bir ders düzeni gibi çalışır.
- Dönem: "2026-2027 Güz" gibi ayrı bir kayıt. Başlangıç tarihiyle sıralanır, gelecek dönemler önceden açılabilir. Panelde dönem seçici ve dönemin adını değiştirme vardır.
- Şube: bir dersin o dönemdeki kolu (A, B, C...). Her şubenin kendi sınıf listesi, oturumları ve yoklaması, dolayısıyla ayrı Excel çıktısı vardır. Derse tek seferde birden çok şube açılabilir ("A, B, C"); ders sayfasında kardeş şubeler arasında geçilir, şube eklenir, ad, kod ve şube düzenlenir.
- Panel dönem ve derse göre yeniden düzenlendi: dönemdeki her ders ve şubeleri tek kartta görünür.
- Yeni dönem planla: bir önceki dönemin ders ve şube yapısı boş sınıf listeleriyle kopyalanır. İçerik (akışlar, sunumlar, sorular) zaten ortaktır, yani 2026-2027 Güz'de hazırlanan her şey 2027-2028 Güz'de de geçerlidir.
- Hafta planı: satırlar haftalar (içerikteki akışlar), sütunlar şubeler. Hangi şubede hangi hafta işlendi, yoklamaya kaç kişi katıldı görünür; işlenmemiş haftayı "Başlat" ile o şubede doğrudan başlatırsın. Haftalar okla yeniden sıralanır ve hafta eklenir.
- Var olan dersin "2026 Güz" dönemine bağlandı; öğrenci listesi ve oturumlar olduğu gibi duruyor.
- PPTX/PPT dönüştürme (eski Faz 2c) kullanıcı kararıyla kaldırıldı: sunumlar PDF olarak yüklenir.
- Veritabanı: `0007_donem_sube_plan.sql` uygulandı (Supabase SQL Editor, 26 Ekim 2026; önce geri alınan bir işlem içinde 0003 ile 0007 arası testleriyle denendi, gerçek dersin dönem bağlantısı orada doğrulandı).

## v0.5.0 (25 Ekim 2026)
Faz 2b: yalnız telefon modu.
- Ders başlatırken "Projeksiyon yok" kutusu: ders telefondaki kumandada açılır, perdede görünecek slayt öğrencilerin telefonunda görünür. Öğrenciler sitenin adresine girip kumandada yazan 6 haneli kodla katılır; yoklama açıksa yoklama da bu kodla alınır.
- Sunum yüklenirken her sayfanın küçültülmüş bir görseli (en uzun kenarı 900 piksel, WebP) hazırlanıp depoya yüklenir. Önceden yüklenmiş sunumlar için sunum kitaplığında "Telefon görsellerini hazırla" düğmesi var.
- Öğrenci görseli yalnızca telefon modundaki açık dersin perdedeki slaytı için okuyabilir; sıradaki slaytı önceden indiremez, ders bitince hiçbir görsele erişemez (veritabanı kuralı).
- Kumanda: perdedeki slaytın görselini gösterir; telefon modunu dersin içinde açıp kapatma düğmesi vardır. Oturum listesinden de kumandaya geçilir.
- Telefon modunda soru sonucunda ilk 5 öğrenci telefonlarında da görünür (perde yok).
- Sunum ya da içerik silinince sayfa görselleri de depodan silinir.
- Giriş ekranı: e-posta sınırına takılınca gerçek nedeni söyler (ücretsiz e-posta saatte 2 ile sınırlı). `docs/KURULUM.md` kendi e-posta sunucusunu bağlama adımlarını anlatır.
- Tarayıcıda denendi: sunum yükleyince görseller üretilir; girişsiz (anon) öğrenci yalnızca perdedeki slaytın görselini okur, kumandadan ilerleyince erişim de ilerler, telefon modu kapanınca tamamen kapanır.
- Veritabanı: `0006_telefon_modu.sql` uygulandı (Supabase SQL Editor, 25 Ekim 2026; önce geri alınan bir işlem içinde 0003 ile 0006 arası testleriyle denendi).

## v0.4.0 (19 Ekim 2026)
Faz 3: soru bankası ve bilgi yarışması.
- Soru bankası: ders içeriğine bağlı, her yıl kullanılır. ZOMR biçimindeki sorular (#QUESTION, #CORRECT, #WRONG; isteğe bağlı #EASINESS, #BLOOM, #OUTCOME) yapıştırılarak ya da .txt dosyasından içe aktarılır. Hatalı sorular nedeniyle listelenir, sağlamlar alınır. Her sorunun cevap süresi ayrı ayarlanır.
- Akışa soru adımı: bankadan seçilen sorular slaytların arasına eklenir; yalnızca sorulardan oluşan akışla slaytsız yarışma yapılır.
- Sahne: soru, renkli ve harfli şıklar (her oturumda karışık sıra), geri sayım ve gelen cevap sayısı. Süre bitince ya da "Cevabı göster" ile doğru şık, şıklara göre dağılım ve ilk 5. Her an açılabilen puan tablosu (ilk 10).
- Puan: doğru cevap 500 ile 1000 arası, ne kadar erken o kadar çok; yanlış 0. Doğruluk ve puan sunucuda hesaplanır.
- Öğrenci telefonu: aynı renkli şık düğmeleri; sonuçta doğru/yanlış, puan, toplam ve sıra. Yoklaması alınan öğrenci adıyla ("Ali Y."), yoklamasız derste takma adla yarışır.
- Kumanda: soruyu, şıkları, cevap sayısını ve ilk 5'i gösterir; "Cevabı göster" düğmesi.
- Oturum sayfası: yarışma sonuçları tablosu ve Excel'e aktarma.
- Veritabanı: `0005_bilgi_yarismasi.sql` uygulandı (Supabase SQL Editor, 19 Ekim 2026; önce geri alınan bir işlem içinde 0003, 0004 ve 0005 testleriyle denendi).

## v0.3.1 (19 Ekim 2026)
Dersler yıllarca kullanılabilsin.
- Ders içeriği: akışlar ve sunumlar artık dönemden bağımsız bir ders içeriğinde durur. Her dönemin dersi (sınıf listesi, oturumlar, yoklamalar) bu içeriğe bağlanır. Aynı içerik birden fazla döneme bağlanabilir; içerikte yapılan değişiklik hepsinde görünür.
- Ders sayfasında "Bu dersin yeni dönemini aç": aynı içerikle yeni dönem açılır, sınıf listesi ve yoklamalar boş başlar.
- Yeni ders açarken önceki bir dersin içeriği seçilebilir. Seçilmezse dersin adıyla yeni içerik açılır.
- Bir dönemin dersi silinince içerik silinmez. Hiçbir döneme bağlı olmayan içerikler panelde listelenir; buradan silinebilir (sunum dosyalarıyla birlikte).
- Karekodsuz başlatma: ders başlatırken "Yoklama al" kutusu kaldırılırsa yoklama kapalı başlar, perdede QR çıkmaz; gerekirse dersin içinde açılır. Yoklamasız derste sınıf listesi gerekmez.
- Veritabanı: `0004_ders_icerigi.sql` uygulandı (Supabase SQL Editor, 19 Ekim 2026; önce geri alınan bir işlem içinde testleriyle denendi). Mevcut ders için kendi adıyla bir içerik açıldı.

## v0.3.0 (19 Ekim 2026)
Faz 2a: ders akışı ve slayt.
- Ders akışları: her derse haftalık akışlar açılır. Akış, perdede sırayla gösterilecek adımlardır (şimdilik yoklama ve slayt). Adımlar sürüklenerek ya da oklarla sıralanır, silinir.
- Sunum yükleme (PDF): her sayfa akışa ayrı bir adım olarak eklenir. Sayfaların metni yüklerken tarayıcıda çıkarılır. Sunumlar dersin kitaplığında durur, başka akışlarda da kullanılabilir. PPTX/PPT desteği Faz 2c'de gelecek.
- Sahne: akışın o anki adımı yoklamaysa QR ekranı, slaytsa slayt tam ekran görünür. Klavyenin ok tuşları, PageUp/PageDown ve boşluk ile (sunum kumandaları da bu tuşları gönderir) ilerlenir.
- Kumanda: sahnedeki "Kumanda" düğmesi hocaya özel bir QR gösterir; telefonla okutunca giriş gerekmeden önceki/sonraki, adım listesi, yoklama aç/kapat ve ders kodu telefonda olur.
- Ders kodu: perdede 6 haneli, dakikada bir değişen bir kod görünür. Geç gelen öğrenci sitenin adresine girip kodu yazar; yoklama açıksa yoklamaya da yazılır.
- Öğrenci ekranı: katıldıktan sonra telefonda perdedeki slaytın metni görünür, slayt değişince kendiliğinden güncellenir.
- Sitenin kök adresi öğrenciye ders kodu formunu açar; giriş yapmış hoca doğrudan paneline gider.
- Ders silinince sunum dosyaları da depodan silinir.
- `npm run sql-test`: migration'lar ve SQL testleri bilgisayarda Postgres kurmadan (PGlite ile) denenir.
- Veritabanı: `0003_ders_akisi.sql` uygulandı (Supabase SQL Editor, 19 Ekim 2026; önce geri alınan bir işlem içinde testleriyle denendi).

## v0.2.2 (18 Ekim 2026)
- Sınıf listesi yapıştırma: boşlukla ayrılmış satırlar da okunur ("22010101001 Ali Yılmaz" gibi, PDF, Word ya da web sayfasından kopyalanan listeler). Önceden bu satırların hepsi atlanıyordu.
- Excel dar sütundaki numarayı "2,2E+10" diye kopyaladığında uyarı çıkar; hiç öğrenci bulunamazsa beklenen biçim gösterilir.
- Bu kurulumda hoca hesabı başka bir e-posta adresine taşındı, mevcut ders de yeni hesaba geçti (Supabase SQL Editor, elle, 18 Ekim 2026). Migration değişmedi.

## v0.2.1 (18 Ekim 2026)
Bağımsız kurulum: program başka hocalara verilebilir, her kopya kendi başına çalışır.
- Supabase adresi ve anahtarı koddan çıkarıldı; site bunları `public/ayarlar.json` dosyasından okur. Dosya doldurulmamışsa "Kurulum tamamlanmamış" ekranı çıkar.
- Site göreli yollarla derlenir; depo adı ne olursa olsun çalışır.
- Hoca e-postası migration'dan çıkarıldı. Yeni kurulumda siteye ilk giren hoca "Kurulumu sahiplen" ile sahibi olur.
- `supabase/kurulum.sql`: yeni kurulum için bütün migration'lar tek dosyada (`npm run kurulum-sql` ile üretilir, test güncelliğini denetler).
- `docs/KURULUM.md`: başka bir hocanın kendi kopyasını kurması için adım adım kılavuz.
- Supabase uyandırma iş akışı adresi `ayarlar.json`'dan okur.

## v0.2.0 (18 Ekim 2026)
Faz 1: QR yoklama uçtan uca.
- Hoca girişi: e-postaya gelen tek kullanımlık bağlantı (şifresiz). Yalnızca `teachers` listesindeki adresler ders açabilir.
- Ders ekleme ve silme
- Sınıf listesi: OBS Excel dosyası, CSV ya da Excel'den kopyala-yapıştır ile içe aktarma; tek öğrenci ekleme, silme, arama
- Oturum başlatma ve sahne ekranı: 10 saniyede bir değişen QR, canlı katılım sayacı ve katılanların kısa adları ("Ali Y.")
- Öğrenci sayfası: QR okut, numara gir, yoklama alındı. Eski kod, liste dışı numara ve aynı telefondan ikinci numara reddedilir.
- Oturum yoklama listesi: var/yok görünümü, elle ekleme ve çıkarma, yoklamayı kapatma ve yeniden açma
- Yoklama raporu: öğrenci başına katılım oranı; oturum ve dönem raporunu Excel'e aktarma
- GitHub Actions: yayından önce testler çalışır; `vX.Y.Z:` ile başlayan commit'lere otomatik sürüm etiketi atılır
- Veritabanı: `0002_yoklama.sql` (tablolar, RLS, `qr_token`, `katilim_bileti`, `check_in` RPC'leri). Uygulandı (Supabase SQL Editor, `kurulum.sql` ile, 18 Ekim 2026).

## v0.1.0 (18 Ekim 2026)
- Vite + React + TypeScript + Tailwind iskeleti
- Sayfalar: `#/panel` (hoca), `#/sahne/:oturumId` (projeksiyon), `#/katil` (öğrenci)
- Supabase istemcisi; panelde canlı bağlantı göstergesi
- GitHub Actions: Pages'e otomatik yayın, iki günde bir Supabase uyandırma
- Veritabanı: `0001_saglik.sql` uygulandı (Supabase SQL Editor, 18 Ekim 2026)

## v0.0.1 (18 Ekim 2026)
- Proje başlatıldı: CLAUDE.md, mimari, yol haritası, prototip incelemesi.
