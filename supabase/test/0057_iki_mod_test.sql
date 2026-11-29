-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0057 tamam" yazar.
-- Beklenen: etkinlik oturumu yoklama yazmaz, takma ad kuralları işler; derste kod yalnız yedek mod açıkken yazar,
-- karekod kaydın kaynağını yükseltir; oyun başlayınca takım kilitlenir; eski etkinlik verisi silinir.

insert into auth.users (id, email) values ('c5757575-5555-5555-5555-555555555701', 'hoca57@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca57@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c5757575-5555-5555-5555-555555555701","email":"hoca57@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Mod Dersi 57') returning id) select set_config('t57.ders', id::text, false) from d;
with d as (insert into courses (ad, kod, donem) values ('Etkinlik: Oyunlar', '__etkinlik_oyun', '__etkinlik') returning id) select set_config('t57.etk', id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t57.ders')::uuid, '571', 'Deneme Bir'), (current_setting('t57.ders')::uuid, '572', 'Deneme İki');
with s as (insert into sessions (course_id, yoklama_acik) values (current_setting('t57.ders')::uuid, false) returning id) select set_config('t57.sd', id::text, false) from s;
with s as (insert into sessions (course_id, yoklama_acik) values (current_setting('t57.etk')::uuid, true) returning id) select set_config('t57.se', id::text, false) from s;
do $$
begin
  assert (select tur = 'ders' and yoklama_turu = 0 from sessions where id = current_setting('t57.sd')::uuid), 'HATA: ders turu';
  assert (select tur = 'etkinlik' and not yoklama_acik from sessions where id = current_setting('t57.se')::uuid), 'HATA: etkinlikte yoklama acilamaz';
  update sessions set yoklama_acik = true where id = current_setting('t57.sd')::uuid;
  update sessions set yoklama_acik = false where id = current_setting('t57.sd')::uuid;
  update sessions set yoklama_acik = true where id = current_setting('t57.sd')::uuid;
  update sessions set yoklama_acik = false where id = current_setting('t57.sd')::uuid;
  assert (select yoklama_turu = 2 from sessions where id = current_setting('t57.sd')::uuid), 'HATA: tur sayaci';
end $$;
reset request.jwt.claims;
reset role;

select set_config('t57.kod', ozel.ders_kodu((select anahtar from ozel.session_secrets where session_id = current_setting('t57.sd')::uuid), 0), false);

-- Yedek mod kapalı: kod bilet vermez, numara girişi yoklama yazmaz
set role anon;
do $$
declare sd uuid := current_setting('t57.sd')::uuid; v jsonb;
begin
  v := kodla_katil(current_setting('t57.kod'), 'cihaz-ders-0001');
  assert v ->> 'tur' = 'ders' and v ->> 'bilet' is null, 'HATA: kapaliyken bilet ' || v::text;
  v := numarayla_katil(sd, 'cihaz-ders-0001', '571');
  assert v ->> 'durum' = 'tamam' and v ->> 'yoklama' = 'false' and v ->> 'ad' = 'Deneme B.', 'HATA: numara ' || v::text;
  assert kod_yoklama_ayarla(sd, 2) ->> 'hata' = 'yetki_yok', 'HATA: ogrenci yedek modu acti';
  assert oturum_bilgisi(sd) ->> 'kod_yoklama' = 'false', 'HATA: bilgi';
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c5757575-5555-5555-5555-555555555701","email":"hoca57@ornek.edu.tr"}';
do $$
begin
  assert kod_yoklama_ayarla(current_setting('t57.sd')::uuid, 2) ->> 'durum' = 'tamam', 'HATA: ac';
  assert kod_yoklama_ayarla(current_setting('t57.se')::uuid, 2) ->> 'hata' = 'oturum_yok', 'HATA: etkinlikte yedek mod';
end $$;
reset request.jwt.claims;
reset role;

set role anon;
do $$
declare sd uuid := current_setting('t57.sd')::uuid; v jsonb; b text;
begin
  v := numarayla_katil(sd, 'cihaz-ders-0001', '571');
  assert v ->> 'yoklama' = 'true', 'HATA: yedekte yazmadi ' || v::text;
  v := kodla_katil(current_setting('t57.kod'), 'cihaz-ders-0002');
  b := v ->> 'bilet';
  assert b is not null, 'HATA: bilet yok';
  v := check_in(sd, b, 'cihaz-ders-0002', '572');
  assert v ->> 'durum' = 'tamam' and v ->> 'kaynak' = 'kod', 'HATA: kodla check_in ' || v::text;
  assert check_in(sd, b, 'cihaz-ders-0002', '571') ->> 'hata' = 'numara_kullanildi', 'HATA: tek cihaz tek numara';
end $$;
reset role;
do $$
begin
  assert (select count(*) = 2 and count(*) filter (where yontem = 'kod') = 2 from attendance where session_id = current_setting('t57.sd')::uuid), 'HATA: kayitlar';
end $$;

-- Süre bitince kod yazmaz; karekod aynı öğrencinin kaydını tek satırda 'qr' yapar
update public.sessions set kod_yoklama_bitis = clock_timestamp() - interval '1 second', yoklama_acik = true where id = current_setting('t57.sd')::uuid;
select set_config('t57.qr', ozel.pencere()::text || '.' || ozel.kod((select anahtar from ozel.session_secrets where session_id = current_setting('t57.sd')::uuid), ozel.pencere(), 'bilet:cihaz-ders-0002'), false);
select set_config('t57.eski', ozel.pencere()::text || '.' || ozel.kod((select anahtar from ozel.session_secrets where session_id = current_setting('t57.sd')::uuid), ozel.pencere(), 'kodbilet:cihaz-ders-0003'), false);
set role anon;
do $$
declare sd uuid := current_setting('t57.sd')::uuid; v jsonb;
begin
  assert check_in(sd, current_setting('t57.eski'), 'cihaz-ders-0003', '572') ->> 'hata' = 'yoklama_kapali', 'HATA: sure dolunca yazdi';
  v := check_in(sd, current_setting('t57.qr'), 'cihaz-ders-0002', '572');
  assert v ->> 'zaten' = 'true', 'HATA: ikinci okutma ' || v::text;
end $$;
reset role;
do $$
begin
  assert (select count(*) = 1 and min(yontem) = 'qr' from attendance a join students s on s.id = a.student_id where a.session_id = current_setting('t57.sd')::uuid and s.ogrenci_no = '572'), 'HATA: birlestirme';
end $$;

-- Etkinlik takma adları ve takım kilidi
set role anon;
do $$
declare se uuid := current_setting('t57.se')::uuid; v jsonb;
begin
  assert takma_ad_al(se, 'cihaz-etk-00001', 'Kaplan') ->> 'ad' = 'Kaplan', 'HATA: ad';
  assert takma_ad_al(se, 'cihaz-etk-00002', 'kaplan') ->> 'ad' = 'kaplan2', 'HATA: ayni ada sayi';
  assert takma_ad_al(se, 'cihaz-etk-00001', 'Kaplan') ->> 'ad' = 'Kaplan', 'HATA: ayni kisi geri doner';
  assert takma_ad_al(se, 'cihaz-etk-00003', 'On yedi karakterli ad') ->> 'hata' = 'ad_uzun', 'HATA: uzun';
  assert takma_ad_al(se, 'cihaz-etk-00003', 'S1ktir git') ->> 'hata' = 'ad_uygunsuz', 'HATA: kufur';
  assert takma_ad_al(se, 'cihaz-etk-00003', 'amk') ->> 'hata' = 'ad_uygunsuz', 'HATA: kisa kufur';
  assert takma_ad_al(se, 'cihaz-etk-00003', 'Klasik Müzik') ->> 'durum' = 'tamam', 'HATA: masum ad engellendi';
  assert numarayla_katil(se, 'cihaz-etk-00004', '571') ->> 'hata' = 'oturum_yok', 'HATA: etkinlikte numara';
end $$;
reset role;
insert into public.takim_ayar (session_id, sayi) values (current_setting('t57.se')::uuid, 2) on conflict (session_id) do update set sayi = 2;
set role anon;
do $$
declare se uuid := current_setting('t57.se')::uuid;
begin
  assert takim_sec(se, 'cihaz-etk-00001', 1) ->> 'durum' = 'tamam', 'HATA: takim';
  assert takim_sec(se, 'cihaz-etk-00001', 2) ->> 'durum' = 'tamam', 'HATA: oyun oncesi degisir';
end $$;
reset role;

-- Temizlik: 24 saatten eski biten etkinlik silinir, ders kaydı kalır
update public.sessions set bitti = now() - interval '25 hours' where id = current_setting('t57.se')::uuid;
do $$
begin
  assert ozel.etkinlik_temizle() > 0, 'HATA: silinmedi';
  assert not exists (select 1 from session_players where session_id = current_setting('t57.se')::uuid), 'HATA: ad kaldi';
  assert not exists (select 1 from takim_uyeleri where session_id = current_setting('t57.se')::uuid), 'HATA: takim kaldi';
  assert exists (select 1 from session_players where session_id = current_setting('t57.sd')::uuid), 'HATA: ders kaydi silindi';
end $$;

select '0057 tamam' as sonuc;
