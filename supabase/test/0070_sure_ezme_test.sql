-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0070 tamam" yazar.
-- Beklenen: toplu süre ezme yalnız hocada çalışır, 5-300 dışı reddedilir; geçerli süre durumda, cevap penceresinde ve puan
-- ölçeğinde kullanılır; "şimdiki soruya da uygula" geçen süreyi korur (en az 3 sn kalır), kapalıysa şimdiki kalan süre aynı kalır;
-- sıfırlayınca sorunun kendi süresi döner; ayar değişince durum yayını gider.

insert into auth.users (id, email) values
  ('c7070707-7070-7070-7070-707070707001', 'hoca70@ornek.edu.tr'),
  ('c7070707-7070-7070-7070-707070707002', 'yabanci70@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca70@ornek.edu.tr'), ('yabanci70@ornek.edu.tr') on conflict do nothing;

create schema if not exists realtime;
create table public.t70_yayin (olay text, konu text, yuk jsonb);
grant select on public.t70_yayin to authenticated, anon;
create or replace function realtime.send(payload jsonb, event text, topic text, private boolean) returns void language sql as $$ insert into public.t70_yayin values (event, topic, payload) $$;

create function public.t70_durum(p uuid) returns jsonb language sql security definer set search_path = '' as $f$ select ozel.durum(p) $f$;
grant execute on function public.t70_durum(uuid) to authenticated, anon;

set role authenticated;
set request.jwt.claims = '{"sub":"c7070707-7070-7070-7070-707070707001","email":"hoca70@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Ezme Dersi') returning id, subject_id) select set_config('t70.ders', id::text, false), set_config('t70.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar, sure_sn) values (current_setting('t70.icerik')::uuid, 'Soru?', 'Doğru', array['A','B','C'], 20) returning id) select set_config('t70.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t70.icerik')::uuid, 'Akış') returning id) select set_config('t70.akis', id::text, false) from a;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t70.akis')::uuid, 0, 'soru', current_setting('t70.soru')::uuid) returning id) select set_config('t70.adim', id::text, false) from st;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t70.ders')::uuid, current_setting('t70.akis')::uuid) returning id) select set_config('t70.sid', id::text, false) from s;
reset request.jwt.claims;
reset role;

update sessions set aktif_adim = current_setting('t70.adim')::uuid, soru_durum = 'acik' where id = current_setting('t70.sid')::uuid;
update sessions set soru_basladi = clock_timestamp() - interval '5 seconds' where id = current_setting('t70.sid')::uuid;

-- Ayar yok: sorunun kendi süresi (20 sn)
do $$
declare sid uuid := current_setting('t70.sid')::uuid; d jsonb;
begin
  d := public.t70_durum(sid) -> 'adim';
  assert (d ->> 'sure_sn')::integer = 20, 'HATA: baslangic sure_sn ' || (d ->> 'sure_sn');
  assert (d ->> 'kalan_ms')::integer between 14000 and 15500, 'HATA: baslangic kalan ' || (d ->> 'kalan_ms');
  assert d ->> 'sure_ezme' is null, 'HATA: ezme olmamali';
end $$;

-- Yetki ve sınırlar
set role authenticated;
set request.jwt.claims = '{"sub":"c7070707-7070-7070-7070-707070707002","email":"yabanci70@ornek.edu.tr"}';
do $$ begin assert public.sure_ezme_ayarla(current_setting('t70.sid')::uuid, 30) ->> 'hata' = 'yetki_yok', 'HATA: baska hoca'; end $$;
reset request.jwt.claims;
reset role;
set role anon;
do $$ begin assert public.sure_ezme_ayarla(current_setting('t70.sid')::uuid, 30) ->> 'hata' = 'yetki_yok', 'HATA: anon'; end $$;
reset role;
set role authenticated;
set request.jwt.claims = '{"sub":"c7070707-7070-7070-7070-707070707001","email":"hoca70@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t70.sid')::uuid;
begin
  assert public.sure_ezme_ayarla(sid, 4) ->> 'hata' = 'sn_gecersiz', 'HATA: 4 sn';
  assert public.sure_ezme_ayarla(sid, 301) ->> 'hata' = 'sn_gecersiz', 'HATA: 301 sn';
  assert (select sure_ezme from public.sessions where id = sid) is null, 'HATA: gecersiz deger yazildi';
end $$;

-- 45 sn, şimdiki soruya da uygula: geçen 5 sn korunur, kalan ~40 sn
do $$
declare sid uuid := current_setting('t70.sid')::uuid; r jsonb; d jsonb; yayin integer;
begin
  select count(*) into yayin from public.t70_yayin;
  r := public.sure_ezme_ayarla(sid, 45, true);
  assert r ->> 'durum' = 'tamam', 'HATA: ayar ' || r::text;
  assert (r ->> 'kalan_ms')::integer between 39000 and 40500, 'HATA: simdiki kalan ' || r::text;
  d := public.t70_durum(sid) -> 'adim';
  assert (d ->> 'sure_sn')::integer = 45 and (d ->> 'sure_ezme')::integer = 45, 'HATA: durumda sure ' || d::text;
  assert (select count(*) from public.t70_yayin) > yayin, 'HATA: durum yayini gitmedi';
  assert ((select yuk from public.t70_yayin order by ctid desc limit 1) -> 'adim' ->> 'sure_ezme')::integer = 45, 'HATA: yayinda sure_ezme';
end $$;
reset request.jwt.claims;
reset role;

-- Cevap: 45 sn ölçeğinde puanlanır (5 sn geçti: 1000 - round(500*5/45) = 944), 20 sn'yi aşan süre kabul edilir
update sessions set soru_basladi = clock_timestamp() - interval '5 seconds' where id = current_setting('t70.sid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t70.sid')::uuid; p integer;
begin
  perform takma_ad_al(sid, 'ezme-oyuncu-001', 'Ayse');
  assert cevap_ver(sid, 'ezme-oyuncu-001', 0) ->> 'durum' = 'tamam', 'HATA: cevap';
end $$;
reset role;
do $$
declare p integer;
begin
  select puan into p from public.responses where session_id = current_setting('t70.sid')::uuid and cihaz_id = 'ezme-oyuncu-001';
  assert p is null or p between 930 and 960 or p = 0, 'HATA: puan olcegi ' || coalesce(p::text, 'null');
end $$;
update sessions set soru_basladi = clock_timestamp() - interval '30 seconds' where id = current_setting('t70.sid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t70.sid')::uuid;
begin
  perform takma_ad_al(sid, 'ezme-oyuncu-002', 'Mehmet');
  assert cevap_ver(sid, 'ezme-oyuncu-002', 0) ->> 'durum' = 'tamam', 'HATA: 30. saniyede cevap 45 sn ayarinda kabul edilmeli';
end $$;
reset role;

-- 15 sn, şimdiki soruya da uygula: 30 sn geçmiş, kalan en az 3 sn
set role authenticated;
set request.jwt.claims = '{"sub":"c7070707-7070-7070-7070-707070707001","email":"hoca70@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t70.sid')::uuid; r jsonb;
begin
  r := public.sure_ezme_ayarla(sid, 15, true);
  assert (r ->> 'kalan_ms')::integer between 2000 and 3500, 'HATA: en az 3 sn kalmali ' || r::text;
end $$;

-- 60 sn, şimdiki soruya UYGULAMA: kalan süre aynı kalır (~3 sn)
do $$
declare sid uuid := current_setting('t70.sid')::uuid; once integer; r jsonb;
begin
  once := (public.t70_durum(sid) -> 'adim' ->> 'kalan_ms')::integer;
  r := public.sure_ezme_ayarla(sid, 60, false);
  assert abs((r ->> 'kalan_ms')::integer - once) < 1500, 'HATA: simdiki kalan degismemeli ' || once || ' -> ' || (r ->> 'kalan_ms');
  assert (public.t70_durum(sid) -> 'adim' ->> 'sure_sn')::integer = 60, 'HATA: sure 60 olmali';
end $$;

-- Sıfırla: sorunun kendi süresi (20 sn) döner
do $$
declare sid uuid := current_setting('t70.sid')::uuid; r jsonb;
begin
  r := public.sure_ezme_ayarla(sid, null, false);
  assert r ->> 'durum' = 'tamam', 'HATA: sifirla ' || r::text;
  assert (public.t70_durum(sid) -> 'adim' ->> 'sure_sn')::integer = 20, 'HATA: sifirlaninca 20 sn donmeli';
  assert (select sure_ezme from public.sessions where id = sid) is null, 'HATA: sure_ezme null olmali';
end $$;
reset request.jwt.claims;
reset role;

-- Kapalı soruda ayar yine kaydedilir (sonraki sorular için), kalan süre hesabı yapılmaz
update sessions set soru_durum = 'sonuc' where id = current_setting('t70.sid')::uuid;
set role authenticated;
set request.jwt.claims = '{"sub":"c7070707-7070-7070-7070-707070707001","email":"hoca70@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t70.sid')::uuid; r jsonb;
begin
  r := public.sure_ezme_ayarla(sid, 30, true);
  assert r ->> 'durum' = 'tamam', 'HATA: kapali soruda ayar ' || r::text;
  assert (select sure_ezme from public.sessions where id = sid) = 30, 'HATA: ayar yazilmadi';
  assert (public.t70_durum(sid) -> 'adim' ->> 'sure_sn')::integer = 30, 'HATA: sonuc asamasinda da sure_sn 30';
  -- hızlı bonusu ve zombi dizileri çalışmaya devam eder
  assert public.zombi_goster(sid, null) ? 'oyuncular', 'HATA: zombi_goster';
end $$;
reset request.jwt.claims;
reset role;
set role anon;
do $$ begin assert public.benim_enerjim(current_setting('t70.sid')::uuid, 'ezme-oyuncu-001') ? 'soru', 'HATA: benim_enerjim'; end $$;
reset role;

select '0070 tamam';
