-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0099 tamam" yazar.
-- Beklenen: hedef_adim katılımlı son dersin adımıdır; bitmiş katılımsız oturum atlanır, açık oturum atlanmaz.

insert into auth.users (id, email) values ('c9909909-9999-4999-8999-999999999901', 'hoca99@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca99@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c9909909-9999-4999-8999-999999999901","email":"hoca99@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Deneme Ders') returning id, subject_id)
select set_config('t99.ders', id::text, false), set_config('t99.icerik', subject_id::text, false) from d;
with x as (insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t99.ders')::uuid, '9901', 'Deneme Bir') returning id)
select set_config('t99.ogr', id::text, false) from x;
with x as (insert into lessons (subject_id, ad) values (current_setting('t99.icerik')::uuid, 'Akis') returning id) select set_config('t99.akis', id::text, false) from x;
insert into lesson_steps (lesson_id, sira, tur, ayar) select current_setting('t99.akis')::uuid, i, 'fikir', '{"soru":"Ne dersin?"}' from generate_series(1, 53) i;
with s as (insert into sessions (course_id, lesson_id, yoklama_acik) values (current_setting('t99.ders')::uuid, current_setting('t99.akis')::uuid, true) returning id)
select set_config('t99.sid', id::text, false) from s;
select set_config('t99.k', kumanda_anahtari(current_setting('t99.sid')::uuid), false);
reset request.jwt.claims;
reset role;

create function pg_temp.hedef() returns integer language sql as $$
  select k.sira from public.lesson_steps k
  where k.id = (public.kumanda_durumu(current_setting('t99.sid')::uuid, current_setting('t99.k')) ->> 'hedef_adim')::uuid
$$;
create function pg_temp.ders(p_gun integer, p_sira integer, p_bitti boolean) returns uuid language sql as $$
  insert into public.sessions (course_id, lesson_id, aktif_adim, yoklama_acik, basladi, bitti)
  select current_setting('t99.ders')::uuid, k.lesson_id, k.id, false, now() - make_interval(days => p_gun), case when p_bitti then now() - make_interval(days => p_gun, hours => -1) end
  from public.lesson_steps k where k.lesson_id = current_setting('t99.akis')::uuid and k.sira = p_sira
  returning id
$$;
do $$
declare v uuid;
begin
  assert pg_temp.hedef() = 1, 'HATA: hic ders yoksa ilk adim';
  perform pg_temp.ders(2, 51, true);
  assert pg_temp.hedef() = 1, 'HATA: yalniz deneme varsa ilk adim ' || pg_temp.hedef();
  v := pg_temp.ders(9, 15, true);
  insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (v, current_setting('t99.ogr')::uuid, 'cihaz-9901', 'qr');
  assert pg_temp.hedef() = 15, 'HATA: katilimli dersin adimi ' || pg_temp.hedef();
  v := pg_temp.ders(5, 20, true);
  insert into public.session_players (session_id, cihaz_id, takma_ad) values (v, 'cihaz-9902', 'Oyuncu');
  assert pg_temp.hedef() = 20, 'HATA: yalniz oyuna katilan da katilimdir ' || pg_temp.hedef();
  perform pg_temp.ders(1, 30, false);
  assert pg_temp.hedef() = 30, 'HATA: acik oturum deneme sayilmaz ' || pg_temp.hedef();
end $$;
select '0099 tamam' as sonuc;
