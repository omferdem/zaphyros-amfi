-- YALNIZCA YEREL TEST İÇİN. Düz SQL: hepsi geçerse son satırda "0058 tamam" yazar.
-- Beklenen: öğrenci kendi dizisini ve yalnız kendi takımının adsız dizilerini alır; takımsızda takım alanları boştur.

insert into auth.users (id, email) values ('c5858585-5555-5555-5555-555555555801', 'hoca58@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca58@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c5858585-5555-5555-5555-555555555801","email":"hoca58@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Enerji Dersi 58') returning id, subject_id) select set_config('t58.ders', id::text, false), set_config('t58.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('t58.icerik')::uuid, 'Soru?', 'D', array['Y'], 30) returning id) select set_config('t58.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t58.icerik')::uuid, 'Akis') returning id) select set_config('t58.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t58.ders')::uuid, current_setting('t58.akis')::uuid) returning id) select set_config('t58.sid', id::text, false) from s;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t58.akis')::uuid, 0, 'soru', current_setting('t58.soru')::uuid) returning id) select set_config('t58.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t58.adim')::uuid where id = current_setting('t58.sid')::uuid;
reset request.jwt.claims;
reset role;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t58.sid')::uuid;
insert into public.takim_ayar (session_id, sayi) values (current_setting('t58.sid')::uuid, 2);
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values
  (current_setting('t58.sid')::uuid, 'cihaz-enerji-01', 1), (current_setting('t58.sid')::uuid, 'cihaz-enerji-02', 1), (current_setting('t58.sid')::uuid, 'cihaz-enerji-03', 2);
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms) values
  (current_setting('t58.sid')::uuid, current_setting('t58.adim')::uuid, current_setting('t58.soru')::uuid, 'cihaz-enerji-01', 0, true, 900, 1000);

set role anon;
do $$
declare sid uuid := current_setting('t58.sid')::uuid; v jsonb;
begin
  v := benim_enerjim(sid, 'cihaz-enerji-01');
  assert (v -> 'ben' -> 'sonuc')::text = '[1]' and (v -> 'ben' -> 'hizli')::text = '[1]', 'HATA: ben ' || v::text;
  assert (v ->> 'takim')::int = 1 and jsonb_array_length(v -> 'uyeler') = 2, 'HATA: takim ' || v::text;
  assert v::text not like '%cihaz-enerji%', 'HATA: cihaz kimligi sizdi';
  v := benim_enerjim(sid, 'cihaz-yabanci-1');
  assert v ->> 'takim' is null and v ->> 'uyeler' is null and (v -> 'ben' -> 'sonuc')::text = '[-1]', 'HATA: takimsiz ' || v::text;
end $$;
reset role;

select '0058 tamam' as sonuc;
