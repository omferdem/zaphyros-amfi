-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0067 tamam" yazar.
-- Beklenen: puan satırında oyuncu anahtarı vardır ve zombi_goster ile aynıdır; prova dersi hocanın kendi akışıyla
-- oturum açar; olağan ders başka içeriğin akışını alamaz; başka hocanın akışı provada da açılamaz.

insert into auth.users (id, email) values ('c6767676-6767-6767-6767-676767676701', 'hoca67@ornek.edu.tr'), ('c6767676-6767-6767-6767-676767676702', 'baska67@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca67@ornek.edu.tr'), ('baska67@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6767676-6767-6767-6767-676767676702","email":"baska67@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Baska Ders') returning subject_id) select set_config('t67.baskaicerik', subject_id::text, false) from d;
with a as (insert into lessons (subject_id, ad) values (current_setting('t67.baskaicerik')::uuid, 'Yabanci') returning id) select set_config('t67.yabanci', id::text, false) from a;
set request.jwt.claims = '{"sub":"c6767676-6767-6767-6767-676767676701","email":"hoca67@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Asil Ders') returning id, subject_id) select set_config('t67.ders', id::text, false), set_config('t67.icerik', subject_id::text, false) from d;
with d as (insert into courses (ad) values ('Ikinci Ders') returning id) select set_config('t67.ikinci', id::text, false) from d;
with d as (insert into courses (ad, kod, donem) values ('TEST-BOT Prova', '__etkinlik_prova', '__etkinlik') returning id) select set_config('t67.prova', id::text, false) from d;
with a as (insert into lessons (subject_id, ad) values (current_setting('t67.icerik')::uuid, 'Akis') returning id) select set_config('t67.akis', id::text, false) from a;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t67.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t67.soru', id::text, false) from q;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t67.akis')::uuid, 0, 'soru', current_setting('t67.soru')::uuid) returning id) select set_config('t67.adim', id::text, false) from st;
with s as (insert into sessions (course_id, lesson_id, aktif_adim) values (current_setting('t67.prova')::uuid, current_setting('t67.akis')::uuid, current_setting('t67.adim')::uuid) returning id) select set_config('t67.psid', id::text, false) from s;
do $$ begin
  begin
    insert into sessions (course_id, lesson_id) values (current_setting('t67.ikinci')::uuid, current_setting('t67.akis')::uuid);
    raise exception 'HATA: olagan ders baska icerigin akisini aldi';
  exception when check_violation then null;
  end;
  begin
    insert into sessions (course_id, lesson_id) values (current_setting('t67.prova')::uuid, current_setting('t67.yabanci')::uuid);
    raise exception 'HATA: provada baska hocanin akisi acildi';
  exception when check_violation then null;
  end;
end $$;
reset request.jwt.claims;
reset role;

set role anon;
select cevap_ver(current_setting('t67.psid')::uuid, 'pn-kisi-0001', 0);
select takma_ad_al(current_setting('t67.psid')::uuid, 'pn-kisi-0001', 'Deneme');
select cevap_ver(current_setting('t67.psid')::uuid, 'pn-kisi-0001', 0);
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c6767676-6767-6767-6767-676767676701","email":"hoca67@ornek.edu.tr"}';
do $$
declare p jsonb; z jsonb; sid uuid := current_setting('t67.psid')::uuid;
begin
  p := puan_tablosu(sid, 10);
  z := zombi_goster(sid) -> 'oyuncular';
  assert jsonb_array_length(p) = 1 and p -> 0 ->> 'k' = z -> 0 ->> 'k' and p -> 0 ->> 'ad' = 'Deneme', 'HATA: puan anahtari ' || p::text || z::text;
  assert p::text not like '%pn-kisi%', 'HATA: cihaz kimligi sizdi';
end $$;
reset request.jwt.claims;
reset role;

update public.sessions set bitti = now() where id = current_setting('t67.psid')::uuid;
insert into public.rozetler (session_id, kimlik, rozet) values (current_setting('t67.psid')::uuid, 'pn-kisi-0001', 'ilk-dogru');
with s as (insert into public.sessions (course_id) values (current_setting('t67.ikinci')::uuid) returning id) select set_config('t67.asil', id::text, false) from s;
insert into public.rozetler (session_id, kimlik, rozet) values (current_setting('t67.asil')::uuid, 'pn-kisi-0001', 'ilk-dogru');
do $$ begin
  assert (select count(*) from public.rozetler where session_id = current_setting('t67.psid')::uuid) = 0, 'HATA: provada rozet yazildi';
  assert (select count(*) from public.rozetler where session_id = current_setting('t67.asil')::uuid) = 1, 'HATA: olagan derste rozet yazilmadi';
end $$;

select '0067 tamam';
