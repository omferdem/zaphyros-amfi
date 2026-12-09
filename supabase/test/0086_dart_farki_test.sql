-- YALNIZCA YEREL TEST İÇİN. Adlar ve numaralar uydurmadır.
-- 0086: dart daha hızlı salınır ve puanı halkanın karesidir; okçuluk değişmez. Değerler src/lib/hedef.ts ile aynıdır.

do $$
declare
  k record;
begin
  select * into k from ozel.hedef_konumu('dart', 999999, 4321);
  assert abs(k.x - 0.8216303586367715) < 1e-9 and abs(k.y - 0.40528214303420806) < 1e-9, 'HATA: dart konumu TS ile ayni degil: ' || k.x || ', ' || k.y;
  select * into k from ozel.hedef_konumu('dart', 12345, 1000);
  assert abs(k.x - 0.5930090779231425) < 1e-9 and abs(k.y - 0.1863480241035035) < 1e-9, 'HATA: dart konumu (2) TS ile ayni degil';
  select * into k from ozel.hedef_konumu('okculuk', 12345, 1000);
  assert abs(k.x - (-0.845942623146656)) < 1e-9 and abs(k.y - 0.226768689374283) < 1e-9, 'HATA: okculuk konumu degisti';
end $$;

insert into auth.users (id, email) values ('c8686868-8686-8686-8686-868686868601', 'hocadart@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocadart@ornek.edu.tr') on conflict do nothing;
set role authenticated;
set request.jwt.claims = '{"sub":"c8686868-8686-8686-8686-868686868601","email":"hocadart@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Dart Dersi') returning id, subject_id)
select set_config('tdr.ders', id::text, false), set_config('tdr.icerik', subject_id::text, false) from d;
with l as (insert into lessons (subject_id, ad) values (current_setting('tdr.icerik')::uuid, 'Dart') returning id)
select set_config('tdr.akis', id::text, false) from l;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('tdr.icerik')::uuid, 'Soru?', 'Doğru', array['a', 'b'], 30) returning id)
select set_config('tdr.soru', id::text, false) from q;
with a as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('tdr.akis')::uuid, 1, 'soru', current_setting('tdr.soru')::uuid) returning id)
select set_config('tdr.adim', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('tdr.ders')::uuid, current_setting('tdr.akis')::uuid) returning id)
select set_config('tdr.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;

-- Aynı nişan noktası: tohum 999999 ve 4321 ms dartta 1. halka (puan 1), okçuluk biçiminde başka halka; puan formülü biçime göre
insert into hedef_atislari (session_id, step_id, cihaz_id, bicim, tohum) values
  (current_setting('tdr.sid')::uuid, current_setting('tdr.adim')::uuid, 'cihaz-dart-86001', 'dart', 999999),
  (current_setting('tdr.sid')::uuid, current_setting('tdr.adim')::uuid, 'cihaz-dart-86002', 'okculuk', 999999);
select ozel.hedef_isle(current_setting('tdr.sid')::uuid, current_setting('tdr.adim')::uuid, 'cihaz-dart-86001', 4321, false);
select ozel.hedef_isle(current_setting('tdr.sid')::uuid, current_setting('tdr.adim')::uuid, 'cihaz-dart-86002', 4321, false);

do $$
declare
  d record;
  o record;
begin
  select halka, puan into d from hedef_atislari where cihaz_id = 'cihaz-dart-86001';
  select halka, puan into o from hedef_atislari where cihaz_id = 'cihaz-dart-86002';
  assert d.halka = 1 and d.puan = 1, 'HATA: dart kenar puani: ' || d.halka || '/' || d.puan;
  assert o.puan = o.halka * 10, 'HATA: okculuk puani dogrusal degil: ' || o.halka || '/' || o.puan;
  assert ozel.hedef_halkasi(0, 0) = 11, 'HATA: halka';
end $$;
select '0086 tamam';
