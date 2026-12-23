# ZAPEDU: Canlı Amfi Ders Sistemi

Bu dosya, bu repoda çalışan her Claude oturumunun ilk okuması gereken yönergedir.

## Proje ne?

Üniversite derslerini canlı ve katılımlı hale getiren tarayıcı tabanlı bir sistem. Hoca derse projeksiyondan bir "sahne" ekranı açar, öğrenciler perdedeki QR kodu okutup telefonlarının tarayıcısından derse katılır. Ders akışı (yoklama, slayt, video, quiz, tartışma, oyun) tamamen hocanın kontrolündedir; öğrencinin telefonu o anki adıma göre değişir.

Sahibi: Doç. Dr. Ömer Faruk Erdem (NEÜ İlahiyat, Din Felsefesi). İlk kullanıcı kendisi, sonra başka hocalara açılacak.

## Bağlayıcı kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Öğrenci erişimi | Uygulama yok, telefon tarayıcısı (QR ile gelen link) | Kurulum engeli olmasın |
| Backend | Supabase (Free plan): Postgres + Auth + Realtime | Ücretsiz, SQL, RLS ile çoklu hoca, Realtime Broadcast oyunlar için uygun |
| Hosting | GitHub Pages, GitHub Actions ile otomatik deploy | Ücretsiz, sunucu gerekmez |
| Frontend | Vite + React + TypeScript + Tailwind | Çok ekranlı (hoca/öğrenci) yapı için düzenli, test edilebilir |
| Dağıtım | **13 Kasım 2026 kararı: ortak sistem.** Tek Supabase projesi ve tek site; başka hocalar sahibin davet linkiyle e-posta ve şifreyle katılır (Faz 5b, v0.37.0'da uygulandı: sahip `/panel/hocalar` sayfasından e-posta ile davet eder). Bağımsız kopya kurulumu (`docs/KURULUM.md`) isteğe bağlı olarak kalır | Programın kontrolü sahibinde kalmalı; ileride ticari olarak satılabilmeli. Eski karar (her hoca kendi kopyasını kurar) kaldırıldı |
| Ders düzeni | **İçerik** (akışlar, sunumlar, sorular; dönemden bağımsız) → **dönem** (`terms`) → **şube** (`courses`: her şubenin kendi sınıf listesi, oturumları ve yoklaması). Kullanıcı yılda 2 dönem, dönemde 3 4 ders, bazı derslerde 6 7 şube okutur; içeriği her yıl kullanır ve geliştirir, gelecek dönemleri önceden planlar | Bir kez hazırlanan içerik her dönem ve her şubede geçerli olmalı; yoklama ve çıktı şube bazında ayrı kalmalı |
| Akış ve Zapoot/quiz | **14 Kasım 2026 kararı:** Akış yalnızca ders etkinliklerinden oluşur (ısınma beyin fırtınası, slayt, video, şeytanın avukatı oylaması, çıkış bileti, açık uçlu sorular). 20'li seri Zapoot ve ciddi quizler akışa konmaz; hafta hafta **soru paketi** (`ek.paket`, adında "Quiz" geçen ciddi quiz, diğerleri Zapoot; `ek.mod` önerilen oyun modu) olarak durur. Hoca sunum sırasında sahneden "Zapoot'a git" (bireysel/takım/halat/hocayla yarış/merdiven seçilir, gizli ⚡ akış kurulur, bitince "Derse dön" kaldığı slayta döner) ya da "Quize git" (`oturum_quizi`, derse girmiş öğrenciye kodsuz bant) kullanır | Konu bitince açılıp kapanan, ders akışını bozmayan düzen |
| Durak | **23 Aralık 2026:** Slayt arasındaki tek soruluk durak seri yarışma sayılmaz, akışa konabilir (`ayar.durak`; Akış düzenle > Durak ekle) ya da derste D ile açılır (gizli akış `⚡ Durak <oturum>`, 20 sn, lobi ve final yok) | İlk soru 62 ila 72. dakikada açılıyordu |
| Ürün adı | **29 Kasım 2026 kararı: ZAPEDU.** Arayüz, belgeler ve yeni metinlerde yalnız bu ad kullanılır. Zaphyros marka sahibi/filigran; `zaphyros-amfi` (depo, Supabase projesi, klasör) ile `amfios` geçen teknik kimlikler (masaüstü `appId` ve paket adı, yedek ve içerik dosyası türleri) değiştirilmez | Teknik kimlik değişirse kurulu masaüstü uygulaması ayrı program sayılır, eski yedek ve içerik dosyaları açılmaz |
| Gerçek zaman | Ders durumu: `sessions` üzerindeki tetikleyici `realtime.send()` ile `oturum:<id>` Broadcast kanalına yayınlar, istemci yedek olarak `ders_durumu()` sorar (postgres_changes kullanılmaz; 0075'ten beri yayında tablo yok). Oyunlar ve anlık etkileşim: Realtime Broadcast (veritabanına yazmadan) | Ücretsiz kotaları korur |

## Altyapı (kurulu)

| Ne | Değer |
|---|---|
| GitHub repo | `omferdem/zaphyros-amfi` (public) |
| Canlı site | **https://zapedu.app/** (16 Kasım 2026'dan beri özel alan adı; eski github.io adresi buraya yönlenir). main dalına push = otomatik yayın. Alan adı Cloudflare Registrar'da, DNS yalnızca-DNS modunda GitHub Pages'e bakar; ayrıntı `docs/ALAN-ADI.md`. Giriş (Auth) adresi için Actions değişkeni `SITE_ADRESI` tanımlı |
| Supabase organizasyon / proje | `Zaphyros` / `zaphyros-amfi`, Free plan, Central EU (Frankfurt) |
| Supabase URL | https://oiqatggmfktgnexxaspc.supabase.co |
| Frontend ayarı | Supabase adresi ve publishable anahtar `public/ayarlar.json` içinde (herkese açık olması normal). Koda kurulum adresi, e-posta ya da kişiye özel hiçbir değer gömülmez |

Supabase güvenlik ayarları, proje açılırken bilinçli seçildi:
- **Automatic RLS açık:** `public` şemasında açılan her yeni tabloda RLS kendiliğinden devreye girer.
- **Automatically expose new tables kapalı:** Yeni tablo, açıkça `grant` verilmedikçe Data API'ye çıkmaz. Her migration'da gereken `grant` satırlarını yazmayı unutma; unutulursa sonuç "permission denied" olur, veri sızmaz.

### Veritabanı değişiklikleri (migration)
- Her şema değişikliği `supabase/migrations/NNNN_aciklama.sql` dosyası olarak repoya girer, numara sırayla artar.
- Bu oturumlarda veritabanına doğrudan bağlanacak bir CLI/anahtar yok. SQL iki yoldan çalıştırılır:
  - **Öncelikli yol (14 Kasım 2026):** kullanıcının Chrome'unda Supabase paneli açıksa SQL Editor'den (Monaco'ya `window.monaco.editor.getModels()[0].setValue(...)` ile yazılıp Run'a basılarak). Her yeni migration için kullanıcıdan ayrı onay alınır. Anahtar süresiz üretildi; takip gerekmez. İş akışı da (Actions > Supabase işlemleri > sql-dosyasi) çalışır.
  - **Bulut oturumları:** `.github/workflows/supabase.yml` ("Supabase işlemleri") iş akışıyla. Depoda `SUPABASE_ACCESS_TOKEN` Actions secret'ı tanımlı; iş akışı `sql-dosyasi` seçeneğiyle `supabase/` altındaki bir dosyayı, `kurulum-ve-ayar` ile `kurulum.sql`'i çalıştırır.
  - **Yerel oturumlar:** Supabase panelindeki SQL Editor'den (Claude in Chrome ile ya da kullanıcıdan rica edilerek).
  - Çalıştırılan her dosya `CHANGELOG.md` içinde not edilir.
- Yeni kurulumlar için bütün migration'lar `supabase/kurulum.sql` dosyasında birleşir. Migration ekleyince `npm run kurulum-sql` çalıştır; test, dosya eskiyse hata verir.
- Kurulumun hocası migration ile değil, sitede "Kurulumu sahiplen" adımıyla belirlenir (ilk giren hoca). Migration'a kişisel veri yazılmaz.
- Uygulanmış migration'lar: `0001_saglik.sql`, `0002_yoklama.sql` (18 Ekim 2026, `kurulum.sql` ile SQL Editor'den), `0003_ders_akisi.sql`, `0004_ders_icerigi.sql`, `0005_bilgi_yarismasi.sql` (19 Ekim 2026), `0006_telefon_modu.sql` (25 Ekim 2026), `0007_donem_sube_plan.sql`, `0008_sube_gorunur.sql` (26 Ekim 2026), `0009_uyandir.sql` (9 Kasım 2026), `0010_tartisma.sql`, `0011_kumanda_dersi_bitir.sql`, `0012_quiz.sql` (12 Kasım 2026), `0013_misafir_ogrenci.sql`, `0014_sinif_etkilesimi.sql`, `0015_takim_yarismasi.sql`, `0016_hocayla_yaris.sql`, `0017_bilgi_merdiveni.sql`, `0018_ilk_ad.sql`, `0019_oyun_adimi.sql`, `0020_yoklama_haftalari.sql`, `0021_pencere_6sn.sql` (13 Kasım 2026), `0022_oturum_quizi.sql`, `0023_acik_uclu_zombi.sql`, `0024_kumanda_notu.sql`, `0025_acik_uclu_sure.sql` (14 Kasım 2026, SQL Editor'den; SUPABASE_ACCESS_TOKEN 14 Kasım 2026'da süresiz yenilendi ve iş akışı doğrulandı (supabase/kontrol.sql salt okunur deneme)). `0026_devam_serisi.sql`, `0027_hoca_davetleri.sql` (14 Kasım 2026, SQL Editor'den). `0028_etkinlik_fotograflari.sql` (14 Kasım 2026, SQL Editor'den; fotoğraf deposu). `0028_etkinlik_fotograflari.sql` ve `0029_kod_yoklama_vermez.sql` (14 Kasım 2026, SQL Editor'den). `0030_sabit_ders_kodu.sql` (14 Kasım 2026, SQL Editor'den). `0031_kumanda_istegi.sql`, `0032_slayt_gorseli_herkese.sql` (14 Kasım 2026, SQL Editor'den). `0033_slayt_gorseli_telefon_modu.sql`, `0034_not_defteri.sql`, `0035_kumanda_kale.sql` (15 Kasım 2026, SQL Editor'den). `0036_oyun_turlari.sql` (15 Kasım 2026, Supabase MCP execute_sql ile). `0037_katki_sil_hoca_yaris.sql`, `0038_puan_turu_lobi.sql`, `0039_takim_soru_ozeti.sql`, `0040_kumanda_soru_sayisi.sql`, `0041_takim_oyuncu_sonuclari.sql`, `0042_soru_jokerleri.sql`, `0043_kumanda_orman.sql`, `0044_hizli_cevap.sql`, `0045_ekran_goruntusu_kumanda_notu.sql` (15-16 Kasım 2026, aynı yolla). `0046_takim_on.sql` (16 Kasım 2026, aynı yolla). `0047_test_botu.sql`, `0048_tur_sirasi.sql`, `0049_final_turu.sql`, `0050_kumanda_zorluk.sql`, `0051_etkinlikler.sql` (16 Kasım 2026, apply_migration ile), `0052_etkinlik_arsiv_akis.sql`, `0053_numarayla_katil.sql` (24 Kasım 2026, aynı yolla), `0054_buradayim.sql`, `0055_hedef_oyunu.sql`, `0056_hedef_duzeltme.sql`, `0057_iki_mod.sql` (29 Kasım 2026, aynı yolla; pg_cron `etkinlik-temizligi` saat başı), `0058_ogrenci_enerjisi.sql`, `0059_gec_gelen_ve_kayip.sql`, `0060_keskin_nisanci.sql`, `0061_mahalle_kapismasi.sql` (30 Kasım 2026, aynı yolla), `0062_bitis_nedeni.sql` (30 Kasım 2026, aynı yolla), `0063_rozetler.sql` (30 Kasım 2026, aynı yolla), `0064_beceri_gunlugu.sql` (30 Kasım 2026, aynı yolla), `0065_oyuncu_anahtari_prova.sql`, `0066_oyun_kurali.sql` (1 Aralık 2026, aynı yolla; önce begin ... rollback denemesi, sonra fonksiyon gövdeleri yerelle karşılaştırıldı), `0067_puan_anahtari_prova_adimi.sql` (1 Aralık 2026, aynı yolla), `0068_durum_onbellek.sql` (1 Aralık 2026, aynı yolla; deneme canlıdaki oturumlarda eski ve yeni çıktıyı karşılaştırdı), `0069_sure_ayari.sql` (2 Aralık 2026, aynı yolla; önce begin ... rollback denemesi, sonra fonksiyon gövdeleri yerelle karşılaştırıldı), `0070_sure_ezme.sql` (2 Aralık 2026, aynı yolla; mevcut fonksiyonlar canlı gövdeleri üzerinde metin yamasıyla değiştirildi, önce begin ... rollback benzeri denemede 8 fonksiyonda yama uygulandı). `0071_nisan_zorluk.sql` (v0.90.0), `0072_kale_kusatma.sql` (v0.91.0), `0073_beceri_atislari.sql` (v0.93.0): canlıda uygulanmış, ama Supabase'in migration geçmişinde kayıtları yok (apply_migration dışında bir yolla çalıştırıldılar, uygulama tarihi not edilmemiş). 15 Aralık 2026'da canlıda `sessions.oyun_zorluk`, `kale_hamleleri`, `beceri_atislari` ve altı RPC'nin (`kale_baslat/hamle/goster`, `beceri_baslat/at/goster`) var olduğu doğrulandı. `0074_beceri_sunucu_hesabi.sql`, `0075_yayin_temizligi.sql`, `0076_yabanci_anahtar_indeksleri.sql` (6 Aralık 2026, Supabase MCP apply_migration ile; sonradan canlıda gövde, indeks ve yayın doğrulandı). `0077_zombi_becerisi.sql` (6 Aralık 2026, aynı yolla; canlıda fonksiyon gövdeleri, kısıt ve formüller doğrulandı). `0078_ejderha_zorluk.sql` (6 Aralık 2026, aynı yolla; canlıda 60 vektörle TS uyumu doğrulandı). `0079_otomatik_atis_dagilimi.sql` (6 Aralık 2026, aynı yolla; canlıda yama doğrulandı). `0080_ejderha_rotalari.sql`, `0081_roket_zorlugu.sql` (7 Aralık 2026, aynı yolla tek apply_migration olarak; canlıda sütun, yama, eski fonksiyonların düşmesi ve TS ile aynı değerler doğrulandı). `0082_roket_sprint_hiz.sql` (7 Aralık 2026, aynı yolla; canlıda sütunlar, kısıtlar, yamalar ve yetkiler doğrulandı). `0083_oyuna_donus.sql` (8 Aralık 2026, aynı yolla; önce begin ... rollback denemesi, sonra canlıda gövde, yetki ve takım oyununa dönüş doğrulandı). `0084_duraklatma.sql` (9 Aralık 2026, aynı yolla; canlıda fonksiyon gövdeleri, sütunlar ve yetkiler doğrulandı). `0085_duraklatma_atis_penceresi.sql` (9 Aralık 2026, aynı yolla). `0086_dart_farki.sql` (9 Aralık 2026, aynı yolla). `0087_sube_sirasi.sql` (13 Aralık 2026, aynı yolla; sütun doğrulandı). `0088_gorselli_anket.sql` (13 Aralık 2026, aynı yolla; yerelde sql-test, canlıda gövde, kısıt ve yetkiler doğrulandı). `0089_sahne_notu.sql` (14 Aralık 2026, aynı yolla; yerelde sql-test, canlıda sütun, kısıt ve anon yetkisizliği doğrulandı). `0090_anket_on_secenek.sql`, `0091_slayt_gorseli_varsayilan.sql` (15 Aralık 2026, aynı yolla; önce canlı gövdeler yerelle karşılaştırıldı, sonra kısıt ve gövdeler doğrulandı; 0091 slayt görselini telefon modundan bağımsız yapar, 0033 kararının tersi). `0092_eski_oturum_ve_icerik_silme.sql` (23 Aralık 2026, aynı yolla; önce geri alınan deneme, sonra canlıda gövdeler, yetki ve pg_cron `eski-oturum-kapatma` işi (her saatin 37. dakikası) doğrulandı). `0093_ders_saatleri.sql` (23 Aralık 2026, aynı yolla; önce geri alınan deneme, sonra canlıda sütun, kısıt ve yetkiler doğrulandı, senaryo 44 gerçek sütunla geçti). `0094_yoklama_var.sql`, `0095_girisi_serbest_birak.sql` (23 Aralık 2026, aynı yolla; önce geri alınan deneme, sonra canlıda gövdeler ve yetkiler doğrulandı, senaryo 52 geçti). **Bekleyen:** `0096_metin_karti.sql` (yerelde sql-test geçti, kullanıcı onayı bekleniyor; uygulanana kadar akışa metin kartı eklenemez).
- Migration'lar Supabase'e gitmeden önce yerelde denenir: `npm run sql-test` (PGlite; bilgisayarda Postgres gerekmez, taklit + bütün migration'lar + düz SQL testleri). Yeni testleri psql komutu kullanmadan, hata verince duran düz SQL olarak yaz (`0003_ders_akisi_test.sql` gibi). Sonra Supabase SQL Editor'de `begin; <migration> <test> rollback;` ile bir kez daha dene, en son uygula.
- Sürüm etiketleri `.github/workflows/etiket.yml` ile main'e push sonrası otomatik atılır (commit mesajı `vX.Y.Z:` ile başlamalı). İstisna: `.github/workflows/` altında dosya değiştiren commit'lere GitHub bu yolla etiket attırmaz; bunların etiketi yerel oturumdan `git push` ile atılır. Bulut oturumları etiket push edemez.
- Aynı sürüm numarasını iki commit'te kullanma: etiket iş akışı ikinci commit'i "zaten var" diye geçer ve o commit etiketsiz kalır. Yalnızca yayını yeniden tetiklemek ya da rapor eklemek için atılan commit'e sürüm öneki koyma ya da yama sürümü ver (ör. `v0.123.1`).

Masaüstü uygulaması (Windows, Electron): `masaustu/` klasörü ve `docs/MASAUSTU.md`. Canlı siteyi açan ince bir kabuktur, ayrı sunucu yoktur; kurulum dosyası repoya girmez, `npm run derle` ile yerelde üretilir.

Ayrıntılı mimari: `docs/MIMARI.md`. Yol haritası ve fazlar: `docs/YOL-HARITASI.md`. Gemini prototipinin incelemesi: `docs/PROTOTIP-INCELEME.md`.

## Ücretsiz plan sınırları (Ekim 2026 itibarıyla doğrulandı)

- Supabase Free: 200 eşzamanlı Realtime bağlantısı, ayda 2 milyon Realtime mesajı, 500 MB veritabanı.
- **Supabase Free projeler 7 gün "yeterli hareket" görmezse duraklatılır.** `.github/workflows/keepalive.yml` iki günde bir `uyandir()` RPC'sini çağırır: gerçek bir tabloya yazar ve dersler ile öğrenciler tablolarını okur. (Yalnızca `saglik()` çağırmak yetmedi: 7 Kasım 2026'da duraklatma uyarısı geldi, çünkü o fonksiyon hiçbir tabloya dokunmuyor.) Hareketin tanımı belgelenmemiş. Uyarı yine gelirse önce Supabase panelinden projenin durumuna ve iş akışının son çalışmalarına bak; duraklatılmışsa panelden "Restore project" ile geri aç. GitHub, 60 gün commit olmayan depoda zamanlanmış iş akışlarını kapatır.
- 200 kişiyi aşan amfide Realtime sınırına takılırız. Bu durumda Pro plana geçiş ya da öğrenci tarafında bağlantıyı yalnızca etkileşimli adımlarda açık tutma düşünülecek.
- GitHub Pages, ücretsiz hesapta yalnızca **public** repodan yayın yapar. Repo public olacaksa içinde hiçbir gerçek öğrenci verisi ve hiçbir gizli anahtar bulunmamalı.

## Çalışma kuralları

1. Kullanıcıyla Türkçe konuş. Teknik terimler (API, hook, RLS, Realtime, commit vb.) İngilizce kalır.
2. Her değişikliği adım adım açıkla: ne yaptın, neden yaptın, neyi etkiler.
3. **Çalışan özelliği bozma.** Yeni bir şey eklemeden önce mevcut davranışı koru; değiştirmen gerekiyorsa önce sor.
4. Belirsiz bir noktada varsayımla ilerleme, sor. ("Beceremediğin yeri sor, kafana göre yapma.")
5. Plan anlatmak yerine işi yap; gereksiz duyuru ve önsöz yok. **Kullanıcıya iş yükleme:** tarayıcıda, terminalde ya da panelde senin yapabileceğin her adımı kendin yap. Yalnızca gerçekten kullanıcının yapması gereken adımları (şifre girmek, hesap açmak gibi) iste.
6. Kullanıcıya görünen Türkçe metinlerde (arayüz, README, mesajlar) doğal dil kullan: uzun çizgi (em dash) yok, abartılı pazarlama dili yok, yapay zeka kalıpları yok.
7. Her anlamlı teslimde sürüm numarasını artır (`package.json` + `CHANGELOG.md`) ve git tag at. Kullanıcı isterse sürümü ZIP olarak da teslim et.
8. Kod tamamlanmış sayılmadan önce çalıştır, derle ve tarayıcıda dene.
11. **Görsel denetim kapısı:** Arayüze dokunan her sürümde `npm run gorsel-denetim` çalıştırılır (Playwright; geçici test hocasının şifresi `denetim/.gizli-sifre`, TEST-BOT oturumu kurar ve siler). Ölçüm ihlali varsa sürüm çıkmaz; ekran görüntüleri `denetim/<sürüm>/` altına girer ve tek tek gözle bakılır.
10. **İş sonu gözlemi:** Eksikleri kullanıcıya buldurma. Her teslimin sonunda sistemi hoca (her hafta derse giren, öğrenciyle etkileşimli) ve öğrenci gözüyle kendin gözlemle; eksik, karmaşık ya da sürtünmeli yerleri 3-6 maddelik kısa bir liste olarak yaz ve "yapalım mı?" diye sor. Küçük sürtünme düzeltmelerini sormadan yap, büyük özellikleri onay al.
9. **Birden fazla yer:** Kullanıcı projeyi hem yerel oturumdan (Claude masaüstü, kendi bilgisayarı) hem bulut oturumundan (claude.ai/code) yürütür; ortak nokta GitHub'daki main dalıdır.
   - Yerel oturum: işe başlamadan önce `git pull` yap, iş bitince commit'leyip main'e push et. Klonun yeri her bilgisayarda `%USERPROFILE%\code\zaphyros-amfi` (oturumun geçici klasörü Windows'ta git için fazla uzun yol verdiği için kısa yol seçildi). Kullanıcının hem evde hem iş yerinde Claude masaüstü programı var; iki bilgisayarın yerel oturumu da her işi yapabilmeli.
   - Yeni bir bilgisayarda yerel oturum ilk kez açıldığında şunları denetle ve eksik olanı kendin tamamla (yalnızca giriş ve kurulum onayını kullanıcıdan iste): Git ve Node.js kurulu mu; depo klonlu mu (değilse klonla ve oturumu oraya taşı); `git config user.name/user.email` depoda ayarlı mı (`omferdem` ve GitHub'daki commit'lerle aynı adres); `npm ci` ile bağımlılıklar kurulu mu; ilk push'ta Git Credential Manager GitHub girişi ister, kullanıcı onaylar; Chrome'da Claude in Chrome eklentisi bağlı mı, Supabase ve GitHub oturumları açık mı.
   - Bulut oturumu: iş kendi dalında PR olarak biter. PR main'e alınmadan öteki taraf değişikliği görmez; iş bitince kullanıcıya PR'ı birleştirmeyi teklif et, açık PR bırakma.
   - İki tarafta aynı anda aynı dosyalar üzerinde çalışma; yarım iş varsa önce onu main'e al.

### Yerel oturumda hoca girişi (Claude in Chrome ile)
- Giriş şifresizdir ve **PKCE** kullanır: bağlantıyı **sitenin kendi giriş formundan** iste (aynı tarayıcıda doğrulama kodu saklanır). Başka yoldan (ör. doğrudan API isteğiyle) üretilen bağlantılar giriş yapmaz. Form dışında yeni istek, doğrulama kodunu ezer ve önceki e-postayı işe yaramaz hâle getirir.
- Supabase'in yerleşik e-postası **saatte 2** ile sınırlıdır (`over_email_send_rate_limit`); denemeleri sık yapma, e-posta 1 saat içinde kullanılmazsa süresi dolar.
- Gmail aynı konudaki e-postaları tek konuşmada toplar. **En alttaki (en yeni) mesajı** aç; içeriği "…" (Kısaltılmış içeriği göster) ile gizlenmiş olabilir. Bağlantıya `computer` ile gerçek bir tıklama yap (betikle `click()` yeni sekme açmaz). Gelmesi birkaç dakika sürebilir.
- Bu işi kullanıcıya yaptırma; Gmail, Supabase ve GitHub oturumları kullanıcının Chrome'unda açık.

## Güvenlik ve KVKK

- `service_role` anahtarı **asla** repoya, frontend koduna ya da GitHub Pages'e girmez. Frontend yalnızca `anon` (publishable) anahtarı kullanır; güvenlik RLS politikalarıyla sağlanır.
- `.env` dosyaları commit edilmez. Örnek değerler `.env.example` içinde durur.
- Gerçek öğrenci listesi, numara, isim, yoklama verisi repoya girmez. Test için uydurma veri kullanılır.
- Öğrenciden yalnızca öğrenci numarası ve ad soyad tutulur. Konum, cihaz bilgisi, fotoğraf toplanmaz. (Tek cihaz kontrolü için tarayıcıda rastgele bir cihaz kimliği üretilir, kişisel veri değildir.)
- Yoklama sahteciliğine karşı: QR içindeki token birkaç saniyede bir yenilenir ve doğrulama sunucu tarafında (Postgres RPC) yapılır.

## Referans

`docs/prototip-gemini.html` yalnızca **arayüz ve özellik fikri** için referanstır. Kodu temel alınmayacak; ayrıntılar `docs/PROTOTIP-INCELEME.md` içinde.
