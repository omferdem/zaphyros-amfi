-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0065 tamam" yazar.
-- Beklenen: benzer adlı iki öğrencinin anahtarları ayrıdır ve iki fonksiyonda aynıdır, cihaz kimliği sızmaz; benim_enerjim
-- ilk sorudan önce takımı, üyeleri ve görünen adı verir; prova oturumu beceri özetine girmez ve koduyla katılınamaz.

insert into auth.users (id, email) values ('c6565656-6565-6565-6565-656565656501', 'hoca65@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca65@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6565656-6565-6565-6565-656565656501","email":"hoca65@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Anahtar Dersi') returning id) select set_config('t65.ders', id::text, false) from d;
insert into students (course_id, ogrenci_no, ad_soyad) values (current_setting('t65.ders')::uuid, '651', 'Ayşe Yılmaz'), (current_setting('t65.ders')::uuid, '652', 'Ayşe Yıldız');
with s as (insert into sessions (course_id) values (current_setting('t65.ders')::uuid) returning id) select set_config('t65.sid', id::text, false) from s;
with d as (insert into courses (ad, kod, donem) values ('TEST-BOT Prova', '__etkinlik_prova', '__etkinlik') returning id, subject_id) select set_config('t65.prova', id::text, false), set_config('t65.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t65.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t65.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t65.icerik')::uuid, 'Akis') returning id) select set_config('t65.akis', id::text, false) from a;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t65.akis')::uuid, 0, 'soru', current_setting('t65.soru')::uuid) returning id) select set_config('t65.adim', id::text, false) from st;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t65.prova')::uuid, current_setting('t65.akis')::uuid) returning id) select set_config('t65.psid', id::text, false) from s;
reset request.jwt.claims;
reset role;

insert into public.attendance (session_id, student_id, cihaz_id, yontem)
select current_setting('t65.sid')::uuid, st.id, 'an-kisi-' || st.ogrenci_no, 'elle' from public.students st where st.course_id = current_setting('t65.ders')::uuid;
insert into public.takim_ayar (session_id, sayi) values (current_setting('t65.sid')::uuid, 2);
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values (current_setting('t65.sid')::uuid, 'an-kisi-651', 1), (current_setting('t65.sid')::uuid, 'an-kisi-652', 2);
insert into public.hedef_atislari (session_id, step_id, cihaz_id, bicim, tohum, atildi, ms, otomatik)
values (current_setting('t65.psid')::uuid, current_setting('t65.adim')::uuid, 'an-prova-01', 'okculuk', 1, now(), 2000, false);

set role authenticated;
set request.jwt.claims = '{"sub":"c6565656-6565-6565-6565-656565656501","email":"hoca65@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t65.sid')::uuid; z jsonb; t jsonb;
begin
  z := zombi_goster(sid) -> 'oyuncular';
  t := takim_oyuncu_sonuclari(sid) -> 'oyuncular';
  assert (select count(distinct x ->> 'ad') from jsonb_array_elements(z) x) = 1, 'HATA: adlar ayni olmali (cakisma ornegi) ' || z::text;
  assert (select count(distinct x ->> 'k') from jsonb_array_elements(z) x) = 2, 'HATA: anahtarlar ayri degil ' || z::text;
  assert (select count(*) from jsonb_array_elements(z) a join jsonb_array_elements(t) b on a ->> 'k' = b ->> 'k') = 2, 'HATA: iki fonksiyonun anahtari uyusmuyor';
  assert z::text not like '%an-kisi-%' and t::text not like '%an-kisi-%', 'HATA: cihaz kimligi sizdi';
  assert beceri_ozeti() -> 'oturumlar' = '[]'::jsonb, 'HATA: prova beceri ozetine girdi';
  assert (select tur from sessions where id = current_setting('t65.psid')::uuid) = 'etkinlik', 'HATA: prova turu';
end $$;
reset request.jwt.claims;
reset role;

select set_config('t65.kod', ozel.ders_kodu(g.anahtar, 0), false) from ozel.session_secrets g where g.session_id = current_setting('t65.psid')::uuid;
set role anon;
do $$
declare v jsonb;
begin
  v := benim_enerjim(current_setting('t65.sid')::uuid, 'an-kisi-651');
  assert (v ->> 'soru')::int = 0 and (v ->> 'takim')::int = 1 and jsonb_array_length(v -> 'uyeler') = 1 and v -> 'ben' is not null and v ->> 'ad' like 'Ayşe%', 'HATA: ilk sorudan once enerji ' || v::text;
  assert kodla_katil(current_setting('t65.kod'), 'an-yabanci-1') ->> 'hata' = 'kod_yanlis', 'HATA: prova koduyla katilim';
  assert test_dogru_index(current_setting('t65.psid')::uuid) ->> 'hata' is distinct from 'yetki_yok', 'HATA: prova test dersi sayilmadi';
end $$;
reset role;

select '0065 tamam';
