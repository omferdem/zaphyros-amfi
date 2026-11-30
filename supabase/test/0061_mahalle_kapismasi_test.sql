-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0061 tamam" yazar.
-- Beklenen: yalnız takımda ve doğru bilen (ya da teselli açıksa herkes) hamle yapar; kendi takımı hedef olamaz; ikinci
-- hamle yoktur; geç gelen hamle otomatik sayılır; özet ad içermez.

insert into auth.users (id, email) values ('c6161616-6161-6161-6161-616161616101', 'hoca61@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca61@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c6161616-6161-6161-6161-616161616101","email":"hoca61@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Kavga Dersi') returning id, subject_id) select set_config('t61.ders', id::text, false), set_config('t61.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t61.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t61.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t61.icerik')::uuid, 'Akis') returning id) select set_config('t61.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t61.ders')::uuid, current_setting('t61.akis')::uuid) returning id) select set_config('t61.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t61.sid')::uuid, current_setting('t61.akis')::uuid, 'kavga') returning id) select set_config('t61.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t61.akis')::uuid, 0, 'soru', current_setting('t61.soru')::uuid, current_setting('t61.tur')::uuid) returning id) select set_config('t61.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t61.adim')::uuid, aktif_tur = current_setting('t61.tur')::uuid where id = current_setting('t61.sid')::uuid;
select takim_ayarla(current_setting('t61.sid')::uuid, null, 3);
reset request.jwt.claims;
reset role;

insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t61.sid')::uuid, current_setting('t61.adim')::uuid, current_setting('t61.soru')::uuid, c, case when d then 0 else 1 end, d, 0, 1000
from (values ('kavga-kirmizi', true), ('kavga-mavi001', true), ('kavga-yanlis1', false), ('kavga-takimsiz', true)) v(c, d);
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values
  (current_setting('t61.sid')::uuid, 'kavga-kirmizi', 1), (current_setting('t61.sid')::uuid, 'kavga-mavi001', 2), (current_setting('t61.sid')::uuid, 'kavga-yanlis1', 3);

update public.sessions set soru_durum = 'acik' where id = current_setting('t61.sid')::uuid;
set role anon;
do $$
begin
  assert kavga_baslat(current_setting('t61.sid')::uuid, 'kavga-kirmizi') ->> 'hata' = 'sonuc_bekleniyor', 'HATA: sonuctan once';
end $$;
reset role;
update public.sessions set soru_durum = 'sonuc' where id = current_setting('t61.sid')::uuid;

set role anon;
do $$
declare sid uuid := current_setting('t61.sid')::uuid; v jsonb;
begin
  assert kavga_baslat(sid, 'kavga-takimsiz') ->> 'hata' = 'takim_yok', 'HATA: takimsiz';
  assert kavga_baslat(sid, 'kavga-yanlis1') ->> 'hata' = 'hak_yok', 'HATA: yanlisa hak';
  assert kavga_hamle(sid, 'kavga-kirmizi', 'yumruk', 2) ->> 'hata' = 'hamle_yok', 'HATA: baslatmadan';
  v := kavga_baslat(sid, 'kavga-kirmizi');
  assert (v ->> 'takim')::int = 1 and (v ->> 'takim_sayisi')::int = 3 and (v ->> 'atildi') = 'false', 'HATA: baslat ' || v::text;
  assert kavga_hamle(sid, 'kavga-kirmizi', 'isirik', 2) ->> 'hata' = 'hamle_gecersiz', 'HATA: bilinmeyen hamle';
  assert kavga_hamle(sid, 'kavga-kirmizi', 'salto', 1) ->> 'hata' = 'hamle_gecersiz', 'HATA: kendi takimi';
  assert kavga_hamle(sid, 'kavga-kirmizi', 'salto', 4) ->> 'hata' = 'hamle_gecersiz', 'HATA: olmayan takim';
  v := kavga_hamle(sid, 'kavga-kirmizi', 'salto', 2);
  assert v ->> 'durum' = 'tamam' and (v ->> 'otomatik') = 'false', 'HATA: hamle ' || v::text;
  assert kavga_hamle(sid, 'kavga-kirmizi', 'yumruk', 3) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci hamle';
  perform kavga_baslat(sid, 'kavga-mavi001');
end $$;
reset role;

update public.kavga_hamleleri set basladi = clock_timestamp() - interval '12 seconds' where cihaz_id = 'kavga-mavi001';
set role anon;
do $$
declare sid uuid := current_setting('t61.sid')::uuid; v jsonb;
begin
  v := kavga_hamle(sid, 'kavga-mavi001', 'tekme', 1, false);
  assert (v ->> 'otomatik') = 'true', 'HATA: gec hamle otomatik ' || v::text;
  v := kavga_goster(sid);
  assert (v ->> 'takim_sayisi')::int = 3 and jsonb_array_length(v -> 'sorular') = 1, 'HATA: ozet ' || v::text;
  assert jsonb_array_length(v -> 'sorular' -> 0 -> 'hamleler') = 2, 'HATA: hamle ozeti';
  assert (v -> 'sorular' -> 0 -> 'dogru' ->> '1')::int = 1, 'HATA: takim dogrusu';
  assert v::text not like '%kavga-kirmizi%', 'HATA: ozet cihaz iceriyor';
end $$;
reset role;

update public.oyun_turlari set teselli = true where id = current_setting('t61.tur')::uuid;
set role anon;
do $$
declare v jsonb;
begin
  v := kavga_baslat(current_setting('t61.sid')::uuid, 'kavga-yanlis1');
  assert (v ->> 'teselli') = 'true', 'HATA: teselli ' || v::text;
end $$;
reset role;

select '0061 tamam' as sonuc;
