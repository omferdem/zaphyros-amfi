-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0055 tamam" yazar.
-- Beklenen: yalnız doğru bilen (ya da teselli açıksa herkes) atış hakkı alır; sonuç açılmadan atış açılmaz; puan sunucuda
-- hesaplanır; ileri zaman reddedilir; ikinci atış olmaz; süresi dolan atış otomatik ve yarım puanlıdır; takım toplamı gelir.

insert into auth.users (id, email) values ('c5555555-5555-5555-5555-555555555501', 'hoca55@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca55@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c5555555-5555-5555-5555-555555555501","email":"hoca55@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Hedef Dersi') returning id, subject_id) select set_config('t55.ders', id::text, false), set_config('t55.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t55.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t55.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t55.icerik')::uuid, 'Akis') returning id) select set_config('t55.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t55.ders')::uuid, current_setting('t55.akis')::uuid) returning id) select set_config('t55.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t55.sid')::uuid, current_setting('t55.akis')::uuid, 'okculuk') returning id) select set_config('t55.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t55.akis')::uuid, 0, 'soru', current_setting('t55.soru')::uuid, current_setting('t55.tur')::uuid) returning id) select set_config('t55.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t55.adim')::uuid, aktif_tur = current_setting('t55.tur')::uuid where id = current_setting('t55.sid')::uuid;
reset request.jwt.claims;
reset role;

insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms) values
  (current_setting('t55.sid')::uuid, current_setting('t55.adim')::uuid, current_setting('t55.soru')::uuid, 'cihaz-dogru-01', 0, true, 900, 1000),
  (current_setting('t55.sid')::uuid, current_setting('t55.adim')::uuid, current_setting('t55.soru')::uuid, 'cihaz-dogru-02', 0, true, 900, 1000),
  (current_setting('t55.sid')::uuid, current_setting('t55.adim')::uuid, current_setting('t55.soru')::uuid, 'cihaz-yanlis-1', 1, false, 0, 1000);
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values
  (current_setting('t55.sid')::uuid, 'cihaz-dogru-01', 1), (current_setting('t55.sid')::uuid, 'cihaz-dogru-02', 2);
insert into public.session_players (session_id, cihaz_id, takma_ad) values (current_setting('t55.sid')::uuid, 'cihaz-dogru-01', 'Okcu');

-- Halka formülü
do $$
begin
  assert ozel.hedef_halkasi(0, 0) = 11, 'HATA: altin nokta';
  assert ozel.hedef_halkasi(0.05, 0) = 10, 'HATA: on';
  assert ozel.hedef_halkasi(0.95, 0) = 1, 'HATA: bir';
  assert ozel.hedef_halkasi(1.2, 0) = 0, 'HATA: iska';
end $$;

update public.sessions set soru_durum = 'acik' where id = current_setting('t55.sid')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t55.sid')::uuid;
begin
  assert hedef_baslat(sid, 'cihaz-dogru-01') ->> 'hata' = 'sonuc_bekleniyor', 'HATA: sonuctan once acildi';
end $$;
reset role;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t55.sid')::uuid;

set role anon;
do $$
declare sid uuid := current_setting('t55.sid')::uuid; v jsonb; k record;
begin
  assert hedef_baslat(sid, 'cihaz-yanlis-1') ->> 'hata' = 'hak_yok', 'HATA: yanlis cevaba hak';
  assert hedef_baslat(sid, 'cihaz-bilinmez') ->> 'hata' = 'cevap_yok', 'HATA: cevapsiz';
  v := hedef_baslat(sid, 'cihaz-dogru-01');
  assert v ->> 'bicim' = 'okculuk' and (v ->> 'tohum') is not null and (v ->> 'atildi') = 'false', 'HATA: baslat ' || v::text;
  assert hedef_baslat(sid, 'cihaz-dogru-01') ->> 'tohum' = v ->> 'tohum', 'HATA: tohum degisti';
  assert hedef_at(sid, 'cihaz-dogru-01', 7000) ->> 'hata' = 'zaman_gecersiz', 'HATA: ileri zaman kabul edildi';
  v := hedef_at(sid, 'cihaz-dogru-01', 100);
  assert v ->> 'durum' = 'tamam' and (v ->> 'halka')::int between 0 and 11, 'HATA: atis ' || v::text;
  assert (v ->> 'puan')::int = (v ->> 'halka')::int * 10, 'HATA: puan sunucuda hesaplanmali ' || v::text;
  assert hedef_at(sid, 'cihaz-dogru-01', 200) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci atis';
  assert hedef_at(sid, 'cihaz-dogru-02', 200) ->> 'hata' = 'atis_yok', 'HATA: baslatmadan atis';
  perform hedef_baslat(sid, 'cihaz-dogru-02');
  assert hedef_goster(sid) ->> 'hata' = 'yetki_yok', 'HATA: ogrenci perdeyi okudu';
end $$;
reset role;

update public.hedef_atislari set basladi = clock_timestamp() - interval '20 seconds' where cihaz_id = 'cihaz-dogru-02';
set role authenticated;
set request.jwt.claims = '{"sub":"c5555555-5555-5555-5555-555555555501","email":"hoca55@ornek.edu.tr"}';
do $$
declare sid uuid := current_setting('t55.sid')::uuid; v jsonb;
begin
  v := hedef_goster(sid);
  assert jsonb_array_length(v -> 'atislar') = 2, 'HATA: iki atis ' || v::text;
  assert (v ->> 'bekleyen')::int = 0, 'HATA: bekleyen';
  assert jsonb_array_length(v -> 'takimlar') = 2, 'HATA: takim toplamlari';
  assert (select otomatik from hedef_atislari where cihaz_id = 'cihaz-dogru-02'), 'HATA: otomatik atis';
  assert (select puan = round(halka * 5.0) from hedef_atislari where cihaz_id = 'cihaz-dogru-02'), 'HATA: otomatik yarim puan';
  assert exists (select 1 from jsonb_array_elements(v -> 'oyuncular') e where e ->> 'ad' = 'Okcu'), 'HATA: ad';
end $$;
reset request.jwt.claims;
reset role;

-- Teselli açıkken yanlış cevap çeyrek puanlı hak alır
update public.oyun_turlari set teselli = true where id = current_setting('t55.tur')::uuid;
set role anon;
do $$
declare sid uuid := current_setting('t55.sid')::uuid; v jsonb;
begin
  v := hedef_baslat(sid, 'cihaz-yanlis-1');
  assert (v ->> 'teselli') = 'true', 'HATA: teselli ' || v::text;
  v := hedef_at(sid, 'cihaz-yanlis-1', 50);
  assert (v ->> 'puan')::int = round((v ->> 'halka')::int * 2.5), 'HATA: teselli puani ' || v::text;
end $$;
reset role;

select '0055 tamam' as sonuc;
