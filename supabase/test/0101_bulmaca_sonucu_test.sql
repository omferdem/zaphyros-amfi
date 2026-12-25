-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0101 tamam" yazar.
-- Beklenen: bulmaca cevapları adla gelir; fikir adımının cevabı ve kişi özeti gelmez; başka hoca ve öğrenci okuyamaz.

insert into auth.users (id, email) values ('c1011011-9999-4999-8999-999999999901', 'hoca101@ornek.edu.tr'), ('c1011011-9999-4999-8999-999999999902', 'baska101@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca101@ornek.edu.tr'), ('baska101@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c1011011-9999-4999-8999-999999999901","email":"hoca101@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Bulmaca Dersi') returning id, subject_id)
select set_config('t101.ders', id::text, false), set_config('t101.icerik', subject_id::text, false) from d;
with x as (insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t101.ders')::uuid, '1011', 'Ayşe Deneme'), (current_setting('t101.ders')::uuid, '1012', 'Mehmet Örnek') returning id, ogrenci_no)
select set_config('t101.o' || ogrenci_no, id::text, false) from x;
with x as (insert into lessons (subject_id, ad, sira) values (current_setting('t101.icerik')::uuid, '⚡ Durak Bulmaca x 1', -1) returning id) select set_config('t101.akis', id::text, false) from x;
with x as (insert into lesson_steps (lesson_id, sira, tur, ayar) values
  (current_setting('t101.akis')::uuid, 1, 'fikir', '{"soru":"Kare bulmaca","mod":"bulut","bulmaca":{"kelime":"KANT"}}'),
  (current_setting('t101.akis')::uuid, 2, 'fikir', '{"soru":"Ne dersin?","mod":"bulut"}') returning id, sira)
select set_config('t101.a' || sira, id::text, false) from x;
with s as (insert into sessions (course_id, lesson_id, aktif_adim) values (current_setting('t101.ders')::uuid, current_setting('t101.akis')::uuid, current_setting('t101.a1')::uuid) returning id)
select set_config('t101.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;
insert into public.attendance (session_id, student_id, cihaz_id, yontem) values
  (current_setting('t101.sid')::uuid, current_setting('t101.o1011')::uuid, 'cihaz-1011', 'qr'),
  (current_setting('t101.sid')::uuid, current_setting('t101.o1012')::uuid, 'cihaz-1012', 'qr');

set role anon;
do $$
declare sid uuid := current_setting('t101.sid')::uuid;
begin
  assert katki_gonder(sid, 'cihaz-1011', 'hegel') ->> 'durum' = 'tamam', 'HATA: ilk deneme';
end $$;
do $$
declare sid uuid := current_setting('t101.sid')::uuid;
begin
  assert katki_gonder(sid, 'cihaz-1011', 'kant') ->> 'durum' = 'tamam', 'HATA: ikinci deneme';
  begin
    perform bulmaca_sonucu(sid);
    raise exception 'HATA: ogrenci okudu';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
-- Bütün dosya tek işlemde çalışır; denemelerin zamanı ayrılır
update public.contributions set zaman = zaman + interval '5 seconds' where session_id = current_setting('t101.sid')::uuid and metin = 'kant';
update public.sessions set aktif_adim = current_setting('t101.a2')::uuid where id = current_setting('t101.sid')::uuid;
set role anon;
do $$ begin
  assert katki_gonder(current_setting('t101.sid')::uuid, 'cihaz-1012', 'gizli fikrim') ->> 'durum' = 'tamam', 'HATA: fikir';
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c1011011-9999-4999-8999-999999999901","email":"hoca101@ornek.edu.tr"}';
do $$
declare v jsonb := bulmaca_sonucu(current_setting('t101.sid')::uuid);
begin
  assert jsonb_array_length(v) = 2, 'HATA: iki kisi ' || v::text;
  assert v -> 0 ->> 'tam' = 'Ayşe Deneme' and v -> 0 ->> 'no' = '1011', 'HATA: ad ' || v::text;
  assert jsonb_array_length(v -> 0 -> 'cevaplar') = 2 and v -> 0 -> 'cevaplar' -> 1 ->> 'm' = 'kant', 'HATA: denemeler ' || v::text;
  assert jsonb_array_length(v -> 1 -> 'cevaplar') = 0, 'HATA: yazmayan bos gelir';
  assert v::text not like '%gizli fikrim%' and v::text not like '%kisi%', 'HATA: isimsiz fikir sizdi';
end $$;
set request.jwt.claims = '{"sub":"c1011011-9999-4999-8999-999999999902","email":"baska101@ornek.edu.tr"}';
do $$ begin
  perform bulmaca_sonucu(current_setting('t101.sid')::uuid);
  raise exception 'HATA: baska hoca okudu';
exception when no_data_found then null;
end $$;
reset request.jwt.claims;
reset role;
select '0101 tamam' as sonuc;
