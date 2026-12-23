-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0097 tamam" yazar.
-- Beklenen: slaytta son cevaptan (yoksa yoklamadan, o da yoksa ders başından) bu yana geçen saniye; soru adımında null.

insert into auth.users (id, email) values ('c9797979-9797-9797-9797-979797979701', 'hoca97@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca97@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c9797979-9797-9797-9797-979797979701","email":"hoca97@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Sessiz Ders') returning id, subject_id)
select set_config('t97.ders', id::text, false), set_config('t97.icerik', subject_id::text, false) from d;
with x as (insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t97.ders')::uuid, '9701', 'Deneme Bir') returning id)
select set_config('t97.ogr', id::text, false) from x;
with x as (insert into lessons (subject_id, ad) values (current_setting('t97.icerik')::uuid, 'Akis') returning id) select set_config('t97.akis', id::text, false) from x;
with x as (insert into presentations (subject_id, ad, sayfa_sayisi, metinler) values (current_setting('t97.icerik')::uuid, 'Sunum', 1, '["Slayt"]') returning id) select set_config('t97.sunum', id::text, false) from x;
with x as (insert into lesson_steps (lesson_id, sira, tur, presentation_id, sayfa_no) values (current_setting('t97.akis')::uuid, 0, 'slayt', current_setting('t97.sunum')::uuid, 1) returning id) select set_config('t97.slayt', id::text, false) from x;
with x as (insert into lesson_steps (lesson_id, sira, tur, ayar) values (current_setting('t97.akis')::uuid, 1, 'fikir', '{"soru":"Ne dersin?"}') returning id) select set_config('t97.fikir', id::text, false) from x;
with s as (insert into sessions (course_id, lesson_id, aktif_adim, yoklama_acik, basladi) values
  (current_setting('t97.ders')::uuid, current_setting('t97.akis')::uuid, current_setting('t97.slayt')::uuid, false, now() - interval '40 minutes') returning id)
select set_config('t97.sid', id::text, false) from s;
select set_config('t97.k', kumanda_anahtari(current_setting('t97.sid')::uuid), false);
reset request.jwt.claims;
reset role;

create function pg_temp.sessiz() returns integer language sql as $$
  select (public.kumanda_durumu(current_setting('t97.sid')::uuid, current_setting('t97.k')) ->> 'sessiz_sn')::integer
$$;
do $$
declare sid uuid := current_setting('t97.sid')::uuid;
begin
  assert pg_temp.sessiz() between 2400 and 2410, 'HATA: ders basindan sayilmali ' || pg_temp.sessiz();
  insert into public.attendance (session_id, student_id, cihaz_id, yontem, zaman) values (sid, current_setting('t97.ogr')::uuid, 'cihaz-9701', 'qr', now() - interval '20 minutes');
  assert pg_temp.sessiz() between 1200 and 1210, 'HATA: yoklamadan sayilmali ' || pg_temp.sessiz();
  insert into public.contributions (session_id, step_id, kisi, metin, zaman) values (sid, current_setting('t97.fikir')::uuid, repeat('a', 32), 'Bir fikir', now() - interval '25 minutes');
  assert pg_temp.sessiz() between 1500 and 1510, 'HATA: katki varsa yoklama sayilmaz ' || pg_temp.sessiz();
  insert into public.contributions (session_id, step_id, kisi, metin, zaman) values (sid, current_setting('t97.fikir')::uuid, repeat('a', 32), 'Yeni fikir', now() - interval '1 minute');
  assert pg_temp.sessiz() between 60 and 70, 'HATA: son katkidan sayilmali ' || pg_temp.sessiz();
  update public.sessions set aktif_adim = current_setting('t97.fikir')::uuid where id = sid;
  assert pg_temp.sessiz() is null, 'HATA: soru adiminda bos olmali';
  assert public.kumanda_durumu(sid, current_setting('t97.k')) ? 'katilan', 'HATA: obur alanlar durmali';
  assert public.kumanda_durumu(sid, 'yanlis') ->> 'hata' = 'anahtar_gecersiz', 'HATA: anahtarsiz okunmamali';
end $$;
select '0097 tamam' as sonuc;
