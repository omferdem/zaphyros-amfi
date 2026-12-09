-- YALNIZCA YEREL TEST İÇİN. Adlar ve numaralar uydurmadır.
-- 0084: duraklatınca süre donar, cevap alınmaz; devam edince kaldığı yerden sürer. Quiz de aynı.

insert into auth.users (id, email) values ('c8484848-8484-8484-8484-848484848401', 'hocadur@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocadur@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c8484848-8484-8484-8484-848484848401","email":"hocadur@ornek.edu.tr"}';

with d as (insert into courses (ad) values ('Duraklatma Dersi') returning id, subject_id)
select set_config('td.ders', id::text, false), set_config('td.icerik', subject_id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('td.ders')::uuid, '84001', 'Deneme Durak');
with l as (insert into lessons (subject_id, ad) values (current_setting('td.icerik')::uuid, 'Durak') returning id)
select set_config('td.akis', id::text, false) from l;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('td.icerik')::uuid, 'Soru?', 'Doğru', array['a', 'b'], 30) returning id)
select set_config('td.soru', id::text, false) from q;
with a as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('td.akis')::uuid, 1, 'soru', current_setting('td.soru')::uuid) returning id)
select set_config('td.adim', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('td.ders')::uuid, current_setting('td.akis')::uuid) returning id)
select set_config('td.sid', id::text, false) from s;
select set_config('td.kumanda', kumanda_anahtari(current_setting('td.sid')::uuid), false);
select set_config('td.quiz', quiz_olustur(current_setting('td.ders')::uuid, 'Deneme quizi', 5, array[current_setting('td.soru')::uuid], false) ->> 'id', false);

reset request.jwt.claims;
reset role;
insert into attendance (session_id, student_id, cihaz_id, yontem)
select current_setting('td.sid')::uuid, id, 'cihaz-durak-84001', 'qr' from students where course_id = current_setting('td.ders')::uuid;
-- Quiz sonra denenir: önce yalnız soru
update quizzes set durum = 'kapali' where id = current_setting('td.quiz')::uuid;
update sessions set aktif_adim = current_setting('td.adim')::uuid where id = current_setting('td.sid')::uuid;
-- Soru 10 saniye önce açılmış olsun
update sessions set soru_basladi = clock_timestamp() - interval '10 seconds' where id = current_setting('td.sid')::uuid;

set role anon;
do $$
declare
  sid uuid := current_setting('td.sid')::uuid;
  k   text := current_setting('td.kumanda');
  v   jsonb;
  once int;
begin
  assert oyun_duraklat(sid, true, 'yanlis') ->> 'hata' = 'yetki_yok', 'HATA: yetkisiz duraklatma';
  assert oyun_duraklat(sid, true, k) ->> 'durum' = 'tamam', 'HATA: duraklatma';
  v := ders_durumu(sid);
  assert (v -> 'adim' ->> 'duraklatildi')::boolean, 'HATA: duraklama telefona gitmedi: ' || v::text;
  once := (v -> 'adim' ->> 'kalan_ms')::int;
  perform pg_sleep(1.2);
  assert (ders_durumu(sid) -> 'adim' ->> 'kalan_ms')::int = once, 'HATA: sure donmadi';
  assert cevap_ver(sid, 'cihaz-durak-84001', 0) ->> 'hata' = 'duraklatildi', 'HATA: duraklamada cevap alindi';
  assert oyun_duraklat(sid, false, k) ->> 'durum' = 'tamam', 'HATA: devam';
  v := ders_durumu(sid);
  assert v -> 'adim' ->> 'duraklatildi' is null, 'HATA: duraklama kalkmadi';
  assert abs((v -> 'adim' ->> 'kalan_ms')::int - once) < 500, 'HATA: kalan sure korunmadi: ' || once || ' -> ' || (v -> 'adim' ->> 'kalan_ms');
  assert cevap_ver(sid, 'cihaz-durak-84001', 0) ->> 'durum' = 'tamam', 'HATA: devamdan sonra cevap alinmadi';
end $$;

-- Süre ayarı duraklamada da kalanı korur; adım değişince duraklama kalkar
reset role;
do $$
declare
  sid uuid := current_setting('td.sid')::uuid;
  k   text := current_setting('td.kumanda');
  once int;
begin
  perform oyun_duraklat(sid, true, k);
  once := (ozel.durum(sid) -> 'adim' ->> 'kalan_ms')::int;
  perform pg_sleep(1.1);
  perform sure_ezme_ayarla(sid, 60, false, k);
  assert abs((ozel.durum(sid) -> 'adim' ->> 'kalan_ms')::int - once) < 500, 'HATA: duraklamada sure ayari kalani bozdu';
  update sessions set aktif_adim = null where id = sid;
  assert (select duraklatildi is null from sessions where id = sid), 'HATA: adim degisince duraklama kalmali degil';
  assert oyun_duraklat(sid, true, k) ->> 'hata' = 'durdurulacak_yok', 'HATA: soru yokken duraklatma';
end $$;

-- Quiz: süre donar, cevap alınmaz, devam edince korunur
update quizzes set durum = 'acik' where id = current_setting('td.quiz')::uuid;
set role anon;
select set_config('td.deneme', oturum_quizi_baslat(current_setting('td.sid')::uuid, 'cihaz-durak-84001') ->> 'attempt', false);
reset role;
update quiz_attempts set basladi = basladi - interval '60 seconds' where id = current_setting('td.deneme')::uuid;
set role anon;
do $$
declare
  sid uuid := current_setting('td.sid')::uuid;
  k   text := current_setting('td.kumanda');
  a   uuid := current_setting('td.deneme')::uuid;
  c   text := 'cihaz-durak-84001';
  once int;
begin
  assert oyun_duraklat(sid, true, k) ->> 'durum' = 'tamam', 'HATA: quiz duraklatma';
  assert (quiz_nabiz(a, c) ->> 'duraklatildi')::boolean, 'HATA: quiz nabzi';
  assert (kumanda_durumu(sid, k) -> 'quiz' ->> 'duraklatildi')::boolean, 'HATA: kumanda quiz duraklamasini gormedi';
  once := (quiz_nabiz(a, c) ->> 'kalan_ms')::int;
  perform pg_sleep(1.2);
  assert (quiz_nabiz(a, c) ->> 'kalan_ms')::int = once, 'HATA: quiz suresi donmadi';
  assert quiz_cevapla(a, c, current_setting('td.soru')::uuid, 0) ->> 'hata' = 'duraklatildi', 'HATA: duraklamada quiz cevabi';
  perform oyun_duraklat(sid, false, k);
  assert not (quiz_nabiz(a, c) ->> 'duraklatildi')::boolean, 'HATA: quiz devam etmedi';
  assert abs((quiz_nabiz(a, c) ->> 'kalan_ms')::int - once) < 500, 'HATA: quiz kalan suresi korunmadi';
  assert quiz_cevapla(a, c, current_setting('td.soru')::uuid, 0) ->> 'durum' = 'tamam', 'HATA: devamdan sonra quiz cevabi';
end $$;
reset role;
select '0084 tamam';
