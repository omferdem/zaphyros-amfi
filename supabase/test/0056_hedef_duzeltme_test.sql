-- YALNIZCA YEREL TEST İÇİN. Düz SQL: hepsi geçerse son satırda "0056 tamam" yazar.
-- Beklenen: ek.zorluk 'zor' olan soruda atış 1,5 çarpanlıdır; öğrenci kendi toplamını ve sırasını görür.

insert into auth.users (id, email) values ('c5656565-5555-5555-5555-555555555601', 'hoca56@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca56@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c5656565-5555-5555-5555-555555555601","email":"hoca56@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Hedef Dersi 56') returning id, subject_id) select set_config('t56.ders', id::text, false), set_config('t56.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, ek) values (current_setting('t56.icerik')::uuid, 'Zor soru?', 'D', array['Y'], '{"zorluk":"zor"}') returning id) select set_config('t56.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t56.icerik')::uuid, 'Akis') returning id) select set_config('t56.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t56.ders')::uuid, current_setting('t56.akis')::uuid) returning id) select set_config('t56.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t56.sid')::uuid, current_setting('t56.akis')::uuid, 'dart') returning id) select set_config('t56.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t56.akis')::uuid, 0, 'soru', current_setting('t56.soru')::uuid, current_setting('t56.tur')::uuid) returning id) select set_config('t56.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t56.adim')::uuid, aktif_tur = current_setting('t56.tur')::uuid where id = current_setting('t56.sid')::uuid;
reset request.jwt.claims;
reset role;

update public.sessions set soru_durum = 'sonuc' where id = current_setting('t56.sid')::uuid;
insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms) values
  (current_setting('t56.sid')::uuid, current_setting('t56.adim')::uuid, current_setting('t56.soru')::uuid, 'cihaz-dogru-56', 0, true, 900, 1000);

set role anon;
do $$
declare sid uuid := current_setting('t56.sid')::uuid; v jsonb;
begin
  perform hedef_baslat(sid, 'cihaz-dogru-56');
  v := hedef_at(sid, 'cihaz-dogru-56', 100);
  assert (v ->> 'puan')::int = round((v ->> 'halka')::int * (v ->> 'halka')::int * 1.5)::int, 'HATA: zor soru carpani ' || v::text;
  v := hedef_benim(sid, 'cihaz-dogru-56');
  assert (v ->> 'atis')::int = 1 and (v ->> 'sira')::int = 1, 'HATA: benim ' || v::text;
  assert (hedef_benim(sid, 'cihaz-yabanci1') ->> 'puan')::int = 0, 'HATA: yabanci';
end $$;
reset role;

select '0056 tamam' as sonuc;
