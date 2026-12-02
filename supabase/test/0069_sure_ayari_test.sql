-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0069 tamam" yazar.
-- Beklenen: süre uzatma yalnız açık soruda, yalnız hocada çalışır; kalan süre uzatma kadar artar; durum yayını gider
-- (soru_basladi değişimi için); uzatmadan sonra eski bitişi aşan cevap kabul edilir.

insert into auth.users (id, email) values
  ('c6969696-6969-6969-6969-696969696901', 'hoca69@ornek.edu.tr'),
  ('c6969696-6969-6969-6969-696969696902', 'yabanci69@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca69@ornek.edu.tr'), ('yabanci69@ornek.edu.tr') on conflict do nothing;

-- Yayını yakalayan sahte realtime.send (gerçek Supabase'te yerleşiktir)
create schema if not exists realtime;
create table public.t69_yayin (olay text, konu text, yuk jsonb);
grant select on public.t69_yayin to authenticated, anon;
create or replace function realtime.send(payload jsonb, event text, topic text, private boolean) returns void language sql as $$ insert into public.t69_yayin values (event, topic, payload) $$;

set role authenticated;
set request.jwt.claims = '{"sub":"c6969696-6969-6969-6969-696969696901","email":"hoca69@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Süre Dersi') returning id, subject_id) select set_config('t69.ders', id::text, false), set_config('t69.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('t69.icerik')::uuid, 'Soru?', 'Doğru', array['A','B','C'], 20) returning id) select set_config('t69.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t69.icerik')::uuid, 'Akış') returning id) select set_config('t69.akis', id::text, false) from a;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t69.akis')::uuid, 0, 'soru', current_setting('t69.soru')::uuid) returning id) select set_config('t69.adim', id::text, false) from st;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t69.ders')::uuid, current_setting('t69.akis')::uuid) returning id) select set_config('t69.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;

-- Soru açık, 5 saniye önce başladı
update sessions set aktif_adim = current_setting('t69.adim')::uuid, soru_durum = 'acik' where id = current_setting('t69.sid')::uuid;
-- Başlama anı soru açılırken tetikleyiciyle sıfırlanır; ayrı güncellemeyle geriye alınır
update sessions set soru_basladi = clock_timestamp() - interval '5 seconds' where id = current_setting('t69.sid')::uuid;

do $$
declare sid uuid := current_setting('t69.sid')::uuid; once integer; sonra jsonb; yayin integer;
begin
  once := (ozel.durum(sid) -> 'adim' ->> 'kalan_ms')::integer;
  assert once between 14000 and 15500, 'HATA: baslangic kalan ' || once;
end $$;

-- Hoca uzatır
set role authenticated;
set request.jwt.claims = '{"sub":"c6969696-6969-6969-6969-696969696901","email":"hoca69@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t69.sid')::uuid; r jsonb; yayin integer;
begin
  select count(*) into yayin from public.t69_yayin;
  r := public.soru_suresi_uzat(sid, 10);
  assert r ->> 'durum' = 'tamam', 'HATA: uzatma ' || r::text;
  assert (r ->> 'kalan_ms')::integer between 24000 and 25500, 'HATA: yeni kalan ' || r::text;
  assert (select count(*) from public.t69_yayin) = yayin + 1, 'HATA: durum yayini gitmedi (veya cift gitti)';
  assert (select olay from public.t69_yayin order by ctid desc limit 1) = 'durum', 'HATA: yayin olayi';
  assert ((select yuk from public.t69_yayin order by ctid desc limit 1) -> 'adim' ->> 'kalan_ms')::integer between 24000 and 25500, 'HATA: yayindaki kalan_ms';
  assert public.soru_suresi_uzat(sid, 0) ->> 'hata' = 'sn_gecersiz', 'HATA: 0 sn';
  assert public.soru_suresi_uzat(sid, 301) ->> 'hata' = 'sn_gecersiz', 'HATA: 301 sn';
  assert public.soru_suresi_uzat(sid, null) ->> 'hata' = 'sn_gecersiz', 'HATA: null sn';
end $$;
reset request.jwt.claims;
reset role;

-- Başka hoca ve girişsiz çağıran reddedilir
set role authenticated;
set request.jwt.claims = '{"sub":"c6969696-6969-6969-6969-696969696902","email":"yabanci69@ornek.edu.tr"}';
do $$ begin assert public.soru_suresi_uzat(current_setting('t69.sid')::uuid, 10) ->> 'hata' = 'yetki_yok', 'HATA: baska hoca'; end $$;
reset request.jwt.claims;
reset role;
set role anon;
do $$ begin assert public.soru_suresi_uzat(current_setting('t69.sid')::uuid, 10) ->> 'hata' = 'yetki_yok', 'HATA: anon'; end $$;
reset role;

-- Eski bitişten sonra gelen cevap uzatılmış sürede kabul edilir
update sessions set soru_basladi = clock_timestamp() - interval '23 seconds' where id = current_setting('t69.sid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t69.sid')::uuid;
begin
  perform takma_ad_al(sid, 'sure-oyuncu-001', 'Ayse');
  assert cevap_ver(sid, 'sure-oyuncu-001', 0) ->> 'hata' = 'sure_bitti', 'HATA: sure bitmisken cevap kabul edildi';
end $$;
reset role;
set role authenticated;
set request.jwt.claims = '{"sub":"c6969696-6969-6969-6969-696969696901","email":"hoca69@ornek.edu.tr"}';
do $$ begin assert public.soru_suresi_uzat(current_setting('t69.sid')::uuid, 10) ->> 'durum' = 'tamam', 'HATA: ikinci uzatma'; end $$;
reset request.jwt.claims;
reset role;
set role anon;
do $$ begin assert cevap_ver(current_setting('t69.sid')::uuid, 'sure-oyuncu-001', 0) ->> 'durum' = 'tamam', 'HATA: uzatmadan sonra cevap reddedildi'; end $$;
reset role;

-- Kapalı soruda uzatılamaz
update sessions set soru_durum = 'sonuc' where id = current_setting('t69.sid')::uuid;
set role authenticated;
set request.jwt.claims = '{"sub":"c6969696-6969-6969-6969-696969696901","email":"hoca69@ornek.edu.tr"}';
do $$ begin assert public.soru_suresi_uzat(current_setting('t69.sid')::uuid, 10) ->> 'hata' = 'soru_acik_degil', 'HATA: kapali soru uzatildi'; end $$;
reset request.jwt.claims;
reset role;

-- Önbellek tetikleyicisi soru_basladi'ye bağlı değil, adım değişince yine çalışır
do $$
begin
  assert not exists (select 1 from pg_trigger t where t.tgname = 'zz_adim_onbellek' and pg_get_triggerdef(t.oid) like '%soru_basladi%'), 'HATA: onbellek tetikleyicisi hala soru_basladi dinliyor';
  assert (select adim_onbellek ->> 'id' from sessions where id = current_setting('t69.sid')::uuid) = current_setting('t69.adim'), 'HATA: onbellek bos';
end $$;

select '0069 tamam';
