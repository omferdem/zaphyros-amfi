-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0064 tamam" yazar.
-- Beklenen: kayıt yalnız etkinlikte, yalnız hakkı olana ve etkin soruya; özet otomatik oranını, süre dağılımını,
-- cihazları ve anketi doğru sayar; anket yalnız bitince, beceri oynayana ve bir kez; başka hoca özeti görmez; temizlik
-- siler.

insert into auth.users (id, email) values ('c6464646-6464-6464-6464-646464646401', 'hoca64@ornek.edu.tr'), ('c6464646-6464-6464-6464-646464646402', 'baska64@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca64@ornek.edu.tr'), ('baska64@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6464646-6464-6464-6464-646464646401","email":"hoca64@ornek.edu.tr"}';
with d as (insert into courses (ad, kod, donem) values ('Etkinlik: Beceri', '__etkinlik_beceri64', '__etkinlik') returning id, subject_id) select set_config('t64.ders', id::text, false), set_config('t64.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t64.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t64.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t64.icerik')::uuid, 'Akis') returning id) select set_config('t64.akis', id::text, false) from a;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id) values (current_setting('t64.akis')::uuid, 0, 'soru', current_setting('t64.soru')::uuid) returning id) select set_config('t64.adim', id::text, false) from st;
with s as (insert into sessions (course_id, lesson_id, baslik) values (current_setting('t64.ders')::uuid, current_setting('t64.akis')::uuid, 'Deneme') returning id) select set_config('t64.sid', id::text, false) from s;
update sessions set aktif_adim = current_setting('t64.adim')::uuid where id = current_setting('t64.sid')::uuid;
with d as (insert into courses (ad) values ('Beceri Dersi') returning id) select set_config('t64.dersli', id::text, false) from d;
with s as (insert into sessions (course_id) values (current_setting('t64.dersli')::uuid) returning id) select set_config('t64.dsid', id::text, false) from s;
reset request.jwt.claims;
reset role;

-- Dört kişi: iki hedef atışı (biri hızlı, biri otomatik), bir kavga hamlesi (sınırda), bir hiç gönderilmeyen nişan
insert into public.hedef_atislari (session_id, step_id, cihaz_id, bicim, tohum, atildi, ms, otomatik)
values (current_setting('t64.sid')::uuid, current_setting('t64.adim')::uuid, 'bk-kisi-001', 'okculuk', 1, now(), 2000, false),
       (current_setting('t64.sid')::uuid, current_setting('t64.adim')::uuid, 'bk-kisi-002', 'okculuk', 2, now(), 8000, true);
insert into public.kavga_hamleleri (session_id, step_id, cihaz_id, takim, basladi, hamle, hedef, atildi)
values (current_setting('t64.sid')::uuid, current_setting('t64.adim')::uuid, 'bk-kisi-003', 1, now() - interval '7 seconds', 'salto', 2, now());
insert into public.nisan_haklari (session_id, step_id, cihaz_id, mermi) values (current_setting('t64.sid')::uuid, current_setting('t64.adim')::uuid, 'bk-kisi-004', 1);

set role anon;
do $$
declare sid uuid := current_setting('t64.sid')::uuid;
begin
  assert beceri_kaydet(sid, 'bk-kisi-001', 'hedef', 800, 'android', 360) ->> 'durum' = 'tamam', 'HATA: kayit';
  assert beceri_kaydet(sid, 'bk-kisi-001', 'hedef', 900, 'android', 360) ->> 'durum' = 'tamam', 'HATA: yinelenen kayit hata verdi';
  assert beceri_kaydet(sid, 'bk-kisi-002', 'hedef', null, 'iphone', 390) ->> 'durum' = 'tamam', 'HATA: dokunmasiz kayit';
  assert beceri_kaydet(sid, 'bk-kisi-003', 'hedef', 1, 'diger', 390) ->> 'hata' = 'hak_yok', 'HATA: haksiz oyuna kayit';
  assert beceri_kaydet(sid, 'bk-yabanci-1', 'kavga', 1, 'diger', 390) ->> 'hata' = 'hak_yok', 'HATA: hakki olmayana kayit';
  assert beceri_kaydet(sid, 'bk-kisi-003', 'kavga', 1, 'nokia', 390) ->> 'hata' = 'gecersiz', 'HATA: bilinmeyen tarayici';
  assert beceri_kaydet(current_setting('t64.dsid')::uuid, 'bk-kisi-001', 'hedef', 1, 'diger', 390) ->> 'hata' = 'etkinlik_degil', 'HATA: derste kayit';
  assert (beceri_anketi_durumu(sid, 'bk-kisi-001') ->> 'goster')::boolean = false, 'HATA: anket bitmeden';
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.beceri_gunlugu) = 2 and (select ilk_dokunma_ms from public.beceri_gunlugu where cihaz_id = 'bk-kisi-001') = 800, 'HATA: gunluk satirlari';
end $$;
update public.sessions set bitti = now() where id = current_setting('t64.sid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t64.sid')::uuid;
begin
  assert (beceri_anketi_durumu(sid, 'bk-kisi-001') ->> 'goster')::boolean, 'HATA: anket gorunmedi';
  assert (beceri_anketi_durumu(sid, 'bk-yabanci-1') ->> 'goster')::boolean = false, 'HATA: oynamayana anket';
  assert beceri_anketi_yaz(sid, 'bk-kisi-001', 6, 1, 1) ->> 'hata' = 'gecersiz', 'HATA: aralik disi';
  assert beceri_anketi_yaz(sid, 'bk-kisi-001', 4, 2, 1) ->> 'durum' = 'tamam', 'HATA: anket';
  assert beceri_anketi_yaz(sid, 'bk-kisi-001', 4, 2, 1) ->> 'hata' = 'anket_yok', 'HATA: ikinci anket';
  assert beceri_anketi_yaz(sid, 'bk-kisi-003', 2, 4, 3) ->> 'durum' = 'tamam', 'HATA: ikinci kisi';
end $$;
reset role;

set role authenticated;
set request.jwt.claims = '{"sub":"c6464646-6464-6464-6464-646464646402","email":"baska64@ornek.edu.tr"}';
do $$ begin assert beceri_ozeti() -> 'oturumlar' = '[]'::jsonb, 'HATA: baska hoca ozet gordu'; end $$;
set request.jwt.claims = '{"sub":"c6464646-6464-6464-6464-646464646401","email":"hoca64@ornek.edu.tr"}';
do $$
declare v jsonb; o jsonb; h jsonb; k jsonb; n jsonb;
begin
  v := beceri_ozeti();
  assert jsonb_array_length(v -> 'oturumlar') = 1, 'HATA: oturum sayisi ' || v::text;
  o := v -> 'oturumlar' -> 0;
  select x into h from jsonb_array_elements(o -> 'oyunlar') x where x ->> 'oyun' = 'hedef';
  select x into k from jsonb_array_elements(o -> 'oyunlar') x where x ->> 'oyun' = 'kavga';
  select x into n from jsonb_array_elements(o -> 'oyunlar') x where x ->> 'oyun' = 'nisan';
  assert (h ->> 'hak')::int = 2 and (h ->> 'otomatik')::int = 1 and (h ->> 'ort_ms')::int = 2000 and (h ->> 'hizli')::int = 1 and (h ->> 'ort_ilk_ms')::int = 800, 'HATA: hedef ' || h::text;
  assert (k ->> 'otomatik')::int = 0 and (k ->> 'sinirda')::int = 1, 'HATA: kavga ' || k::text;
  assert (n ->> 'otomatik')::int = 1, 'HATA: gonderilmeyen nisan otomatik sayilmadi ' || n::text;
  assert (o -> 'anket' ->> 'sayi')::int = 2 and (o -> 'anket' ->> 'sure')::numeric = 3.0, 'HATA: anket ozeti ' || (o -> 'anket')::text;
  assert jsonb_array_length(o -> 'cihazlar') = 3, 'HATA: cihazlar ' || (o -> 'cihazlar')::text;
end $$;
reset request.jwt.claims;
reset role;

update public.sessions set basladi = now() - interval '30 hours' where id = current_setting('t64.sid')::uuid;
alter table public.sessions disable trigger user;
update public.sessions set bitti = now() - interval '25 hours' where id = current_setting('t64.sid')::uuid;
alter table public.sessions enable trigger user;
select ozel.etkinlik_temizle();
do $$ begin
  assert not exists (select 1 from public.beceri_gunlugu) and not exists (select 1 from public.beceri_anketi), 'HATA: temizlik silmedi';
end $$;

select '0064 tamam' as sonuc;
