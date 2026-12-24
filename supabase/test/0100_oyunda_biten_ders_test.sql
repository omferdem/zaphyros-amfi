-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0100 tamam" yazar.
-- Beklenen: gizli (⚡) akışta biten dersin hedefi dönüş noktasıdır; derse dönülmüş oturumda eski not sayılmaz.

insert into auth.users (id, email) values ('c1001001-9999-4999-8999-999999999901', 'hoca100@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca100@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c1001001-9999-4999-8999-999999999901","email":"hoca100@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Deneme Ders') returning id, subject_id)
select set_config('t100.ders', id::text, false), set_config('t100.icerik', subject_id::text, false) from d;
with x as (insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t100.ders')::uuid, '9901', 'Deneme Bir') returning id)
select set_config('t100.ogr', id::text, false) from x;
with x as (insert into lessons (subject_id, ad) values (current_setting('t100.icerik')::uuid, 'Akis') returning id) select set_config('t100.akis', id::text, false) from x;
insert into lesson_steps (lesson_id, sira, tur, ayar) select current_setting('t100.akis')::uuid, i, 'fikir', '{"soru":"Ne dersin?"}' from generate_series(1, 53) i;
with s as (insert into sessions (course_id, lesson_id, yoklama_acik) values (current_setting('t100.ders')::uuid, current_setting('t100.akis')::uuid, true) returning id)
select set_config('t100.sid', id::text, false) from s;
select set_config('t100.k', kumanda_anahtari(current_setting('t100.sid')::uuid), false);
reset request.jwt.claims;
reset role;

create or replace function pg_temp.hedef() returns integer language sql as $$
  select k.sira from public.lesson_steps k
  where k.id = (public.kumanda_durumu(current_setting('t100.sid')::uuid, current_setting('t100.k')) ->> 'hedef_adim')::uuid
$$;
create or replace function pg_temp.ders(p_gun integer, p_sira integer, p_bitti boolean) returns uuid language sql as $$
  insert into public.sessions (course_id, lesson_id, aktif_adim, yoklama_acik, basladi, bitti)
  select current_setting('t100.ders')::uuid, k.lesson_id, k.id, false, now() - make_interval(days => p_gun), case when p_bitti then now() - make_interval(days => p_gun, hours => -1) end
  from public.lesson_steps k where k.lesson_id = current_setting('t100.akis')::uuid and k.sira = p_sira
  returning id
$$;
insert into public.lessons (id, subject_id, ad) values ('a1001001-0000-4000-8000-000000000001', current_setting('t100.icerik')::uuid, '⚡ Oyun');
insert into public.lesson_steps (id, lesson_id, sira, tur, ayar) values ('a1001001-0000-4000-8000-000000000002', 'a1001001-0000-4000-8000-000000000001', 1, 'fikir', '{"soru":"Oyun"}');
do $$
declare v uuid; v_not jsonb;
begin
  v := pg_temp.ders(9, 15, true);
  insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (v, current_setting('t100.ogr')::uuid, 'cihaz-1001', 'qr');
  select jsonb_build_object('donus', jsonb_build_object('lesson_id', k.lesson_id, 'aktif_adim', k.id)) into v_not
  from public.lesson_steps k where k.lesson_id = current_setting('t100.akis')::uuid and k.sira = 22;
  update public.sessions set sahne_notu = v_not where id = v;
  assert pg_temp.hedef() = 15, 'HATA: derse donulmus oturumda eski not sayilmaz ' || pg_temp.hedef();
  v := pg_temp.ders(5, 1, true);
  insert into public.attendance (session_id, student_id, cihaz_id, yontem) values (v, current_setting('t100.ogr')::uuid, 'cihaz-1001', 'qr');
  update public.sessions set lesson_id = 'a1001001-0000-4000-8000-000000000001', aktif_adim = 'a1001001-0000-4000-8000-000000000002' where id = v;
  assert pg_temp.hedef() = 15, 'HATA: notu olmayan oyun oturumu sayilmaz ' || pg_temp.hedef();
  update public.sessions set sahne_notu = v_not where id = v;
  assert pg_temp.hedef() = 22, 'HATA: oyunda biten dersin adimi ' || pg_temp.hedef();
  assert (select lesson_id from public.sessions where id = v) = 'a1001001-0000-4000-8000-000000000001', 'HATA: oturum kaydi degismemeli';
end $$;
select '0100 tamam' as sonuc;
