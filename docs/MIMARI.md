# Mimari

## Dağıtım modeli

Her hoca kendi kopyasını kurar: kendi GitHub deposu (site) ve kendi Supabase projesi (veri). Kurulumlar arasında hiçbir bağ yoktur. Site, hangi Supabase projesine bağlanacağını yanındaki `ayarlar.json` dosyasından okur; derleme sırasında sabit adres gömülmez ve site göreli yollarla derlendiği için hangi adreste yayınlanırsa yayınlansın çalışır. Yeni kurulumun `teachers` tablosu boştur; siteye ilk giren hoca `kurulumu_sahiplen()` ile sahibi olur. Kurulum adımları: `docs/KURULUM.md`.

## Üç parça

```
 Projeksiyon (hoca)            Öğrenci telefonları
 /sahne  /panel                /katil?s=...&t=...
        \                         /
         \                       /
          Supabase (Postgres + Auth + Realtime)
```

- **Hoca paneli (`/panel`)**: Giriş yapılan alan. Ders, hafta, içerik, sınıf listesi, raporlar.
- **Sahne (`/sahne/:sessionId`)**: Projeksiyonda açık kalan ekran. QR, slayt, quiz sonuçları, oyunlar. Hoca akışı buradan ya da kendi telefonundan (uzaktan kumanda görünümü) yönetir.
- **Öğrenci (`/katil`)**: Girişsiz. QR'dan gelir, numara girer, sonra o anki adımı görür.

## Veri modeli

Faz 1 itibarıyla kurulu olanlar (`0002_yoklama.sql`):

| Tablo | Alanlar | Not |
|---|---|---|
| `teachers` | eposta, ad_soyad, unvan | İzin listesi. Burada olmayan e-posta giriş yapsa da ders açamaz. Data API'ye kapalı |
| `courses` | id, teacher_id, ad, kod, donem | Hocaya ait |
| `students` | id, course_id, ogrenci_no, ad_soyad | Excel'den içe aktarılır; (course_id, ogrenci_no) tekil |
| `sessions` | id, course_id, baslik, yoklama_acik, basladi, bitti | Canlı ders oturumu |
| `ozel.session_secrets` | session_id, anahtar | Oturumun gizli anahtarı. `ozel` şeması API'ye kapalı, hiçbir rol doğrudan okuyamaz |
| `attendance` | session_id, student_id, cihaz_id, yontem (qr/elle), zaman | (session_id, student_id) ve (session_id, cihaz_id) tekil |

**Dönem ve şube** (`0007_donem_sube_plan.sql`, kullanıcı kararı 26 Ekim 2026): yapı üç katmandır: `subjects` (içerik) → `terms` (dönem) → `courses` (şube). Bir dönemde bir içeriğin birden çok şubesi olabilir (A, B, C...); her şube kendi `students`, `sessions` ve `attendance` kayıtlarını taşır, yani sınıf listesi, yoklama ve Excel çıktısı şube bazındadır. İçerik (akışlar, sunumlar, sorular) bütün şubeler ve dönemler için ortaktır.

| Tablo | Alanlar | Not |
|---|---|---|
| `terms` | id, teacher_id, ad, baslangic | Akademik dönem ("2026-2027 Güz"); başlangıç tarihiyle sıralanır, önceden açılabilir. Adı hocada tekil |
| `courses` (+) | term_id, sube | Dönemdeki şube. (dönem, içerik, şube adı) tekil. `courses.donem` metni dönem adından kendiliğinden doldurulur |
| `lessons` (+) | sira | İçerikteki akışın hafta sırası |

RPC: `hafta_plani(dönem, içerik)` (şube x hafta özeti: oturum, yoklamaya katılan, sınıf mevcudu), `donemi_planla(ad, tarih, kaynak dönem)` (ders ve şube yapısını boş listelerle kopyalar), `akislari_sirala(içerik, akışlar)`.

Eski istemciler dönem metniyle ders açabilir: tetikleyici dönemi bulur ya da açar.

**Ders içeriği ve dönem** (`0004_ders_icerigi.sql`, kullanıcı kararı 19 Ekim 2026): hoca dersleri her yıl yeniden kullanır. `subjects` (ders içeriği: akışlar ve sunumlar) dönemden bağımsızdır; `courses` bir dönemin dersidir (sınıf listesi, oturumlar, yoklamalar) ve bir içeriğe bağlanır. Aynı içerik birden fazla döneme bağlanabilir; değişiklik hepsine yansır. İçerik seçilmeden açılan derse dersin adıyla içerik kendiliğinden açılır (tetikleyici). Dersi olan içerik silinemez.

| Tablo | Alanlar | Not |
|---|---|---|
| `subjects` | id, teacher_id, ad | Ders içeriği |
| `courses` (+) | subject_id | Dönemin dersinin bağlı olduğu içerik |

Faz 2a ile gelenler (`0003_ders_akisi.sql`; 0004'ten beri sunum ve akışlar `course_id` yerine `subject_id` taşır):

| Tablo | Alanlar | Not |
|---|---|---|
| `presentations` | id, course_id, ad, kaynak, durum, sayfa_sayisi, metinler | Sunum kitaplığı. Dosya depoda: `sunumlar/<içerik id>/<sunum id>.pdf`. `metinler` her sayfanın metni (yüklerken tarayıcıda çıkarılır) |
| `lessons` | id, course_id, ad | Ders akışı (ör. "3. hafta") |
| `lesson_steps` | id, lesson_id, sira, tur, presentation_id, sayfa_no, ayar | Akış adımı. `tur`: yoklama, slayt; sonraki fazlarda video, beyin fırtınası, quiz. `ayar` etkinliğe özel ayarlar için |
| `sessions` (+) | lesson_id, aktif_adim | Oturumda izlenen akış ve perdedeki adım |
| `ozel.session_secrets` (+) | kumanda | Kumanda anahtarı |

Faz 3 ile gelenler (`0005_bilgi_yarismasi.sql`):

| Tablo | Alanlar | Not |
|---|---|---|
| `questions` | id, subject_id, soru, dogru, yanlislar, sure_sn, ek | Soru bankası, ders içeriğine bağlı. `ek`: ZOMR'daki #EASINESS, #BLOOM, #OUTCOME |
| `lesson_steps` (+) | question_id | `tur = 'soru'` adımı |
| `sessions` (+) | soru_durum, soru_basladi | Perdeye soru adımı gelince tetikleyici `acik` yapar ve zamanı yazar; `sonuc` doğru cevabı açıklar |
| `session_players` | session_id, cihaz_id, takma_ad | Yoklamasız derste takma ad; oturumda tekil |
| `responses` | session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms | Bir cihaz bir soruya bir kez cevap verir |

**Yarışma güvenliği:** Şıkların sırası oturum ve soru kimliğinden türetilen bir sıralamayla karışır, herkese aynı görünür. Öğrenci şıkkın sırasını gönderir; `cevap_ver()` sırayı yeniden hesaplar, süreyi (1,5 sn pay ile) ve doğruluğu sunucuda denetler, puanı kendisi yazar. Doğru şık `soru_durum = 'sonuc'` olana kadar hiçbir yanıtta yer almaz.

Faz 4 ile gelenler (`0010_tartisma.sql`): `lesson_steps.tur` değerleri `fikir` (beyin fırtınası), `oylama` (şeytanın avukatı) ve `video` olarak genişler; ayarları `ayar` jsonb alanında durur (`soru`, `etiketler`, `url`, `baslik`) ve tablo kısıtıyla denetlenir (video adresi yalnızca https).

| Tablo | Alanlar | Not |
|---|---|---|
| `contributions` | id, session_id, step_id, kisi, taraf, metin, gizli, zaman | Fikir ve oylar. `kisi`: oturum anahtarıyla karılmış özet (kimlik değil); oylamada kişi başına tek satır (`taraf` dolu), beyin fırtınasında en çok 3. Öğrenci doğrudan okuyamaz; hoca okur, yalnızca `gizli` alanını değiştirir |

**Habersiz quiz** (v0.12.0, `0012_quiz.sql`): canlı yarışmadan bağımsız. Tablolar: `quizzes` (şubeye bağlı; 6 haneli `kod`, açık quizler arasında tekil; `sure_dk`, `sonuc_ogrenciye`, `durum`), `quiz_questions` (quizin soruları), `quiz_attempts` (öğrenci başına tek deneme, `cihaz_id` ile tek cihaz kuralı), `quiz_answers` (cevap; `quiz_id` ve `student_id` sorgu kolaylığı için denormalize). Öğrenci (anon) yalnızca RPC'lerle çalışır: `quiz_bul`, `quiz_baslat` (kod + öğrenci numarası, devam ettirir), `quiz_cevapla`, `quiz_bitir`; hoca `quiz_olustur` ve `quiz_kapat` ile yönetir, tabloları RLS ile yalnızca kendi şubesi için okur. Şık ve soru sırası denemeye göre karışır, doğru cevap öğrenciye gönderilmez, doğruluk sunucuda hesaplanır, süre deneme başladığı andan işler (10 sn pay). Gelişim raporu bu cevapları `student_id` üzerinden doğrudan öğrenciye bağlar.

**Gelişim raporu** (v0.11.0): ayrı tablo yoktur. Hoca `responses` (cevaplar), `attendance` (yoklama, cihaz kimliğiyle) ve `questions` (konu bilgisi) kayıtlarını RLS izin verdiği ölçüde okur ve rapor tarayıcıda hesaplanır (`src/lib/gelisim.ts`). Cevap, `(oturum, cihaz_id)` çifti üzerinden o oturumda yoklama veren öğrenciye bağlanır; yoklaması olmayan (takma adlı) cevap izlenemez. Konu, sorunun `ek.outcome` (kazanım), `ek.paket` ya da `ek.bloom` alanından gelir. Veri büyürse (dönem başına ~75 bin satır) özet hesaplama sunucuya (RPC) taşınabilir.

**Soru paketleri** (v0.9.0): paket ayrı bir tablo değildir; her sorunun `questions.ek.paket` alanında paket adı yazar (ZOMR dosyasındaki `#PAKET:` etiketi de buraya düşer). Paket listesi sorulardan türetilir, paket yeniden adlandırma ve taşıma ilgili soruların `ek` alanını günceller. Akışa ekleme `lesson_steps`'e `tur = 'soru'` satırları ekler; araya yerleştirme için yeni adımlar sona yazılıp `akis_sirala()` ile istenen sıraya alınır.

`katki_gonder()` (girişsiz) kuralları sunucuda uygular. Açık/kapalı durum bilgi yarışmasındaki `sessions.soru_durum` alanını paylaşır; oylamada sayılar ve gerekçeler `sonuc` olana kadar `ders_durumu()` yanıtına girmez (kumanda hariç).

RLS: Hoca yalnızca kendi `courses` kayıtlarını (ve bunlara bağlı sunum, akış ve adımları) ve bunlara bağlı öğrenci, oturum ve yoklamaları görür. Öğrenci (anon) hiçbir tabloyu okuyamaz ve yazamaz; yalnızca `katilim_bileti()`, `check_in()`, `kodla_katil()` ve `ders_durumu()` RPC'lerini çağırır (`SECURITY DEFINER`). Kumanda (girişsiz) `kumanda_durumu()` ve `kumanda_komut()` ile, oturumun kumanda anahtarını vererek çalışır.

## Yoklama akışı

1. Hoca oturumu başlatır. Veritabanı oturuma rastgele bir gizli anahtar üretir.
2. Sahne ekranı `qr_token(oturum)` ile güncel kodu alır. Kod, anahtar ile 10 saniyelik zaman penceresinden türetilir (SHA-256). Her 10 saniyede veritabanına yazma yapılmaz.
3. QR linki: `https://zapedu.app/#/katil?s=<oturum>&t=<kod>`.
4. Öğrenci QR'ı okuttuğunda sayfa hemen `katilim_bileti(oturum, kod, cihaz_id)` çağırır. Kod son 3 pencereden biriyse (en fazla 30 sn) cihaza bağlı, 3 dakika geçerli bir bilet döner. Kod adres çubuğundan silinir.
5. Öğrenci numarasını girer, `check_in(oturum, bilet, cihaz_id, numara)` çağrılır. Kontroller: yoklama açık mı, bilet bu cihaza ait ve süresi içinde mi, numara dersin listesinde mi, bu numara başka cihazdan girilmiş mi, bu cihazdan başka numara girilmiş mi.
6. Başarılıysa öğrenciye adı kısaltılmış olarak ("Ali Y.") gösterilir; sahne ekranı Realtime ile kaydı alır.

Bilet aşaması sayesinde öğrenci numarasını yazarken acele etmek zorunda kalmaz, ama eski bir QR fotoğrafı ya da dışarıya gönderilen link 30 saniye sonra işe yaramaz. Bu yöntem sahteciliği tamamen engellemez (sınıftaki biri linki anında dışarı gönderebilir) ama ciddi şekilde zorlaştırır. İleride ek önlem gerekirse ders sonunda rastgele "yeniden doğrulama" adımı eklenebilir.

## Giriş (hoca)

Supabase Auth, e-postaya gelen tek kullanımlık bağlantı (magic link), PKCE akışı. HashRouter ile çakışmasın diye bağlantı siteye `?code=...` ile döner, uygulama oturumu açınca bu parametreyi adresten siler. PKCE gereği bağlantı, istendiği tarayıcıda açılmalıdır.

Supabase panelinde gereken ayar: Authentication > URL Configuration > Site URL `https://zapedu.app/` (github.io adresi de izinli listede), Redirect URLs listesinde aynı adres ve yerel geliştirme için `http://localhost:5173/`.

## Gerçek zaman stratejisi

- **Yoklama**: sahne ekranı yoklamayı kısa aralıklı sorguyla ve Broadcast bildirimleriyle izler. `postgres_changes` kullanılmaz: 0075'ten beri hiçbir tablo `supabase_realtime` yayınında değildir.
- **Ders durumu** (Faz 2a'dan itibaren): perdedeki adımı hoca (sahne ya da kumanda) `sessions.aktif_adim` ile değiştirir. Sahne bunu `ders_durumu()` sorgusu ve `oturum:<id>` Broadcast kanalıyla alır (postgres_changes yok). Öğrenci tablo okumaz: `sessions` üzerindeki tetikleyici durumu `realtime.send()` ile herkese açık `oturum:<id>` Broadcast kanalına yayınlar (yalnızca ders adı, adım ve slayt metni); öğrenci ve kumanda bu kanalı dinler, ayrıca yedek olarak `ders_durumu()` ile sorar.
- **Quiz cevapları**: `submit_response()` ile veritabanına yazılır (raporlanacağı için). Sahne ekranı sayıları dinler.
- **Oyunlar** (halat çekme, kovalamaca): Realtime Broadcast kanalı `session:<id>`. Öğrenci telefonu dokunuşları kendi içinde toplar ve en fazla saniyede 2-3 mesaj gönderir. Veritabanına yazılmaz, sadece oyun sonucu kaydedilir.

## Mesaj bütçesi (kaba hesap)

150 öğrenci, 90 dakikalık ders, adım/slayt değişimi 80 kez: 80 x 150 = 12.000 mesaj.
Oyun: 150 öğrenci x 2 mesaj/sn x 120 sn = 36.000 mesaj, sahneye yayın dahil yaklaşık 2 katı.
Ders başına ~100.000 mesaj, ayda 12 ders yaklaşık 1,2 milyon. Free planın 2 milyon sınırının altında ama oyun sayısı arttıkça izlenmeli. Birden fazla hoca kullanmaya başladığında plan yeniden değerlendirilecek.

### Beceri aşaması (Hedefi Vur)

Atışlar Realtime ile yayımlanmaz; **ek Broadcast mesajı 0'dır**. Telefon sonuç açılınca `hedef_baslat`, dokununca `hedef_at` RPC'sini çağırır, perde `hedef_goster` ile 1,5 saniyede bir okur. 200 öğrenci ve 20 soruda en çok 4.000 `hedef_baslat` (her oyunda, sonuç açılınca, öğrenci başına 1; oyun başka ise hemen döner), 4.000 `hedef_at` ve 4.000 `hedef_benim`; perde okuması dakikada 40 istek. Puan ve isabet sunucuda hesaplanır: telefon yalnızca nişanın açılışından dokunuşa kadar geçen süreyi gönderir, süre sunucu saatiyle sınırlanır. Sınır: nişan yolu telefonda da bilindiği için özel hazırlanmış bir betik iyi anı seçebilir.

### Beceri aşaması (Keskin Nişancı)

Burada da **ek Broadcast mesajı 0'dır**. Telefon sonuç açılınca `nisan_baslat` (mermi ve sahne tohumu), atışlar bitince tek `nisan_gonder` (en çok 3 atış) çağırır; perde `nisan_goster` ile 1,5 saniyede bir okur. `hedef_baslat` ile `nisan_baslat` her oyunda sonuç açılınca birer kez çağrılır ve oyun başka ise hemen döner: 200 öğrenci ve 20 soruda en çok 4.000 `nisan_baslat`, 4.000 `nisan_gonder`, 4.000 `nisan_benim`. Hedeflerin yeri tohum ve süreden sunucuda yeniden hesaplanır; aynı hedefi vuranlar sunucu saatine göre sıralanır. Sınır: nişan noktası parmaktan geldiği için istemciden alınır; hazırlanmış bir betik kusursuz nişan alabilir.

### Beceri aşaması (Mahalle Kapışması)

**Ek Broadcast mesajı 0'dır.** Telefon sonuç açılınca `kavga_baslat`, hamle seçince tek `kavga_hamle` çağırır; hamle ekranı açılırken ve perdede `kavga_goster` (ad ve cihaz içermeyen takım özeti) okunur, perde 1,5 saniyede bir sorar. 200 öğrenci ve 20 soruda en çok 4.000 `kavga_baslat`, 4.000 `kavga_hamle`, 4.000 `kavga_goster`. Sunucu hak, takım, hedef ve süreyi denetler; canlar yazılan hamlelerden ortak kurallarla (`src/lib/kavga.ts`) hesaplanır.

Not: sonuç açılınca her telefon `hedef_baslat` ve `nisan_baslat` çağrılarını oyun ne olursa olsun yapar, `kavga_baslat` ise soruyu cevaplayan telefondan gider; oyun başka ise hepsi hemen döner.

## Slaytlar

PPTX'i tarayıcıda birebir çizmek güvenilir değil. Hoca sunumu **PDF olarak** yükler, pdf.js ile sayfa sayfa gösterilir, görüntü birebir korunur. PPTX/PPT yüklenirse Faz 2c'de GitHub Actions'taki LibreOffice ile PDF'e çevrilecek.

- PDF özel `sunumlar` kovasındadır; sahne 6 saat geçerli imzalı adresle açar. Öğrenci dosyaya erişmez, yalnızca sayfa metnini görür (Faz 2b'de yalnız telefon modu için küçültülmüş görüntüler eklenecek).
- Sayfa metni yüklerken pdf.js ile çıkarılır ve `presentations.metinler` dizisine yazılır.

## Telefon modu

`sessions.telefon_modu` açıkken ders projeksiyonsuz yürütülür: hoca telefonundaki kumandadan yönetir. Perdedeki slayt öğrencilerin telefonunda telefon modundan bağımsız olarak varsayılan resimle görünür (0091, v0.128.0); veri tasarrufunu açan öğrenci yazıyı görür, yazısı olmayan slaytta resim yine iner.

- Sayfa görselleri `slayt-gorselleri` kovasında (özel), `<içerik id>/<sunum id>/<sayfa no>` yolunda durur. Sunum yüklenirken tarayıcıda üretilir (en uzun kenar 900 piksel, WebP); `presentations.gorseller_hazir` hazır olduğunu söyler.
- Öğrenci (anon) bir görseli yalnızca depo kuralı izin verirse okur: `gorsel_gorunur(yol)` açık bir oturumda o an PERDEDEKİ adımın sunumu ve sayfası ya da aynı sunumun SONRAKİ sayfasıysa doğru döner (istemci bir ileri slaytı önceden indirir; tüm sunum değil). Ders bitince erişim kapanır. Hoca kendi içeriğinin bütün görsellerini okur ve yazar. Görseller webp ve ortalama 38 KB; istemci önbelleği (en çok 24 görsel) aynı slaytı yeniden indirmez.
- `ders_durumu()` perdedeki slaytın görsel yolunu (`gorsel`) her durumda verir; yayınlanan durum bu alanı da taşır. Görseli hazır olmayan sunumda yol boştur, öğrenci metni görür.
- Telefon modunda perde olmadığı için soru sonucunda ilk 5 `benim_sonucum()` ile öğrenci telefonuna da gelir.
- Kumanda `telefon_ac` ve `telefon_kapat` komutlarıyla modu dersin içinde değiştirir.

## Ders kodu ve kumanda

- **Ders kodu** (0021'den beri): oturumun gizli anahtarı ve 6 saniyelik pencere numarasından türetilen 6 haneli sayı (karekodla aynı süre). `kodla_katil()` açık oturumlar arasında (son 12 saat) güncel ya da önceki iki pencerenin koduna uyanı bulur. Yoklama açıksa QR'daki gibi cihaza bağlı bilet döner, numara `check_in()` ile girilir.
- **Kumanda**: her oturumun ayrı, rastgele 64 haneli kumanda anahtarı vardır (`ozel.session_secrets.kumanda`). Sahnedeki Kumanda QR'ı bu anahtarı içerir; telefon anahtarı saklar ve adres çubuğundan siler. Telefonda hoca girişi varsa anahtar `kumanda_anahtari()` ile de alınır.
- **Kumandayı dersten önce bağlama** (v0.137.0, `lib/kumandaEsi.ts`): Panel'deki karekod rastgele bir eşleşme kimliği taşır (`#/kumanda?e=`). Kimlik hocanın hesap bilgisinde (`user_metadata.kumanda_es`) durur, telefonda saklanır. Sahne açılınca oturumu ve kumanda anahtarını `kumanda-es:<kimlik>` Broadcast kanalından duyurur; telefon beklerken 5 saniyede bir sorar. Veritabanına yazılmaz. Karekodu gören herkes kumandayı alabileceği için ders sırasında perdede gösterilmez; 'Başka telefon bağla' kimliği yeniler.

**Misafir öğrenci** (v0.13.0, `0013_misafir_ogrenci.sql`): `students.asil_id`, öğrencinin asıl şubesindeki kaydına bağlanır (başka şube, aynı hoca, zincir yok; tetikleyiciyle denetlenir). Misafir satır, gittiği şubede normal öğrenci gibi yoklama ve etkinlik alır. Yoklama raporunda asıl şubenin aynı `lesson_id`li oturumu, misafir katılımıyla tarayıcıda tamamlanır (`misafirYoklamalari`). **Ders içeriği paketi** (`.amfi`): ZIP; `icerik.json` (akışlar, adımlar, sorular, sunum künyesi) ve `sunumlar/N.pdf`. İçe aktarmada kimlikler yeniden üretilir.

**Sınıf etkileşimi** (v0.14.0, `0014_sinif_etkilesimi.sql`): `sinif_olaylari` (tür `el`, `soru`, `sikildim`; durum `bekliyor`, `cekildi`, `tamam`; kişi, katkılardaki gibi oturum anahtarı ve cihaz kimliğinden türeyen özet) ve `sinif_durum` (mola, çekiliş sayısı). Öğrenci `sinif_gonder` ve `sinif_durumum` RPC'leriyle çalışır (adı yoklamadan ya da takma addan sunucuda çözülür). Sahne giriş yapmış hoca olarak, kumanda anahtarla `sinif_goster` ve `sinif_komut` çağırır (`ozel.sinif_yetki`); sahne `sinif_olaylari` ve `sinif_durum` değişimlerini Realtime ile izler, kumanda 4 saniyede bir sorar. Yüzde 25 eşiği tarayıcıda hesaplanır (`src/lib/sinif.ts`).

**Takım yarışması** (v0.15.0, `0015_takim_yarismasi.sql`): `takim_ayar` (oturumun takım sayısı, 0 = kapalı) ve `takim_uyeleri` (cihaz → takım). Takım puanı, üyelerin `responses` kayıtlarından hesaplanır (mevcut puanlama değişmez); sıralama üye başına ortalamayla. Öğrenci `takim_durumum` ve `takim_sec` (ilk cevaptan sonra kilitli), hoca `takim_goster` ve `takim_ayarla` (0014'teki `ozel.sinif_yetki` ile sahne anahtarsız, kumanda anahtarla) çağırır.

**Hocayla yarış** (v0.16.0, `0016_hocayla_yaris.sql`): `hoca_yaris` (açık mı) ve `hoca_cevaplari` (oturum, soru adımı, hocanın cevabı metin olarak). `hoca_cevapla` yalnızca perdedeki ve sonucu açılmamış soru için çalışır; `hoca_yaris_goster` skoru yalnızca sonucu açılmış ya da geçilmiş sorulardan hesaplar (cevap sızmaz). Şık metinleri perdeye ve kumandaya mevcut `ders_durumu` üzerinden gelir.

**Bilgi merdiveni** (v0.18.0, `0017_bilgi_merdiveni.sql`): `merdiven_goster` oturumdaki akışın soru adımlarını sırayla, cevap sayısı ve doğru yüzdesiyle verir (çözülmekte olan soru `acildi=false`). Basamak, güvenli basamak ve joker kuralları tarayıcıda (`src/lib/merdiven.ts`); joker kullanımı ve panelin açık olması `localStorage`'da tutulur.

### Rozetler (0063)

Rozetler yalnız sunucuda hesaplanır (`ozel.rozet_hesapla`): oturum bitince tetikleyiciyle, oyun finalinde perdenin `rozetleri_hesapla` çağrısıyla. Telefon bitiş ekranında ve (derste) bekleme ekranında bir kez `rozetlerim` çağırır; perde finalde bir hesap ve bir okuma yapar. 200 öğrenci için ders başına yaklaşık 400 ek istek. Tabloda ad tutulmaz; etkinlik rozetleri `etkinlik_temizle` ile silinir. "Tam yoklama" için `attendance.turlar` katılınan yoklama turlarını tutar.

### Beceri denemesi kaydı (0064, Faz 0)

Yalnız etkinlikte, telefon beceri sonucuna geçince bir `beceri_kaydet` çağırır (200 öğrenci, 20 soruda en çok 4.000 istek); bitişte bir `beceri_anketi_durumu` ve isteğe bağlı bir yazma. Atış zamanı, otomatik atış ve sonuç oyun tablolarından okunur; günlükte yalnız tarayıcı ailesi, ekran genişliği ve ilk dokunma anı tutulur. Veri etkinlikle birlikte 24 saatte silinir.
