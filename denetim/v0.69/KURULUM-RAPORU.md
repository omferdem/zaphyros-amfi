# Kurulum sürtünmesi raporu (29 Kasım 2026)

**Sıfırdan kurulum denenmedi:** yeni Supabase projesi ve GitHub hesabı/deposu açmak hesap ve onay ister; yapılmadan "denendi" denmez.

Doğrulanan:
- `supabase/kurulum.sql` (0001-0053) `npm run sql-test` ile boş bir PGlite veritabanında sorunsuz kuruluyor. PGlite Supabase'in `auth`/`storage` şemalarını taklit eder; gerçek projede depo (storage) politikaları ayrıca denenmeli.

`docs/KURULUM.md` okunarak görülen boşluklar (gerçek denemede kontrol edilecek):
1. Ücretsiz Supabase projesinde API'nin takılması: Kasım 2026'da canlı projede PostgREST bir günden uzun süre bağlantı alamadı (PGRST002/003); çözüm Project Settings > General > Restart project. Bu belge bunu anlatmıyor.
2. Özel alan adı (`SITE_ADRESI`) yalnız `docs/ALAN-ADI.md`'de.
3. Uyandırma iş akışı API'nin çalışmadığını bildirmiyor; arıza bir gün fark edilmedi. İş akışının hata durumunda e-posta göndermesi eklenebilir.

Yeni sihirbaz yazmadan önce 1 ve 3 giderilmeli; sihirbaz gerekip gerekmediği gerçek bir denemeden sonra belli olur.
