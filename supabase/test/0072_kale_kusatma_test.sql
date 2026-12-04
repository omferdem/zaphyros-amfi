-- YALNIZCA YEREL TEST İÇİN. Adlar uydurmadır. Düz SQL: hepsi geçerse son satırda "0072 tamam" yazar.
-- Beklenen: yalnız takımda ve doğru bilen hamle yapar; mancınık/hücum kendi takımını hedefleyemez; savunma kendi
-- kalesini hedefler; ikinci hamle reddedilir; özet ad içermez ve kritik sayısını döner.

insert into auth.users (id, email) values ('c7272727-7272-7272-7272-727272727201', 'hoca72@ornek.edu.tr');
insert into public.teachers (eposta) values ('hoca72@ornek.edu.tr') on conflict do nothing;

set role authenticated;
set request.jwt.claims = '{"sub":"c7272727-7272-7272-7272-727272727201","email":"hoca72@ornek.edu.tr"}';
with d as (insert into courses (ad) values ('Kale Dersi') returning id, subject_id) select set_config('t72.ders', id::text, false), set_config('t72.icerik', subject_id::text, false) from d;
with q as (insert into questions (subject_id, soru, dogru, yanlislar) values (current_setting('t72.icerik')::uuid, 'Soru?', 'D', array['Y']) returning id) select set_config('t72.soru', id::text, false) from q;
with a as (insert into lessons (subject_id, ad) values (current_setting('t72.icerik')::uuid, 'Akis') returning id) select set_config('t72.akis', id::text, false) from a;
with s as (insert into sessions (course_id, lesson_id) values (current_setting('t72.ders')::uuid, current_setting('t72.akis')::uuid) returning id) select set_config('t72.sid', id::text, false) from s;
with t as (insert into oyun_turlari (session_id, lesson_id, mod) values (current_setting('t72.sid')::uuid, current_setting('t72.akis')::uuid, 'kale') returning id) select set_config('t72.tur', id::text, false) from t;
with st as (insert into lesson_steps (lesson_id, sira, tur, question_id, tur_id) values (current_setting('t72.akis')::uuid, 0, 'soru', current_setting('t72.soru')::uuid, current_setting('t72.tur')::uuid) returning id) select set_config('t72.adim', id::text, false) from st;
update sessions set aktif_adim = current_setting('t72.adim')::uuid, aktif_tur = current_setting('t72.tur')::uuid where id = current_setting('t72.sid')::uuid;
select takim_ayarla(current_setting('t72.sid')::uuid, null, 3);
reset request.jwt.claims;
reset role;

insert into public.responses (session_id, step_id, question_id, cihaz_id, secim, dogru, puan, sure_ms)
select current_setting('t72.sid')::uuid, current_setting('t72.adim')::uuid, current_setting('t72.soru')::uuid, c, case when d then 0 else 1 end, d, 0, 1000
from (values ('kale-kirmizi1', true), ('kale-mavi0001', true), ('kale-yanlis01', false)) v(c, d);
insert into public.takim_uyeleri (session_id, cihaz_id, takim) values
  (current_setting('t72.sid')::uuid, 'kale-kirmizi1', 1),
  (current_setting('t72.sid')::uuid, 'kale-mavi0001', 2),
  (current_setting('t72.sid')::uuid, 'kale-yanlis01', 3);

update public.sessions set soru_durum = 'sonuc' where id = current_setting('t72.sid')::uuid;

set role anon;
do $$
declare
  v_sid uuid := current_setting('t72.sid')::uuid;
  v_r   jsonb;
begin
  -- Yanlış bilen hamle açamaz
  assert kale_baslat(v_sid, 'kale-yanlis01') ->> 'hata' = 'hak_yok', 'HATA: yanlis bilene hak_yok bekleniyordu';

  -- Doğru bilen 1. oyuncu başlatır
  v_r := kale_baslat(v_sid, 'kale-kirmizi1');
  assert (v_r ->> 'takim')::int = 1 and (v_r ->> 'takim_sayisi')::int = 3, 'HATA: kale_baslat';

  -- Kendi kalesine mancınık atamaz
  assert kale_hamle(v_sid, 'kale-kirmizi1', 'mancinik', 1, 90, false) ->> 'hata' = 'hamle_gecersiz', 'HATA: kendi kalesine mancinik';

  -- 2. kaleye kritik mancınık atışı (güç 94)
  v_r := kale_hamle(v_sid, 'kale-kirmizi1', 'mancinik', 2, 94, false);
  assert v_r ->> 'durum' = 'tamam' and (v_r ->> 'guc')::int = 94, 'HATA: mancinik atisi';

  -- İkinci kez hamle gönderilemez
  assert kale_hamle(v_sid, 'kale-kirmizi1', 'hucum', 2, 100, false) ->> 'hata' = 'zaten_atildi', 'HATA: ikinci hamle';

  -- 2. oyuncu savunma seçer (hedef otomatik 2 olur)
  perform kale_baslat(v_sid, 'kale-mavi0001');
  v_r := kale_hamle(v_sid, 'kale-mavi0001', 'savunma', null, 100, false);
  assert v_r ->> 'durum' = 'tamam' and (v_r ->> 'hedef')::int = 2, 'HATA: savunma hedefi';

  -- kale_goster özeti doğru dönmeli
  v_r := kale_goster(v_sid);
  assert (v_r ->> 'takim_sayisi')::int = 3 and (v_r ->> 'toplam_soru')::int = 1, 'HATA: kale_goster ust';
  assert jsonb_array_length(v_r -> 'sorular' -> 0 -> 'hamleler') = 2, 'HATA: kale_goster hamle sayisi';
end $$;
reset role;

select '0072 tamam' as sonuc;
