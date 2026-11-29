-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0054 tamam" yazar.
-- Beklenen: pencere açıkken yoklaması olan cihaz doğrulanır; pencere yokken/süresi geçince ve yoklaması olmayan cihaz reddedilir;
-- başka hoca pencere açamaz; doğrulamayanın yoklaması durur.

insert into auth.users (id, email) values
  ('c5454545-5454-5454-5454-545454545401', 'hoca54a@ornek.edu.tr'),
  ('c5454545-5454-5454-5454-545454545402', 'hoca54b@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca54a@ornek.edu.tr'), ('hoca54b@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c5454545-5454-5454-5454-545454545401","email":"hoca54a@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Burada Dersi') returning id) select set_config('t54.ders', id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values
  (current_setting('t54.ders')::uuid, '1', 'Deneme Bir'), (current_setting('t54.ders')::uuid, '2', 'Deneme Iki');
with s as (insert into sessions (course_id) values (current_setting('t54.ders')::uuid) returning id) select set_config('t54.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;

-- QR yoklaması yalnız sunucu işleviyle yazılır; testte doğrudan eklenir
insert into attendance (session_id, student_id, cihaz_id, yontem)
  select current_setting('t54.sid')::uuid, id, 'cihaz-000' || ogrenci_no || '-aaaa', 'qr' from students where course_id = current_setting('t54.ders')::uuid;

set role anon;
do $$
declare sid uuid := current_setting('t54.sid')::uuid;
begin
  assert buradayim(sid, 'cihaz-0001-aaaa') ->> 'hata' = 'sure_doldu', 'HATA: pencere yokken kabul edildi';
  begin
    perform burada_ac(sid);
    assert false, 'HATA: anon pencere acamamali';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c5454545-5454-5454-5454-545454545402","email":"hoca54b@ornek.edu.tr"}';
do $$
begin
  assert burada_ac(current_setting('t54.sid')::uuid) ->> 'hata' = 'yetki_yok', 'HATA: baska hoca acabildi';
end $$;
set request.jwt.claims = '{"sub":"c5454545-5454-5454-5454-545454545401","email":"hoca54a@ornek.edu.tr"}';
do $$
begin
  assert burada_ac(current_setting('t54.sid')::uuid) ->> 'durum' = 'tamam', 'HATA: kendi hocasi acamadi';
end $$;
reset request.jwt.claims;
reset role;

set role anon;
do $$
declare sid uuid := current_setting('t54.sid')::uuid;
begin
  assert buradayim(sid, 'cihaz-0001-aaaa') ->> 'durum' = 'tamam', 'HATA: dogrulama';
  assert buradayim(sid, 'cihaz-9999-zzzz') ->> 'hata' = 'yoklama_yok', 'HATA: yoklamasiz cihaz';
  assert buradayim(sid, 'kisa') ->> 'hata' = 'cihaz_gecersiz', 'HATA: cihaz';
end $$;
reset role;

update public.sessions set burada_istek = clock_timestamp() - interval '1 minute' where id = current_setting('t54.sid')::uuid;
set role anon;
do $$
begin
  assert buradayim(current_setting('t54.sid')::uuid, 'cihaz-0002-aaaa') ->> 'hata' = 'sure_doldu', 'HATA: gec dogrulama';
end $$;
reset role;

do $$
declare sid uuid := current_setting('t54.sid')::uuid;
begin
  assert (select count(*) from attendance where session_id = sid) = 2, 'HATA: yoklama kaydi kaybolmamali';
  assert (select count(*) from attendance where session_id = sid and ara_dogrulama is not null) = 1, 'HATA: tek dogrulama';
end $$;

select '0054 tamam' as sonuc;
