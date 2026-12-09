-- YALNIZCA YEREL TEST İÇİN. Adlar ve numaralar uydurmadır.
-- 0085: devam edince açık atış kayıtlarının başlangıcı duraklama süresi kadar ileri alınır; duraklamadan sonra açılana dokunulmaz.

insert into auth.users (id, email) values ('c8585858-8585-8585-8585-858585858501', 'hocaatis@ornek.edu.tr');
insert into public.teachers (eposta) values ('hocaatis@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c8585858-8585-8585-8585-858585858501","email":"hocaatis@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Atis Dersi') returning id, subject_id)
select set_config('ta.ders', id::text, false), set_config('ta.icerik', subject_id::text, false) from d;
with l as (insert into lessons (subject_id, ad) values (current_setting('ta.icerik')::uuid, 'Atis') returning id)
select set_config('ta.akis', id::text, false) from l;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('ta.icerik')::uuid, 'Soru?', 'Doğru', array['a', 'b'], 30) returning id)
select set_config('ta.soru', id::text, false) from q;
with a as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('ta.akis')::uuid, 1, 'soru', current_setting('ta.soru')::uuid) returning id)
select set_config('ta.adim', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('ta.ders')::uuid, current_setting('ta.akis')::uuid) returning id)
select set_config('ta.sid', id::text, false) from s;
select set_config('ta.kumanda', kumanda_anahtari(current_setting('ta.sid')::uuid), false);
reset request.jwt.claims;
reset role;

update sessions set aktif_adim = current_setting('ta.adim')::uuid, soru_durum = 'sonuc' where id = current_setting('ta.sid')::uuid;
insert into beceri_atislari (session_id, step_id, cihaz_id, oyun, basladi)
values (current_setting('ta.sid')::uuid, current_setting('ta.adim')::uuid, 'cihaz-atis-85001', 'ejderha', clock_timestamp() - interval '5 seconds');

set role anon;
select oyun_duraklat(current_setting('ta.sid')::uuid, true, current_setting('ta.kumanda'));
reset role;
-- Duraklarken açılan kayıt: dokunulmamalı (başlangıcı duraklamadan sonra)
select pg_sleep(0.3);
insert into beceri_atislari (session_id, step_id, cihaz_id, oyun, basladi)
values (current_setting('ta.sid')::uuid, current_setting('ta.adim')::uuid, 'cihaz-atis-85002', 'ejderha', clock_timestamp());
select pg_sleep(1.2);
select set_config('ta.once', extract(epoch from (select basladi from beceri_atislari where cihaz_id = 'cihaz-atis-85001'))::text, false);
select set_config('ta.once2', extract(epoch from (select basladi from beceri_atislari where cihaz_id = 'cihaz-atis-85002'))::text, false);
set role anon;
select oyun_duraklat(current_setting('ta.sid')::uuid, false, current_setting('ta.kumanda'));
reset role;

do $$
declare
  a numeric := extract(epoch from (select basladi from beceri_atislari where cihaz_id = 'cihaz-atis-85001'));
  b numeric := extract(epoch from (select basladi from beceri_atislari where cihaz_id = 'cihaz-atis-85002'));
begin
  assert a - current_setting('ta.once')::numeric between 1.0 and 2.5, 'HATA: acik atisin baslangici ilerlemedi: ' || (a - current_setting('ta.once')::numeric);
  assert b = current_setting('ta.once2')::numeric, 'HATA: duraklarken acilan kayda dokunuldu';
end $$;
select '0085 tamam';
